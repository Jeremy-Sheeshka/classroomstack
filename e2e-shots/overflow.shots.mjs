// Layout check: every tool at its default size, in English and in French (longer words), must keep
// its content inside the widget. Anything that spills out (and isn't inside a scrolling or clipping
// box of its own) is listed in .shots/overflow-<language>.txt and fails the check.
// npm run shots -- overflow-en-CA overflow-fr-CA
import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = '.shots';
mkdirSync(OUT, { recursive: true });
for (const lang of ['en-CA', 'fr-CA']) {
  test(`overflow-${lang}`, async ({ page }) => {
    test.setTimeout(600_000);
    const fr = lang === 'fr-CA';
    const L = fr ? { newStack: 'Nouvelle pile', allTools: 'Tous les outils', del: 'Supprimer' } : { newStack: 'New stack', allTools: 'All tools', del: 'Delete' };
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/?workspace');
    await page.addStyleTag({ content: '.toast-host, .toasts { display: none !important; }' }); // toasts would cover the tool list
    if (fr) {
      await page.getByRole('button', { name: 'Settings' }).first().click();
      await page.getByLabel('Language').selectOption('fr-CA');
      await page.getByRole('button', { name: 'Mes piles' }).first().click();
    }
    await page.getByRole('button', { name: L.newStack }).first().click();
    await page.getByRole('button', { name: L.allTools }).click();
    const dialog = page.getByRole('dialog', { name: L.allTools });
    const names = await dialog.locator('button[data-tool-type]').evaluateAll((els) => els.map((e) => [e.dataset.toolType, e.querySelector('span:not(.icon)').textContent.trim()]));
    await page.keyboard.press('Escape');
    const report = [];
    for (const [type, label] of new Map(names)) {
      if (!(await dialog.isVisible())) await page.getByRole('button', { name: L.allTools }).click();
      await dialog.locator(`button[data-tool-type="${type}"]`).first().click({ timeout: 5000 });
      if (await dialog.isVisible()) await page.keyboard.press('Escape');
      const w = page.locator(`.widget[data-widget-type="${type}"]`).first();
      await expect(w).toBeVisible();
      await page.waitForTimeout(500);
      const spills = await w.locator('.widget-body').evaluate((body) => {
        // Each element is measured against its nearest clipping box (the widget body, or a box with
        // overflow hidden inside it): spilling past that is cut off. Inside a scrolling box is fine.
        const out = [];
        const clipper = (el) => {
          for (let a = el.parentElement; a && a !== body; a = a.parentElement) {
            const cs = getComputedStyle(a);
            if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return a;
          }
          return body;
        };
        for (const el of body.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
          const c = clipper(el);
          const ccs = getComputedStyle(c);
          if (c !== body && (/(auto|scroll)/.test(ccs.overflowX + ccs.overflowY))) continue;
          const box = c.getBoundingClientRect();
          const dx = Math.max(box.left - r.left, r.right - box.right), dy = Math.max(box.top - r.top, r.bottom - box.bottom);
          if (dx > 2 || dy > 2) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}" by ${Math.round(Math.max(dx, 0))}x${Math.round(Math.max(dy, 0))}`);
        }
        return out.slice(0, 6);
      });
      if (spills.length) report.push(`${type}:\n  ${spills.join('\n  ')}`);
      // the hovered tool's own toolbar, and make sure it went: a quiet miss used to leave tools piling up
      await w.hover();
      await page.locator('.widget-toolbar').getByRole('button', { name: `${L.del} ${label}` }).click({ timeout: 3000 });
      await expect(w).toHaveCount(0);
    }
    writeFileSync(`${OUT}/overflow-${lang}.txt`, report.join('\n') + '\n');
    expect(report.join('\n'), report.join('\n')).toBe('');
  });
}
