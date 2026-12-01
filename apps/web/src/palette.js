// User-customisable palette. Persisted client-side (localStorage) so the
// local-first build remembers a teacher's look across sessions on the same machine.
export const PALETTE_DEFAULTS = {
  signal: '#2B5CE6',      // professional blue — primary accent
  ink: '#131722',         // near-black text
  bg: '#FBFBFC',          // cool off-white
  coral: '#F6E3DE',
  mint: '#DEEBE2',
  lavender: '#E5E7F5',
  sand: '#F4EBD9'
};

export const PALETTE_FIELDS = [
  { key: 'signal', label: 'Accent' },
  { key: 'ink', label: 'Text' },
  { key: 'bg', label: 'Background' },
  { key: 'coral', label: 'Coral' },
  { key: 'mint', label: 'Mint' },
  { key: 'lavender', label: 'Lavender' },
  { key: 'sand', label: 'Sand' }
];

const KEY = 'cs_palette_v1';

function shade(hex, amt) {
  const h = (hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const num = parseInt(full, 16);
  let r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
  if (amt < 0) { r = Math.round(r * (1 + amt)); g = Math.round(g * (1 + amt)); b = Math.round(b * (1 + amt)); }
  else { r = Math.round(r + (255 - r) * amt); g = Math.round(g + (255 - g) * amt); b = Math.round(b + (255 - b) * amt); }
  return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('');
}

export function loadPalette() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign({}, PALETTE_DEFAULTS, JSON.parse(raw));
  } catch { /* storage or network unavailable: keep defaults */ }
  return Object.assign({}, PALETTE_DEFAULTS);
}
export function savePalette(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage or network unavailable: keep defaults */ }
}
export function resetPalette() {
  try { localStorage.removeItem(KEY); } catch { /* storage or network unavailable: keep defaults */ }
  applyPalette(PALETTE_DEFAULTS);
}
export function applyPalette(p) {
  const root = document.documentElement.style;
  const map = { signal: '--signal', ink: '--ink', bg: '--bg', coral: '--coral', mint: '--mint', lavender: '--lavender', sand: '--sand' };
  for (const k of Object.keys(map)) if (p[k]) root.setProperty(map[k], p[k]);
  // derive a darker ink-strong from ink so the brand mark's back card stays cohesive
  if (p.ink) root.setProperty('--ink-strong', shade(p.ink, -0.22));
  // derive the accent's darker / mid / lighter shades — these drive the 3-card brand mark
  if (p.signal) {
    root.setProperty('--signal-ink',  shade(p.signal, -0.28));
    root.setProperty('--signal-mid',  shade(p.signal, -0.14));
    root.setProperty('--signal-soft', shade(p.signal, 0.88));
  }
}
export function paletteShades(signal) {
  return { ink: shade(signal, -0.28), mid: shade(signal, -0.14), soft: shade(signal, 0.88), strong: shade(signal, -0.4) };
}
