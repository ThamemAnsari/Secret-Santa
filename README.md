# Secret Santa (End-to-End Encrypted)

A mobile-first Secret Santa wish list & gift exchange built with **React + Vite + TypeScript + Tailwind CSS** and **Supabase (Auth + Postgres)** as the only backend.

All wishes, dates, and Santa–child pairings are end-to-end encrypted in the browser using the **Web Crypto API** (`RSA-OAEP 2048` + `AES-GCM 256` + `PBKDF2 600,000 iterations`). Supabase never sees plaintext wishes, dates, or who picked whom.

## Project Structure

```text
├── public/
│   ├── icons/                # PWA SVG icons
│   └── manifest.webmanifest  # PWA manifest
├── src/
│   ├── components/           # Layout, DaySelector, TaskCard, ConfirmDialog, Snowfall, Toasts
│   ├── hooks/                # useSecretSanta (auth + in-memory keys + RPCs), useToast
│   ├── lib/
│   │   ├── __tests__/        # Web Crypto E2EE & cross-user isolation tests
│   │   ├── crypto.ts         # All Web Crypto API operations
│   │   ├── dates.ts          # Dec 1–25 helpers
│   │   └── supabase.ts       # Supabase client (anon key only)
│   ├── pages/                # AuthPage, PickChildPage, MyWishesPage, ChildsWishesPage
│   ├── types/                # TypeScript interfaces
│   ├── App.tsx
│   └── main.tsx
└── supabase/
    └── migrations/
        └── 001_init.sql      # Tables, RLS, and SECURITY DEFINER RPC functions
```

## Setup Steps

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In **Authentication → Providers → Email**, you can disable **Confirm email** if you want instant signup without email verification during testing.
3. Open **SQL Editor**, paste the contents of [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql), and run it.

### 2. Configure Environment Variables
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API** in Supabase.
   - **Never** use the `service_role` key in the frontend.

### 3. Install & Run Locally
```bash
npm install
npm run dev
```

### 4. Run Tests & Production Build
```bash
npm test
npm run build
```

## Security Verification Checklist
- `npm test` verifies that:
  - Private keys are encrypted with PBKDF2 (600,000 iterations) + AES-GCM and cannot be unlocked with a wrong password.
  - Database payloads (`ciphertext`, `claim`, `my_blob`) contain no plaintext wishes, dates, or nicknames.
  - A second user's private key cannot decrypt another user's tasks, claims, or Santa pick blobs.
- In Supabase Postgres:
  - RLS is enabled on `profiles`, `claims`, `santa_picks`, and `tasks` with all direct table privileges revoked; all reads/writes go through `SECURITY DEFINER` RPCs gated by `auth.uid()`.
  - `claims` has no `santa_id` column and `santa_picks` has no `child_id` column, so even raw table inspection cannot reveal Santa–child pairings.

## Deploy (Vercel or Netlify)

### Vercel
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [vercel.com](https://vercel.com).
3. Framework preset: **Vite** (`npm run build`, output directory `dist`).
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**, then deploy.

### Netlify
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the site in [netlify.com](https://app.netlify.com).
3. Build command: `npm run build`, Publish directory: `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site configuration → Environment variables**, then deploy.
