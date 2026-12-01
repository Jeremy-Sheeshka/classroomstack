// Quiz board questions, written one per line as "Category | Points | Question | Answer" (or pasted from
// a spreadsheet, with tabs between the columns). Up to six categories of up to six questions; each
// category is sorted by points. A .csv file is turned into the same lines by quizTextFromRows.
export const MAX = 6;

export function parseQuiz(text) {
  const categories = [];
  const byName = new Map();
  String(text || '').split(/\r?\n/).forEach((raw, line) => {
    const parts = raw.split(/\s*[|\t]\s*/).map((x) => x.trim());
    if (parts.length < 3 || !parts[0] || !parts[2]) return;
    const key = parts[0].toLowerCase();
    let cat = byName.get(key);
    if (!cat) {
      if (categories.length >= MAX) return;
      cat = { name: parts[0], tiles: [] };
      byName.set(key, cat);
      categories.push(cat);
    }
    if (cat.tiles.length >= MAX) return;
    const points = Number.parseInt(parts[1], 10);
    cat.tiles.push({ id: 'q' + line, points: points > 0 ? points : (cat.tiles.length + 1) * 100, question: parts[2], answer: parts.slice(3).join(' | ') });
  });
  for (const cat of categories) cat.tiles.sort((a, b) => a.points - b.points);
  return categories;
}

/** Rows read from a spreadsheet file → the board's own lines. A header row ("Category, Points…") is skipped. */
export function quizTextFromRows(rows) {
  const body = rows.length && /^categor/i.test(rows[0][0] || '') ? rows.slice(1) : rows;
  return body.filter((r) => r.length >= 3).map((r) => r.slice(0, 4).map((c) => String(c).replace(/\s*[|\r\n\t]+\s*/g, ' ').trim()).join(' | ')).join('\n');
}
