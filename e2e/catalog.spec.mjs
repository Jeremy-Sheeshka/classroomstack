// The reviewed tools can be added. Every older widget can still be reopened from a backup.
// SHOTS=1 npx playwright test catalog --project=laptop   also saves a picture of each widget to .shots/catalog/
import { test, expect } from '@playwright/test';
import { TOOLS, isClassroomTool } from '@classroomstack/catalog';
import { newStack, restoreWorkspaceBackup, widget } from './helpers.mjs';

const tools = TOOLS.filter((t) => t.status !== 'planned' && t.type !== 'activity');

for (const tool of tools) {
  const current = isClassroomTool(tool.type);
  test(`@catalog ${tool.name} (${tool.type}) ${current ? 'adds' : 'restores'}, renders and survives a reload`, async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    if (current) {
      await newStack(page);
      await page.getByRole('button', { name: 'All tools' }).click();
      await page.getByRole('dialog', { name: 'All tools' }).getByRole('button', { name: tool.name, exact: true }).click();
    } else {
      await restoreWorkspaceBackup(page, async repo => {
        const { stack, screen } = await repo.stacks.create({ title: 'Saved lesson' });
        await repo.widgets.add({ stackId: stack.id, screenId: screen.id, type: tool.type, w: tool.w, h: tool.h });
      });
      await page.getByRole('button', { name: 'My stacks', exact: true }).first().click();
      await page.locator('.deck-card').first().click();
    }
    const w = widget(page, tool.type);
    await expect(w).toBeVisible();
    await expect(w.locator('.wl')).toHaveCount(0); // its code has arrived: the loading dots are gone
    // something real is drawn inside the widget
    const body = w.locator('.widget-body > *').first();
    await expect(body).toBeVisible();
    const inner = await body.boundingBox();
    expect(inner && inner.width > 20 && inner.height > 20).toBe(true);
    if (process.env.SHOTS && testInfo.project.name === 'laptop') {
      await page.mouse.move(5, 5);
      await page.waitForTimeout(300);
      await w.screenshot({ path: `.shots/catalog/${tool.type}.png` });
    }
    await page.reload();
    await page.locator('.deck-card').first().click();
    await expect(widget(page, tool.type)).toBeVisible();
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
