import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  Loader2,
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
  'w-full h-12 rounded-xl border border-stone-300 bg-stone-50 pl-11 pr-4 text-base text-stone-900 ' +
  'placeholder:text-stone-500 transition focus:outline-none focus:bg-white focus:border-[#B91C1C] focus:ring-4 focus:ring-[#B91C1C]/15';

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
const STRENGTH_COLOR = ['bg-stone-300', 'bg-red-500', 'bg-orange-500', 'bg-lime-600', 'bg-emerald-600'];

/* ------------------------------ pieces ------------------------------ */

function LogoBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-[#DC2626] to-[#7F1D1D] text-white ring-2 ring-red-200 shadow-md ${className}`}
    >
      <Gift className="w-1/2 h-1/2" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Crimson pine branches + soft red lights framing the whole page.   */
/*  One corner is drawn once and mirrored into the four corners.      */
/*  Set SHOW_FRAME to false to hide them.                             */
/* ------------------------------------------------------------------ */
const SHOW_FRAME = true;

type Pt = { x: number; y: number };
type Needle = { x1: number; y1: number; x2: number; y2: number; lit: boolean };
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
          lit: rnd(seed + 900) > 0.55,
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

function FrameCorner({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-bokeh`}>
          <stop offset="0%" stopColor="#fee2e2" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#ef4444" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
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
          stroke="#4a1d1d"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      <g stroke="#2b0f0f" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
        {CORNER.needles.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} />
        ))}
      </g>
      <g filter={`url(#${id}-glow)`} stroke="#f87171" strokeWidth="1.5" strokeLinecap="round">
        {CORNER.needles
          .filter((n) => n.lit)
          .map((n, i) => (
            <g key={i}>
              <line x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} opacity="0.85" />
              <circle cx={n.x2} cy={n.y2} r="1.6" fill="#fee2e2" stroke="none" />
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
function FestiveFrame() {
  const size = 'absolute w-[200px] h-[200px] sm:w-[340px] sm:h-[340px] lg:w-[440px] lg:h-[440px]';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`${size} top-0 left-0`}>
        <FrameCorner id="sg-tl" />
      </div>
      <div className={`${size} top-0 right-0`} style={{ transform: 'scaleX(-1)' }}>
        <FrameCorner id="sg-tr" />
      </div>
      <div className={`${size} bottom-0 left-0`} style={{ transform: 'scaleY(-1)' }}>
        <FrameCorner id="sg-bl" />
      </div>
      <div className={`${size} bottom-0 right-0`} style={{ transform: 'scale(-1, -1)' }}>
        <FrameCorner id="sg-br" />
      </div>
    </div>
  );
}

/* -------------------------------- page ------------------------------- */

export function AuthPage({ mode, onToast }: AuthPageProps) {
  const { signUp, signIn, unlockWithPassword, changePasswordFirstTime, signOut, profile } =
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
  const showStrength = (mode === 'auth' && isSignUp) || mode === 'change-password';
  const mismatch =
    mode === 'change-password' && confirmPassword.length > 0 && password !== confirmPassword;
  const matches =
    mode === 'change-password' && confirmPassword.length > 0 && password === confirmPassword;

  const canSubmit = onEmailStep
    ? emailValid
    : mode === 'change-password'
      ? password.length >= 8 && confirmPassword === password
      : password.length >= 1 && (!isSignUp || nickname.trim().length > 0);

  const goToEmailStep = () => {
    setStep('email');
    setPassword('');
    setError(null);
  };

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
        await changePasswordFirstTime(password);
        onToast('Password updated! Welcome to Secret Santa.', 'success');
      } else if (mode === 'unlock') {
        await unlockWithPassword(password);
        onToast('Encryption key unlocked!', 'success');
      } else if (isSignUp) {
        if (password.length < 8) throw new Error('Password must be at least 8 characters long.');
        const res = await signUp({ nickname, email: email.trim(), password });
        if (res.needsEmailConfirm) {
          setRecoveryData(res.recoveryFile);
        }
        onToast('Account created!', 'success');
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
    'group w-full min-h-[48px] rounded-xl font-bold flex items-center justify-center gap-2 transition active:scale-[.98] ' +
    'focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B91C1C]/30 ';
  const primaryOn =
    'bg-gradient-to-b from-[#DC2626] to-[#991B1B] hover:from-[#C62828] hover:to-[#7F1D1D] text-white shadow-lg shadow-red-900/30';
  const primaryOff = 'bg-stone-200 text-stone-500 cursor-not-allowed';
  const secondaryBtn =
    'w-full min-h-[48px] rounded-xl border border-stone-300 text-stone-700 text-sm font-semibold hover:bg-stone-50 active:scale-[.98] transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B91C1C]/20';

  const submitLabel = onEmailStep
    ? 'Continue'
    : mode === 'change-password'
      ? 'Save new password'
      : mode === 'unlock'
        ? 'Unlock session'
        : isSignUp
          ? 'Create account'
          : 'Log in';
  const loadingLabel =
    mode === 'change-password'
      ? 'Saving...'
      : mode === 'unlock'
        ? 'Unlocking...'
        : isSignUp
          ? 'Creating account...'
          : 'Logging in...';

  const heading =
    mode === 'change-password'
      ? 'Set your new password'
      : mode === 'unlock'
        ? `Welcome back${profile?.nickname ? `, ${profile.nickname}` : ''}`
        : step === 'password'
          ? isSignUp
            ? 'Create your account'
            : 'Enter your password'
          : isSignUp
            ? 'Join the exchange'
            : 'Welcome';

  const subtext =
    mode === 'change-password'
      ? `Hi ${profile?.nickname ?? 'there'}, replace your temporary password with a private one.`
      : mode === 'unlock'
        ? 'Enter your password to unlock your encrypted wishes.'
        : step === 'email'
          ? isSignUp
            ? 'Enter your email to get started.'
            : 'Enter your email to log in.'
          : isSignUp
            ? 'Pick a nickname and a strong password.'
            : 'Your password also unlocks your encryption key.';

  /* ---------- right-hand content ---------- */
  let content: React.ReactNode;

  if (recoveryData) {
    content = (
      <div className="space-y-5">
        <div className="w-12 h-12 rounded-xl bg-[#166534] text-white flex items-center justify-center shadow-md">
          <Sparkles className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Check your email</h1>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            Your encrypted account was created. Confirm your email, then come back to log in.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRecoveryData(null);
            setIsSignUp(false);
            setStep('email');
          }}
          className={secondaryBtn}
        >
          Back to login
        </button>
      </div>
    );
  } else {
    content = (
      <>
        <div className="flex flex-col items-center text-center mb-4">
          <LogoBadge className="w-11 h-11 mb-2" />
          <p className="text-xl font-extrabold tracking-tight text-stone-900">Secret Santa</p>
          <p className="mt-0.5 text-sm text-stone-600">End-to-end encrypted wish exchange</p>
        </div>

        <h1
          className={
            onEmailStep
              ? 'sr-only'
              : 'text-xl font-extrabold text-stone-900 tracking-tight text-center'
          }
        >
          {heading}
        </h1>
        {!onEmailStep && (
          <p className="mt-1.5 mb-4 text-sm text-stone-600 text-center">{subtext}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3" noValidate={onEmailStep}>
          {onEmailStep && (
            <div>
              <label htmlFor="auth-email" className="block text-sm font-bold text-stone-800 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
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

          {!onEmailStep && (
            <>
              {mode === 'auth' && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 border border-stone-200 px-3.5 h-12">
                  <span className="flex items-center gap-2 min-w-0 text-sm text-stone-700">
                    <Mail className="w-4 h-4 shrink-0 text-stone-500" />
                    <span className="truncate">{email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={goToEmailStep}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#B91C1C] hover:underline min-h-[44px]"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Change
                  </button>
                </div>
              )}

              {mode === 'auth' && isSignUp && (
                <div>
                  <label htmlFor="auth-nickname" className="block text-sm font-bold text-stone-800 mb-1.5">
                    Nickname <span className="font-normal text-stone-600">(not your real name)</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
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
                <label htmlFor="auth-password" className="block text-sm font-bold text-stone-800 mb-1.5">
                  {mode === 'change-password' ? 'New password' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isSignUp || mode === 'change-password' ? 8 : undefined}
                    autoFocus={!(mode === 'auth' && isSignUp)}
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
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B91C1C]/20"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {showStrength && password.length > 0 && (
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
                    <p className="mt-1 text-xs text-stone-600">
                      Strength: <span className="font-semibold">{STRENGTH_LABEL[score]}</span>
                    </p>
                  </div>
                )}
              </div>

              {mode === 'change-password' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="block text-sm font-bold text-stone-800 mb-1.5">
                    Confirm new password
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      aria-invalid={mismatch}
                      className={inputBase}
                    />
                  </div>
                  <p className="mt-1.5 min-h-[1rem] text-xs font-medium" aria-live="polite">
                    {mismatch && <span className="text-[#B91C1C]">Passwords do not match yet.</span>}
                    {matches && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Check className="w-3.5 h-3.5" /> Passwords match
                      </span>
                    )}
                  </p>
                </div>
              )}

              {showStrength && (
                <div
                  role="note"
                  className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2.5 text-xs text-red-900 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B91C1C]" />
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
                <Loader2 className="w-5 h-5 animate-spin" /> {loadingLabel}
              </>
            ) : (
              <>
                {submitLabel}
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          {!onEmailStep && mode === 'auth' && (
            <button
              type="button"
              onClick={goToEmailStep}
              className="mx-auto flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          )}

          {mode === 'unlock' && (
            <button type="button" onClick={() => void signOut()} className={secondaryBtn}>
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
      {SHOW_FRAME && <FestiveFrame />}

      <div ref={cardRef} className="relative z-10 w-full max-w-5xl">
        {split ? (
          /* wide: one card, tree on the left and login on the right */
          <div className="grid grid-cols-2 overflow-hidden rounded-[28px] bg-white ring-2 ring-[#B91C1C]/70 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]">
            <div className="relative overflow-hidden bg-[#0b1226] min-h-[640px]">{renderTree(true)}</div>
            <div className="flex items-center justify-center p-8 border-l-2 border-[#B91C1C]/60">
              <div className="w-full max-w-sm">{content}</div>
            </div>
          </div>
        ) : (
          /* mobile: small transparent tree on top, login card below */
          <div className="mx-auto w-full max-w-md space-y-3">
            <div className="relative h-[210px] sm:h-[300px]">{renderTree(false)}</div>
            <div className="overflow-hidden rounded-3xl bg-white ring-2 ring-[#B91C1C]/70 shadow-[0_6px_0_0_#1c1917,0_12px_0_0_#B91C1C]">
              <div className="p-4 sm:p-5">{content}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}