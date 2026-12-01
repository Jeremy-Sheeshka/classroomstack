// What a workspace may use. Self-hosting (BILLING=off): everything, with QUOTA_MB as the only limit.
// The hosted service (BILLING=on): the workspace's plan (packages/catalog/src/plans.js). A paid plan
// that has run out counts as Free, and Free keeps every bit of work: it only stops new uploads past
// the Free storage and live polls.
import { PLAN_BY_ID } from '@classroomstack/catalog';
import type { Config } from './config.ts';
import type { Db } from './db.ts';

const MB = 1024 * 1024;
export interface Entitlements { plan: string; storageBytes: number; livePolls: boolean; sharing: boolean }

/** The plan a workspace is on today: a subscription, or a plan the owner granted its teacher (a school
 *  paying by invoice). 'free' once both have run out. */
export function workspacePlan(db: Db, workspace: string): string {
  const w = db.prepare('SELECT plan, plan_until FROM workspaces WHERE id = ?').get(workspace) as { plan: string; plan_until: string | null } | undefined;
  if (w && w.plan !== 'free' && !(w.plan_until && Date.parse(w.plan_until) <= Date.now())) return w.plan;
  const g = db.prepare('SELECT g.plan FROM plan_grants g JOIN users u ON u.email = g.email WHERE u.workspace_id = ? AND g.until > ? ORDER BY g.until DESC')
    .get(workspace, new Date().toISOString()) as { plan: string } | undefined;
  return g ? g.plan : 'free';
}

export interface Grant { email: string; plan: string; until: string; note: string; grantedAt: string }

/** Give these emails a plan until a date (the end of it, in UTC). Replaces an earlier grant. */
export function grantPlan(db: Db, emails: string[], plan: string, until: string, note = ''): number {
  if (!PLAN_BY_ID[plan] || plan === 'free') throw new Error(`There's no paid plan called "${plan}". Use pro or school.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || Number.isNaN(Date.parse(until))) throw new Error('Give the end date as YYYY-MM-DD.');
  const end = new Date(until + 'T23:59:59.999Z').toISOString();
  if (Date.parse(end) <= Date.now()) throw new Error('That date has passed.');
  const now = new Date().toISOString();
  const put = db.prepare('INSERT INTO plan_grants (email, plan, until, note, granted_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO UPDATE SET plan = excluded.plan, until = excluded.until, note = excluded.note, granted_at = excluded.granted_at');
  const list = emails.map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
  if (list.length !== emails.length) throw new Error('One of those isn\'t an email address.');
  for (const e of list) put.run(e, plan, end, note, now);
  return list.length;
}

export function listGrants(db: Db): Grant[] {
  return db.prepare('SELECT email, plan, until, note, granted_at AS grantedAt FROM plan_grants ORDER BY note, email').all() as unknown as Grant[];
}

export function revokeGrants(db: Db, emails: string[]): number {
  const del = db.prepare('DELETE FROM plan_grants WHERE email = ?');
  return emails.reduce((n, e) => n + Number(del.run(e.trim().toLowerCase()).changes), 0);
}

export function entitlements(config: Config, db: Db, workspace: string): Entitlements {
  if (!config.billing) return { plan: 'self-host', storageBytes: config.quotaBytes, livePolls: true, sharing: true }; // 0 storage: no limit
  const p = (PLAN_BY_ID[workspacePlan(db, workspace)] ?? PLAN_BY_ID['free'])!;
  return { plan: p.id, storageBytes: p.storageMb * MB, livePolls: p.livePolls, sharing: p.sharing };
}
