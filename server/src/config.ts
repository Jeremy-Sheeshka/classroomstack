// Server settings, read from the environment and checked. Every setting has a safe default, so a
// bare `npm start` runs a private server on this computer only (127.0.0.1). Opening it to a network
// is a choice: HOST=0.0.0.0, as the Docker image does behind its HTTPS proxy.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const here = dirname(fileURLToPath(import.meta.url));
const MB = 1024 * 1024;

const Env = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  HOST: z.string().min(1).default('127.0.0.1'),
  /** Where the database and uploaded files live. Back this folder up. */
  DATA_DIR: z.string().min(1).default(resolve(here, '../data')),
  /** The built web app (npm run build -w apps/web). */
  WEB_DIR: z.string().min(1).default(resolve(here, '../../apps/web/dist')),
  /** The address teachers use, e.g. https://app.classroomstack.com. Needed for links in emails. */
  BASE_URL: z.url({ protocol: /^https?$/ }).optional(),
  /** Classroom network: the address students' devices use to reach this server, e.g. http://192.168.1.20:4173. Join links and QR codes use it. */
  JOIN_URL: z.url({ protocol: /^https?$/ }).optional(),
  /** single: one teacher (the owner) signs in; multi: anyone can make an account. */
  AUTH_MODE: z.enum(['single', 'multi']).default('single'),
  /** Allow a server administrator to export another teacher’s workspace for a handover. */
  ADMIN_EXPORT: z.enum(['on', 'off']).default('off'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  /** 1 when a proxy (Caddy) sits in front, so X-Forwarded-For gives the visitor's address. */
  TRUST_PROXY: z.enum(['0', '1']).default('0'),
  /** Single mode: make the owner account at start if there isn't one (handy for Docker). */
  ADMIN_EMAIL: z.email().optional(),
  /** Multi mode: who may use the admin page (Settings → This server), e.g. "it@sd52.bc.ca,owner@school.ca". */
  ADMIN_EMAILS: z.string().max(2000).optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
  /** Storage for each workspace, in MB (documents and files). 0: no limit (self-hosting). */
  QUOTA_MB: z.coerce.number().min(0).default(0),
  /** Multi mode: only these email domains can make an account, e.g. "sd52.bc.ca,school.ca". Empty: anyone. */
  SIGNUP_DOMAINS: z.string().max(2000).optional(),
  /** Email: an SMTP address (smtp:// or smtps://, with user and password) and the sender. */
  SMTP_URL: z.string().regex(/^smtps?:\/\//, 'Use smtp://… or smtps://…').optional(),
  MAIL_FROM: z.string().min(3).max(200).optional(),
  /** Sign in with Google: a "Web application" OAuth client from Google Cloud (redirect URI: BASE_URL/api/v1/auth/google/callback). */
  GOOGLE_CLIENT_ID: z.string().min(10).max(300).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(6).max(300).optional(),
  /** Only for tests: where Google's sign-in is (the end-to-end tests run a stand-in). */
  GOOGLE_ISSUER: z.url({ protocol: /^https?$/ }).default('https://accounts.google.com'),
  /** The largest file a teacher can upload, in MB. */
  MAX_UPLOAD_MB: z.coerce.number().min(1).max(2000).default(100),
});

export interface Config {
  port: number;
  host: string;
  dataDir: string;
  webDir: string;
  baseUrl: string | null;
  joinUrl: string | null;
  authMode: 'single' | 'multi';
  adminExport: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'silent';
  trustProxy: boolean;
  admin: { email: string; password: string } | null;
  quotaBytes: number;
  maxUploadBytes: number;
  signupDomains: string[];
  smtp: { url: string; from: string } | null;
  adminEmails: string[];
  google: { clientId: string; clientSecret: string; issuer: string } | null;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = Env.safeParse(Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v !== '')));
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Classroom Stack server: some settings are not right:\n${lines.join('\n')}`);
  }
  const e = parsed.data;
  return {
    port: e.PORT,
    host: e.HOST,
    dataDir: resolve(e.DATA_DIR),
    webDir: resolve(e.WEB_DIR),
    baseUrl: e.BASE_URL ? e.BASE_URL.replace(/\/+$/, '') : null,
    joinUrl: e.JOIN_URL ? e.JOIN_URL.replace(/\/+$/, '') : null,
    authMode: e.AUTH_MODE,
    adminExport: e.ADMIN_EXPORT === 'on',
    logLevel: e.LOG_LEVEL,
    trustProxy: e.TRUST_PROXY === '1',
    admin: e.ADMIN_EMAIL && e.ADMIN_PASSWORD ? { email: e.ADMIN_EMAIL, password: e.ADMIN_PASSWORD } : null,
    adminEmails: (e.ADMIN_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
    quotaBytes: Math.round(e.QUOTA_MB * MB),
    maxUploadBytes: Math.round(e.MAX_UPLOAD_MB * MB),
    signupDomains: (e.SIGNUP_DOMAINS || '').split(',').map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean),
    smtp: e.SMTP_URL ? { url: e.SMTP_URL, from: e.MAIL_FROM || 'Classroom Stack <no-reply@localhost>' } : null,
    google: e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET ? { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET, issuer: e.GOOGLE_ISSUER } : null,
  };
}
