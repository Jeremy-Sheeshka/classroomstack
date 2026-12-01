// Teams: teachers who share stacks with each other. A team has a library (the stacks its members
// shared with it); anyone in the team can add a copy to their own stacks.
//   POST   /api/v1/teams                      { name }    make a team (needs sharing in the plan)
//   GET    /api/v1/teams                      my teams, with their members
//   POST   /api/v1/teams/:id/invites          { email }   invite a teacher (owner); the link is emailed
//                                                         and also returned, to pass on by hand
//   POST   /api/v1/teams/join                 { token }   accept (the invitation's email must be mine)
//   GET    /api/v1/teams/:id/library          the team's shared stacks
//   DELETE /api/v1/teams/:id/members/:userId  remove a teacher (owner), or leave (yourself)
//   DELETE /api/v1/teams/:id                  delete the team (owner)
import { Hono } from 'hono';
import { z } from 'zod';
import type { Config } from '../config.ts';
import type { Db } from '../db.ts';
import type { Log } from '../log.ts';
import type { Mailer } from '../mail.ts';
import { atomically } from '../db.ts';
import { apiError, ownOrigin, readJson } from '../http.ts';
import { requireUser, type AuthVars } from '../auth/routes.ts';
import { hashToken, newId, newToken } from '../auth/tokens.ts';
import { entitlements } from '../plans.ts';

const INVITE_DAYS = 7;
const NewTeam = z.object({ name: z.string().trim().min(1).max(80) });
const Invite = z.object({ email: z.string().trim().max(254).email('Enter an email address, like name@school.ca.') });
const Join = z.object({ token: z.string().min(10).max(100) });

export function teamRoutes({ db, config, mailer, log }: { db: Db; config: Config; mailer: Mailer; log: Log }) {
  const r = new Hono<AuthVars>();
  r.use('*', requireUser(db));
  const role = (team: string, user: string) => (db.prepare('SELECT role FROM team_members WHERE team_id = ? AND user_id = ?').get(team, user) as { role: string } | undefined)?.role;

  r.post('/', async (c) => {
    if (!entitlements(config, db, c.var.user.workspaceId).sharing) return apiError(c, 403, 'pro_needed', 'Teams come with Pro.');
    const body = await readJson(c, NewTeam);
    if (body instanceof Response) return body;
    const id = 'team_' + newId(), now = new Date().toISOString();
    atomically(db, () => {
      db.prepare('INSERT INTO teams (id, name, owner_id, created_at) VALUES (?, ?, ?, ?)').run(id, body.name, c.var.user.id, now);
      db.prepare("INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").run(id, c.var.user.id, now);
    });
    return c.json({ id, name: body.name, role: 'owner' }, 201);
  });

  r.get('/', (c) => {
    const teams = db.prepare('SELECT t.id, t.name, m.role FROM teams t JOIN team_members m ON m.team_id = t.id WHERE m.user_id = ? ORDER BY t.name').all(c.var.user.id) as { id: string; name: string; role: string }[];
    return c.json({ teams: teams.map((t) => ({
      ...t,
      members: db.prepare('SELECT u.id, u.email, u.name, m.role FROM team_members m JOIN users u ON u.id = m.user_id WHERE m.team_id = ? ORDER BY m.role = \'owner\' DESC, u.email').all(t.id),
    })) });
  });

  r.post('/join', async (c) => {
    const body = await readJson(c, Join);
    if (body instanceof Response) return body;
    const inv = db.prepare('SELECT id, team_id, email, expires_at, used_at FROM team_invites WHERE id = ?').get(hashToken(body.token)) as { id: string; team_id: string; email: string; expires_at: string; used_at: string | null } | undefined;
    if (!inv || inv.used_at || Date.parse(inv.expires_at) <= Date.now()) return apiError(c, 400, 'bad_token', 'That invitation has expired or was already used. Ask for a new one.');
    if (inv.email.toLowerCase() !== c.var.user.email.toLowerCase()) return apiError(c, 403, 'wrong_email', `This invitation is for ${inv.email}. Sign in with that email to join.`);
    atomically(db, () => {
      db.prepare('UPDATE team_invites SET used_at = ? WHERE id = ?').run(new Date().toISOString(), inv.id);
      db.prepare("INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, 'teacher', ?) ON CONFLICT DO NOTHING").run(inv.team_id, c.var.user.id, new Date().toISOString());
    });
    const team = db.prepare('SELECT id, name FROM teams WHERE id = ?').get(inv.team_id) as { id: string; name: string };
    return c.json({ ...team, role: role(team.id, c.var.user.id) });
  });

  r.post('/:id/invites', async (c) => {
    const team = c.req.param('id');
    if (role(team, c.var.user.id) !== 'owner') return apiError(c, 404, 'not_found', 'That team isn\'t one of yours.');
    const body = await readJson(c, Invite);
    if (body instanceof Response) return body;
    const token = newToken(), now = Date.now();
    db.prepare('INSERT INTO team_invites (id, team_id, email, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(hashToken(token), team, body.email.toLowerCase(), new Date(now).toISOString(), new Date(now + INVITE_DAYS * 86400000).toISOString());
    const name = (db.prepare('SELECT name FROM teams WHERE id = ?').get(team) as { name: string }).name;
    const link = `${ownOrigin(c, config)}/?team=${token}`;
    await mailer.send({
      to: body.email,
      subject: `Join ${name} on Classroom Stack`,
      text: `${c.var.user.name || c.var.user.email} invited you to the team "${name}" on Classroom Stack, to share stacks with each other.\n\nJoin within ${INVITE_DAYS} days:\n${link}\n\nSign in (or make an account) with ${body.email}.`,
    }).catch((err) => log.error('invite email failed', { err }));
    return c.json({ link }, 201);
  });

  r.get('/:id/library', (c) => {
    const team = c.req.param('id');
    if (!role(team, c.var.user.id)) return apiError(c, 404, 'not_found', 'That team isn\'t one of yours.');
    return c.json({ shares: db.prepare(`SELECT s.id, s.title, s.size, s.created_at AS createdAt, u.name AS byName, u.email AS byEmail
      FROM shares s JOIN users u ON u.workspace_id = s.ws WHERE s.team_id = ? ORDER BY s.created_at DESC`).all(team) });
  });

  r.delete('/:id/members/:userId', (c) => {
    const team = c.req.param('id'), who = c.req.param('userId');
    const mine = role(team, c.var.user.id);
    if (!mine || (who !== c.var.user.id && mine !== 'owner')) return apiError(c, 404, 'not_found', 'That team isn\'t one of yours.');
    if (role(team, who) === 'owner') return apiError(c, 409, 'owner_stays', 'The team\'s owner can\'t leave it. Delete the team instead.');
    db.prepare('DELETE FROM team_members WHERE team_id = ? AND user_id = ?').run(team, who);
    return c.json({ ok: true });
  });

  r.delete('/:id', (c) => {
    const team = c.req.param('id');
    if (role(team, c.var.user.id) !== 'owner') return apiError(c, 404, 'not_found', 'That team isn\'t one of yours.');
    db.prepare('DELETE FROM teams WHERE id = ?').run(team);
    return c.json({ ok: true });
  });

  return r;
}
