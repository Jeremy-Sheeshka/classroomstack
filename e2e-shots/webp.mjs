// A screenshot of the page as a 960 × 600 WebP for the site, made by the browser itself.
export async function siteWebp(page, { width = 960, height = 600, quality = 0.82, clip } = {}) {
  const png = await page.screenshot({ clip });
  const webp = await page.evaluate(async ([b64, width, height, quality]) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const g = canvas.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    return new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
  }, [png.toString('base64'), width, height, quality]);
  return Buffer.from(webp, 'base64');
}

/** What the site's pictures hide: the solo bar and toasts, with a slim margin round the tool. */
export const SITE_STYLE = '.solo-bar, .toast-host, .toasts { display: none !important; } .solo-stage { padding: 12px !important; }';
