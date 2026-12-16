export interface Profile {
  id: string;
  nickname: string;
  public_key: string;
  encrypted_private_key: string;
  must_change_password?: boolean;
}

export interface AvailableChild {
  id: string;
  nickname: string;
  public_key: string;
}

export interface TaskPayload {
  text: string;
  /** Format: "12-01" through "12-25" */
  date: string;
  completed?: boolean;
  swapCount?: number;
  swapRequested?: boolean;
  swapReason?: string;
  roast?: string;
}

export interface EncryptedTaskRow {
  id: string;
  mailbox_id: string | null;
  ciphertext: string;
  key_for_owner: string;
  key_for_santa: string | null;
  created_by_role?: 'child' | 'santa';
  read_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MailboxTaskRow {
  id: string;
  ciphertext: string;
  key_for_santa: string;
  created_by_role?: 'child' | 'santa';
  read_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DecryptedTask {
  id: string;
  text: string;
  date: string;
  completed: boolean;
  swapCount: number;
  swapRequested: boolean;
  swapReason?: string;
  roast?: string;
  createdByRole: 'child' | 'santa';
  readAt: string | null;
  mailbox_id: string | null;
  hasSantaKey: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClaimPayload {
  santa_public_key: string;
  mailbox_id: string;
}

export interface MyPickPayload {
  child_id: string;
  child_nickname: string;
  mailbox_id: string;
  child_public_key?: string;
}

export type TabId = 'child' | 'tasks';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
