// The rhythm builder's music: note values with their beats, where each sounds (onsets, in beats), the
// rhythm syllables used in many Canadian classrooms (ta, ti-ti, tika-tika), levels, random bars that
// always add up, and counting labels (1 + 2 e + a).

export const NOTES = {
  q: { beats: 1, onsets: [0], syllables: ['ta'] },
  e2: { beats: 1, onsets: [0, 0.5], syllables: ['ti', 'ti'] },
  qr: { beats: 1, onsets: [], syllables: ['sh'] },
  h: { beats: 2, onsets: [0], syllables: ['ta-a'] },
  hr: { beats: 2, onsets: [], syllables: ['sh-sh'] },
  s4: { beats: 1, onsets: [0, 0.25, 0.5, 0.75], syllables: ['ti', 'ka', 'ti', 'ka'] },
  dh: { beats: 3, onsets: [0], syllables: ['ta-a-a'] },
  w: { beats: 4, onsets: [0], syllables: ['ta-a-a-a'] },
  es: { beats: 1, onsets: [0, 0.5, 0.75], syllables: ['ti', 'ti', 'ka'] },
  se: { beats: 1, onsets: [0, 0.25, 0.5], syllables: ['ti', 'ka', 'ti'] },
  syn: { beats: 2, onsets: [0, 0.5, 1.5], syllables: ['ti', 'ta', 'ti'] },
};
/** What each level adds: start with ta, ti-ti and a rest; then longer notes; then sixteenths and the rest. */
export const LEVELS = [['q', 'e2', 'qr'], ['q', 'e2', 'qr', 'h', 'hr'], ['q', 'e2', 'qr', 'h', 'hr', 's4', 'dh', 'w'], Object.keys(NOTES)];

export const barBeats = (bar) => bar.reduce((n, id) => n + (NOTES[id] ? NOTES[id].beats : 0), 0);
export const fits = (bar, id, beats) => !!NOTES[id] && barBeats(bar) + NOTES[id].beats <= beats;

/** A random bar at a level that adds up to exactly `beats`, with at least one sound. */
export function randomBar(level, beats, rng = Math.random) {
  const pool = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))];
  for (let attempt = 0; attempt < 50; attempt++) {
    const bar = [];
    let left = beats;
    while (left > 0) {
      const options = pool.filter((id) => NOTES[id].beats <= left && !(id === 'w' && beats < 4));
      // short notes most of the time, so bars feel like rhythms, not long held notes
      const weighted = options.flatMap((id) => Array(NOTES[id].beats === 1 ? 3 : 1).fill(id));
      const id = weighted[Math.floor(rng() * weighted.length)];
      bar.push(id);
      left -= NOTES[id].beats;
    }
    if (bar.some((id) => NOTES[id].onsets.length)) return bar;
  }
  return Array(beats).fill('q');
}

const COUNT = { 0: '', 0.25: 'e', 0.5: '+', 0.75: 'a' };
/** The label under each sound (or rest) of a bar: syllables, or counting ("1", "+", "e", "a"). */
export function labelsFor(bar, mode) {
  let at = 0;
  return bar.map((id) => {
    const n = NOTES[id];
    let out;
    if (mode === 'counting') out = n.onsets.length ? n.onsets.map((o) => { const b = at + o; const frac = Math.round((b % 1) * 4) / 4; return frac === 0 ? String(Math.floor(b) + 1) : COUNT[frac]; }) : [`(${Math.floor(at) + 1})`];
    else if (mode === 'syllables') out = [...n.syllables];
    else out = [];
    at += n.beats;
    return out;
  });
}

/** Every sound in order: { at (beats from the start), bar, note, accent (the bar's first beat) }. */
export function schedule(bars, beats) {
  const out = [];
  bars.forEach((bar, b) => {
    let at = 0;
    bar.forEach((id, i) => {
      for (const o of NOTES[id].onsets) out.push({ at: b * beats + at + o, bar: b, note: i, accent: at + o === 0 });
      at += NOTES[id].beats;
    });
  });
  return out;
}
