// Download a backup zip of everything, and remember when (the reminder on the home page uses it).
import { store, repo } from './repo.js';
import { act, toast, friendlyError } from './status.js';
import { downloadBytes, todayStamp } from './download.js';
import { t } from '../kit/i18n.js';

export async function downloadBackup() {
  try {
    const { exportBackup } = await import('@classroomstack/core/backup'); // zip code loads only when needed
    const zip = await exportBackup(store);
    downloadBytes(zip, `classroom-stack-backup-${todayStamp()}.zip`);
    await act(null, () => repo.settings.update({ lastBackupAt: new Date().toISOString() }));
    toast(t('backup.done'), { kind: 'success' });
    return true;
  } catch (e) {
    toast(friendlyError(e), { kind: 'error' });
    return false;
  }
}
