// The prize store: rewards a class can spend points on. Spending writes a 'reward' entry with
// negative points into the student log, so balances always add up.
import { NotFoundError, ValidationError } from '../errors.ts';
import type { LogEntryDoc, RewardDoc } from '../schemas.ts';
import { nextOrder, type Ctx } from './context.ts';

export function rewardsRepo(ctx: Ctx) {
  const { store } = ctx;

  async function list(classId: string): Promise<RewardDoc[]> {
    return (await store.list('rewards', { where: { classId } })).sort((a, b) => a.cost - b.cost || a.order - b.order);
  }
  async function add(classId: string, input: { name: string; cost: number; emoji?: string }): Promise<RewardDoc> {
    const siblings = await store.list('rewards', { where: { classId }, includeTrashed: true });
    return store.insert('rewards', { ...ctx.meta(), classId, name: input.name, cost: Math.max(0, Math.round(input.cost)), emoji: input.emoji ?? '🎁', order: nextOrder(siblings) });
  }
  const update = (id: string, patch: Partial<Pick<RewardDoc, 'name' | 'cost' | 'emoji'>>) => store.patch('rewards', id, patch, { now: ctx.now() });
  const remove = (id: string) => store.remove('rewards', id);

  /** Spend a student's points on a reward. Refused if they don't have enough. */
  async function redeem(classId: string, studentId: string, rewardId: string, date: string): Promise<LogEntryDoc> {
    return store.transaction(async (tx) => {
      const reward = await tx.get('rewards', rewardId);
      if (!reward || reward.classId !== classId) throw new NotFoundError(`reward ${rewardId} not found`);
      const balance = (await tx.list('logEntries', { where: { classId, studentId } })).reduce((a, e) => a + e.points, 0);
      if (balance < reward.cost) throw new ValidationError('not enough points', [`has ${balance}, needs ${reward.cost}`]);
      return tx.insert('logEntries', { ...ctx.meta(), classId, studentId, date, kind: 'reward', label: reward.name, note: '', points: -reward.cost });
    });
  }

  return { list, add, update, remove, redeem };
}
