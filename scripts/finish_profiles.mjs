/**
 * Finishes creating encrypted profiles in public.profiles for users whose
 * Auth accounts and temporary passwords are already in scripts/generated_credentials.csv.
 *
 * Run this AFTER executing supabase/migrations/003_force_password_change.sql in Supabase:
 *   node scripts/finish_profiles.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

function ab2b64(buf) {
  return Buffer.from(buf).toString('base64');
}

async function generateUserKeys(password) {
  const kp = await subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']
  );
  const spki = await subtle.exportKey('spki', kp.publicKey);
  const pkcs8 = await subtle.exportKey('pkcs8', kp.privateKey);

  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await subtle.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ciphertext = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, pkcs8);

  return {
    publicKey: ab2b64(spki),
    encryptedPrivateKey: JSON.stringify({
      v: 1,
      kdf: 'PBKDF2',
      iterations: 600000,
      hash: 'SHA-256',
      salt: ab2b64(salt),
      iv: ab2b64(iv),
      ciphertext: ab2b64(ciphertext),
    }),
  };
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;

const csvPath = path.resolve(process.cwd(), 'scripts/generated_credentials.csv');
const lines = fs.readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);

const results = [];
for (let i = 1; i < lines.length; i++) {
  const parts = lines[i].split(',');
  const nickname = parts[0]?.trim();
  const email = parts[1]?.trim();
  const tempPassword = parts[2]?.trim();
  if (!nickname || !email || !tempPassword) continue;

  const authRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: tempPassword }),
  });
  const authData = await authRes.json();

  if (!authRes.ok || !authData.access_token) {
    results.push({ nickname, email, status: `LOGIN_ERR: ${authData.msg || authRes.status}` });
    continue;
  }

  const { publicKey, encryptedPrivateKey } = await generateUserKeys(tempPassword);
  const rpcRes = await fetch(`${url}/rest/v1/rpc/create_profile`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${authData.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_nickname: nickname,
      p_public_key: publicKey,
      p_encrypted_private_key: encryptedPrivateKey,
      p_must_change_password: true,
    }),
  });

  if (!rpcRes.ok) {
    const errText = await rpcRes.text();
    results.push({ nickname, email, status: `PROFILE_ERR: ${errText}` });
  } else {
    results.push({ nickname, email, status: 'OK' });
  }
}

console.table(results);
