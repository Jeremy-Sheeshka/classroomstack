// The "make a backup" reminder: only once there's real work, never more than weekly, and snoozable.
import { describe, it, expect } from 'vitest';
import { createMemoryStore, createRepo, backupReminder } from '../src/index.ts';

const NOW = Date.parse('2026-10-14T12:00:00.000Z');
const daysAgo = (d: number) => new Date(NOW - d * 86400000).toISOString();
const base = { lastBackupAt: null as string | null, backupSnoozedUntil: null as string | null };

describe('backupReminder', () => {
  it('stays quiet until there is work worth losing', () => {
    expect(backupReminder(base, { now: NOW, oldestStackAt: null }).show).toBe(false);
    expect(backupReminder(base, { now: NOW, oldestStackAt: daysAgo(0.5) }).show).toBe(false);
  });
  it('asks when there has never been a backup and the work is a couple of days old', () => {
    expect(backupReminder(base, { now: NOW, oldestStackAt: daysAgo(3) })).toEqual({ show: true, daysSinceBackup: null });
  });
  it('asks again a week after the last backup, not before', () => {
    expect(backupReminder({ ...base, lastBackupAt: daysAgo(2) }, { now: NOW, oldestStackAt: daysAgo(30) }).show).toBe(false);
    expect(backupReminder({ ...base, lastBackupAt: daysAgo(8) }, { now: NOW, oldestStackAt: daysAgo(30) })).toEqual({ show: true, daysSinceBackup: 8 });
  });
  it('"Not now" keeps it away until the snooze ends', () => {
    expect(backupReminder({ ...base, backupSnoozedUntil: daysAgo(-1) }, { now: NOW, oldestStackAt: daysAgo(30) }).show).toBe(false);
    expect(backupReminder({ ...base, backupSnoozedUntil: daysAgo(1) }, { now: NOW, oldestStackAt: daysAgo(30) }).show).toBe(true);
  });
});

describe('settings for reminders and tips', () => {
  it('start with tips on and no snooze, and save a snooze', async () => {
    const repo = createRepo(createMemoryStore());
    const s = await repo.settings.get();
    expect(s.prefs.tips).toBe(true);
    expect(s.backupSnoozedUntil).toBeNull();
    await repo.settings.update({ backupSnoozedUntil: daysAgo(-7), prefs: { tips: false } });
    const t = await repo.settings.get();
    expect(t.backupSnoozedUntil).toBe(daysAgo(-7));
    expect(t.prefs).toMatchObject({ tips: false, sounds: true });
  });
});

it('two parts of the app asking for settings at once on a fresh start both get them', async () => {
  const repo = createRepo(createMemoryStore());
  const [a, b, c] = await Promise.all([repo.settings.get(), repo.settings.get(), repo.settings.get()]);
  expect(a.id).toBe('settings');
  expect(b).toEqual(a);
  expect(c).toEqual(a);
});
