"use client";

import * as React from "react";

export type AdventItem = {
  door: string;
  inside: string;
  paper?: string;
  ink?: "gold" | "cream" | "dark";
  brand?: string;
  name: string;
  offer?: string;
  description?: string;
  href?: string;
  actionLabel?: string;
};

export type AdventOrnament = {
  src: string;
  x: number;
  y: number;
  width: number;
  rotate?: number;
  front?: boolean;
};

export type AdventCalendarHeroProps = Omit<React.ComponentProps<"section">, "title"> & {
  items: AdventItem[];
  today?: number | Date;
  openDay?: number | null;
  defaultOpenDay?: number | null;
  onOpenChange?: (day: number | null) => void;
  onLockedPress?: (day: number, daysLeft: number) => void;
  onItemAction?: (item: AdventItem, day: number) => void;
  lockedLabel?: (daysLeft: number) => string;
  backdrop?: string;
  star?: string;
  ornaments?: AdventOrnament[];
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  entrance?: boolean;
};

const CELL = 100;
const GAP = 10;
const TREE_W = 650;
const TREE_H = 760;
const HEAD = 78;
const SCENE_H = TREE_H + HEAD;
const AJAR = -31;
const OPEN = -112;
const ROWS = [[24], [22, 23], [19, 20, 21], [15, 16, 17, 18], [10, 11, 12, 13, 14], [4, 5, 6, 7, 8, 9], [1, 2, 3]];

function hash(n: number) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

const CELLS = ROWS.flatMap((row, r) =>
  row.map((day, i) => ({
    day,
    row: r,
    x: (TREE_W - (row.length * CELL + (row.length - 1) * GAP)) / 2 + i * (CELL + GAP) + (hash(day + 40) - 0.5) * 3,
    y: r * (CELL + GAP) + (hash(day + 80) - 0.5) * 3,
    tilt: (hash(day) - 0.5) * 2.2,
  })),
).sort((a, b) => a.day - b.day);

const STYLE = `
.acal-root{--acal-ease:cubic-bezier(.2,.8,.2,1);--acal-out:cubic-bezier(.16,1,.3,1);--acal-gold:oklch(0.86 0.12 84)}
.acal-root img{display:block;max-width:none;pointer-events:none;user-select:none;-webkit-user-drag:none}
.acal-scene{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
.acal-slot{position:absolute;width:100px;height:100px;rotate:var(--tilt)}
.acal-slot:hover,.acal-slot:focus-within{z-index:6}
.acal-in .acal-slot{animation:acal-drop .72s var(--acal-out) both;animation-delay:var(--d)}
@keyframes acal-drop{from{opacity:0;transform:translateY(-28px) scale(1.14)}45%{opacity:1}to{opacity:1;transform:none}}
.acal-cell{position:relative;display:block;width:100%;height:100%;padding:0;margin:0;border:0;background:none;border-radius:3px;cursor:pointer;outline:none;
perspective:460px;box-shadow:2px 3px 4px rgb(0 0 0 / .42),9px 16px 24px -4px rgb(0 0 0 / .66);
transition:transform .28s var(--acal-ease),box-shadow .28s var(--acal-ease),filter .28s var(--acal-ease)}
.acal-cell:hover,.acal-cell:focus-visible{transform:translateY(-2px) scale(1.055);filter:brightness(1.07);
box-shadow:3px 4px 6px rgb(0 0 0 / .4),18px 30px 40px -8px rgb(0 0 0 / .7)}
.acal-cell:focus-visible{outline:2px solid var(--acal-gold);outline-offset:3px}
.acal-cell[data-state="future"]:hover{transform:translateY(-1px) scale(1.025)}
.acal-tray,.acal-lid{position:absolute;inset:0;border-radius:3px;overflow:hidden}
.acal-tray img,.acal-lid img,.acal-face img{width:100%;height:100%;object-fit:cover}
.acal-tray::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .07),inset 0 2px 6px rgb(0 0 0 / .35)}
.acal-lid{overflow:visible;transform-origin:0 50%;transition:transform .7s var(--acal-out)}
.acal-lid > span:first-child{position:absolute;inset:0;border-radius:3px;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .06),inset 0 1px 0 rgb(255 255 255 / .16)}
.acal-cell[data-state="today"] .acal-lid[data-ajar="1"]{transform:rotateY(${AJAR}deg)}
.acal-cell[data-state="today"]:hover .acal-lid[data-ajar="1"],.acal-cell[data-state="today"]:focus-visible .acal-lid[data-ajar="1"]{transform:rotateY(-42deg)}
.acal-gleam{position:absolute;inset:0;border-radius:3px;background:linear-gradient(270deg,rgb(255 218 132 / .86),rgb(255 196 104 / .58) 18%,rgb(255 176 84 / .26) 46%,transparent 80%);
opacity:0;transition:opacity .7s var(--acal-ease)}
.acal-gleam[data-on="1"]{opacity:1;animation:acal-pulse 2.8s ease-in-out infinite}
.acal-halo{position:absolute;inset:-3px;border-radius:6px;pointer-events:none;opacity:0;
box-shadow:0 0 0 1.5px rgb(255 220 150 / .85),0 0 22px 5px rgb(255 196 104 / .6),0 0 64px 20px rgb(255 172 80 / .34);transition:opacity .7s var(--acal-ease)}
.acal-halo::after{content:"";position:absolute;left:62%;top:-38%;width:118%;height:176%;border-radius:50%;
background:radial-gradient(closest-side,rgb(255 214 130 / .5),rgb(255 186 90 / .2) 46%,transparent 74%)}
.acal-halo[data-on="1"]{opacity:1;animation:acal-pulse 2.8s ease-in-out infinite}
@keyframes acal-pulse{0%,100%{opacity:.58}50%{opacity:1}}
.acal-num{position:absolute;inset:0;display:grid;place-items:center;font-size:46px;line-height:1;font-weight:600;font-variant-numeric:lining-nums;letter-spacing:-.01em}
.acal-num > span{display:inline-block;padding:0 2px}
.acal-num[data-ink="gold"] > span{background:linear-gradient(162deg,oklch(0.93 0.08 92),oklch(0.76 0.12 78) 40%,oklch(0.91 0.09 90) 58%,oklch(0.62 0.11 68));
-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 rgb(0 0 0 / .55))}
.acal-num[data-ink="cream"] > span{color:oklch(0.95 0.03 90);text-shadow:0 1px 0 rgb(0 0 0 / .38),0 -1px 0 rgb(255 255 255 / .2)}
.acal-num[data-ink="dark"] > span{color:oklch(0.3 0.09 22);text-shadow:0 1px 0 rgb(255 255 255 / .38)}
.acal-chip{position:absolute;left:7px;top:7px;min-width:25px;height:25px;padding:0 5px;border-radius:999px;display:grid;place-items:center;
font-size:14px;line-height:1;font-weight:600;color:oklch(0.95 0.03 90);background:rgb(22 12 8 / .66);box-shadow:0 0 0 1px rgb(255 240 210 / .22),0 2px 4px rgb(0 0 0 / .4)}
.acal-prop{position:absolute;height:auto;filter:drop-shadow(3px 6px 5px rgb(0 0 0 / .55))}
.acal-in .acal-prop{animation:acal-fade .9s var(--acal-out) both;animation-delay:1.35s}
@keyframes acal-fade{from{opacity:0;scale:.88}to{opacity:1;scale:1}}
.acal-star{position:absolute;pointer-events:none}
.acal-star img{position:relative;width:100%;height:auto;filter:drop-shadow(2px 5px 5px rgb(0 0 0 / .6))}
.acal-star::before{content:"";position:absolute;left:50%;top:50%;width:360%;height:360%;margin:-180% 0 0 -180%;border-radius:50%;
background:radial-gradient(closest-side,rgb(255 214 138 / .46),rgb(255 196 110 / .14) 42%,transparent 70%);will-change:transform,opacity;animation:acal-glow 4.6s ease-in-out infinite}
@keyframes acal-glow{0%,100%{opacity:.6;transform:scale(.94)}50%{opacity:1;transform:scale(1.06)}}
.acal-in .acal-star{animation:acal-star 1.1s var(--acal-out) both;animation-delay:1.25s}
@keyframes acal-star{from{opacity:0;scale:.3;rotate:-50deg}to{opacity:1;scale:1;rotate:0deg}}
.acal-copy{position:absolute;display:flex;flex-direction:column;transition:opacity .4s var(--acal-ease)}
.acal-in .acal-copy{animation:acal-copy 1s var(--acal-out) backwards;animation-delay:.15s}
@keyframes acal-copy{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.acal-tag{position:absolute;z-index:32;padding:7px 12px;border-radius:999px;white-space:nowrap;font-size:12.5px;font-weight:600;letter-spacing:.01em;pointer-events:none;
color:oklch(0.96 0.02 88);background:rgb(24 13 8 / .9);box-shadow:0 0 0 1px rgb(255 226 170 / .22),0 10px 22px -8px rgb(0 0 0 / .8);
animation:acal-tag 1.7s var(--acal-ease) both}
@keyframes acal-tag{0%{opacity:0;transform:translate(-50%,-80%)}12%,82%{opacity:1;transform:translate(-50%,-100%)}100%{opacity:0;transform:translate(-50%,-112%)}}
.acal-dim{position:absolute;inset:0;background:rgb(10 5 3 / .7);opacity:0;transition:opacity .5s var(--acal-ease)}
.acal-dim[data-on="1"]{opacity:1}
.acal-float{position:absolute;left:0;top:0;perspective:1800px;transition:transform .8s var(--acal-out);will-change:transform}
.acal-float .acal-tray{box-shadow:0 3px 8px rgb(0 0 0 / .45),0 36px 72px -10px rgb(0 0 0 / .75)}
.acal-door{position:absolute;inset:0;transform-origin:0 50%;transform-style:preserve-3d;transform:rotateY(${AJAR}deg);transition:transform 1.15s cubic-bezier(.5,.04,.18,1)}
.acal-float[data-phase="2"] .acal-door{transform:rotateY(${OPEN}deg)}
.acal-face{position:absolute;inset:0;border-radius:4px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.acal-face[data-back]{transform:rotateY(180deg);box-shadow:inset 0 0 0 5px rgb(255 255 255 / .05),inset 0 0 40px rgb(0 0 0 / .4)}
.acal-face[data-back]::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(0 0 0 / .1),rgb(0 0 0 / .42))}
.acal-float .acal-gleam{opacity:.78;transition:opacity .9s var(--acal-ease)}
.acal-float[data-phase="2"] .acal-gleam{opacity:.16}
.acal-card{position:absolute;opacity:0;transform:translateY(12px);transition:opacity .34s var(--acal-ease),transform .5s var(--acal-out);pointer-events:none}
.acal-card[data-on="1"]{opacity:1;transform:none;pointer-events:auto;transition-delay:.55s}
@media (prefers-reduced-motion:reduce){
.acal-root *,.acal-root *::before,.acal-root *::after{animation:none !important;transition:none !important}
}
`;

function resolveToday(value: number | Date | undefined) {
  if (value === undefined) return 0;
  if (typeof value === "number") return Math.max(0, Math.min(24, Math.floor(value)));
  if (value.getMonth() < 11) return 0;
  return Math.max(0, Math.min(24, value.getDate()));
}

function defaultLockedLabel(daysLeft: number) {
  return daysLeft === 1 ? "Opens tomorrow" : `Opens in ${daysLeft} days`;
}

function useControllable(value: number | null | undefined, fallback: number | null, onChange?: (day: number | null) => void) {
  const [inner, setInner] = React.useState(fallback);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = React.useCallback(
    (next: number | null) => {
      if (!controlled) setInner(next);
      if (onChange) onChange(next);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}

export function AdventCalendarHero({
  items,
  today,
  openDay,
  defaultOpenDay = null,
  onOpenChange,
  onLockedPress,
  onItemAction,
  lockedLabel = defaultLockedLabel,
  backdrop,
  star,
  ornaments,
  eyebrow,
  title,
  description,
  note,
  action,
  entrance = true,
  className,
  style,
  ref,
  ...rest
}: AdventCalendarHeroProps) {
  const rootRef = React.useRef(null as HTMLElement | null);
  const copyRef = React.useRef(null as HTMLDivElement | null);
  const closeRef = React.useRef(null as HTMLButtonElement | null);
  const timers = React.useRef([] as number[]);
  const nudgeTimer = React.useRef(0);
  const lastDay = React.useRef(0);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [copyH, setCopyH] = React.useState(0);
  const [current, setCurrent] = useControllable(openDay, defaultOpenDay, onOpenChange);
  const [shown, setShown] = React.useState(null as number | null);
  const [phase, setPhase] = React.useState(0 as number);
  const [ready, setReady] = React.useState(!entrance);
  const [focusDay, setFocusDay] = React.useState(0);
  const [nudge, setNudge] = React.useState(null as { day: number; id: number; text: string } | null);
  const dialogId = React.useId();
  const now = resolveToday(today);
  const hasCopy = Boolean(eyebrow || title || description || note || action);

  const setRefs = React.useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref && typeof ref === "object") (ref as React.MutableRefObject<HTMLElement | null>).current = node;
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = () => {
      setSize({ w: node.clientWidth, h: node.clientHeight });
      setCopyH(copyRef.current ? copyRef.current.offsetHeight : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (copyRef.current) observer.observe(copyRef.current);
    return () => observer.disconnect();
  }, [size.w > 0, hasCopy]);

  React.useEffect(() => {
    if (ready) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setReady(true), reduced ? 0 : 1650);
    return () => window.clearTimeout(timer);
  }, [ready]);

  const wide = size.w >= 700 && size.w / Math.max(size.h, 1) > 1.05;
  let scale = 0;
  let tx = 0;
  let ty = 0;
  if (size.w > 0 && size.h > 0) {
    if (wide) {
      const column = hasCopy ? size.w * 0.56 : size.w;
      scale = Math.min((size.h - 56) / SCENE_H, (column - 40) / TREE_W, 1.5);
      const cx = hasCopy ? size.w * 0.655 : size.w / 2;
      tx = cx - (TREE_W * scale) / 2;
      ty = (size.h - SCENE_H * scale) / 2 + HEAD * scale;
    } else {
      const top = hasCopy ? 22 + copyH + 12 : 16;
      const room = Math.max(size.h - top - 18, 120);
      scale = Math.min(room / SCENE_H, (size.w - 28) / TREE_W, 1.2);
      tx = size.w / 2 - (TREE_W * scale) / 2;
      ty = top + (room - SCENE_H * scale) / 2 + HEAD * scale;
    }
  }

  const stateOf = (day: number) => (day < now ? "past" : day === now ? "today" : "future");
  const itemOf = (day: number) => (items.length > 0 ? items[(day - 1) % items.length] : undefined);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const target = scale > 0 && current !== null && current !== undefined && current >= 1 && current <= Math.min(now, 24) ? current : null;

  React.useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    clearTimers();
    if (target !== null && shown === null) {
      setShown(target);
      setPhase(0);
      if (reduced) {
        setPhase(2);
        return;
      }
      timers.current.push(window.setTimeout(() => setPhase(1), 30));
      timers.current.push(window.setTimeout(() => setPhase(2), 600));
      return;
    }
    if (target !== null && shown !== null && target !== shown) {
      setShown(target);
      setPhase(reduced ? 2 : 1);
      if (!reduced) timers.current.push(window.setTimeout(() => setPhase(2), 420));
      return;
    }
    if (target === null && shown !== null) {
      if (reduced) {
        setShown(null);
        setPhase(0);
        return;
      }
      setPhase(1);
      timers.current.push(window.setTimeout(() => setPhase(0), 700));
      timers.current.push(window.setTimeout(() => setShown(null), 1500));
    }
  }, [target, clearTimers, shown]);

  React.useEffect(
    () => () => {
      clearTimers();
      window.clearTimeout(nudgeTimer.current);
    },
    [clearTimers],
  );

  React.useEffect(() => {
    if (shown === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setCurrent(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shown, setCurrent]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (phase === 2 && target !== null && closeRef.current && root.contains(document.activeElement)) {
      closeRef.current.focus({ preventScroll: true });
    }
    if (shown === null && lastDay.current > 0 && document.activeElement === document.body) {
      const back = root.querySelector(`[data-acal-day="${lastDay.current}"]`);
      if (back instanceof HTMLElement) back.focus({ preventScroll: true });
    }
  }, [phase, target, shown]);

  const press = (day: number, element: HTMLElement) => {
    const state = stateOf(day);
    setFocusDay(day);
    if (state === "future") {
      const left = day - now;
      const text = lockedLabel(left);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        element.animate(
          [
            { transform: "translateX(0) rotate(0deg)" },
            { transform: "translateX(-4px) rotate(-2.4deg)" },
            { transform: "translateX(4px) rotate(2deg)" },
            { transform: "translateX(-2px) rotate(-1.2deg)" },
            { transform: "translateX(0) rotate(0deg)" },
          ],
          { duration: 440, easing: "cubic-bezier(.3,.7,.3,1)" },
        );
      }
      window.clearTimeout(nudgeTimer.current);
      setNudge({ day, id: Date.now(), text });
      nudgeTimer.current = window.setTimeout(() => setNudge(null), 1750);
      if (onLockedPress) onLockedPress(day, left);
      return;
    }
    lastDay.current = day;
    setCurrent(day);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const from = event.target instanceof HTMLElement ? Number(event.target.dataset.acalDay ?? 0) : 0;
    const cell = CELLS[from - 1];
    if (!cell) return;
    let next = 0;
    if (event.key === "ArrowRight") next = CELLS[from] && CELLS[from].row === cell.row ? from + 1 : 0;
    if (event.key === "ArrowLeft") next = CELLS[from - 2] && CELLS[from - 2]?.row === cell.row ? from - 1 : 0;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const row = cell.row + (event.key === "ArrowUp" ? -1 : 1);
      const pool = CELLS.filter((other) => other.row === row);
      pool.sort((a, b) => Math.abs(a.x - cell.x) - Math.abs(b.x - cell.x));
      next = pool[0] ? pool[0].day : 0;
    }
    if (next === 0) return;
    event.preventDefault();
    setFocusDay(next);
    const node = rootRef.current ? rootRef.current.querySelector(`[data-acal-day="${next}"]`) : null;
    if (node instanceof HTMLElement) node.focus({ preventScroll: true });
  };

  const tabDay = focusDay > 0 ? focusDay : now >= 1 ? Math.min(now, 24) : 1;
  const active = shown !== null ? CELLS[shown - 1] : undefined;
  const activeItem = shown !== null ? itemOf(shown) : undefined;
  let float = null as React.ReactNode;
  if (active && activeItem && scale > 0 && shown !== null) {
    const hasLid = shown === now;
    const cardW = wide ? Math.min(340, Math.max(272, size.w * 0.3)) : Math.min(size.w - 32, 360);
    const tw = wide ? Math.min(size.w * 0.25, size.h * 0.44, 380, (size.w - cardW - 70) / 1.6) : Math.min(size.w * 0.46, size.h * 0.26, 260);
    const gap = wide ? Math.max(26, size.w * 0.03) : 16;
    const lidRoom = hasLid ? tw * 0.6 : 0;
    const fx = wide ? (size.w - (lidRoom + tw + gap + cardW)) / 2 + lidRoom + tw / 2 : size.w / 2 + lidRoom / 2;
    const fy = wide ? size.h / 2 : Math.max(tw * 0.62 + 26, size.h * 0.25);
    const ox = tx + (active.x + CELL / 2) * scale;
    const oy = ty + (active.y + CELL / 2) * scale;
    const from = `translate(${ox}px, ${oy}px) translate(-50%, -50%) rotate(${active.tilt}deg) scale(${(CELL * scale) / tw})`;
    const to = `translate(${fx}px, ${fy}px) translate(-50%, -50%) rotate(0deg) scale(1)`;
    const cardStyle = wide
      ? { left: fx + tw / 2 + gap, top: fy, width: cardW, translate: "0 -50%" }
      : { left: (size.w - cardW) / 2, top: fy + tw / 2 + gap, width: cardW };
    float = (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={dialogId}
        style={{ position: "absolute", inset: 0, zIndex: 40, pointerEvents: target !== null ? "auto" : "none" }}
      >
        <div className="acal-dim" data-on={phase > 0 && target !== null ? "1" : "0"} onClick={() => setCurrent(null)} />
        <div className="acal-float" data-phase={phase} style={{ width: tw, height: tw, transform: phase === 0 ? from : to }}>
          <div className="acal-tray">
            <img src={activeItem.inside} alt="" draggable={false} />
          </div>
          {hasLid ? <div className="acal-gleam" data-on="0" /> : null}
          {hasLid ? (
            <div className="acal-door">
              <div className="acal-face">
                <img src={activeItem.door} alt="" draggable={false} />
                <span className="acal-num" data-acal-serif="" data-ink={activeItem.ink ?? "gold"} style={{ fontSize: tw * 0.46 }}>
                  <span>{shown}</span>
                </span>
              </div>
              <div className="acal-face" data-back="" style={{ background: activeItem.paper ?? "oklch(0.32 0.03 60)" }} />
            </div>
          ) : null}
        </div>
        <div className="acal-card" data-on={phase === 2 && target !== null ? "1" : "0"} style={cardStyle}>
          <div
            style={{
              position: "relative",
              borderRadius: 16,
              padding: wide ? "26px 26px 24px" : "18px 20px 18px",
              background: "linear-gradient(180deg, oklch(0.975 0.012 85), oklch(0.945 0.018 82))",
              color: "oklch(0.25 0.03 50)",
              boxShadow: "0 1px 0 rgb(255 255 255 / .7) inset, 0 30px 60px -18px rgb(0 0 0 / .7), 0 2px 6px rgb(0 0 0 / .3)",
            }}
          >
            <button
              ref={closeRef}
              type="button"
              aria-label="Close"
              onClick={() => setCurrent(null)}
              style={{
                position: "absolute",
                right: 12,
                top: 12,
                width: 30,
                height: 30,
                borderRadius: 999,
                border: "1px solid oklch(0.25 0.03 50 / .18)",
                background: "transparent",
                color: "inherit",
                cursor: "pointer",
                display: "grid",
                placeItems: "center",
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
              </svg>
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 600 }}>
              <span style={{ color: "oklch(0.5 0.12 28)" }}>Day {shown}</span>
              {activeItem.brand ? <span style={{ color: "oklch(0.25 0.03 50 / .55)" }}>{activeItem.brand}</span> : null}
            </div>
            <div
              id={dialogId}
              data-acal-serif=""
              style={{ marginTop: 8, fontSize: wide && cardW >= 320 ? 30 : 24, lineHeight: 1.08, letterSpacing: "-0.01em", paddingRight: 28, fontStyle: "italic" }}
            >
              {activeItem.name}
            </div>
            {activeItem.offer ? (
              <div style={{ marginTop: 10, fontSize: 13.5, fontWeight: 600, color: "oklch(0.44 0.13 28)" }}>{activeItem.offer}</div>
            ) : null}
            {activeItem.description ? (
              <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.5, color: "oklch(0.25 0.03 50 / .74)", whiteSpace: "pre-wrap" }}>{activeItem.description}</p>
            ) : null}
            <a
              href={activeItem.href ?? "#"}
              onClick={(event) => {
                if (!activeItem.href) event.preventDefault();
                if (onItemAction) onItemAction(activeItem, shown);
              }}
              style={{
                marginTop: wide ? 20 : 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 40,
                padding: "0 18px",
                borderRadius: 999,
                background: "oklch(0.29 0.055 160)",
                color: "oklch(0.97 0.012 85)",
                fontSize: 13.5,
                fontWeight: 600,
                whiteSpace: "nowrap",
                textDecoration: "none",
                boxShadow: "0 8px 18px -8px oklch(0.29 0.055 160 / .9)",
              }}
            >
              {activeItem.actionLabel ?? (hasLid ? "Claim today's gift" : "View this gift")}
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 7h9M7.5 3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const copyLeft = Math.max(28, size.w * 0.07);
  const copyWide = Math.max(tx - copyLeft - Math.max(24, size.w * 0.035), 180);
  const copyStyle = wide
    ? {
        left: copyLeft,
        top: "50%",
        width: copyWide,
        translate: "0 -50%",
        alignItems: "flex-start",
        textAlign: "left" as const,
      }
    : { left: 20, top: 22, width: size.w - 40, alignItems: "center", textAlign: "center" as const };
  const titleSize = wide ? Math.max(26, Math.min(copyWide / 8.4, 66)) : Math.max(25, Math.min(size.w * 0.074, 40));
  const nudgeCell = nudge ? CELLS[nudge.day - 1] : undefined;

  return (
    <section
      ref={setRefs}
      aria-label="Advent calendar"
      className={["acal-root", className].filter(Boolean).join(" ")}
      style={{
        position: "relative",
        isolation: "isolate",
        width: "100%",
        height: "min(100svh, 1200px)",
        minHeight: 520,
        overflow: "clip",
        backgroundColor: "oklch(0.2 0.03 50)",
        backgroundImage: backdrop ? `url(${backdrop})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: "oklch(0.96 0.02 88)",
        ...style,
      }}
      {...rest}
    >
      <style>{STYLE}</style>
      {scale > 0 ? (
        <div className={entrance ? "acal-in" : undefined} style={{ position: "absolute", inset: 0 }}>
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: tx + (TREE_W * scale) / 2,
              top: ty + TREE_H * scale * 0.56,
              width: TREE_W * scale * 1.9,
              height: TREE_H * scale * 1.5,
              translate: "-50% -50%",
              background: "radial-gradient(closest-side, rgb(255 178 98 / .3), rgb(255 160 80 / .1) 55%, transparent)",
            }}
          />
          {hasCopy ? (
            <div ref={copyRef} className="acal-copy" style={{ ...copyStyle, zIndex: 30, opacity: target !== null ? 0 : 1 }}>
              {eyebrow ? (
                <div
                  style={{
                    fontSize: wide ? Math.max(10.5, Math.min(size.w * 0.0095, 14)) : 10.5,
                    letterSpacing: "0.28em",
                    textTransform: "uppercase",
                    fontWeight: 600,
                    color: "oklch(0.86 0.1 84)",
                  }}
                >
                  {eyebrow}
                </div>
              ) : null}
              {title ? (
                <h2
                  data-acal-serif=""
                  style={{
                    margin: wide ? "0.34em 0 0" : "0.3em 0 0",
                    fontSize: titleSize,
                    lineHeight: 1.02,
                    letterSpacing: "-0.015em",
                    fontWeight: 500,
                    fontStyle: "italic",
                    color: "oklch(0.965 0.022 88)",
                    textShadow: "0 2px 22px rgb(0 0 0 / .5)",
                  }}
                >
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p
                  style={{
                    margin: wide ? "1.1em 0 0" : "0.7em 0 0",
                    maxWidth: wide ? 400 : 420,
                    fontSize: wide ? Math.max(13, Math.min(size.w * 0.0115, 16.5)) : 13,
                    lineHeight: 1.55,
                    color: "oklch(0.93 0.02 88 / .78)",
                  }}
                >
                  {description}
                </p>
              ) : null}
              {action ? <div style={{ marginTop: wide ? 26 : 14 }}>{action}</div> : null}
              {note ? (
                <div style={{ marginTop: wide ? 18 : 10, fontSize: wide ? 12.5 : 11.5, letterSpacing: "0.02em", color: "oklch(0.9 0.04 86 / .62)" }}>{note}</div>
              ) : null}
            </div>
          ) : null}
          <div className="acal-scene" style={{ transform: `translate(${tx}px, ${ty}px) scale(${scale})` }} onKeyDown={onKeyDown}>
            {(ornaments ?? [])
              .filter((item) => !item.front)
              .map((item, index) => (
                <img
                  key={`${item.src}-${index}`}
                  className="acal-prop"
                  src={item.src}
                  alt=""
                  draggable={false}
                  style={{ left: item.x - item.width / 2, top: item.y, width: item.width, rotate: `${item.rotate ?? 0}deg`, translate: "0 -50%" }}
                />
              ))}
            {CELLS.map((cell) => {
              const item = itemOf(cell.day);
              if (!item) return null;
              const state = stateOf(cell.day);
              const left = cell.day - now;
              const label =
                state === "past"
                  ? `Day ${cell.day}, opened: ${item.name}`
                  : state === "today"
                    ? `Day ${cell.day}, today: open ${item.name}`
                    : `Day ${cell.day}, locked. ${lockedLabel(left)}`;
              return (
                <div
                  key={cell.day}
                  className="acal-slot"
                  style={
                    {
                      left: cell.x,
                      top: cell.y,
                      zIndex: state === "today" ? 3 : 1,
                      visibility: shown === cell.day ? "hidden" : "visible",
                      "--tilt": `${cell.tilt.toFixed(2)}deg`,
                      "--d": `${80 + (cell.day - 1) * 42}ms`,
                    } as React.CSSProperties
                  }
                >
                  <button
                    type="button"
                    className="acal-cell"
                    data-acal-day={cell.day}
                    data-state={state}
                    aria-label={label}
                    aria-disabled={state === "future" ? true : undefined}
                    tabIndex={cell.day === tabDay && shown === null ? 0 : -1}
                    onFocus={() => setFocusDay(cell.day)}
                    onClick={(event) => press(cell.day, event.currentTarget)}
                  >
                    {state !== "future" ? (
                      <span className="acal-tray">
                        <img src={item.inside} alt="" draggable={false} decoding="async" />
                      </span>
                    ) : null}
                    {state === "today" ? <span className="acal-gleam" data-on={ready ? "1" : "0"} /> : null}
                    {state === "past" ? (
                      <span className="acal-chip" data-acal-serif="">
                        {cell.day}
                      </span>
                    ) : (
                      <span className="acal-lid" data-ajar={ready ? "1" : "0"}>
                        <span>
                          <img src={item.door} alt="" draggable={false} decoding="async" />
                        </span>
                        <span className="acal-num" data-acal-serif="" data-ink={item.ink ?? "gold"}>
                          <span>{cell.day}</span>
                        </span>
                      </span>
                    )}
                    {state === "today" ? <span className="acal-halo" data-on={ready ? "1" : "0"} /> : null}
                  </button>
                </div>
              );
            })}
            {(ornaments ?? [])
              .filter((item) => item.front)
              .map((item, index) => (
                <img
                  key={`${item.src}-${index}`}
                  className="acal-prop"
                  src={item.src}
                  alt=""
                  draggable={false}
                  style={{
                    left: item.x - item.width / 2,
                    top: item.y,
                    width: item.width,
                    zIndex: 8,
                    rotate: `${item.rotate ?? 0}deg`,
                    translate: "0 -50%",
                  }}
                />
              ))}
            {star ? (
              <div className="acal-star" style={{ left: TREE_W / 2 - 46, top: -HEAD + 2, width: 92, zIndex: 9 }}>
                <img src={star} alt="" draggable={false} style={{ rotate: "-6deg" }} />
              </div>
            ) : null}
          </div>
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 20,
              mixBlendMode: "soft-light",
              background: "radial-gradient(110% 90% at 16% 4%, rgb(255 200 140 / .5), transparent 58%), radial-gradient(120% 100% at 88% 100%, rgb(14 6 22 / .6), transparent 60%)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 21,
              background: "radial-gradient(80% 76% at 54% 50%, transparent 48%, rgb(8 4 2 / .62) 100%)",
            }}
          />
          {nudge && nudgeCell ? (
            <div
              key={nudge.id}
              className="acal-tag"
              style={{
                left: Math.max(74, Math.min(size.w - 74, tx + (nudgeCell.x + CELL / 2) * scale)),
                top: ty + nudgeCell.y * scale - 6,
              }}
            >
              {nudge.text}
            </div>
          ) : null}
          {float}
        </div>
      ) : null}
      <div
        aria-live="polite"
        style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" }}
      >
        {nudge ? `Day ${nudge.day}. ${nudge.text}` : ""}
      </div>
    </section>
  );
}

export default AdventCalendarHero;
