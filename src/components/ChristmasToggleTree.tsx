"use client";

import * as React from "react";

export type ToggleOrnament = {
  src: string;
  glow: string;
};

export type ChristmasToggleTreeProps = React.ComponentProps<"section"> & {
  ornaments: ToggleOrnament[];
  masterOrnament?: ToggleOrnament;
  star?: string;
  bulb?: string;
  bulbLit?: string;
  backdrop?: string;
  backdropLit?: string;
  rows?: number;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  offLabel?: React.ReactNode;
  onLabel?: React.ReactNode;
  snow?: boolean;
  maxUnit?: number;
  /** Max width (px) of the children box. Above 440 the layout goes side-by-side only on wide screens. */
  copyMaxWidth?: number;
};

type Cell = {
  kind: "toggle" | "bulb";
  row: number;
  col: number;
  index: number;
  x: number;
};

const PATTERNS = ["T", "T", "T", "DT", "TT", "TDT", "DTTD", "TTDT", "TDTTD", "TTDTT", "DTTDTT"];
const PITCH = 1.2;
const ROW_PITCH = 1.5;
const MASTER_SCALE = 1.35;
const FLAKES = 34;

const STYLE = `
.cmt-root{--cmt-ease:cubic-bezier(.22,.8,.2,1)}
.cmt-bg{position:absolute;left:50%;top:50%;background-size:cover;background-position:center;pointer-events:none}
.cmt-fade{transition:opacity 1.9s ease}
.cmt-tree{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;line-height:1}
.cmt-row{display:flex;justify-content:center;align-items:flex-end;gap:.2em;height:${ROW_PITCH}em;padding-bottom:.07em;box-sizing:border-box}
.cmt-toggle{position:relative;display:block;flex:none;width:2.2em;height:.92em;padding:0;margin:0;border:0;border-radius:999px;background:transparent;cursor:pointer;outline:none;font:inherit;font-size:1em;-webkit-tap-highlight-color:transparent}
.cmt-toggle:focus-visible .cmt-track{outline:.045em solid oklch(0.9 0.09 88);outline-offset:.09em}
.cmt-track{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgb(3 6 16 / .86),rgb(21 28 50 / .86));
box-shadow:inset 0 .1em .17em rgb(0 0 0 / .8),inset 0 -.025em 0 rgb(255 255 255 / .09),0 0 0 .026em rgb(204 178 124 / .28),0 .06em .14em rgb(0 0 0 / .5)}
.cmt-fill{position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity .55s var(--cmt-ease) var(--d,0ms);
background:repeating-linear-gradient(116deg,transparent 0 .34em,rgb(255 232 176 / .17) .34em .45em),linear-gradient(180deg,color-mix(in oklab,var(--glow) 50%,black),color-mix(in oklab,var(--glow) 26%,black));
box-shadow:inset 0 .09em .15em rgb(0 0 0 / .5),inset 0 -.03em .05em rgb(255 255 255 / .2),0 0 0 .026em rgb(238 208 142 / .72),0 0 1em -.1em var(--glow)}
.cmt-toggle[aria-checked="true"] .cmt-fill{opacity:1}
.cmt-knob{position:absolute;left:-.07em;bottom:-.07em;width:1.06em;height:1.484em;pointer-events:none;transition:transform .56s var(--cmt-ease) var(--d,0ms)}
.cmt-toggle[aria-checked="true"] .cmt-knob{transform:translateX(1.28em)}
.cmt-halo{position:absolute;left:50%;bottom:.53em;width:2.3em;height:2.3em;margin:0 0 -1.15em -1.15em;border-radius:50%;opacity:0;
background:radial-gradient(closest-side,color-mix(in oklab,var(--glow) 78%,transparent),transparent 74%);transition:opacity .7s ease var(--d,0ms)}
.cmt-toggle[aria-checked="true"] .cmt-halo{opacity:.62}
.cmt-toggle:hover .cmt-halo,.cmt-toggle:focus-visible .cmt-halo{opacity:.4}
.cmt-toggle[aria-checked="true"]:hover .cmt-halo{opacity:.9}
.cmt-contact{position:absolute;left:50%;bottom:-.02em;width:1em;height:.3em;margin-left:-.44em;border-radius:50%;background:radial-gradient(closest-side,rgb(0 0 0 / .62),transparent)}
.cmt-lift{position:absolute;inset:0;transform-origin:50% 70%;transition:transform .28s var(--cmt-ease)}
.cmt-toggle:hover .cmt-lift{transform:translateY(-.035em) scale(1.055)}
.cmt-toggle:active .cmt-lift{transform:scale(.97)}
.cmt-swing{position:absolute;inset:0;transform-origin:50% 9%}
.cmt-swing img,.cmt-bulb img,.cmt-star img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:contain;object-position:50% 100%;user-select:none;-webkit-user-drag:none}
.cmt-dim{filter:grayscale(1) sepia(.55) hue-rotate(178deg) contrast(.52) brightness(.4)}
.cmt-lit{opacity:0;filter:brightness(1.05) saturate(1.06);transition:opacity .55s ease var(--d,0ms)}
[data-on="1"] > .cmt-lit,.cmt-toggle[aria-checked="true"] .cmt-lit{opacity:1}
.cmt-bulb{position:relative;flex:none;width:1em;height:.92em}
.cmt-bulb-body{position:absolute;left:50%;bottom:.15em;width:.62em;height:.752em;margin-left:-.31em}
.cmt-bulb .cmt-dim{filter:grayscale(1) sepia(.55) hue-rotate(178deg) contrast(.5) brightness(.3)}
.cmt-bulb-halo{position:absolute;left:50%;bottom:.46em;width:2em;height:2em;margin:0 0 -1em -1em;border-radius:50%;opacity:0;
background:radial-gradient(closest-side,rgb(255 206 128 / .7),rgb(255 180 90 / .2) 46%,transparent 72%);transition:opacity .7s ease var(--d,0ms)}
.cmt-bulb[data-on="1"] .cmt-bulb-halo{opacity:.85;animation:cmt-twinkle var(--tw,4s) ease-in-out var(--to,0s) infinite alternate}
@keyframes cmt-twinkle{from{transform:scale(.86)}to{transform:scale(1.08)}}
.cmt-star{position:relative;width:1.7em;height:1.66em;margin-bottom:-.12em;transition:transform .9s var(--cmt-ease) var(--d,0ms);transform:scale(.94) rotate(-7deg)}
.cmt-star[data-on="1"]{transform:none}
.cmt-star .cmt-dim{filter:grayscale(1) sepia(.5) hue-rotate(178deg) contrast(.7) brightness(.46)}
.cmt-star-halo{position:absolute;left:50%;top:52%;width:5em;height:5em;margin:-2.5em 0 0 -2.5em;border-radius:50%;opacity:0;
background:radial-gradient(closest-side,rgb(255 220 150 / .62),rgb(255 190 104 / .16) 44%,transparent 72%);transition:opacity 1s ease var(--d,0ms)}
.cmt-star[data-on="1"] .cmt-star-halo{opacity:1;animation:cmt-pulse 4.4s ease-in-out infinite alternate}
@keyframes cmt-pulse{from{transform:scale(.9)}to{transform:scale(1.07)}}
.cmt-master{position:relative;font-size:${MASTER_SCALE}em;margin-top:.74em;display:flex;align-items:center;justify-content:center}
.cmt-label{position:absolute;top:50%;translate:0 -50%;font-size:.3em;font-weight:600;letter-spacing:.24em;text-transform:uppercase;white-space:nowrap;
color:oklch(0.78 0.03 250 / .46);transition:color .7s ease,text-shadow .7s ease}
.cmt-label[data-active="1"]{color:oklch(0.95 0.035 88);text-shadow:0 0 1.2em rgb(255 210 140 / .5)}
.cmt-label[data-side="off"][data-active="1"]{color:oklch(0.9 0.02 250);text-shadow:none}
.cmt-snow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2.4s ease}
.cmt-snow[data-on="1"]{opacity:1}
.cmt-flake{position:absolute;top:-3%;border-radius:50%;background:radial-gradient(closest-side,rgb(255 255 255 / .95),rgb(255 255 255 / .35) 55%,transparent);
animation:cmt-fall var(--ft) linear var(--fd) infinite;animation-play-state:paused;will-change:transform}
.cmt-snow[data-on="1"] .cmt-flake{animation-play-state:running}
@keyframes cmt-fall{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--fx),var(--fall),0)}}
@media (prefers-reduced-motion:reduce){
.cmt-root *,.cmt-root *::before,.cmt-root *::after{animation:none !important;transition:none !important}
.cmt-snow{display:none}
}
`;

function hash(n: number) {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453;
  return v - Math.floor(v);
}

function coprimeStep(n: number) {
  for (let step = 5; step > 1; step -= 1) {
    let a = step;
    let b = n;
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    if (a === 1) return step;
  }
  return 1;
}

type KnobProps = {
  ornament: ToggleOrnament | undefined;
  on: boolean;
  delay: number;
};

function Knob({ ornament, on, delay }: KnobProps) {
  const swing = React.useRef(null as HTMLSpanElement | null);
  const first = React.useRef(true);
  const wait = React.useRef(delay);
  wait.current = delay;
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const node = swing.current;
    if (!node || typeof node.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dir = on ? -1 : 1;
    node.animate(
      [
        { transform: "rotate(0deg)" },
        { transform: `rotate(${dir * 13}deg)`, offset: 0.28 },
        { transform: `rotate(${dir * -6}deg)`, offset: 0.62 },
        { transform: `rotate(${dir * 2}deg)`, offset: 0.84 },
        { transform: "rotate(0deg)" },
      ],
      { duration: 980, delay: wait.current, easing: "cubic-bezier(.3,.6,.3,1)" },
    );
  }, [on]);
  return (
    <span className="cmt-knob">
      <span className="cmt-contact" />
      <span className="cmt-halo" />
      <span className="cmt-lift">
        <span ref={swing} className="cmt-swing">
          {ornament ? (
            <>
              <img className="cmt-dim" src={ornament.src} alt="" draggable={false} />
              <img className="cmt-lit" src={ornament.src} alt="" draggable={false} />
            </>
          ) : null}
        </span>
      </span>
    </span>
  );
}

export function ChristmasToggleTree({
  ornaments,
  masterOrnament,
  star,
  bulb,
  bulbLit,
  backdrop,
  backdropLit,
  rows = 7,
  checked,
  defaultChecked = false,
  onCheckedChange,
  label = "Christmas mode",
  offLabel = "Work",
  onLabel = "Christmas",
  snow = true,
  maxUnit = 64,
  copyMaxWidth = 440,
  children,
  className,
  style,
  ref,
  ...rest
}: ChristmasToggleTreeProps) {
  const rootRef = React.useRef(null as HTMLElement | null);
  const copyRef = React.useRef(null as HTMLDivElement | null);
  const treeRef = React.useRef(null as HTMLDivElement | null);
  const timer = React.useRef(0);
  const [inner, setInner] = React.useState(defaultChecked);
  const controlled = checked !== undefined;
  const current = controlled ? checked : inner;
  const [box, setBox] = React.useState({ w: 0, h: 0, cw: 0, ch: 0 });
  const rowCount = Math.max(3, Math.min(9, Math.round(rows)));

  const layout = React.useMemo(() => {
    const cells = [] as Cell[];
    let toggles = 0;
    for (let row = 0; row < rowCount; row += 1) {
      const pattern = PATTERNS[row + 2] ?? "T";
      const ordered = row % 2 === 1 ? pattern.split("").reverse() : pattern.split("");
      const width = (row + 2) * PITCH - 0.2;
      let cursor = -width / 2;
      ordered.forEach((mark, col) => {
        const span = mark === "T" ? 2 : 1;
        const size = span * PITCH - 0.2;
        const kind = mark === "T" ? "toggle" : "bulb";
        cells.push({ kind, row, col, index: kind === "toggle" ? toggles : -1, x: cursor + size / 2 });
        if (kind === "toggle") toggles += 1;
        cursor += size + 0.2;
      });
    }
    return { cells, toggles };
  }, [rowCount]);

  const [lit, setLit] = React.useState(() => new Array(layout.toggles).fill(current) as boolean[]);
  const [cascade, setCascade] = React.useState("" as "" | "up" | "down");
  const [glowing, setGlowing] = React.useState(current);
  const [focus, setFocus] = React.useState(0);
  const previous = React.useRef(current);

  React.useEffect(() => {
    setLit((old) => (old.length === layout.toggles ? old : (new Array(layout.toggles).fill(previous.current) as boolean[])));
  }, [layout.toggles]);

  React.useEffect(() => {
    if (previous.current === current) return;
    previous.current = current;
    setCascade(current ? "up" : "down");
    setGlowing(current);
    setLit(new Array(layout.toggles).fill(current) as boolean[]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCascade(""), rowCount * 120 + 1500);
  }, [current, layout.toggles, rowCount]);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const setRefs = React.useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref && typeof ref === "object") (ref as React.MutableRefObject<HTMLElement | null>).current = node;
    },
    [ref],
  );

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const copy = copyRef.current;
      setBox({ w: root.clientWidth, h: root.clientHeight, cw: copy ? copy.offsetWidth : 0, ch: copy ? copy.offsetHeight : 0 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (copyRef.current) observer.observe(copyRef.current);
    return () => observer.disconnect();
  }, []);

  const hasCopy = children !== undefined && children !== null && children !== false;
  const wide = hasCopy && box.w >= (copyMaxWidth > 440 ? 1180 : 700) && box.w > box.h * 1.05;
  const pad = Math.max(16, Math.min(box.w, box.h) * 0.045);
  const gap = wide ? Math.max(28, box.w * 0.05) : Math.max(14, box.h * 0.028);
  const treeW = Math.max((rowCount + 1) * PITCH - 0.2, 10.4) + 0.3;
  const treeH = 1.56 + rowCount * ROW_PITCH + 0.74 * MASTER_SCALE + 0.92 * MASTER_SCALE + 0.34;
  const availW = wide ? box.w - box.cw - gap - pad * 2 : box.w - pad * 2;
  const availH = wide || !hasCopy ? box.h - pad * 2 : box.h - box.ch - gap - pad * 2;
  const unit = box.w > 0 ? Math.max(12, Math.min(availW / treeW, availH / treeH, maxUnit)) : 0;

  const delayFor = (row: number, col: number) => {
    if (cascade === "up") return (rowCount - 1 - row) * 120 + col * 46 + 260;
    if (cascade === "down") return row * 92 + col * 34 + 160;
    return 0;
  };
  const starDelay = cascade === "up" ? rowCount * 120 + 380 : 0;
  const step = coprimeStep(Math.max(ornaments.length, 1));
  const toggleCells = layout.cells.filter((cell) => cell.kind === "toggle");

  const flip = (index: number) => setLit((old) => old.map((value, i) => (i === index ? !value : value)));

  const setMaster = (next: boolean) => {
    if (!controlled) setInner(next);
    if (onCheckedChange) onCheckedChange(next);
  };

  const moveFocus = (index: number) => {
    setFocus(index);
    const tree = treeRef.current;
    if (!tree) return;
    const node = tree.querySelector(`[data-cmt-toggle="${index}"]`);
    if (node instanceof HTMLElement) node.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const here = toggleCells[focus];
    if (!here) return;
    let next = -1;
    if (event.key === "ArrowRight") next = Math.min(focus + 1, toggleCells.length - 1);
    if (event.key === "ArrowLeft") next = Math.max(focus - 1, 0);
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = toggleCells.length - 1;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const targetRow = here.row + (event.key === "ArrowDown" ? 1 : -1);
      let best = Infinity;
      toggleCells.forEach((cell, i) => {
        if (cell.row !== targetRow) return;
        const distance = Math.abs(cell.x - here.x);
        if (distance < best) {
          best = distance;
          next = i;
        }
      });
    }
    if (next < 0) return;
    event.preventDefault();
    moveFocus(next);
  };

  const side = Math.max(box.w, box.h);
  const portrait = box.h > box.w;
  const bgStyle = {
    width: side,
    height: side,
    transform: `translate(-50%, -50%)${portrait ? " rotate(90deg)" : ""}`,
  };
  const rowsOut = [] as React.ReactNode[];
  for (let row = 0; row < rowCount; row += 1) {
    const items = layout.cells.filter((cell) => cell.row === row);
    rowsOut.push(
      <div key={row} className="cmt-row">
        {items.map((cell) => {
          const delay = delayFor(cell.row, cell.col);
          if (cell.kind === "bulb") {
            const seed = cell.row * 13 + cell.col * 7;
            return (
              <span
                key={cell.col}
                className="cmt-bulb"
                aria-hidden="true"
                data-on={glowing ? "1" : "0"}
                style={{ "--d": `${delay}ms`, "--tw": `${(3.2 + hash(seed) * 2.6).toFixed(2)}s`, "--to": `${(-hash(seed + 3) * 4).toFixed(2)}s` } as React.CSSProperties}
              >
                <span className="cmt-bulb-halo" />
                <span className="cmt-bulb-body" data-on={glowing ? "1" : "0"}>
                  {bulb ? <img className="cmt-dim" src={bulb} alt="" draggable={false} /> : null}
                  {bulbLit ?? bulb ? <img className="cmt-lit" src={bulbLit ?? bulb} alt="" draggable={false} /> : null}
                </span>
              </span>
            );
          }
          const ornament = ornaments.length > 0 ? ornaments[(cell.index * step + 1) % ornaments.length] : undefined;
          const on = lit[cell.index] ?? false;
          return (
            <button
              key={cell.col}
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={`Row ${cell.row + 1}, light ${cell.col + 1}`}
              className="cmt-toggle"
              data-cmt-toggle={cell.index}
              tabIndex={cell.index === focus ? 0 : -1}
              onFocus={() => setFocus(cell.index)}
              onClick={() => flip(cell.index)}
              style={{ "--glow": ornament ? ornament.glow : "oklch(0.8 0.12 85)", "--d": `${delay}ms` } as React.CSSProperties}
            >
              <span className="cmt-track" />
              <span className="cmt-fill" />
              <Knob ornament={ornament} on={on} delay={delay} />
            </button>
          );
        })}
      </div>,
    );
  }

  const master = masterOrnament ?? ornaments[0];

  return (
    <section
      ref={setRefs}
      className={["cmt-root", className].filter(Boolean).join(" ")}
      data-checked={current ? "true" : "false"}
      style={
        {
          position: "relative",
          isolation: "isolate",
          display: "flex",
          flexDirection: wide ? "row" : "column",
          alignItems: "center",
          justifyContent: "center",
          gap,
          width: "100%",
          minHeight: "100svh",
          padding: pad,
          boxSizing: "border-box",
          overflow: "clip",
          backgroundColor: backdrop ? "oklch(0.17 0.035 262)" : undefined,
          color: "oklch(0.94 0.02 250)",
          "--fall": `${Math.round(box.h * 1.08)}px`,
          ...style,
        } as React.CSSProperties
      }
      {...rest}
    >
      <style>{STYLE}</style>
      {backdrop && side > 0 ? <div aria-hidden="true" className="cmt-bg" style={{ ...bgStyle, backgroundImage: `url(${backdrop})` }} /> : null}
      {backdropLit && side > 0 ? (
        <div aria-hidden="true" className="cmt-bg cmt-fade" style={{ ...bgStyle, backgroundImage: `url(${backdropLit})`, opacity: current ? 1 : 0 }} />
      ) : null}
      {backdrop ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: "radial-gradient(62% 62% at 50% 50%, oklch(0.15 0.035 262 / .72), oklch(0.15 0.035 262 / .2) 70%, transparent)",
          }}
        />
      ) : null}
      <div
        aria-hidden="true"
        className="cmt-fade"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: current ? 1 : 0,
          background: `radial-gradient(${wide ? "34% 56% at 68% 52%" : "70% 44% at 50% 58%"}, rgb(255 190 110 / .15), transparent 72%)`,
        }}
      />
      {snow && box.h > 0 ? (
        <div aria-hidden="true" className="cmt-snow" data-on={current ? "1" : "0"}>
          {Array.from({ length: FLAKES }, (_unused, i) => {
            const size = 2 + hash(i) * 5;
            return (
              <span
                key={i}
                className="cmt-flake"
                style={
                  {
                    left: `${(hash(i + 40) * 100).toFixed(1)}%`,
                    width: size,
                    height: size,
                    opacity: 0.25 + hash(i + 80) * 0.55,
                    "--ft": `${(9 + hash(i + 120) * 10).toFixed(1)}s`,
                    "--fd": `${(-hash(i + 160) * 19).toFixed(1)}s`,
                    "--fx": `${((hash(i + 200) - 0.5) * 120).toFixed(0)}px`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      ) : null}
      {hasCopy ? (
        <div ref={copyRef} style={{ position: "relative", flex: "none", width: wide ? `min(${copyMaxWidth > 440 ? 62 : 44}%, ${copyMaxWidth}px)` : "100%", maxWidth: copyMaxWidth }}>
          {children}
        </div>
      ) : null}
      {unit > 0 ? (
        <div ref={treeRef} className="cmt-tree" style={{ fontSize: unit, width: `${treeW}em` }}>
          {star ? (
            <span className="cmt-star" aria-hidden="true" data-on={glowing ? "1" : "0"} style={{ "--d": `${starDelay}ms` } as React.CSSProperties}>
              <span className="cmt-star-halo" />
              <img className="cmt-dim" src={star} alt="" draggable={false} />
              <img className="cmt-lit" src={star} alt="" draggable={false} />
            </span>
          ) : null}
          <div role="group" aria-label="Tree lights" onKeyDown={onKeyDown}>
            {rowsOut}
          </div>
          <div className="cmt-master">
            <span className="cmt-label" data-side="off" data-active={current ? "0" : "1"} style={{ right: "calc(100% + 1.5em)" }}>
              {offLabel}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={current}
              aria-label={label}
              className="cmt-toggle"
              data-cmt-master=""
              onClick={() => setMaster(!current)}
              style={{ "--glow": master ? master.glow : "oklch(0.82 0.13 85)" } as React.CSSProperties}
            >
              <span className="cmt-track" />
              <span className="cmt-fill" />
              <Knob ornament={master} on={current} delay={0} />
            </button>
            <span className="cmt-label" data-side="on" data-active={current ? "1" : "0"} style={{ left: "calc(100% + 1.5em)" }}>
              {onLabel}
            </span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ChristmasToggleTree;