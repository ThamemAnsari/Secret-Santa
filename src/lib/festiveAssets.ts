// Self-contained SVG data-URL assets for AdventCalendarHero and ChristmasToggleTree.
// Using data URLs guarantees instant loading, offline PWA support, and zero external dependencies.

function svgUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const FESTIVE_STAR = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="g" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#FFFBEB"/>
      <stop offset="45%" stop-color="#FCD34D"/>
      <stop offset="100%" stop-color="#B45309"/>
    </radialGradient>
  </defs>
  <polygon points="60,6 74,42 112,44 82,68 92,106 60,84 28,106 38,68 8,44 46,42" fill="url(#g)" stroke="#FEF3C7" stroke-width="2" stroke-linejoin="round"/>
</svg>
`);

export const FESTIVE_BULB = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80">
  <rect x="22" y="6" width="16" height="12" rx="3" fill="#78716C"/>
  <path d="M18 22 C18 14,42 14,42 22 C46 34,48 48,40 62 C35 70,25 70,20 62 C12 48,14 34,18 22 Z" fill="#FDE68A" stroke="#F59E0B" stroke-width="2"/>
</svg>
`);

export const FESTIVE_BULB_LIT = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80">
  <defs>
    <radialGradient id="b" cx="50%" cy="55%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="50%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </radialGradient>
  </defs>
  <rect x="22" y="6" width="16" height="12" rx="3" fill="#A8A29E"/>
  <path d="M18 22 C18 14,42 14,42 22 C46 34,48 48,40 62 C35 70,25 70,20 62 C12 48,14 34,18 22 Z" fill="url(#b)"/>
</svg>
`);

function makeBauble(c1: string, c2: string, cap = '#D97706'): string {
  return svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 112">
  <defs>
    <radialGradient id="o" cx="35%" cy="32%" r="65%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.9"/>
      <stop offset="28%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </radialGradient>
  </defs>
  <circle cx="40" cy="14" r="6" fill="none" stroke="${cap}" stroke-width="3"/>
  <rect x="31" y="18" width="18" height="11" rx="3" fill="${cap}"/>
  <circle cx="40" cy="68" r="34" fill="url(#o)"/>
  <ellipse cx="29" cy="54" rx="7" ry="12" transform="rotate(-24 29 54)" fill="#FFFFFF" fill-opacity="0.28"/>
</svg>
`);
}

export const TREE_ORNAMENTS = [
  { src: makeBauble('#EF4444', '#7F1D1D'), glow: 'oklch(0.66 0.22 25)' },
  { src: makeBauble('#FBBF24', '#92400E'), glow: 'oklch(0.82 0.16 82)' },
  { src: makeBauble('#22C55E', '#14532D'), glow: 'oklch(0.72 0.17 150)' },
  { src: makeBauble('#FDE68A', '#B45309'), glow: 'oklch(0.86 0.12 88)' },
  { src: makeBauble('#F87171', '#991B1B'), glow: 'oklch(0.68 0.2 22)' },
  { src: makeBauble('#34D399', '#065F46'), glow: 'oklch(0.74 0.14 162)' },
];

export const TOGGLE_BACKDROP = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="55%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#060A14"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="1200" fill="url(#bg)"/>
</svg>
`);

export const TOGGLE_BACKDROP_LIT = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">
  <defs>
    <radialGradient id="bgl" cx="62%" cy="48%" r="65%">
      <stop offset="0%" stop-color="#3B1D1A"/>
      <stop offset="45%" stop-color="#1A2E22"/>
      <stop offset="100%" stop-color="#090D16"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="1200" fill="url(#bgl)"/>
</svg>
`);

// Advent Calendar door & inside textures
const DOOR_PALETTES = [
  { bg1: '#991B1B', bg2: '#7F1D1D', border: '#FDE68A', ink: 'gold' as const },
  { bg1: '#166534', bg2: '#14532D', border: '#FDE68A', ink: 'cream' as const },
  { bg1: '#B45309', bg2: '#78350F', border: '#FEF3C7', ink: 'cream' as const },
  { bg1: '#F5E6D3', bg2: '#E7D1B5', border: '#B91C1C', ink: 'dark' as const },
];

function makeDoorSvg(bg1: string, bg2: string, border: string): string {
  return svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="d" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#d)"/>
  <rect x="6" y="6" width="88" height="88" rx="4" fill="none" stroke="${border}" stroke-opacity="0.35" stroke-width="1.5"/>
</svg>
`);
}

function makeInsideSvg(hasWishes: boolean): string {
  return svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <radialGradient id="in" cx="50%" cy="50%" r="65%">
      <stop offset="0%" stop-color="${hasWishes ? '#451A03' : '#292524'}"/>
      <stop offset="100%" stop-color="#1C1917"/>
    </radialGradient>
  </defs>
  <rect width="100" height="100" fill="url(#in)"/>
  ${
    hasWishes
      ? `<circle cx="50" cy="50" r="24" fill="#F59E0B" fill-opacity="0.2"/>
         <path d="M50 28 L55 43 L70 43 L58 52 L62 67 L50 58 L38 67 L42 52 L30 43 L45 43 Z" fill="#FDE68A"/>`
      : `<circle cx="50" cy="50" r="14" fill="#78716C" fill-opacity="0.25"/>`
  }
</svg>
`);
}

export const ADVENT_BACKDROP = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
  <defs>
    <radialGradient id="ab" cx="62%" cy="48%" r="70%">
      <stop offset="0%" stop-color="#291714"/>
      <stop offset="55%" stop-color="#171211"/>
      <stop offset="100%" stop-color="#0C0908"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="900" fill="url(#ab)"/>
</svg>
`);

export const ADVENT_DOORS = DOOR_PALETTES.map((p) => ({
  door: makeDoorSvg(p.bg1, p.bg2, p.border),
  ink: p.ink,
  paper: p.bg2,
}));

export const TRANSPARENT_PIXEL = svgUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" viewBox="0 0 1 1"></svg>
`);

export const ADVENT_INSIDE_WITH_WISH = makeInsideSvg(true);
export const ADVENT_INSIDE_EMPTY = makeInsideSvg(false);
