import type { Ctx } from './context.ts';

const DAY = 86400000;

export function trashRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list() {
    const trashed = <T extends { trashedAt: string | null }>(docs: T[]) => docs.filter((d) => d.trashedAt);
    return {
      classes: trashed(await store.list('classes', { includeTrashed: true })),
      stacks: trashed(await store.list('stacks', { includeTrashed: true })),
      screens: trashed(await store.list('screens', { includeTrashed: true })),
      widgets: trashed(await store.list('widgets', { includeTrashed: true })),
      files: trashed(await store.list('files', { includeTrashed: true })),
      classLists: trashed(await store.list('classLists', { includeTrashed: true })),
    };
  }

  /** Permanently delete things trashed more than `days` ago, with everything inside them. Returns how many documents went. */
  async function purgeOlderThan(days = 30): Promise<number> {
    const cutoff = Date.parse(ctx.now()) - days * DAY;
    const old = (d: { trashedAt: string | null }) => d.trashedAt !== null && Date.parse(d.trashedAt) < cutoff;
    let removed = 0;
    await store.transaction(async (tx) => {
      const t = await list();
      for (const c of t.classes.filter(old)) { await tx.remove('classes', c.id); removed++; }
      const deadStacks = new Set(t.stacks.filter(old).map((s) => s.id));
      const allScreens = await tx.list('screens', { includeTrashed: true });
      const deadScreens = new Set(allScreens.filter((s) => deadStacks.has(s.stackId) || old(s)).map((s) => s.id));
      for (const w of await tx.list('widgets', { includeTrashed: true })) {
        if (deadStacks.has(w.stackId) || (w.screenId && deadScreens.has(w.screenId)) || old(w)) {
          await tx.remove('widgets', w.id); removed++;
        }
      }
      for (const id of deadScreens) { await tx.remove('screens', id); removed++; }
      for (const id of deadStacks) { await tx.remove('stacks', id); removed++; }
      for (const f of t.files.filter(old)) {
        if (f.blobKey) await tx.blobs.delete(f.blobKey); // the stored bytes go too, freeing the space
        await tx.remove('files', f.id); removed++;
      }
      for (const l of t.classLists.filter(old)) { await tx.remove('classLists', l.id); removed++; }
    });
    return removed;
  }

  return { list, purgeOlderThan };
}
