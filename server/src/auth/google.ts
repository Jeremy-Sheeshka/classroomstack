// Sign in with Google (OpenID Connect, the authorization-code flow with PKCE), for a server that has
// GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Only Node's own crypto: Google's ID token is checked here
// (RS256 signature against Google's published keys, issuer, audience, expiry, nonce, verified email).
import { createHash, createPublicKey, randomBytes, verify as verifySignature } from 'node:crypto';

export interface GoogleSettings { clientId: string; clientSecret: string; issuer: string }
interface Discovery { issuer: string; authorization_endpoint: string; token_endpoint: string; jwks_uri: string }
interface Jwk { kid?: string; kty: string; alg?: string; n?: string; e?: string; use?: string }
export interface GoogleIdentity { email: string; name: string; hostedDomain: string }
type Fetch = typeof fetch;

const HOUR = 60 * 60 * 1000;
const ATTEMPT_MS = 10 * 60 * 1000;
const b64url = (b: Buffer) => b.toString('base64url');
const json = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;

export class GoogleError extends Error {
  reason: 'cancelled' | 'expired' | 'failed';
  constructor(reason: 'cancelled' | 'expired' | 'failed', message: string) { super(message); this.reason = reason; }
}

export function googleClient({ settings, fetchImpl = fetch, now = () => Date.now() }: { settings: GoogleSettings; fetchImpl?: Fetch; now?: () => number }) {
  let discovery: { at: number; value: Discovery } | null = null;
  let jwks: { at: number; keys: Jwk[] } | null = null;
  /** Sign-ins under way: state → what the callback must match. Short-lived, in memory. */
  const attempts = new Map<string, { nonce: string; verifier: string; expires: number }>();

  async function getJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
    const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(10_000) });
    const body = await res.json().catch(() => ({})) as Record<string, unknown>;
    if (!res.ok) throw new GoogleError('failed', `Google answered ${res.status}: ${String(body['error'] ?? '')}`);
    return body;
  }
  async function discover(): Promise<Discovery> {
    if (discovery && now() - discovery.at < HOUR) return discovery.value;
    const d = await getJson(settings.issuer.replace(/\/$/, '') + '/.well-known/openid-configuration') as unknown as Discovery;
    if (!d.authorization_endpoint || !d.token_endpoint || !d.jwks_uri) throw new GoogleError('failed', 'Google sign-in is set up wrongly (no endpoints).');
    discovery = { at: now(), value: d };
    return d;
  }
  async function keys(fresh = false): Promise<Jwk[]> {
    if (!fresh && jwks && now() - jwks.at < HOUR) return jwks.keys;
    const body = await getJson((await discover()).jwks_uri);
    jwks = { at: now(), keys: Array.isArray(body['keys']) ? body['keys'] as Jwk[] : [] };
    return jwks.keys;
  }

  /** Where to send the browser, and the state to remember for the callback (also kept in a cookie). */
  async function start({ redirectUri, hostedDomain }: { redirectUri: string; hostedDomain?: string }) {
    const d = await discover();
    for (const [k, a] of attempts) if (a.expires < now()) attempts.delete(k);
    if (attempts.size > 10_000) attempts.clear(); // someone's hammering it: start over rather than grow
    const state = b64url(randomBytes(24)), nonce = b64url(randomBytes(24)), verifier = b64url(randomBytes(32));
    attempts.set(state, { nonce, verifier, expires: now() + ATTEMPT_MS });
    const url = new URL(d.authorization_endpoint);
    url.search = new URLSearchParams({
      client_id: settings.clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile',
      state, nonce, code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256',
      prompt: 'select_account', ...(hostedDomain ? { hd: hostedDomain } : {}),
    }).toString();
    return { url: url.toString(), state };
  }

  /** Back from Google: exchange the code and check the ID token. The state must be one we started. */
  async function finish({ code, state, redirectUri }: { code: string; state: string; redirectUri: string }): Promise<GoogleIdentity> {
    const attempt = attempts.get(state);
    attempts.delete(state); // once only
    if (!attempt || attempt.expires < now()) throw new GoogleError('expired', 'That sign-in took too long, or was already used. Try again.');
    const d = await discover();
    const tokens = await getJson(d.token_endpoint, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: settings.clientId, client_secret: settings.clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code', code_verifier: attempt.verifier }),
    });
    const idToken = String(tokens['id_token'] ?? '');
    const claims = await verifyIdToken(idToken, attempt.nonce);
    return { email: String(claims['email']).toLowerCase(), name: String(claims['name'] ?? '').slice(0, 80), hostedDomain: String(claims['hd'] ?? '') };
  }

  async function verifyIdToken(idToken: string, nonce: string): Promise<Record<string, unknown>> {
    const parts = idToken.split('.');
    if (parts.length !== 3) throw new GoogleError('failed', 'Google sent a sign-in token that isn\'t a token.');
    const [h, p, sig] = parts as [string, string, string];
    let header: Record<string, unknown>, claims: Record<string, unknown>;
    try { header = json(h); claims = json(p); } catch { throw new GoogleError('failed', 'Google sent a damaged sign-in token.'); }
    if (header['alg'] !== 'RS256') throw new GoogleError('failed', 'Google sent a sign-in token signed the wrong way.');
    let jwk = (await keys()).find((k) => k.kid === header['kid']);
    if (!jwk) jwk = (await keys(true)).find((k) => k.kid === header['kid']); // Google rotates its keys
    if (!jwk) throw new GoogleError('failed', 'Google signed the sign-in token with a key it doesn\'t list.');
    const signed = verifySignature('RSA-SHA256', Buffer.from(`${h}.${p}`), createPublicKey({ key: jwk as never, format: 'jwk' }), Buffer.from(sig, 'base64url'));
    if (!signed) throw new GoogleError('failed', 'The sign-in token\'s signature doesn\'t match.');
    const issuer = (await discover()).issuer;
    const iss = String(claims['iss'] ?? '');
    const aud = claims['aud'];
    const t = now() / 1000;
    if (iss !== issuer && `https://${iss}` !== issuer) throw new GoogleError('failed', 'The sign-in token comes from somewhere else.');
    if (aud !== settings.clientId && !(Array.isArray(aud) && aud.includes(settings.clientId))) throw new GoogleError('failed', 'The sign-in token is for another app.');
    if (!(Number(claims['exp']) > t - 60)) throw new GoogleError('expired', 'The sign-in token has expired. Try again.');
    if (Number(claims['iat']) > t + 300) throw new GoogleError('failed', 'The sign-in token is dated in the future.');
    if (claims['nonce'] !== nonce) throw new GoogleError('failed', 'The sign-in token doesn\'t belong to this sign-in.');
    if (!(claims['email_verified'] === true || claims['email_verified'] === 'true') || !claims['email']) throw new GoogleError('failed', 'Google hasn\'t confirmed that email address.');
    return claims;
  }

  return { start, finish, verifyIdToken };
}
