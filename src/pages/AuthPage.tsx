import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Pencil,
  Sparkles,
  User,
} from 'lucide-react';
import { ChristmasToggleTree } from '../components/ChristmasToggleTree';
import {
  FESTIVE_BULB,
  FESTIVE_BULB_LIT,
  FESTIVE_STAR,
  TOGGLE_BACKDROP,
  TOGGLE_BACKDROP_LIT,
  TREE_ORNAMENTS,
} from '../lib/festiveAssets';
import {
  useSecretSanta,
  type RecoveryFileData,
} from '../hooks/useSecretSanta';

interface AuthPageProps {
  mode: 'auth' | 'unlock' | 'change-password';
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const inputBase =
  'w-full h-12 rounded-xl border border-stone-200 bg-stone-50 pl-11 pr-4 text-base text-stone-900 ' +
  'placeholder:text-stone-400 transition focus:outline-none focus:bg-white focus:border-[#D4A017] focus:ring-4 focus:ring-[#E8B923]/25';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH_LABEL = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
const STRENGTH_COLOR = ['bg-stone-300', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-600'];

/* ------------------------------ pieces ------------------------------ */

function LogoBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-[#C62828] to-[#8E1414] text-amber-200 ring-2 ring-[#E8B923] shadow-md ${className}`}
    >
      <Gift className="w-1/2 h-1/2" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Golden pine branches + warm bokeh lights framing the whole page.  */
/*  One corner is drawn once and mirrored into the four corners.      */
/*  Set SHOW_GOLDEN_LEAVES to false to hide them.                     */
/* ------------------------------------------------------------------ */
const SHOW_GOLDEN_LEAVES = true;

type Pt = { x: number; y: number };
type Needle = { x1: number; y1: number; x2: number; y2: number; gold: boolean };
type Bokeh = { cx: number; cy: number; r: number; o: number };

const rnd = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return v - Math.floor(v);
};
const quad = (a: Pt, b: Pt, c: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * b.x + t * t * c.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * b.y + t * t * c.y,
});
const quadTan = (a: Pt, b: Pt, c: Pt, t: number): Pt => ({
  x: 2 * (1 - t) * (b.x - a.x) + 2 * t * (c.x - b.x),
  y: 2 * (1 - t) * (b.y - a.y) + 2 * t * (c.y - b.y),
});

const CORNER_BRANCHES: { a: Pt; b: Pt; c: Pt; n: number }[] = [
  { a: { x: -30, y: 60 }, b: { x: 110, y: 5 }, c: { x: 240, y: 50 }, n: 36 },
  { a: { x: -30, y: 175 }, b: { x: 60, y: 140 }, c: { x: 160, y: 190 }, n: 24 },
  { a: { x: 45, y: -30 }, b: { x: 30, y: 90 }, c: { x: 95, y: 170 }, n: 20 },
  { a: { x: -30, y: 290 }, b: { x: 30, y: 260 }, c: { x: 90, y: 290 }, n: 12 },
];

function buildCorner() {
  const needles: Needle[] = [];
  let seed = 1;
  CORNER_BRANCHES.forEach(({ a, b, c, n }) => {
    for (let i = 1; i <= n; i += 1) {
      const t = i / n;
      const p = quad(a, b, c, t);
      const d = quadTan(a, b, c, t);
      const base = Math.atan2(d.y, d.x);
      [-1, 1].forEach((side) => {
        seed += 1;
        const len = (40 - 26 * t) * (0.7 + 0.6 * rnd(seed));
        const ang = base + side * (0.8 + 0.5 * rnd(seed + 500));
        needles.push({
          x1: p.x,
          y1: p.y,
          x2: p.x + Math.cos(ang) * len,
          y2: p.y + Math.sin(ang) * len,
          gold: rnd(seed + 900) > 0.55,
        });
      });
    }
  });
  const bokeh: Bokeh[] = [];
  for (let i = 0; i < 24; i += 1) {
    bokeh.push({
      cx: rnd(i + 1) * 240,
      cy: rnd(i + 70) * 240,
      r: 3 + rnd(i + 140) * 15,
      o: 0.25 + rnd(i + 210) * 0.65,
    });
  }
  return { needles, bokeh };
}
const CORNER = buildCorner();

function GoldenCorner({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-bokeh`}>
          <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f5b942" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#f5b942" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${id}-soft`}>
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
      </defs>

      {CORNER_BRANCHES.map(({ a, b, c }, i) => (
        <path
          key={i}
          d={`M ${a.x} ${a.y} Q ${b.x} ${b.y} ${c.x} ${c.y}`}
          fill="none"
          stroke="#5a4514"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      <g stroke="#2f2a10" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
        {CORNER.needles.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} />
        ))}
      </g>
      <g filter={`url(#${id}-glow)`} stroke="#f2c14e" strokeWidth="1.5" strokeLinecap="round">
        {CORNER.needles
          .filter((n) => n.gold)
          .map((n, i) => (
            <g key={i}>
              <line x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} opacity="0.85" />
              <circle cx={n.x2} cy={n.y2} r="1.6" fill="#fff1c9" stroke="none" />
            </g>
          ))}
      </g>

      <g filter={`url(#${id}-soft)`}>
        {CORNER.bokeh.map((k, i) => (
          <circle key={i} cx={k.cx} cy={k.cy} r={k.r} fill={`url(#${id}-bokeh)`} opacity={k.o} />
        ))}
      </g>
    </svg>
  );
}

/** Four mirrored corners that sit behind the page content. */
function GoldenFrame() {
  const size = 'absolute w-[230px] h-[230px] sm:w-[340px] sm:h-[340px] lg:w-[440px] lg:h-[440px]';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`${size} top-0 left-0`}>
        <GoldenCorner id="sg-tl" />
      </div>
      <div className={`${size} top-0 right-0`} style={{ transform: 'scaleX(-1)' }}>
        <GoldenCorner id="sg-tr" />
      </div>
      <div className={`${size} bottom-0 left-0`} style={{ transform: 'scaleY(-1)' }}>
        <GoldenCorner id="sg-bl" />
      </div>
      <div className={`${size} bottom-0 right-0`} style={{ transform: 'scale(-1, -1)' }}>
        <GoldenCorner id="sg-br" />
      </div>
    </div>
  );
}

/* -------------------------------- page ------------------------------- */

export function AuthPage({ mode, onToast }: AuthPageProps) {
  const { signUp, signIn, unlockWithPassword, changePasswordFirstTime, signOut, downloadRecoveryFile, profile } =
    useSecretSanta();

  const [step, setStep] = useState<'email' | 'password'>('email');
  const [isSignUp, setIsSignUp] = useState(false);
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryData, setRecoveryData] = useState<RecoveryFileData | null>(null);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardW, setCardW] = useState(0);
  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    const update = () => setCardW(node.offsetWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  const split = cardW >= 720;

  const score = useMemo(() => passwordScore(password), [password]);
  const emailValid = EMAIL_RE.test(email.trim());
  const onEmailStep = mode === 'auth' && step === 'email';

  const canSubmit = onEmailStep
    ? emailValid
    : mode === 'change-password'
      ? password.length >= 8 && confirmPassword.length >= 8
      : password.length >= 1 && (!isSignUp || nickname.trim().length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (onEmailStep) {
      if (emailValid) setStep('password');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'change-password') {
        if (password.length < 8) {
          throw new Error('New password must be at least 8 characters long.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const res = await changePasswordFirstTime(password);
        setRecoveryData(res.recoveryFile);
        onToast('Password updated! Download your recovery file.', 'success');
      } else if (mode === 'unlock') {
        await unlockWithPassword(password);
        onToast('Encryption key unlocked!', 'success');
      } else if (isSignUp) {
        if (password.length < 8) throw new Error('Password must be at least 8 characters long.');
        const res = await signUp({ nickname, email: email.trim(), password });
        setRecoveryData(res.recoveryFile);
        setNeedsEmailConfirm(res.needsEmailConfirm);
        onToast('Account created! Download your recovery file.', 'success');
      } else {
        await signIn({ email: email.trim(), password });
        onToast('Welcome back!', 'success');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const primaryBtn =
    'group w-full min-h-[52px] rounded-xl font-bold flex items-center justify-center gap-2 transition active:scale-[.98] ' +
    'focus:outline-none focus:ring-4 focus:ring-[#E8B923]/40 ';
  const primaryOn = 'bg-gradient-to-b from-[#F7D76B] to-[#E3A92B] hover:from-[#F3CC52] hover:to-[#D4971B] text-stone-900 shadow-lg shadow-amber-600/30';
  const primaryOff = 'bg-[#F9E8A0] text-stone-500 cursor-not-allowed';

  /* ---------- right-hand content ---------- */
  let content: React.ReactNode;

  if (recoveryData) {
    content = (
      <div className="space-y-5">
        <div className="w-12 h-12 rounded-xl bg-[#166534] text-white flex items-center justify-center shadow-md">
          <Sparkles className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Save your recovery file</h1>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            Your encrypted private key was created in your browser. If you forget your password,
            your tasks cannot be recovered.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            downloadRecoveryFile(recoveryData);
            onToast('Recovery file downloaded.', 'success');
          }}
          className={`${primaryBtn} bg-[#D97706] hover:bg-amber-700 text-white shadow-lg shadow-amber-700/25`}
        >
          <Download className="w-5 h-5" />
          Download Recovery File (.json)
        </button>

        {needsEmailConfirm && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-900 flex gap-2.5">
            <Mail className="w-4 h-4 mt-0.5 shrink-0" />
            Check your email to confirm your account, then come back to log in.
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setRecoveryData(null);
            if (needsEmailConfirm) {
              setIsSignUp(false);
              setStep('email');
            }
          }}
          className="w-full min-h-[48px] rounded-xl border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 active:scale-[.98] transition focus:outline-none focus:ring-4 focus:ring-[#B91C1C]/15"
        >
          {needsEmailConfirm ? 'Back to Login' : 'Continue'}
        </button>
      </div>
    );
  } else {
    content = (
      <>
        {(
          <div className="flex flex-col items-center text-center mb-7">
            <LogoBadge className="w-14 h-14 mb-3" />
            <p className="text-2xl font-extrabold tracking-tight text-stone-900">Secret Santa</p>
            <p className="mt-1 text-sm text-stone-600">End-to-end encrypted wish exchange</p>
          </div>
        )}
        <div className="flex flex-col items-center gap-1 text-center">
          <div className={`hidden w-11 h-11 rounded-xl bg-stone-100 border border-stone-200 items-center justify-center text-stone-700 shrink-0`}>
            {mode === 'unlock' ? <Lock className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </div>
          <h1 className="text-2xl font-extrabold text-stone-900 tracking-tight">
            {mode === 'change-password'
              ? 'Set your new password'
              : mode === 'unlock'
                ? `Welcome back${profile?.nickname ? `, ${profile.nickname}` : ''}`
                : step === 'password' && isSignUp
                  ? 'Create account'
                  : step === 'password'
                    ? 'Enter password'
                    : 'Welcome'}
          </h1>
        </div>
        <p className={`mt-2 mb-5 text-sm text-stone-500 text-center`}>
          {mode === 'change-password'
            ? `Hi ${profile?.nickname ?? 'there'}, please replace your temporary password with a private one.`
            : mode === 'unlock'
              ? 'Enter your password to unlock your encrypted wishes.'
              : step === 'email'
                ? 'Enter your email to continue'
                : isSignUp
                  ? 'Pick a nickname and a strong password.'
                  : 'Your password also unlocks your encryption key.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate={onEmailStep}>
          {/* STEP 1: email */}
          {onEmailStep && (
            <div>
              <label htmlFor="auth-email" className="block text-[13px] font-bold text-stone-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBase}
                />
              </div>
            </div>
          )}

          {/* STEP 2 / unlock */}
          {!onEmailStep && (
            <>
              {mode === 'auth' && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 border border-stone-200 px-3.5 h-12">
                  <span className="flex items-center gap-2 min-w-0 text-sm text-stone-700">
                    <Mail className="w-4 h-4 shrink-0 text-stone-400" />
                    <span className="truncate">{email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setPassword('');
                      setError(null);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#B7791F] hover:underline min-h-[44px]"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Change
                  </button>
                </div>
              )}

              {mode === 'auth' && isSignUp && (
                <div>
                  <label htmlFor="auth-nickname" className="block text-[13px] font-bold text-stone-800 mb-1.5">
                    Nickname <span className="font-normal text-stone-500">(not your real name)</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                    <input
                      id="auth-nickname"
                      type="text"
                      required
                      maxLength={50}
                      autoComplete="nickname"
                      placeholder="e.g. FrostyFox"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className={inputBase}
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-password" className="block text-[13px] font-bold text-stone-800 mb-1.5">
                  {mode === 'change-password' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isSignUp || mode === 'change-password' ? 8 : undefined}
                    autoFocus
                    autoComplete={isSignUp || mode === 'change-password' ? 'new-password' : 'current-password'}
                    placeholder={isSignUp || mode === 'change-password' ? 'At least 8 characters' : 'Your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputBase} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B91C1C]/20"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {((mode === 'auth' && isSignUp) || mode === 'change-password') && password.length > 0 && (
                  <div className="mt-2.5" aria-live="polite">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((n) => (
                        <span
                          key={n}
                          className={`h-1.5 rounded-full transition-colors ${
                            score >= n ? STRENGTH_COLOR[score] : 'bg-stone-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Strength: <span className="font-semibold">{STRENGTH_LABEL[score]}</span>
                    </p>
                  </div>
                )}
              </div>

              {mode === 'change-password' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="block text-[13px] font-bold text-stone-800 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={inputBase}
                    />
                  </div>
                </div>
              )}

              {((mode === 'auth' && isSignUp) || mode === 'change-password') && (
                <div
                  role="note"
                  className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    If you forget your password, your tasks cannot be recovered. You will be offered
                    a recovery file after signing up.
                  </span>
                </div>
              )}
            </>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-[#B91C1C] font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !canSubmit}
            className={`${primaryBtn} ${canSubmit ? primaryOn : primaryOff} disabled:opacity-100`}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Encrypting...
              </>
            ) : (
              <>
                {onEmailStep
                  ? 'Continue'
                  : mode === 'change-password'
                    ? 'Save New Password'
                    : mode === 'unlock'
                      ? 'Unlock Session'
                      : isSignUp
                        ? 'Create Encrypted Account'
                        : 'Log In'}
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          {!onEmailStep && mode === 'auth' && (
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setPassword('');
                setError(null);
              }}
              className="mx-auto flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 min-h-[36px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          )}

          {mode === 'unlock' && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full min-h-[48px] rounded-xl border border-stone-300 text-stone-700 text-sm font-semibold hover:bg-stone-50 active:scale-[.98] transition focus:outline-none focus:ring-4 focus:ring-[#B91C1C]/15"
            >
              Sign out &amp; switch account
            </button>
          )}
        </form>

      </>
    );
  }

  const renderTree = (withBackdrop: boolean) => (
    <ChristmasToggleTree
      ornaments={TREE_ORNAMENTS}
      star={FESTIVE_STAR}
      bulb={FESTIVE_BULB}
      bulbLit={FESTIVE_BULB_LIT}
      backdrop={withBackdrop ? TOGGLE_BACKDROP : undefined}
      backdropLit={withBackdrop ? TOGGLE_BACKDROP_LIT : undefined}
      rows={6}
      defaultChecked={true}
      offLabel="Cozy"
      onLabel="Festive"
      label="Toggle Christmas lights and snow"
      snow={true}
      maxUnit={52}
      style={{ position: 'absolute', inset: 0, minHeight: 0, height: '100%' }}
    />
  );

  return (
    <div className="relative min-h-[100dvh] overflow-hidden flex items-center justify-center px-3 py-6 sm:p-6 bg-gradient-to-b from-[#050a16] to-[#0d1530]">
      {SHOW_GOLDEN_LEAVES && <GoldenFrame />}

      <div ref={cardRef} className="relative z-10 w-full max-w-5xl">
        {split ? (
          /* wide: one card, tree on the left and login on the right */
          <div className="grid grid-cols-2 overflow-hidden rounded-[28px] bg-white ring-2 ring-[#E8B923]/70 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]">
            <div className="relative overflow-hidden bg-[#0b1226] min-h-[640px]">{renderTree(true)}</div>
            <div className="flex items-center justify-center p-10 border-l-2 border-[#E8B923]/60">
              <div className="w-full max-w-sm">{content}</div>
            </div>
          </div>
        ) : (
          /* mobile: small transparent tree on top, login card below */
          <div className="mx-auto w-full max-w-md space-y-3">
            <div className="relative h-[290px] sm:h-[330px]">{renderTree(false)}</div>
            <div className="overflow-hidden rounded-3xl bg-white ring-2 ring-[#E8B923]/70 shadow-[0_6px_0_0_#1c1917,0_12px_0_0_#D97706]">
              <div className="p-5 sm:p-7">{content}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}