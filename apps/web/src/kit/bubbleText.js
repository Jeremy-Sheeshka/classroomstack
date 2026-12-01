// Bubble letters: words drawn as puffy letters with a dark outline, each letter over the one before it,
// like hand-drawn ones. White to colour in, or in colours with a little shine and depth. Drawn on a canvas,
// for the board and for printing big (at any size: give the font size in pixels).
export const BUBBLE_LOOKS = {
  colourIn: ['#ffffff'],
  rainbow: ['#EF4B3F', '#F5922A', '#F6C631', '#46B654', '#3A8EEA', '#8E57DB'],
  blue: ['#4A90F0'],
  pink: ['#F26CAD'],
  green: ['#45B85A'],
  purple: ['#9363E0'],
};
const INK = '#1d2530';
const FONT = "'Plus Jakarta Sans', Inter, sans-serif";

/** Where each letter goes, at this font size: { width, height, letters: [{ ch, x, y, w }] } in pixels. */
export function layoutBubbles(ctx, lines, size) {
  ctx.font = `800 ${size}px ${FONT}`;
  const pad = size * 0.3; // how far a letter's puff and outline reach past it
  const gap = size * 0.04;
  const lineH = size * 1.2;
  const rows = lines.map((line) => {
    let x = 0;
    const letters = [...line].map((ch) => {
      const w = ctx.measureText(ch).width;
      const l = { ch, x, w };
      x += w + gap;
      return l;
    });
    return { letters, w: Math.max(0, x - gap) };
  });
  const inner = Math.max(1, ...rows.map((r) => r.w));
  const width = inner + pad * 2;
  const height = pad * 2 + (rows.length - 1) * lineH + size * 0.95;
  const letters = rows.flatMap((r, i) => r.letters.map((l) => ({ ...l, x: pad + (inner - r.w) / 2 + l.x, y: pad + i * lineH + size * 0.475 })));
  return { width, height, letters, size };
}

/** Draws a layout (from layoutBubbles, at the same size) on a context of at least its size. */
export function drawBubbles(ctx, layout, look = 'rainbow') {
  const { size } = layout;
  const colours = BUBBLE_LOOKS[look] || BUBBLE_LOOKS.rainbow;
  const plain = look === 'colourIn';
  const puff = size * 0.2;
  const line = Math.max(1.5, size * 0.05);
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  let n = 0;
  for (const l of layout.letters) {
    if (!l.ch.trim()) continue;
    const fill = colours[n++ % colours.length];
    if (!plain) { // depth: the outline again, a little down and to the right
      ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = puff + line * 2;
      ctx.strokeText(l.ch, l.x + size * 0.04, l.y + size * 0.05);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = puff + line * 2;
    ctx.strokeText(l.ch, l.x, l.y);
    ctx.strokeStyle = fill; ctx.fillStyle = fill; ctx.lineWidth = puff;
    ctx.strokeText(l.ch, l.x, l.y);
    ctx.fillText(l.ch, l.x, l.y);
    if (!plain) { // a shine on the top left
      ctx.fillStyle = 'rgba(255, 255, 255, .8)';
      ctx.beginPath();
      ctx.ellipse(l.x + l.w * 0.22, l.y - size * 0.26, size * 0.06, size * 0.03, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The words as a picture (a blob URL), about `widthPx` wide, for printing. */
export async function bubblePicture(lines, look, widthPx) {
  await document.fonts.load(`800 100px ${FONT}`).catch(() => null);
  const probe = document.createElement('canvas').getContext('2d');
  const base = layoutBubbles(probe, lines, 100);
  let size = (100 * widthPx) / base.width;
  const most = 16e6; // pixels: enough for a wall, without running a school computer out of memory
  if (base.width * base.height * (size / 100) ** 2 > most) size = 100 * Math.sqrt(most / (base.width * base.height));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const layout = layoutBubbles(ctx, lines, size);
  canvas.width = Math.ceil(layout.width);
  canvas.height = Math.ceil(layout.height);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawBubbles(ctx, layout, look);
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
  return { url: URL.createObjectURL(blob), ratio: layout.width / layout.height };
}
