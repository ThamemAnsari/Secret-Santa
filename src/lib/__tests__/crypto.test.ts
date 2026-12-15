import { describe, expect, it } from 'vitest';
import {
  decryptPrivateKeyWithPassword,
  decryptTask,
  encryptPrivateKeyWithPassword,
  encryptTask,
  exportPublicKey,
  generateMailboxId,
  generateRsaKeyPair,
  hybridDecrypt,
  hybridEncrypt,
  importPublicKey,
  rewrapTaskKeyForSanta,
} from '../crypto';
import type { ClaimPayload, MyPickPayload } from '../../types';

describe('Secret Santa E2EE Crypto', () => {
  it('encrypts private key with PBKDF2 (600k) + AES-GCM and rejects wrong password', async () => {
    const kp = await generateRsaKeyPair();
    const encrypted = await encryptPrivateKeyWithPassword(kp.privateKey, 'correct-horse-battery');

    const parsed = JSON.parse(encrypted);
    expect(parsed.iterations).toBe(600_000);
    expect(parsed.kdf).toBe('PBKDF2');

    const unlocked = await decryptPrivateKeyWithPassword(encrypted, 'correct-horse-battery');
    expect(unlocked.type).toBe('private');

    await expect(
      decryptPrivateKeyWithPassword(encrypted, 'wrong-password')
    ).rejects.toThrow();
  });

  it('prevents a second user from reading another user’s tasks, claims, or picks and stores only ciphertext', async () => {
    const childKeys = await generateRsaKeyPair();
    const santaKeys = await generateRsaKeyPair();
    const attackerKeys = await generateRsaKeyPair();

    const santaPubB64 = await exportPublicKey(santaKeys.publicKey);
    const childPubB64 = await exportPublicKey(childKeys.publicKey);
    expect(santaPubB64.length).toBeGreaterThan(100);
    expect(childPubB64.length).toBeGreaterThan(100);

    // 1. Child creates a task BEFORE being picked by Santa
    const secretWish = 'Cozy wool socks and peppermint tea';
    const secretDate = '12-15';
    const prePickTask = await encryptTask(
      { text: secretWish, date: secretDate },
      childKeys.publicKey
    );

    // Database payload must contain only ciphertext (no plaintext wish or date)
    expect(prePickTask.ciphertext).not.toContain(secretWish);
    expect(prePickTask.ciphertext).not.toContain(secretDate);
    expect(prePickTask.keyForSanta).toBeNull();

    // Attacker cannot decrypt child's task
    await expect(
      decryptTask(prePickTask.ciphertext, prePickTask.keyForOwner, attackerKeys.privateKey)
    ).rejects.toThrow();

    // 2. Santa picks Child
    const mailboxId = generateMailboxId();
    expect(mailboxId.length).toBeGreaterThanOrEqual(40);

    const claimPayload: ClaimPayload = {
      santa_public_key: santaPubB64,
      mailbox_id: mailboxId,
    };
    const encryptedClaim = await hybridEncrypt(claimPayload, childKeys.publicKey);
    expect(encryptedClaim).not.toContain(mailboxId);

    const myPickPayload: MyPickPayload = {
      child_id: 'child-uuid-123',
      child_nickname: 'FrostyFox',
      mailbox_id: mailboxId,
    };
    const encryptedMyBlob = await hybridEncrypt(myPickPayload, santaKeys.publicKey);
    expect(encryptedMyBlob).not.toContain('FrostyFox');
    expect(encryptedMyBlob).not.toContain(mailboxId);

    // Attacker cannot decrypt claim or Santa's pick blob
    await expect(
      hybridDecrypt<ClaimPayload>(encryptedClaim, attackerKeys.privateKey)
    ).rejects.toThrow();
    await expect(
      hybridDecrypt<MyPickPayload>(encryptedMyBlob, attackerKeys.privateKey)
    ).rejects.toThrow();

    // 3. Child logs in, decrypts claim, and re-wraps existing task for Santa
    const decryptedClaim = await hybridDecrypt<ClaimPayload>(
      encryptedClaim,
      childKeys.privateKey
    );
    expect(decryptedClaim.mailbox_id).toBe(mailboxId);

    const importedSantaPub = await importPublicKey(decryptedClaim.santa_public_key);
    const keyForSanta = await rewrapTaskKeyForSanta(
      prePickTask.keyForOwner,
      childKeys.privateKey,
      importedSantaPub
    );

    // 4. Santa decrypts child's task using key_for_santa
    const santaDecrypted = await decryptTask(
      prePickTask.ciphertext,
      keyForSanta,
      santaKeys.privateKey
    );
    expect(santaDecrypted).toEqual({ text: secretWish, date: secretDate });

    // Attacker still cannot decrypt using keyForSanta
    await expect(
      decryptTask(prePickTask.ciphertext, keyForSanta, attackerKeys.privateKey)
    ).rejects.toThrow();
  });
});
