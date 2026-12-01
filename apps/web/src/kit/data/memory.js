// Memory match cards: three picture sets, or the teacher's own pairs written one per line as
// "cat | chat" (a word on one card, its match on the other) or a single word that matches itself.
export const PICTURE_SETS = {
  animals: ['🐻', '🦊', '🐸', '🐙', '🦉', '🐳', '🦀', '🐝', '🐢', '🦋', '🐧', '🐰'],
  food: ['🍎', '🍌', '🍇', '🥕', '🍓', '🍞', '🧀', '🍪', '🥦', '🍉', '🌽', '🍕'],
  weather: ['☀️', '🌧️', '⛅', '❄️', '🌈', '⚡', '🌪️', '🌫️', '☁️', '🌡️', '💨', '☔'],
};

export function parsePairs(text, max = 12) {
  const seen = new Set(), out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const [a = '', b = ''] = raw.split('|').map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 60));
    if (!a) continue;
    const pair = [a, b || a];
    const key = pair.join('|').toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pair);
    if (out.length >= max) break;
  }
  return out;
}
