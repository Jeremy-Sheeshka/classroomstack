// A certificate as SVG, 11 by 8.5 inches on its side (100 units to the inch): one of a few designs of our
// own, a colour, the title, who it goes to, the award and what it's for, the date and who signed it. The
// same drawing shows on the board and prints, one to a page. Long words shrink to fit.
import { esc } from './printPages.js';

export const DESIGNS = ['classic', 'stars', 'ribbons', 'confetti'];
export const CERT_COLOURS = ['#2B5CE6', '#0F7A43', '#B3261E', '#7A3FC4', '#A86A00', '#0E7C86'];
const INK = '#1d2530';
const HEAD = "'Plus Jakarta Sans', Inter, sans-serif";

let probe = null;
/** The font size (up to `max`) at which the text fits `width` units. */
function fit(text, weight, family, max, width) {
  if (!text) return max;
  probe = probe || (typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null);
  let w100 = String(text).length * 60;
  if (probe) { probe.font = `${weight} 100px ${family}`; w100 = probe.measureText(String(text)).width; }
  return Math.min(max, Math.floor((100 * width) / Math.max(1, w100)));
}
const line = (x, y, text, { size, weight = 800, family = HEAD, fill = INK }) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${esc(family)}" font-weight="${weight}" font-size="${size}" fill="${fill}">${esc(text)}</text>`;

// a 5-pointed star, as a path around 0,0
function star(r, inner = 0.45) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    pts.push(`${(Math.cos(a) * k).toFixed(1)},${(Math.sin(a) * k).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}
function rosette(x, y, colour) {
  const teeth = [];
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI / 24) * i, k = i % 2 ? 54 : 62;
    teeth.push(`${(Math.cos(a) * k).toFixed(1)},${(Math.sin(a) * k).toFixed(1)}`);
  }
  return `<g transform="translate(${x} ${y})"><path d="M-30,30 L-52,112 L-33,100 L-17,118 L0,40Z M30,30 L52,112 L33,100 L17,118 L0,40Z" fill="${colour}"/><path d="M${teeth.join('L')}Z" fill="${colour}"/><circle r="44" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 5"/><path d="${star(26)}" fill="#fff"/></g>`;
}
function badge(x, y, colour) {
  return `<g transform="translate(${x} ${y})"><circle r="56" fill="${colour}"/><circle r="47" fill="none" stroke="#fff" stroke-width="3"/><path d="${star(30)}" fill="#fff"/></g>`;
}
// the same scatter every time, so a certificate prints as it showed
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

function frame(design, colour) {
  if (design === 'stars') {
    const stars = [];
    for (let x = 40; x <= 1060; x += 68) stars.push([x, 40], [x, 810]);
    for (let y = 108; y <= 742; y += 68) stars.push([40, y], [1060, y]);
    return `<rect x="0" y="0" width="1100" height="850" fill="${colour}" fill-opacity=".06"/>${stars.map(([x, y], i) => `<path d="${star(14)}" transform="translate(${x} ${y})" fill="${colour}" fill-opacity="${i % 2 ? 0.45 : 1}"/>`).join('')}<rect x="70" y="70" width="960" height="710" fill="none" stroke="${colour}" stroke-width="2"/>${badge(550, 690, colour)}`;
  }
  if (design === 'ribbons') {
    const corner = (t) => `<g transform="${t}"><polygon points="0,150 150,0 215,0 0,215" fill="${colour}"/><polygon points="0,245 245,0 262,0 0,262" fill="${colour}" fill-opacity=".45"/></g>`;
    return `${corner('')}${corner('rotate(180 550 425)')}<rect x="30" y="30" width="1040" height="790" fill="none" stroke="${colour}" stroke-width="3"/>${rosette(550, 676, colour)}`;
  }
  if (design === 'confetti') {
    const rnd = seeded(7);
    const palette = [colour, '#F6C631', '#EF4B3F', '#46B654', '#3A8EEA', '#F26CAD'];
    const bits = [];
    while (bits.length < 90) {
      const x = 20 + rnd() * 1060, y = 20 + rnd() * 810;
      if (x > 150 && x < 950 && y > 110 && y < 760) continue; // keep the words clear
      const c = palette[Math.floor(rnd() * palette.length)], r = (rnd() * 360).toFixed(0), k = Math.floor(rnd() * 3);
      bits.push(k === 0 ? `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(5 + rnd() * 5).toFixed(1)}" fill="${c}"/>`
        : k === 1 ? `<rect x="-5" y="-11" width="10" height="22" rx="2" fill="${c}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${r})"/>`
          : `<path d="M0,-10 L9,7 L-9,7Z" fill="${c}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${r})"/>`);
    }
    return `${bits.join('')}${badge(550, 690, colour)}`;
  }
  // classic: a double border with diamonds in its corners
  const diamonds = [[44, 44], [1056, 44], [44, 806], [1056, 806]].map(([x, y]) => `<rect x="-12" y="-12" width="24" height="24" transform="translate(${x} ${y}) rotate(45)" fill="${colour}"/>`).join('');
  return `<rect x="18" y="18" width="1064" height="814" fill="none" stroke="${colour}" stroke-width="12"/><rect x="44" y="44" width="1012" height="762" fill="none" stroke="${colour}" stroke-width="2.5"/>${diamonds}${rosette(550, 676, colour)}`;
}

/** The SVG markup for one certificate. Every piece of text is the teacher's (or a student's name). */
export function certificateSvg({ design = 'classic', colour: asked, title, lead, name, award, reason, date, dateLabel, signer, signLabel }) {
  const colour = /^#[0-9a-f]{6}$/i.test(asked || '') ? asked : CERT_COLOURS[0]; // it goes into the markup
  const words = [
    line(550, 205, title, { size: fit(title, 800, HEAD, 64, 820), fill: colour }),
    line(550, 285, lead, { size: 25, weight: 600, family: 'Inter, sans-serif', fill: '#5b6472' }),
    line(550, 392, name, { size: fit(name, 800, HEAD, 92, 800) }),
    `<line x1="230" y1="420" x2="870" y2="420" stroke="#c9ced6" stroke-width="2"/>`,
    line(550, 490, award, { size: fit(award, 800, HEAD, 46, 800), fill: colour }),
    reason ? line(550, 542, reason, { size: fit(reason, 500, 'Inter, sans-serif', 26, 780), weight: 500, family: 'Inter, sans-serif', fill: '#3d4652' }) : '',
    line(255, 698, date, { size: 22, weight: 600, family: 'Inter, sans-serif' }),
    `<line x1="140" y1="714" x2="370" y2="714" stroke="${INK}" stroke-width="1.5"/>`,
    line(255, 744, dateLabel, { size: 17, weight: 500, family: 'Inter, sans-serif', fill: '#6b7380' }),
    line(845, 698, signer, { size: fit(signer, 600, 'Inter, sans-serif', 22, 220), weight: 600, family: 'Inter, sans-serif' }),
    `<line x1="730" y1="714" x2="960" y2="714" stroke="${INK}" stroke-width="1.5"/>`,
    line(845, 744, signLabel, { size: 17, weight: 500, family: 'Inter, sans-serif', fill: '#6b7380' }),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 850" preserveAspectRatio="xMidYMid meet"><rect width="1100" height="850" fill="#fff"/>${frame(DESIGNS.includes(design) ? design : 'classic', colour)}${words}</svg>`;
}
