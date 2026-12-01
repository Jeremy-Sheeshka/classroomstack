// Changes worked out from a document's current state, kept safe when they come close together.
// - mergePatch: a compare-and-set. If another change landed after the read (a second quick tap, another
//   window), the write is refused and the change is worked out again on top of that one.
// - upsert: one document per natural key (a class's day of attendance, a class's week plan): its id is
//   made from the key, so two quick changes can't create two copies. If both try to create it at once,
//   the loser applies its change to the copy that won.
import { ConflictError, NotFoundError } from '../errors.ts';
import type { CollectionName, DocByCollection } from '../schemas.ts';
import type { Ctx } from './context.ts';

export const keyId = (prefix: string, ...parts: string[]) => `${prefix}-${parts.map((p) => p.slice(0, 28)).join('-')}`.slice(0, 64);

const TRIES = 10;

/** Patch a document with a change worked out from it (null: nothing to change), as a compare-and-set.
 *  `first` is the document already read, if the caller has it. */
export async function mergePatch<C extends CollectionName>(ctx: Ctx, coll: C, id: string, change: (doc: DocByCollection[C]) => Partial<DocByCollection[C]> | null, first?: DocByCollection[C]): Promise<DocByCollection[C]> {
  let cur = first;
  for (let attempt = 1; ; attempt++) {
    cur ??= await ctx.store.get(coll, id);
    if (!cur) throw new NotFoundError(`${coll}/${id} not found`);
    const patch = change(cur);
    if (!patch) return cur;
    try {
      return await ctx.store.patch(coll, id, patch, { now: ctx.now(), expectedVersion: (cur as { version: number }).version });
    } catch (err) {
      if (!(err instanceof ConflictError) || attempt >= TRIES) throw err;
      cur = undefined; // someone else's change landed first: read it, and work this one out again
    }
  }
}

export async function upsert<C extends CollectionName>(ctx: Ctx, coll: C, id: string, make: () => DocByCollection[C], change: (doc: DocByCollection[C]) => Partial<DocByCollection[C]>): Promise<DocByCollection[C]> {
  const existing = await ctx.store.get(coll, id);
  if (existing) return mergePatch(ctx, coll, id, change, existing);
  const fresh = make();
  try {
    return await ctx.store.insert(coll, { ...fresh, ...change(fresh) });
  } catch (err) {
    if (!(err instanceof ConflictError)) throw err;
    return mergePatch(ctx, coll, id, change); // the copy that won
  }
}
