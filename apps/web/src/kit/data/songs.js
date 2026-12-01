// Xylophone bars (C major, middle C up to the next C) in the usual boomwhacker colours, and simple
// songs to play along with. Every song here is a traditional or public-domain melody.
// A song is notes separated by spaces: a letter (C' is the high C), then how long it lasts in beats
// (no number = 1, / = half a beat).
export const BARS = [
  { note: 'C', solfege: 'do', freq: 261.63, colour: '#E5322D' },
  { note: 'D', solfege: 're', freq: 293.66, colour: '#F28C28' },
  { note: 'E', solfege: 'mi', freq: 329.63, colour: '#F5CB0C' },
  { note: 'F', solfege: 'fa', freq: 349.23, colour: '#8DC63F' },
  { note: 'G', solfege: 'sol', freq: 392.0, colour: '#109B8A' },
  { note: 'A', solfege: 'la', freq: 440.0, colour: '#7B4FBF' },
  { note: 'B', solfege: 'ti', freq: 493.88, colour: '#E04B9B' },
  { note: "C'", solfege: 'do', freq: 523.25, colour: '#E5322D' },
];

export const SONGS = [
  { id: 'hotCrossBuns', bpm: 100, notes: 'E D C2 E D C2 C/ C/ C/ C/ D/ D/ D/ D/ E D C2' },
  { id: 'mary', bpm: 110, notes: 'E D C D E E E2 D D D2 E G G2 E D C D E E E E D D E D C4' },
  { id: 'twinkle', bpm: 100, notes: 'C C G G A A G2 F F E E D D C2 G G F F E E D2 G G F F E E D2 C C G G A A G2 F F E E D D C2' },
  { id: 'ode', bpm: 110, notes: 'E E F G G F E D C C D E E1.5 D/ D2 E E F G G F E D C C D E D1.5 C/ C2' },
  { id: 'row', bpm: 300, notes: "C3 C3 C2 D1 E3 E2 D1 E2 F1 G6 C'1 C'1 C'1 G1 G1 G1 E1 E1 E1 C1 C1 C1 G2 F1 E2 D1 C6" },
];

/** "E D C2" → [{ bar: 2, beats: 1 }, { bar: 1, beats: 1 }, { bar: 0, beats: 2 }]. Unknown notes are skipped. */
export function parseSong(text) {
  const out = [];
  for (const token of String(text).trim().split(/\s+/)) {
    const m = token.match(/^([A-G])(')?(\/|\d+(?:\.\d+)?)?$/);
    if (!m) continue;
    const bar = BARS.findIndex((b) => b.note === m[1] + (m[2] || ''));
    if (bar < 0) continue;
    out.push({ bar, beats: m[3] === '/' ? 0.5 : m[3] ? Number(m[3]) : 1 });
  }
  return out;
}
