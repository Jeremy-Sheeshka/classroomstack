// Earlier releases kept class records in the same workspace as stacks. They must survive a round trip.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createMemoryStore } from '@classroomstack/core';
import { importBackup } from '@classroomstack/core/backup';
import { restoreWorkspaceBackup } from './helpers.mjs';

test('class records remain in a backup when a teacher uses the new toolbox', async ({ page }) => {
  const original = new Map();
  await restoreWorkspaceBackup(page, async repo => {
    const cls = await repo.classes.create({ title: 'Division 4' });
    const list = await repo.classLists.create({ classId: cls.id, title: 'Division 4', names: ['River'] });
    const id = list.students[0].id, date = '2026-10-14';
    await repo.classLists.updateStudent(list.id, id, { notes: 'Likes reading aloud', birthday: '10-14' });
    await repo.attendance.mark(cls.id, date, { [id]: 'present' });
    await repo.log.add([id], { classId: cls.id, date, kind: 'positive', label: 'Helpful', points: 2 });
    await repo.rewards.add(cls.id, { name: 'Choose a book', cost: 2 });
    const lesson = await repo.lessons.create({ title: 'Reading', classId: cls.id, date });
    await repo.plans.setCell(cls.id, date, '2:0', { text: 'Reading together', lessonId: lesson.id });
    await repo.routines.create(cls.id, { title: 'Reading time' });
    for (const table of ['classLists', 'attendance', 'logEntries', 'rewards', 'lessons', 'plans', 'routines']) {
      original.set(table, await repo.store.list(table));
    }
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Participation tracker', exact: true }).click();
  await page.getByRole('button', { name: 'Seat 1 shared', exact: true }).click();
  await page.getByRole('link', { name: /All classroom tools/ }).click();
  await page.getByRole('link', { name: 'Saved stacks' }).click();
  await expect(page.getByRole('button', { name: 'My class', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  const done = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a backup' }).click();
  const restored = createMemoryStore();
  await importBackup(restored, await readFile(await (await done).path()));
  for (const [table, records] of original) expect(await restored.list(table)).toEqual(records);
});
