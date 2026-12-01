// When to remind a teacher to make a backup (Free mode keeps everything in the browser).
const DAY = 86400000;

/**
 * Whether to remind the teacher to download a backup. In Free mode their work lives only in this
 * browser, which can be cleared. Quiet until there's work a couple of days old; then at most weekly,
 * and "Not now" snoozes it.
 */
export function backupReminder(
  s: { lastBackupAt: string | null; backupSnoozedUntil: string | null },
  ctx: { now: number; oldestStackAt: string | null },
): { show: boolean; daysSinceBackup: number | null } {
  const daysSinceBackup = s.lastBackupAt ? Math.floor((ctx.now - Date.parse(s.lastBackupAt)) / DAY) : null;
  const hasWork = !!ctx.oldestStackAt && ctx.now - Date.parse(ctx.oldestStackAt) >= 2 * DAY;
  const snoozed = !!s.backupSnoozedUntil && Date.parse(s.backupSnoozedUntil) > ctx.now;
  const due = daysSinceBackup === null || daysSinceBackup >= 7;
  return { show: hasWork && due && !snoozed, daysSinceBackup };
}
