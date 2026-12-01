import type { SettingsDoc } from '../schemas.ts';
import { PrefsSchema } from '../schemas.ts';
import type { Ctx } from './context.ts';
import { ConflictError } from '../errors.ts';
import { mergePatch } from './upsert.ts';

export const SETTINGS_ID = 'settings';

type SettingsPatch = Partial<Omit<SettingsDoc, 'prefs' | 'id' | 'version' | 'createdAt' | 'updatedAt' | 'trashedAt'>> & {
  prefs?: Partial<SettingsDoc['prefs']>;
};

export function settingsRepo(ctx: Ctx) {
  const { store } = ctx;

  /** The single settings document; created with defaults the first time. */
  async function get(): Promise<SettingsDoc> {
    const s = await store.get('settings', SETTINGS_ID);
    if (s) return s;
    const t = ctx.now();
    try {
      return await store.insert('settings', {
        id: SETTINGS_ID, createdAt: t, updatedAt: t, version: 0, trashedAt: null,
        palette: {}, prefs: PrefsSchema.parse({}), onboardingDone: false, lastBackupAt: null, backupSnoozedUntil: null, autoBackupFolder: null, autoBackupDay: null, routinesPausedUntil: null, getReadyHidden: false,
      });
    } catch (err) {
      // Two parts of the app asked at once on a fresh start and the other one created it first.
      const made = err instanceof ConflictError ? await store.get('settings', SETTINGS_ID) : undefined;
      if (made) return made;
      throw err;
    }
  }

  /** Merge a change into the settings. A compare-and-set (mergePatch): changes made close together, such
   *  as two quick clicks or two windows, are all kept. */
  async function update(patch: SettingsPatch): Promise<SettingsDoc> {
    const { prefs, ...rest } = patch;
    return mergePatch(ctx, 'settings', SETTINGS_ID, (cur) => ({ ...rest, ...(prefs ? { prefs: { ...cur.prefs, ...prefs } } : {}) }), await get());
  }

  return { get, update };
}
