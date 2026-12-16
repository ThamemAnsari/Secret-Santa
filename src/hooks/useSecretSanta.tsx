import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  decryptPrivateKeyWithPassword,
  decryptTask,
  encryptPrivateKeyWithPassword,
  encryptTask,
  exportPrivateKey,
  exportPublicKey,
  generateMailboxId,
  generateRsaKeyPair,
  hybridDecrypt,
  hybridEncrypt,
  importPrivateKey,
  importPublicKey,
  rewrapTaskKeyForSanta,
} from '../lib/crypto';
import type {
  AvailableChild,
  ClaimPayload,
  DecryptedTask,
  EncryptedTaskRow,
  MailboxTaskRow,
  MyPickPayload,
  Profile,
  TaskPayload,
} from '../types';

export interface RecoveryFileData {
  app: 'Secret Santa';
  version: 1;
  nickname: string;
  publicKey: string;
  encryptedPrivateKey: string;
  exportedAt: string;
}

interface SecretSantaContextValue {
  session: Session | null;
  authLoading: boolean;
  profile: Profile | null;
  isUnlocked: boolean;
  mailboxId: string | null;
  hasSanta: boolean;
  myPick: MyPickPayload | null;
  signUp: (params: {
    nickname: string;
    email: string;
    password: string;
  }) => Promise<{ recoveryFile: RecoveryFileData; needsEmailConfirm: boolean }>;
  signIn: (params: { email: string; password: string }) => Promise<void>;
  unlockWithPassword: (password: string) => Promise<void>;
  changePasswordFirstTime: (newPassword: string) => Promise<{ recoveryFile: RecoveryFileData }>;
  signOut: () => Promise<void>;
  fetchAvailableChildren: () => Promise<AvailableChild[]>;
  pickChild: (child: AvailableChild) => Promise<void>;
  fetchMyTasks: () => Promise<DecryptedTask[]>;
  addTask: (payload: TaskPayload) => Promise<void>;
  addTaskForChild: (payload: TaskPayload) => Promise<void>;
  updateTask: (taskId: string, payload: TaskPayload) => Promise<void>;
  updateTaskForChild: (taskId: string, payload: TaskPayload) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  markTaskRead: (taskId: string) => Promise<void>;
  fetchChildTasks: () => Promise<{ childNickname: string; tasks: DecryptedTask[] } | null>;
  downloadRecoveryFile: (data?: RecoveryFileData) => void;
}

const UNLOCKED_PK_KEY = 'secret_santa_unlocked_pk_v1';

const SecretSantaContext = createContext<SecretSantaContextValue | null>(null);

export function SecretSantaProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [mailboxId, setMailboxId] = useState<string | null>(null);
  const [myPick, setMyPick] = useState<MyPickPayload | null>(null);

  // Decrypted keys live ONLY in React refs (memory), never in localStorage/sessionStorage.
  const privateKeyRef = useRef<CryptoKey | null>(null);
  const publicKeyRef = useRef<CryptoKey | null>(null);
  const santaPublicKeyRef = useRef<CryptoKey | null>(null);

  const clearMemoryKeys = useCallback(() => {
    privateKeyRef.current = null;
    publicKeyRef.current = null;
    santaPublicKeyRef.current = null;
    try {
      localStorage.removeItem(UNLOCKED_PK_KEY);
    } catch {
      // ignore storage errors
    }
    setIsUnlocked(false);
    setMailboxId(null);
    setMyPick(null);
    setProfile(null);
  }, []);

  const persistUnlockedKey = useCallback(async (privKey: CryptoKey) => {
    try {
      const b64 = await exportPrivateKey(privKey);
      localStorage.setItem(UNLOCKED_PK_KEY, b64);
    } catch {
      // ignore storage errors
    }
  }, []);

  const syncClaimAndPick = useCallback(async (privKey: CryptoKey) => {
    // 1. Check if a Santa has claimed us
    const { data: claimData, error: claimError } = await supabase.rpc('my_claim');
    if (claimError) throw new Error(claimError.message);

    if (claimData) {
      const claim = await hybridDecrypt<ClaimPayload>(claimData as string, privKey);
      const santaKey = await importPublicKey(claim.santa_public_key);
      santaPublicKeyRef.current = santaKey;
      setMailboxId(claim.mailbox_id);

      // Attach Santa mailbox & re-wrapped key to any tasks missing them
      const { data: myTaskRows, error: tasksError } = await supabase.rpc('my_tasks');
      if (tasksError) throw new Error(tasksError.message);

      const rows = (myTaskRows || []) as EncryptedTaskRow[];
      const unattached = rows.filter((t) => !t.mailbox_id || !t.key_for_santa);
      for (const task of unattached) {
        const keyForSanta = await rewrapTaskKeyForSanta(
          task.key_for_owner,
          privKey,
          santaKey
        );
        const { error: attachErr } = await supabase.rpc('attach_santa', {
          p_task_id: task.id,
          p_mailbox_id: claim.mailbox_id,
          p_key_for_santa: keyForSanta,
        });
        if (attachErr) throw new Error(attachErr.message);
      }
    } else {
      santaPublicKeyRef.current = null;
      setMailboxId(null);
    }

    // 2. Check if we have picked a child
    const { data: pickBlob, error: pickError } = await supabase.rpc('my_pick');
    if (pickError) throw new Error(pickError.message);

    if (pickBlob) {
      const decryptedPick = await hybridDecrypt<MyPickPayload>(pickBlob as string, privKey);
      setMyPick(decryptedPick);
    } else {
      setMyPick(null);
    }
  }, []);

  const loadProfile = useCallback(async (): Promise<Profile | null> => {
    const { data, error } = await supabase.rpc('my_profile');
    if (error) throw new Error(error.message);
    const rows = (data || []) as Profile[];
    const prof = rows[0] || null;
    setProfile(prof);
    return prof;
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session) {
        try {
          const prof = await loadProfile();
          const savedPk = localStorage.getItem(UNLOCKED_PK_KEY);
          if (prof && savedPk) {
            const privKey = await importPrivateKey(savedPk, true);
            const pubKey = await importPublicKey(prof.public_key);
            if (!mounted) return;
            privateKeyRef.current = privKey;
            publicKeyRef.current = pubKey;
            setIsUnlocked(true);
            await syncClaimAndPick(privKey);
          }
        } catch {
          // Profile may not exist yet or saved key invalid
        }
      }
      if (mounted) setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        clearMemoryKeys();
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [clearMemoryKeys, loadProfile, syncClaimAndPick]);

  const signUp = useCallback(
    async ({
      nickname,
      email,
      password,
    }: {
      nickname: string;
      email: string;
      password: string;
    }) => {
      const trimmedNickname = nickname.trim();
      if (!trimmedNickname) {
        throw new Error('Please enter a nickname.');
      }

      const keyPair = await generateRsaKeyPair();
      const publicKeyB64 = await exportPublicKey(keyPair.publicKey);
      const encryptedPrivateKey = await encryptPrivateKeyWithPassword(
        keyPair.privateKey,
        password
      );

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) throw new Error(error.message);

      const recoveryFile: RecoveryFileData = {
        app: 'Secret Santa',
        version: 1,
        nickname: trimmedNickname,
        publicKey: publicKeyB64,
        encryptedPrivateKey,
        exportedAt: new Date().toISOString(),
      };

      if (!data.session) {
        return { recoveryFile, needsEmailConfirm: true };
      }

      const { error: profileErr } = await supabase.rpc('create_profile', {
        p_nickname: trimmedNickname,
        p_public_key: publicKeyB64,
        p_encrypted_private_key: encryptedPrivateKey,
      });

      if (profileErr) throw new Error(profileErr.message);

      const prof = await loadProfile();
      const privKey = await decryptPrivateKeyWithPassword(
        encryptedPrivateKey,
        password,
        true
      );
      privateKeyRef.current = privKey;
      publicKeyRef.current = keyPair.publicKey;
      await persistUnlockedKey(privKey);
      setIsUnlocked(true);
      if (prof) {
        await syncClaimAndPick(privKey);
      }

      return { recoveryFile, needsEmailConfirm: false };
    },
    [loadProfile, persistUnlockedKey, syncClaimAndPick]
  );

  const unlockWithPassword = useCallback(
    async (password: string) => {
      let prof = profile;
      if (!prof) {
        prof = await loadProfile();
      }
      if (!prof) {
        throw new Error('Profile not found. Please sign out and sign up again.');
      }

      let privKey: CryptoKey;
      try {
        privKey = await decryptPrivateKeyWithPassword(
          prof.encrypted_private_key,
          password,
          true
        );
      } catch {
        throw new Error('Incorrect password. Could not decrypt your private key.');
      }

      const pubKey = await importPublicKey(prof.public_key);
      privateKeyRef.current = privKey;
      publicKeyRef.current = pubKey;
      await persistUnlockedKey(privKey);
      setIsUnlocked(true);
      await syncClaimAndPick(privKey);
    },
    [loadProfile, persistUnlockedKey, profile, syncClaimAndPick]
  );

  const signIn = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw new Error(error.message);

      const prof = await loadProfile();
      if (!prof) {
        throw new Error('Profile not found for this account.');
      }

      const privKey = await decryptPrivateKeyWithPassword(
        prof.encrypted_private_key,
        password,
        true
      );
      const pubKey = await importPublicKey(prof.public_key);
      privateKeyRef.current = privKey;
      publicKeyRef.current = pubKey;
      await persistUnlockedKey(privKey);
      setIsUnlocked(true);
      await syncClaimAndPick(privKey);
    },
    [loadProfile, persistUnlockedKey, syncClaimAndPick]
  );

  const changePasswordFirstTime = useCallback(
    async (newPassword: string) => {
      const privKey = privateKeyRef.current;
      if (!privKey || !profile) {
        throw new Error('Session locked. Please log in again.');
      }

      const newEncryptedPrivateKey = await encryptPrivateKeyWithPassword(
        privKey,
        newPassword
      );

      const { error: authErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (authErr) throw new Error(authErr.message);

      const { error: rpcErr } = await supabase.rpc('complete_password_change', {
        p_encrypted_private_key: newEncryptedPrivateKey,
      });
      if (rpcErr) throw new Error(rpcErr.message);

      const reimported = await decryptPrivateKeyWithPassword(
        newEncryptedPrivateKey,
        newPassword,
        true
      );
      privateKeyRef.current = reimported;
      await persistUnlockedKey(reimported);
      await loadProfile();

      const recoveryFile: RecoveryFileData = {
        app: 'Secret Santa',
        version: 1,
        nickname: profile.nickname,
        publicKey: profile.public_key,
        encryptedPrivateKey: newEncryptedPrivateKey,
        exportedAt: new Date().toISOString(),
      };

      return { recoveryFile };
    },
    [loadProfile, persistUnlockedKey, profile]
  );

  const signOut = useCallback(async () => {
    clearMemoryKeys();
    await supabase.auth.signOut();
  }, [clearMemoryKeys]);

  const fetchAvailableChildren = useCallback(async (): Promise<AvailableChild[]> => {
    const { data, error } = await supabase.rpc('available_children');
    if (error) throw new Error(error.message);
    return (data || []) as AvailableChild[];
  }, []);

  const pickChild = useCallback(
    async (child: AvailableChild) => {
      const myPubKey = publicKeyRef.current;
      const myPrivKey = privateKeyRef.current;
      if (!myPubKey || !myPrivKey || !profile) {
        throw new Error('Keys are locked. Please unlock your session first.');
      }

      const newMailboxId = generateMailboxId();
      const childPubKey = await importPublicKey(child.public_key);

      const claimPayload: ClaimPayload = {
        santa_public_key: profile.public_key,
        mailbox_id: newMailboxId,
      };
      const encryptedClaim = await hybridEncrypt(claimPayload, childPubKey);

      const myBlobPayload: MyPickPayload = {
        child_id: child.id,
        child_nickname: child.nickname,
        mailbox_id: newMailboxId,
        child_public_key: child.public_key,
      };
      const encryptedMyBlob = await hybridEncrypt(myBlobPayload, myPubKey);

      const { error } = await supabase.rpc('pick_child', {
        p_child_id: child.id,
        p_claim: encryptedClaim,
        p_my_blob: encryptedMyBlob,
      });

      if (error) throw new Error(error.message);
      setMyPick(myBlobPayload);
    },
    [profile]
  );

  const fetchMyTasks = useCallback(async (): Promise<DecryptedTask[]> => {
    const privKey = privateKeyRef.current;
    if (!privKey) throw new Error('Session locked');

    // If Santa wasn't linked yet, check if a claim has arrived
    if (!santaPublicKeyRef.current) {
      await syncClaimAndPick(privKey);
    }

    const { data, error } = await supabase.rpc('my_tasks');
    if (error) throw new Error(error.message);

    const rows = (data || []) as EncryptedTaskRow[];
    const decrypted: DecryptedTask[] = [];
    for (const row of rows) {
      const payload = await decryptTask(row.ciphertext, row.key_for_owner, privKey);
      decrypted.push({
        id: row.id,
        text: payload.text,
        date: payload.date,
        completed: Boolean(payload.completed),
        swapCount: payload.swapCount ?? 0,
        swapRequested: Boolean(payload.swapRequested),
        swapReason: payload.swapReason,
        roast: payload.roast,
        createdByRole: row.created_by_role === 'santa' ? 'santa' : 'child',
        readAt: row.read_at ?? null,
        mailbox_id: row.mailbox_id,
        hasSantaKey: Boolean(row.key_for_santa),
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    }
    return decrypted;
  }, [syncClaimAndPick]);

  const addTask = useCallback(
    async (payload: TaskPayload) => {
      const myPubKey = publicKeyRef.current;
      if (!myPubKey) throw new Error('Session locked');

      const encrypted = await encryptTask(
        { ...payload, completed: Boolean(payload.completed) },
        myPubKey,
        santaPublicKeyRef.current
      );

      const { error } = await supabase.rpc('add_task', {
        p_ciphertext: encrypted.ciphertext,
        p_key_for_owner: encrypted.keyForOwner,
        p_mailbox_id: mailboxId,
        p_key_for_santa: encrypted.keyForSanta,
      });
      if (error) throw new Error(error.message);
    },
    [mailboxId]
  );

  const addTaskForChild = useCallback(
    async (payload: TaskPayload) => {
      const myPubKey = publicKeyRef.current;
      if (!myPubKey || !myPick) {
        throw new Error('Pick a child first before adding tasks for them.');
      }

      let childPubB64 = myPick.child_public_key;
      if (!childPubB64) {
        const { data, error } = await supabase.rpc('get_public_key', {
          p_user_id: myPick.child_id,
        });
        if (error || !data) {
          throw new Error(error?.message || "Could not fetch your child's public key.");
        }
        childPubB64 = data as string;
      }

      const childPubKey = await importPublicKey(childPubB64);

      // Encrypt for child as owner (key_for_owner) and for Santa (key_for_santa)
      const encrypted = await encryptTask(
        { ...payload, completed: false },
        childPubKey,
        myPubKey
      );

      if (!encrypted.keyForSanta) {
        throw new Error('Failed to wrap task key for Santa.');
      }

      const { error } = await supabase.rpc('add_task_for_child', {
        p_child_id: myPick.child_id,
        p_mailbox_id: myPick.mailbox_id,
        p_ciphertext: encrypted.ciphertext,
        p_key_for_owner: encrypted.keyForOwner,
        p_key_for_santa: encrypted.keyForSanta,
      });
      if (error) throw new Error(error.message);
    },
    [myPick]
  );

  const updateTask = useCallback(async (taskId: string, payload: TaskPayload) => {
    const myPubKey = publicKeyRef.current;
    if (!myPubKey) throw new Error('Session locked');

    const encrypted = await encryptTask(
      {
        ...payload,
        completed: Boolean(payload.completed),
        swapCount: payload.swapCount ?? 0,
        swapRequested: Boolean(payload.swapRequested),
      },
      myPubKey,
      santaPublicKeyRef.current
    );

    const { error } = await supabase.rpc('update_task', {
      p_task_id: taskId,
      p_ciphertext: encrypted.ciphertext,
      p_key_for_owner: encrypted.keyForOwner,
      p_key_for_santa: encrypted.keyForSanta,
    });
    if (error) throw new Error(error.message);
  }, []);

  const updateTaskForChild = useCallback(
    async (taskId: string, payload: TaskPayload) => {
      const myPubKey = publicKeyRef.current;
      if (!myPubKey || !myPick) {
        throw new Error('Pick a child first before updating tasks for them.');
      }

      let childPubB64 = myPick.child_public_key;
      if (!childPubB64) {
        const { data, error } = await supabase.rpc('get_public_key', {
          p_user_id: myPick.child_id,
        });
        if (error || !data) {
          throw new Error(error?.message || "Could not fetch your child's public key.");
        }
        childPubB64 = data as string;
      }

      const childPubKey = await importPublicKey(childPubB64);
      const encrypted = await encryptTask(
        {
          ...payload,
          completed: Boolean(payload.completed),
          swapCount: payload.swapCount ?? 0,
          swapRequested: Boolean(payload.swapRequested),
        },
        childPubKey,
        myPubKey
      );

      if (!encrypted.keyForSanta) {
        throw new Error('Failed to wrap task key for Santa.');
      }

      const { error } = await supabase.rpc('update_task_for_child', {
        p_task_id: taskId,
        p_child_id: myPick.child_id,
        p_ciphertext: encrypted.ciphertext,
        p_key_for_owner: encrypted.keyForOwner,
        p_key_for_santa: encrypted.keyForSanta,
      });
      if (error) throw new Error(error.message);
    },
    [myPick]
  );

  const deleteTask = useCallback(async (taskId: string) => {
    const { error } = await supabase.rpc('delete_task', { p_task_id: taskId });
    if (error) throw new Error(error.message);
  }, []);

  const markTaskRead = useCallback(async (taskId: string) => {
    const { error } = await supabase.rpc('mark_task_read', { p_task_id: taskId });
    if (error) throw new Error(error.message);
  }, []);

  const fetchChildTasks = useCallback(async () => {
    const privKey = privateKeyRef.current;
    if (!privKey) throw new Error('Session locked');

    if (!myPick) return null;

    const { data, error } = await supabase.rpc('tasks_by_mailbox', {
      p_mailbox_id: myPick.mailbox_id,
    });
    if (error) throw new Error(error.message);

    const rows = (data || []) as MailboxTaskRow[];
    const decrypted: DecryptedTask[] = [];
    for (const row of rows) {
      const payload = await decryptTask(row.ciphertext, row.key_for_santa, privKey);
      decrypted.push({
        id: row.id,
        text: payload.text,
        date: payload.date,
        completed: Boolean(payload.completed),
        swapCount: payload.swapCount ?? 0,
        swapRequested: Boolean(payload.swapRequested),
        swapReason: payload.swapReason,
        roast: payload.roast,
        createdByRole: row.created_by_role === 'santa' ? 'santa' : 'child',
        readAt: row.read_at ?? null,
        mailbox_id: myPick.mailbox_id,
        hasSantaKey: true,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    }

    return {
      childNickname: myPick.child_nickname,
      tasks: decrypted,
    };
  }, [myPick]);

  const downloadRecoveryFile = useCallback(
    (data?: RecoveryFileData) => {
      const fileData: RecoveryFileData | null =
        data ||
        (profile
          ? {
              app: 'Secret Santa',
              version: 1,
              nickname: profile.nickname,
              publicKey: profile.public_key,
              encryptedPrivateKey: profile.encrypted_private_key,
              exportedAt: new Date().toISOString(),
            }
          : null);

      if (!fileData) return;

      const blob = new Blob([JSON.stringify(fileData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secret-santa-recovery-${fileData.nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    [profile]
  );

  return (
    <SecretSantaContext.Provider
      value={{
        session,
        authLoading,
        profile,
        isUnlocked,
        mailboxId,
        hasSanta: Boolean(mailboxId),
        myPick,
        signUp,
        signIn,
        unlockWithPassword,
        changePasswordFirstTime,
        signOut,
        fetchAvailableChildren,
        pickChild,
        fetchMyTasks,
        addTask,
        addTaskForChild,
        updateTask,
        updateTaskForChild,
        deleteTask,
        markTaskRead,
        fetchChildTasks,
        downloadRecoveryFile,
      }}
    >
      {children}
    </SecretSantaContext.Provider>
  );
}

export function useSecretSanta() {
  const ctx = useContext(SecretSantaContext);
  if (!ctx) {
    throw new Error('useSecretSanta must be used within SecretSantaProvider');
  }
  return ctx;
}
