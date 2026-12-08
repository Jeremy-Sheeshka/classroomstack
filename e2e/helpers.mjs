// Shared helpers for the end-to-end tests.
import { expect } from '@playwright/test';

/** Drag with real touch input (Chromium turns it into pointer events with pointerType "touch"). */
export async function touchDrag(page, from, to, steps = 8) {
  const client = await page.context().newCDPSession(page);
  const pt = (x, y) => [{ x: Math.round(x), y: Math.round(y), radiusX: 4, radiusY: 4, force: 1, id: 1 }];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(from.x, from.y) });
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x, y) });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export async function mouseDrag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** Drag with whatever this project uses (touch on the touch project, mouse otherwise). */
export async function drag(page, testInfo, from, to) {
  if (testInfo.project.use.hasTouch) return touchDrag(page, from, to);
  return mouseDrag(page, from, to);
}

/** Open the saved workspace with a brand-new stack open on its first screen. */
export async function newStack(page) {
  await page.goto('/?workspace');
  await expect(page.getByRole('heading', { name: 'My stacks' })).toBeVisible();
  await page.getByRole('button', { name: 'New stack' }).first().click();
  await expect(page.locator('.stack-tabs')).toBeVisible();
}

/** Reopen real workspace data through the same backup format used by earlier releases. */
export async function restoreWorkspaceBackup(page, prepare) {
  const { createMemoryStore, createRepo } = await import('@classroomstack/core');
  const { exportBackup } = await import('@classroomstack/core/backup');
  const store = createMemoryStore();
  await prepare(createRepo(store));
  const backup = Buffer.from(await exportBackup(store));
  await page.goto('/?workspace');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel('Backup file', { exact: true }).setInputFiles({ name: 'saved-work.zip', mimeType: 'application/zip', buffer: backup });
  await expect(page.getByText(/Added \d+ and updated \d+ items from the backup/)).toBeVisible();
}

/** The Paper bridge inquiry, as a teacher made it from the starter in an earlier release (the starters left the
 *  app with the December 2026 tool review), back from a backup and opened from My stacks. */
export async function openPaperBridge(page) {
  const { STARTER_TEMPLATES } = await import('@classroomstack/templates');
  const tpl = STARTER_TEMPLATES.find((x) => x.id === 'stem-paper-bridge');
  await restoreWorkspaceBackup(page, (repo) => repo.templates.apply(tpl.payload));
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card', { hasText: 'Paper bridge inquiry' }).first().click();
  await expect(page.locator('.stack-tabs')).toBeVisible();
}

/** Earlier releases let teachers save a copy of any widget. Exercise those copies in the current editor. */
export async function openSavedWidgetStack(page) {
  const { TOOLS, isClassroomTool } = await import('@classroomstack/catalog');
  await restoreWorkspaceBackup(page, async repo => {
    const { stack, screen } = await repo.stacks.create({ title: 'Saved lesson' });
    for (const tool of TOOLS.filter(t => t.status === 'stable' && !isClassroomTool(t.type))) {
      const existing = await repo.widgets.add({
        stackId: stack.id, screenId: screen.id, type: tool.type, w: tool.w, h: tool.h, x: 0, y: 0,
      });
      await repo.savedWidgets.save(existing.id, tool.name);
      await repo.store.remove('widgets', existing.id);
    }
  });
  await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
  await page.locator('.deck-card').filter({ hasText: 'Saved lesson' }).first().click();
  await expect(page.locator('.stack-tabs')).toBeVisible();
}

/** Add a teacher's saved copy of a tool (its name in All tools → Saved tools). */
export async function addSaved(page, name) {
  await page.getByRole('button', { name: 'All tools', exact: true }).click();
  await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name, exact: true }).click();
}

export async function addFromCatalog(page, type) {
  await page.getByRole('button', { name: 'All tools', exact: true }).click();
  await page.getByRole('dialog', { name: 'All tools' }).locator(`button[data-tool-type="${type}"]`).click();
}

export function widget(page, type) {
  return page.locator(`.widget[data-widget-type="${type}"]`);
}

/** Wait until every change has reached storage (the app keeps <html data-save-state> up to date). */
export async function settle(page) {
  await page.waitForFunction(() => document.documentElement.dataset.saveState === 'idle');
}

/** How many of these things presenting's buttons are over (they go to a corner that's free). */
export async function underPresentBar(page, selector) {
  const bar = await page.locator('.present-bar').boundingBox();
  const boxes = await page.locator(selector).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  return boxes.filter((b) => b.left < bar.x + bar.width && b.right > bar.x && b.top < bar.y + bar.height && b.bottom > bar.y).length;
}

// The Library: a Teaching folder in the browser's private storage (OPFS) stands in for the native picker.
/** A real one-page PDF that says "Hello class". */
export function tinyPdf() {
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    null,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  const stream = 'BT /F1 24 Tf 40 100 Td (Hello class) Tj ET';
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let out = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return [...Buffer.from(out, 'latin1')];
}
export const PNG = [...Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')];

/** Fill an in-browser folder and make the folder picker return it. */
export async function teachingFolder(page, extra = []) {
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Teaching', { create: true });
  });
  await page.goto('/?workspace');
  await page.evaluate(async ({ files }) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Teaching', { create: true });
    for (const [path, bytes] of files) {
      const parts = path.split('/');
      let d = root;
      for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create: true });
      const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable();
      await w.write(new Uint8Array(bytes));
      await w.close();
    }
  }, { files: [
    ['Welcome.pdf', tinyPdf()],
    ['Pictures/Lighthouse.png', PNG],
    ['Pictures/.DS_Store', [1, 2, 3]],
    ['Music/Calm.mp3', [0, 0, 0, 0]],
    ['Links/Class blog.url', [...Buffer.from('[InternetShortcut]\nURL=https://example.org/blog\n')]],
    ['Reading/Sight words.txt', [...Buffer.from('the | le\nand | et\n')]],
    ...extra,
  ] });
}

/** Printing opens the browser's print dialog, which headless Firefox waits on for ever. The tests check
 *  the printed page itself, so the print step is a no-op here (in every browser, for the same test). */
export async function quietPrint(page) {
  await page.evaluate(() => {
    const open = window.open.bind(window);
    window.open = (...args) => { const w = open(...args); if (w) w.print = () => {}; return w; };
  });
}

/** What the app copies, without clipboard permissions (Firefox has no clipboard-read to grant). */
export async function catchCopies(page) {
  await page.evaluate(() => {
    window.__copied = [];
    navigator.clipboard.writeText = async (text) => { window.__copied.push(String(text)); };
  });
  return () => page.evaluate(() => window.__copied.join('\n'));
}
