// Text a teacher typed "one per line" (checklist steps, stations, jobs, questions): each line stays
// whole, commas and all, trimmed, with blanks and repeats dropped. Names are different: use
// parseNames from core, where commas separate people.
export function lines(text, { max = 200, length = 300 } = {}) {
  const seen = new Set(), out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim().slice(0, length);
    const key = line.toLocaleLowerCase();
    if (!line || seen.has(key)) continue;
    seen.add(key);
    out.push(line);
    if (out.length >= max) break;
  }
  return out;
}
