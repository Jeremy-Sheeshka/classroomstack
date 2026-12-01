// A wall poster from one picture, printed across several sheets: how many sheets down, which part of
// the picture each sheet shows, and how big it all comes out. Lengths are in millimetres. Each sheet keeps
// a white edge the printer can't reach, and a strip at the foot for its name (A1 is the top left; letters
// go across, numbers down). Neighbours overlap a little, so the picture lines up when they're taped.
export const PAPERS = { letter: { w: 215.9, h: 279.4 }, a4: { w: 210, h: 297 } };
export const MARGIN = 8;
export const LABEL = 6;
export const OVERLAP = 10;
export const MAX_ACROSS = 8;

/** { across, down, paper (its size), paperName, area (the picture's part of a sheet), poster, tiles: [{ row, col, name, x, y }] } */
export function plan({ ratio, across = 2, paper = 'letter', landscape = false, overlap = OVERLAP }) {
  const p = PAPERS[paper] || PAPERS.letter;
  const sheet = landscape ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
  const area = { w: sheet.w - 2 * MARGIN, h: sheet.h - 2 * MARGIN - LABEL };
  const n = Math.max(1, Math.min(MAX_ACROSS, Math.round(across) || 1));
  const poster = { w: n * area.w - (n - 1) * overlap };
  poster.h = poster.w / (ratio > 0 ? ratio : 1);
  const down = Math.max(1, Math.ceil((poster.h - overlap) / (area.h - overlap) - 1e-9));
  const tiles = [];
  for (let row = 0; row < down; row++) {
    for (let col = 0; col < n; col++) tiles.push({ row, col, name: String.fromCharCode(65 + col) + (row + 1), x: col * (area.w - overlap), y: row * (area.h - overlap) });
  }
  return { across: n, down, paper: sheet, paperName: PAPERS[paper] ? paper : 'letter', area, poster, overlap, landscape, tiles };
}

/** 'blurry' when the picture has too few pixels for the poster's width to look good on a wall. */
export function sharpness(pixelsAcross, posterWidthMm) {
  return pixelsAcross / (posterWidthMm / 25.4) < 30 ? 'blurry' : 'ok';
}
