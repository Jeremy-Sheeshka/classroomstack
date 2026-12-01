// Automatic backups: once a day, a backup zip goes into a folder the teacher chose (say, their school
// drive's synced folder). The newest 7 are kept. Browsers ask for permission again on new visits;
// until the teacher taps Resume, backups are paused (and the app says so).
import { reactive } from 'vue';
import { store, repo } from './repo.js';
import { act, reportError } from './status.js';
import { today } from '../kit/day.js';

const HANDLE = 'backup-folder';
const NAME = /^classroom-stack-backup-\d{4}-\d{2}-\d{2}\.zip$/;
const KEEP = 7;
export const autoBackup = reactive({ state: 'off' }); // off | on | paused

async function folder({ ask = false } = {}) {
  const h = await store.handles.get(HANDLE);
  if (!h) return null;
  let p = typeof h.queryPermission === 'function' ? await h.queryPermission({ mode: 'readwrite' }) : 'granted';
  if (p !== 'granted' && ask && typeof h.requestPermission === 'function') p = await h.requestPermission({ mode: 'readwrite' });
  return p === 'granted' ? h : null;
}

/** Write today's backup if it isn't there yet (or `force`), then tidy to the newest 7. */
export async function runAutoBackup({ force = false } = {}) {
  const s = await repo.settings.get();
  if (!s.autoBackupFolder) { autoBackup.state = 'off'; return 'off'; }
  const h = await folder();
  if (!h) { autoBackup.state = 'paused'; return 'paused'; }
  autoBackup.state = 'on';
  const day = today();
  if (!force && s.autoBackupDay === day) return 'done';
  try {
    const { exportBackup } = await import('@classroomstack/core/backup'); // zip code loads only when needed
    const zip = await exportBackup(store);
    const w = await (await h.getFileHandle(`classroom-stack-backup-${day}.zip`, { create: true })).createWritable();
    await w.write(zip);
    await w.close();
    const names = [];
    for await (const e of h.values()) if (e.kind === 'file' && NAME.test(e.name)) names.push(e.name);
    for (const old of names.sort().reverse().slice(KEEP)) await h.removeEntry(old);
    await act(null, () => repo.settings.update({ autoBackupDay: day, lastBackupAt: new Date().toISOString() }));
    return 'saved';
  } catch (e) { reportError(e); return 'error'; }
}

/** Ask for a folder (it must allow writing), then make the first backup straight away. */
export async function chooseBackupFolder() {
  let h;
  try { h = await window.showDirectoryPicker({ id: 'backup-folder', mode: 'readwrite' }); }
  catch (e) { if (e.name !== 'AbortError') reportError(e); return; }
  await store.handles.put(HANDLE, h);
  await act(null, () => repo.settings.update({ autoBackupFolder: h.name }));
  await runAutoBackup({ force: true });
}
/** After a new visit: one tap gives the browser's permission back. */
export async function resumeAutoBackup() {
  if (await folder({ ask: true })) await runAutoBackup();
}
export async function stopAutoBackup() {
  await store.handles.delete(HANDLE);
  await act(null, () => repo.settings.update({ autoBackupFolder: null }));
  autoBackup.state = 'off';
}

// Check when the app opens, and again every half hour (a laptop left open overnight still backs up).
if (typeof window !== 'undefined') {
  setTimeout(() => runAutoBackup(), 1000);
  setInterval(() => runAutoBackup(), 30 * 60 * 1000);
}
