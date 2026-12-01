// Rate limits for sign-in, sign-up and password resets: at most `max` tries per key in a window.
// One server process, so counting in memory is enough.
export interface Limiter { take(key: string): boolean; clear(key: string): void }

export function createLimiter({ max, windowMs }: { max: number; windowMs: number }): Limiter {
  const hits = new Map<string, number[]>();
  return {
    /** True if this try is allowed (and counted). */
    take(key) {
      const now = Date.now();
      if (hits.size > 10_000) for (const [k, list] of hits) if (!list.some((t) => now - t < windowMs)) hits.delete(k);
      const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      const ok = list.length < max;
      if (ok) list.push(now);
      hits.set(key, list);
      return ok;
    },
    clear(key) { hits.delete(key); },
  };
}
