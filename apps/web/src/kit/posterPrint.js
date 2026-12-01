// Prints a picture across sheets, for the Poster maker and Bubble letters printed big: a first page on
// putting it together (with a map of the sheets), then each sheet with its part of the picture, its name,
// dashed lines to cut along and dotted lines where its neighbour's edge goes.
import { printPages, esc } from './printPages.js';
import { MARGIN } from './data/poster.js';
import { t, tl, currentLocale } from './i18n.js';

/** "57 × 76 cm" */
export const posterSize = (poster) => t('widgets.poster.size', { w: Math.round(poster.w / 10).toLocaleString(currentLocale()), h: Math.round(poster.h / 10).toLocaleString(currentLocale()) });

export function printPoster({ url, layout, title, win }) {
  const { area, poster, paper, tiles, across, down, overlap } = layout;
  const mm = (v) => `${v.toFixed(2)}mm`;
  const many = tiles.length > 1;
  const sheet = (tile) => {
    const lines = [
      ...(many && (!overlap || tile.col) ? ['<i class="cut" style="left:0;top:0;bottom:0;border-left-width:.3mm"></i>'] : []),
      ...(many && (!overlap || tile.row) ? ['<i class="cut" style="left:0;right:0;top:0;border-top-width:.3mm"></i>'] : []),
      ...(many && !overlap ? ['<i class="cut" style="right:0;top:0;bottom:0;border-right-width:.3mm"></i>', '<i class="cut" style="left:0;right:0;bottom:0;border-bottom-width:.3mm"></i>'] : []),
      ...(overlap && tile.col < across - 1 ? [`<i class="glue" style="left:${mm(area.w - overlap)};top:0;bottom:0;border-left-width:.3mm"></i>`] : []),
      ...(overlap && tile.row < down - 1 ? [`<i class="glue" style="top:${mm(area.h - overlap)};left:0;right:0;border-top-width:.3mm"></i>`] : []),
    ].join('');
    const name = many ? `<p class="name">${esc(t('widgets.poster.sheetName', { name: tile.name, col: String.fromCharCode(65 + tile.col), row: tile.row + 1 }))} · ${esc(title)}</p>` : '';
    return `<section class="page"><div class="sheet" style="width:${mm(area.w)};height:${mm(area.h)}"><img src="${esc(url)}" alt="" style="left:${mm(-tile.x)};top:${mm(-tile.y)};width:${mm(poster.w)};height:${mm(poster.h)}">${lines}</div>${name}</section>`;
  };
  // the map: the whole grid of sheets, the picture behind it, each sheet's name
  const gridW = poster.w, gridH = down * (area.h - overlap) + overlap;
  const map = `<div class="map" style="aspect-ratio:${(gridW / gridH).toFixed(4)}"><img src="${esc(url)}" alt="" style="width:100%;height:${((poster.h / gridH) * 100).toFixed(3)}%">${tiles.map((tile) => `<b style="left:${((tile.x / gridW) * 100).toFixed(3)}%;top:${((tile.y / gridH) * 100).toFixed(3)}%;width:${((area.w / gridW) * 100).toFixed(3)}%;height:${((area.h / gridH) * 100).toFixed(3)}%">${tile.name}</b>`).join('')}</div>`;
  const guide = many ? `<section class="page guide"><h1>${esc(t('widgets.poster.guideTitle', { across, down, size: posterSize(poster) }))}</h1>${map}<ol>${tl(overlap ? 'widgets.poster.guideSteps' : 'widgets.poster.guideStepsEdge').map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>` : '';
  const css = `.page{box-sizing:border-box;width:${mm(paper.w)};height:${mm(paper.h - 0.6)};padding:${MARGIN}mm;break-after:page;overflow:hidden}.page:last-child{break-after:auto}`
    + '.sheet{position:relative;overflow:hidden}.sheet img{position:absolute;max-width:none}'
    + '.cut,.glue{position:absolute;border:0 dashed #555}.glue{border-style:dotted;border-color:#888}'
    + '.name{margin:1.5mm 0 0;font-size:8pt;color:#666}'
    + ".guide h1{font:800 18pt/1.2 'Plus Jakarta Sans',sans-serif;margin:0 0 6mm}.guide ol{font-size:12pt;line-height:1.45;padding-left:6mm}.guide li{margin-bottom:2.5mm}"
    + '.map{position:relative;max-width:100%;max-height:55%;margin:0 auto 7mm;overflow:hidden;outline:.4mm solid #999}.map img{position:absolute;left:0;top:0;opacity:.45}'
    + ".map b{position:absolute;box-sizing:border-box;border:.3mm solid #333;display:grid;place-items:center;font:800 11pt 'Plus Jakarta Sans',sans-serif;color:#1d2530}";
  const size = `${layout.paperName === 'a4' ? 'A4' : 'letter'} ${layout.landscape ? 'landscape' : 'portrait'}`;
  return printPages({ title, size, css, body: guide + tiles.map(sheet).join(''), ...(win ? { win } : {}) });
}
