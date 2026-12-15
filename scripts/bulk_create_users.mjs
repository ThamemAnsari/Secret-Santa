/**
 * Bulk-creates Secret Santa users from a CSV file (nickname,email),
 * generates a random temporary password for each user, creates their
 * RSA-OAEP 2048 + PBKDF2 encrypted profile with must_change_password = true,
 * and saves the generated credentials to scripts/generated_credentials.csv.
 *
 * Usage:
 *   node scripts/bulk_create_users.mjs scripts/users.example.csv
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env file not found in project root');
  }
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

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(10);
  let part = '';
  for (let i = 0; i < bytes.length; i++) {
    part += chars[bytes[i] % chars.length];
  }
  return `Santa-${part.slice(0, 5)}-${part.slice(5)}!`;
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

function parseCsv(csvPath) {
  const raw = fs.readFileSync(csvPath, 'utf8').trim();
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    const [nickname, email] = lines[i].split(',').map((s) => s.trim());
    if (i === 0 && nickname.toLowerCase() === 'nickname') continue;
    if (!nickname || !email) continue;
    rows.push({ nickname, email });
  }
  return rows;
}

const csvArg = process.argv[2];
if (!csvArg) {
  console.error('Usage: node scripts/bulk_create_users.mjs <path-to-users.csv>');
  process.exit(1);
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  console.error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env');
  process.exit(1);
}

const users = parseCsv(path.resolve(process.cwd(), csvArg));
const results = [];

for (const u of users) {
  const tempPassword = generateTempPassword();
  const { publicKey, encryptedPrivateKey } = await generateUserKeys(tempPassword);

  const authRes = await fetch(`${url}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: u.email, password: tempPassword }),
  });
  const authData = await authRes.json();

  if (!authRes.ok) {
    results.push({
      nickname: u.nickname,
      email: u.email,
      temporary_password: '',
      status: `AUTH_ERROR: ${authData.msg || authData.message || authRes.status}`,
    });
    continue;
  }

  const accessToken = authData.access_token || authData.session?.access_token;
  if (!accessToken) {
    results.push({
      nickname: u.nickname,
      email: u.email,
      temporary_password: tempPassword,
      status: 'NEEDS_EMAIL_CONFIRM (turn off Confirm email in Supabase)',
    });
    continue;
  }

  const rpcRes = await fetch(`${url}/rest/v1/rpc/create_profile`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_nickname: u.nickname,
      p_public_key: publicKey,
      p_encrypted_private_key: encryptedPrivateKey,
      p_must_change_password: true,
    }),
  });

  if (!rpcRes.ok) {
    const errText = await rpcRes.text();
    results.push({
      nickname: u.nickname,
      email: u.email,
      temporary_password: tempPassword,
      status: `PROFILE_ERROR: ${errText}`,
    });
  } else {
    results.push({
      nickname: u.nickname,
      email: u.email,
      temporary_password: tempPassword,
      status: 'CREATED',
    });
  }
}

const outPath = path.resolve(process.cwd(), 'scripts/generated_credentials.csv');
const csvOut = [
  'nickname,email,temporary_password,status',
  ...results.map((r) => `${r.nickname},${r.email},${r.temporary_password},${r.status}`),
].join('\n');
fs.writeFileSync(outPath, csvOut + '\n', 'utf8');

console.table(results);
console.log(`\nSaved credentials to ${outPath}`);
