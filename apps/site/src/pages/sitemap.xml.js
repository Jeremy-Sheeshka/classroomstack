// Every page on the site, for search engines. Built from the page files, so a new page is listed
// automatically; a page made for each tool (tools/[type].astro) is listed once per tool.
import { tools, serverTools } from '../site.js';

const pages = Object.keys(import.meta.glob('./**/*.astro'))
  .filter((p) => !p.includes('404') && !p.includes('['))
  .map((p) => p.replace(/^\.\//, '/').replace(/index\.astro$/, '').replace(/\.astro$/, '/'))
  .concat([...tools, ...serverTools].map((t) => `/tools/${t.type}/`));

export function GET({ site }) {
  const urls = pages.sort().map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'content-type': 'application/xml' } });
}
