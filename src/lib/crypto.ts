/**
 * End-to-End Encryption (E2EE) module using the browser Web Crypto API.
 *
 * Security model:
 * - Asymmetric keys: RSA-OAEP (2048-bit, SHA-256) generated in the browser.
 * - Key protection: Private key (PKCS8) is encrypted with an AES-GCM-256 key
 *   derived from the user's password via PBKDF2 (600,000 iterations, SHA-256, random 16-byte salt).
 * - Decrypted private key NEVER leaves memory (never stored in localStorage/sessionStorage).
 * - Tasks: Encrypted with a per-task random AES-GCM-256 key. That AES key is
 *   wrapped with the owner's RSA public key (`key_for_owner`) and, once a Santa
 *   claims the user, also wrapped with the Santa's RSA public key (`key_for_santa`).
 * - Claims & Picks: Hybrid RSA-OAEP + AES-GCM encryption so arbitrary-length JSON
 *   payloads can be encrypted for a recipient's RSA public key.
 */

import type { TaskPayload } from '../types';

const PBKDF2_ITERATIONS = 600_000;
const RSA_MODULUS_LENGTH = 2048;

const subtle = globalThis.crypto.subtle;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// --- Base64 / Base64URL helpers ---

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return arrayBufferToBase64(bytes.buffer as ArrayBuffer)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// --- Key Generation & Import/Export ---

/**
 * Generates an RSA-OAEP 2048-bit key pair for wrapping AES keys and hybrid encryption.
 */
export async function generateRsaKeyPair(): Promise<CryptoKeyPair> {
  return subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: RSA_MODULUS_LENGTH,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true, // extractable so we can export SPKI public key and PKCS8 private key at signup
    ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']
  );
}

/**
 * Exports an RSA public key as a base64-encoded SPKI string.
 */
export async function exportPublicKey(publicKey: CryptoKey): Promise<string> {
  const spki = await subtle.exportKey('spki', publicKey);
  return arrayBufferToBase64(spki);
}

/**
 * Imports a base64-encoded SPKI string as an RSA-OAEP public key.
 */
export async function importPublicKey(base64Spki: string): Promise<CryptoKey> {
  const spkiBuffer = base64ToArrayBuffer(base64Spki);
  return subtle.importKey(
    'spki',
    spkiBuffer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['encrypt', 'wrapKey']
  );
}

/**
 * Exports an extractable RSA private key as base64-encoded PKCS8.
 */
export async function exportPrivateKey(privateKey: CryptoKey): Promise<string> {
  const pkcs8 = await subtle.exportKey('pkcs8', privateKey);
  return arrayBufferToBase64(pkcs8);
}

/**
 * Imports a base64-encoded PKCS8 string as an RSA-OAEP private key.
 */
export async function importPrivateKey(
  base64Pkcs8: string,
  extractable = true
): Promise<CryptoKey> {
  const pkcs8Buffer = base64ToArrayBuffer(base64Pkcs8);
  return subtle.importKey(
    'pkcs8',
    pkcs8Buffer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    extractable,
    ['decrypt', 'unwrapKey']
  );
}

// --- Password-Based Private Key Protection (PBKDF2 + AES-GCM) ---

export interface EncryptedPrivateKeyEnvelope {
  v: 1;
  kdf: 'PBKDF2';
  iterations: number;
  hash: 'SHA-256';
  salt: string;
  iv: string;
  ciphertext: string;
}

async function deriveAesKeyFromPassword(
  password: string,
  salt: Uint8Array,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts the user's RSA private key (PKCS8) with an AES-GCM key derived
 * from their password via PBKDF2 (600,000 iterations, random 16-byte salt).
 */
export async function encryptPrivateKeyWithPassword(
  privateKey: CryptoKey,
  password: string
): Promise<string> {
  const pkcs8 = await subtle.exportKey('pkcs8', privateKey);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveAesKeyFromPassword(password, salt, PBKDF2_ITERATIONS);

  const ciphertext = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    pkcs8
  );

  const envelope: EncryptedPrivateKeyEnvelope = {
    v: 1,
    kdf: 'PBKDF2',
    iterations: PBKDF2_ITERATIONS,
    hash: 'SHA-256',
    salt: arrayBufferToBase64(salt.buffer as ArrayBuffer),
    iv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
    ciphertext: arrayBufferToBase64(ciphertext),
  };

  return JSON.stringify(envelope);
}

/**
 * Decrypts the stored private key envelope using the user's password.
 * Imports the resulting RSA-OAEP private key as non-extractable in memory.
 */
export async function decryptPrivateKeyWithPassword(
  encryptedPrivateKeyJson: string,
  password: string,
  extractable = false
): Promise<CryptoKey> {
  const envelope: EncryptedPrivateKeyEnvelope = JSON.parse(encryptedPrivateKeyJson);
  if (envelope.v !== 1 || envelope.kdf !== 'PBKDF2') {
    throw new Error('Unsupported private key format');
  }

  const salt = new Uint8Array(base64ToArrayBuffer(envelope.salt));
  const iv = new Uint8Array(base64ToArrayBuffer(envelope.iv));
  const ciphertext = base64ToArrayBuffer(envelope.ciphertext);

  const aesKey = await deriveAesKeyFromPassword(password, salt, envelope.iterations);
  const pkcs8 = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ciphertext);

  return subtle.importKey(
    'pkcs8',
    pkcs8,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    extractable,
    ['decrypt', 'unwrapKey']
  );
}

// --- Mailbox ID ---

/**
 * Generates a cryptographically random 32-byte mailbox identifier.
 */
export function generateMailboxId(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  return bytesToBase64Url(bytes);
}

// --- Hybrid RSA-OAEP + AES-GCM Encryption (for claims & Santa pick blobs) ---

interface HybridEnvelope {
  iv: string;
  wrappedKey: string;
  ciphertext: string;
}

/**
 * Encrypts an arbitrary JSON-serializable object for a recipient's RSA-OAEP public key
 * using a fresh AES-GCM-256 session key.
 */
export async function hybridEncrypt<T>(
  data: T,
  recipientPublicKey: CryptoKey
): Promise<string> {
  const aesKey = await subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plaintext = textEncoder.encode(JSON.stringify(data));

  const ciphertext = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plaintext);
  const wrappedKey = await subtle.wrapKey('raw', aesKey, recipientPublicKey, {
    name: 'RSA-OAEP',
  });

  const envelope: HybridEnvelope = {
    iv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
    wrappedKey: arrayBufferToBase64(wrappedKey),
    ciphertext: arrayBufferToBase64(ciphertext),
  };

  return JSON.stringify(envelope);
}

/**
 * Decrypts a hybrid RSA-OAEP + AES-GCM envelope using the recipient's private key.
 */
export async function hybridDecrypt<T>(
  envelopeJson: string,
  privateKey: CryptoKey
): Promise<T> {
  const envelope: HybridEnvelope = JSON.parse(envelopeJson);
  const iv = new Uint8Array(base64ToArrayBuffer(envelope.iv));
  const wrappedKey = base64ToArrayBuffer(envelope.wrappedKey);
  const ciphertext = base64ToArrayBuffer(envelope.ciphertext);

  const aesKey = await subtle.unwrapKey(
    'raw',
    wrappedKey,
    privateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const plaintext = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ciphertext);
  return JSON.parse(textDecoder.decode(plaintext)) as T;
}

// --- Task Encryption & Key Wrapping ---

interface EncryptedTaskCiphertext {
  iv: string;
  data: string;
}

export interface EncryptedTaskResult {
  ciphertext: string;
  keyForOwner: string;
  keyForSanta: string | null;
}

/**
 * Encrypts a task payload `{ text, date }` with a fresh random AES-GCM-256 key.
 * Wraps the AES key with the owner's public key and (if known) the Santa's public key.
 */
export async function encryptTask(
  payload: TaskPayload,
  ownerPublicKey: CryptoKey,
  santaPublicKey?: CryptoKey | null
): Promise<EncryptedTaskResult> {
  const aesKey = await subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const encoded = textEncoder.encode(JSON.stringify(payload));
  const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encoded);

  const ciphertextObj: EncryptedTaskCiphertext = {
    iv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
    data: arrayBufferToBase64(encrypted),
  };

  const wrappedOwner = await subtle.wrapKey('raw', aesKey, ownerPublicKey, {
    name: 'RSA-OAEP',
  });

  let keyForSanta: string | null = null;
  if (santaPublicKey) {
    const wrappedSanta = await subtle.wrapKey('raw', aesKey, santaPublicKey, {
      name: 'RSA-OAEP',
    });
    keyForSanta = arrayBufferToBase64(wrappedSanta);
  }

  return {
    ciphertext: JSON.stringify(ciphertextObj),
    keyForOwner: arrayBufferToBase64(wrappedOwner),
    keyForSanta,
  };
}

/**
 * Decrypts a task ciphertext using a wrapped AES key and the user's RSA private key.
 */
export async function decryptTask(
  ciphertextJson: string,
  wrappedKeyBase64: string,
  privateKey: CryptoKey
): Promise<TaskPayload> {
  const parsed: EncryptedTaskCiphertext = JSON.parse(ciphertextJson);
  const iv = new Uint8Array(base64ToArrayBuffer(parsed.iv));
  const data = base64ToArrayBuffer(parsed.data);
  const wrappedKey = base64ToArrayBuffer(wrappedKeyBase64);

  const aesKey = await subtle.unwrapKey(
    'raw',
    wrappedKey,
    privateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const plaintext = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, data);
  return JSON.parse(textDecoder.decode(plaintext)) as TaskPayload;
}

/**
 * Unwraps a task's AES key using the owner's private key and re-wraps it
 * for the Santa's public key (used when attaching a newly discovered Santa).
 */
export async function rewrapTaskKeyForSanta(
  wrappedKeyForOwnerBase64: string,
  ownerPrivateKey: CryptoKey,
  santaPublicKey: CryptoKey
): Promise<string> {
  const wrappedKey = base64ToArrayBuffer(wrappedKeyForOwnerBase64);

  // Extractable must be true here so we can wrap it for the Santa
  const aesKey = await subtle.unwrapKey(
    'raw',
    wrappedKey,
    ownerPrivateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const wrappedForSanta = await subtle.wrapKey('raw', aesKey, santaPublicKey, {
    name: 'RSA-OAEP',
  });

  return arrayBufferToBase64(wrappedForSanta);
}
