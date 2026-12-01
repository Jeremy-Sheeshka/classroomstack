// Passwords are stored as scrypt hashes (Node's own crypto): N=2^15, r=8, p=3, one of the settings
// OWASP recommends. The settings are saved with each hash, so they can be raised later.
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const scrypt = (pw: string, salt: Buffer, len: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCb(pw, salt, len, opts, (err, key) => (err ? reject(err) : resolve(key))));

const N = 2 ** 15, R = 8, P = 3, LEN = 32;
const MAXMEM = 128 * N * R * P * 2;

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 200;

// Long but guessable: the first passwords anyone tries.
const COMMON = new Set([
  'password1234', 'password12345', 'password123456', 'passwordpassword', 'qwertyuiop12', 'qwertyuiop123', 'qwertyuiopasdf',
  'iloveyou1234', 'letmein12345', 'welcome12345', 'administrator', 'classroomstack', 'teacher12345', 'abcdefghijkl',
  'qwerty123456', 'princess1234', 'football1234', 'baseball1234', 'superman1234', 'trustno1trustno1', '1qaz2wsx3edc',
]);

/** Length is what makes a password strong (NIST 800-63B): no other rules, but no obvious ones either. */
export function passwordProblem(pw: string, email = ''): string | null {
  if (pw.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (pw.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  const plain = pw.toLowerCase().replace(/\s+/g, '');
  const local = email.toLowerCase().split('@')[0] ?? '';
  const sequence = '01234567890123456789abcdefghijklmnopqrstuvwxyzqwertyuiopasdfghjklzxcvbnm';
  if (COMMON.has(plain) || /^(.)\1+$/.test(plain) || (plain.length <= 30 && sequence.includes(plain)) || (local.length >= 4 && plain.includes(local))) {
    return 'That password is too easy to guess. A few words that go together only for you work well.';
  }
  return null;
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, LEN, { N, r: R, p: P, maxmem: MAXMEM });
  return ['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(pw: string, stored: string | null | undefined): Promise<boolean> {
  const parts = (stored || '').split('$');
  if (parts[0] !== 'scrypt' || parts.length !== 6) {
    await hashPassword(pw); // take as long as a real check, so timing doesn't reveal which accounts exist
    return false;
  }
  const [, n, r, p, salt, hash] = parts;
  const want = Buffer.from(hash!, 'base64url');
  const got = await scrypt(pw.normalize('NFKC'), Buffer.from(salt!, 'base64url'), want.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 128 * Number(n) * Number(r) * Number(p) * 2 });
  return got.length === want.length && timingSafeEqual(got, want);
}
