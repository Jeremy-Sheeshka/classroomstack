// Our own made-up things for the tools' pictures to show: a sheet to colour in for the poster maker, and a
// class's web page for the Website tool. Drawn here, so nothing in a picture is anyone else's.

const tree = (x, y, h) => {
  const w = h * 0.5;
  const tier = (top, width, height) => `<path d="M${x},${top} L${x + width / 2},${top + height} Q${x + width / 4},${top + height - 14} ${x},${top + height} Q${x - width / 4},${top + height - 14} ${x - width / 2},${top + height} Z"/>`;
  return `<path d="M${x - 11},${y} v-46 h22 v46 Z"/>` + tier(y - h * 0.62, w, h * 0.5) + tier(y - h * 0.84, w * 0.78, h * 0.42) + tier(y - h, w * 0.56, h * 0.34);
};
const cloud = (x, y, k) => `<path transform="translate(${x},${y}) scale(${k})" d="M0,60 a42,42 0 0 1 14,-82 a58,58 0 0 1 108,-14 a46,46 0 0 1 70,40 a30,30 0 0 1 -4,56 Z"/>`;
const waves = Array.from({ length: 5 }, (_, r) => {
  const y = 830 + r * 74, shift = r % 2 ? -60 : 0;
  return `<path d="M${shift - 20},${y}` + Array.from({ length: 15 }, () => ' q60,-52 120,0').join('') + '"/>';
}).join('');

/** A picture to colour in: mountains, trees, the sea and a leaping salmon. */
export const COLOURING_SHEET = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
<rect width="1600" height="1200" fill="#fff"/>
<clipPath id="in"><rect x="30" y="30" width="1540" height="1140"/></clipPath>
<g clip-path="url(#in)" fill="#fff" stroke="#111" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
  <circle cx="1240" cy="235" r="92"/>
  ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<path d="M${(1240 + 122 * Math.cos(a)).toFixed(0)},${(235 + 122 * Math.sin(a)).toFixed(0)} L${(1240 + (i % 2 ? 158 : 186) * Math.cos(a)).toFixed(0)},${(235 + (i % 2 ? 158 : 186) * Math.sin(a)).toFixed(0)}"/>`; }).join('')}
  ${cloud(170, 170, 1.15)}${cloud(760, 120, 0.9)}
  <path d="M-20,760 L230,470 L370,600 L620,250 L850,560 L985,430 L1200,640 L1390,470 L1640,740 V900 H-20 Z"/>
  <path d="M520,390 l42,36 40,-30 38,44 44,-38 48,30" fill="none"/><path d="M925,490 l30,26 32,-24 30,32 34,-20" fill="none"/><path d="M1330,525 l34,24 30,-26 34,32 36,-22" fill="none"/><path d="M172,538 l34,24 30,-24 34,30" fill="none"/>
  <path d="M620,250 L660,430 L610,560 L680,700" fill="none"/><path d="M985,430 L1010,570 L970,680" fill="none"/>
  <path d="M-20,800 Q220,690 480,770 T980,760 T1640,730 V960 H-20 Z"/>
  ${tree(130, 850, 330)}${tree(265, 880, 250)}${tree(1460, 870, 340)}${tree(1330, 890, 230)}
  <path d="M-20,832 H1640 V1200 H-20 Z" stroke="none"/>
  ${waves}
  <g transform="rotate(-20 780 800)">
    <path d="M520,810 L412,726 Q444,806 400,894 Z"/>
    <path d="M690,716 Q726,640 806,640 L822,708 Z"/><path d="M760,906 Q790,968 846,968 L834,888 Z"/>
    <path d="M500,810 C600,676 900,652 1070,806 C920,936 620,948 500,810 Z"/>
    <path d="M928,706 C888,764 890,842 938,898" fill="none"/>
    <circle cx="992" cy="778" r="15"/><circle cx="994" cy="778" r="4" fill="#111"/>
    <path d="M1024,826 q18,2 34,-12" fill="none"/>
    <path d="M600,790 q26,24 0,48 M668,758 q30,36 0,72 M668,838 q22,18 0,38 M740,742 q32,40 0,80 M740,830 q26,24 0,48 M812,734 q34,42 0,86 M812,826 q28,26 0,52" fill="none"/>
  </g>
  <path d="M470,1010 q-34,-56 0,-104 q34,48 0,104 Z"/><path d="M392,1000 q-22,-38 0,-72 q22,34 0,72 Z"/><path d="M552,1016 q-22,-38 0,-72 q22,34 0,72 Z"/>
</g>
<rect x="30" y="30" width="1540" height="1140" fill="none" stroke="#111" stroke-width="12"/>
</svg>`;

/** A made-up class's page about the salmon eggs in its classroom, at a made-up address. */
export const CLASS_PAGE_URL = 'https://ourclass.example/salmon';
export const CLASS_PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Salmon in our classroom</title>
<style>
  * { box-sizing: border-box; margin: 0 }
  body { font: 500 17px/1.4 system-ui, sans-serif; color: #0f3b4a; background: #e8f6f9; min-height: 100vh; display: flex; flex-direction: column }
  header { display: flex; gap: 22px; align-items: center; padding: 12px 26px; background: #0f5f73; color: #fff; font-weight: 700 } header span { font-weight: 500; opacity: .85 }
  main { padding: 18px 26px 12px } h1 { font-size: 40px; line-height: 1.1; letter-spacing: -.01em } p { margin-top: 5px; font-size: 21px }
  svg { display: block; width: 100%; flex: 1; min-height: 0 }
</style>
<header>Division 3 <span>Our tank</span><span>Journal</span><span>Photos</span></header>
<main><h1>Salmon in our classroom</h1><p>Day 41: the eggs have eyes!</p></main>
<svg viewBox="0 0 800 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect width="800" height="250" fill="#9fd8e6"/><rect width="800" height="18" fill="#c9edf5"/>
  ${Array.from({ length: 34 }, (_, i) => `<ellipse cx="${12 + i * 24}" cy="${240 - (i % 3) * 6}" rx="20" ry="14" fill="${['#8a9aa0', '#a9b6ba', '#6f8087'][i % 3]}"/>`).join('')}
  ${[[90, 186], [132, 178], [176, 190], [232, 172], [274, 188], [330, 182], [372, 168], [410, 190], [462, 180], [520, 188], [560, 172], [604, 190], [660, 180], [704, 190], [300, 150], [440, 148], [590, 142]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#f08a3c"/><circle cx="${x - 5}" cy="${y - 6}" r="4.5" fill="#f7b98a"/><circle cx="${x + 5}" cy="${y + 2}" r="4" fill="#3a1d10"/>`).join('')}
</svg></html>`;
