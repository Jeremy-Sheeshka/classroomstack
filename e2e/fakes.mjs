// Stand-ins for the outside services the hosted service talks to, for the end-to-end tests only:
// - Stripe (http://127.0.0.1:4176/v1/): Checkout and the customer portal, as two small pages that send
//   the app's server the same signed webhooks Stripe would, then go back to the app;
// - an email server (smtp://127.0.0.1:4177) that keeps every message, readable at
//   GET http://127.0.0.1:4176/mail?to=<address> (newest last);
// - Google sign-in (http://127.0.0.1:4176/google): discovery, a page to pick the account (or cancel),
//   a token endpoint that checks PKCE, and its signing keys.
// Started by playwright.config.mjs; nothing here is used outside tests.
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';
import { createHmac, createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

const HTTP_PORT = 4176;
const SMTP_PORT = 4177;
export const WEBHOOK_SECRET = 'whsec_e2e_secret';
const APP = 'http://127.0.0.1:4175'; // the billing server (playwright.config.mjs)

const id = (prefix) => `${prefix}_${randomBytes(6).toString('hex')}`;
const GOOGLE = `http://127.0.0.1:${HTTP_PORT}/google`;
const googleKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const googleCodes = new Map(); // code -> what the token endpoint will vouch for
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function idToken(claims) {
  const head = b64({ alg: 'RS256', kid: 'e2e', typ: 'JWT' }), body = b64(claims);
  return `${head}.${body}.${sign('RSA-SHA256', Buffer.from(`${head}.${body}`), googleKeys.privateKey).toString('base64url')}`;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sessions = new Map(); // checkout session id → its form fields
const customers = new Map(); // customer id → { workspace, subscription }
const mail = [];

async function webhook(type, object) {
  const body = JSON.stringify({ id: id('evt'), type, data: { object } });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', WEBHOOK_SECRET).update(`${t}.${body}`).digest('hex');
  const res = await fetch(`${APP}/api/v1/billing/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': `t=${t},v1=${sig}` }, body });
  if (!res.ok) throw new Error(`webhook ${type}: ${res.status}`);
}
const subscription = (customer, status) => {
  const c = customers.get(customer);
  return { id: c.subscription, customer, status, metadata: { workspace: c.workspace }, current_period_end: Math.floor(Date.now() / 1000) + 365 * 86400 };
};
const page = (title, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font-family:sans-serif;padding:40px"><h1>${title}</h1>${body}</body>`;
const readBody = (req) => new Promise((resolve) => { let s = ''; req.on('data', (d) => { s += d; }); req.on('end', () => resolve(s)); });

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${HTTP_PORT}`);
  const send = (status, type, body) => { res.writeHead(status, { 'content-type': type }); res.end(body); };
  const json = (status, obj) => send(status, 'application/json', JSON.stringify(obj));
  try {
    // Stripe's API, as the server calls it
    if (req.method === 'POST' && url.pathname === '/v1/checkout/sessions') {
      const f = Object.fromEntries(new URLSearchParams(await readBody(req)));
      const sid = id('cs');
      sessions.set(sid, f);
      return json(200, { id: sid, url: `http://127.0.0.1:${HTTP_PORT}/pay/${sid}` });
    }
    if (req.method === 'POST' && url.pathname === '/v1/billing_portal/sessions') {
      const f = Object.fromEntries(new URLSearchParams(await readBody(req)));
      if (!customers.has(f.customer)) return json(404, { error: { message: 'No such customer' } });
      return json(200, { id: id('bps'), url: `http://127.0.0.1:${HTTP_PORT}/portal/${f.customer}?back=${encodeURIComponent(f.return_url)}` });
    }
    if (req.method === 'DELETE' && url.pathname.startsWith('/v1/subscriptions/')) return json(200, { id: url.pathname.split('/').pop(), status: 'canceled' });

    // The pages a teacher sees instead of Stripe's
    const pay = url.pathname.match(/^\/pay\/(cs_\w+)$/);
    if (pay && req.method === 'GET') {
      const f = sessions.get(pay[1]);
      if (!f) return send(404, 'text/html', page('Not found', ''));
      return send(200, 'text/html', page('Test checkout', `<p>${f['line_items[0][price]']}, for ${f.customer_email || f.customer}</p><form method="post"><button>Pay</button></form>`));
    }
    if (pay && req.method === 'POST') {
      const f = sessions.get(pay[1]);
      const customer = f.customer || id('cus');
      customers.set(customer, { workspace: f.client_reference_id, subscription: id('sub') });
      await webhook('checkout.session.completed', { id: pay[1], client_reference_id: f.client_reference_id, customer, subscription: customers.get(customer).subscription });
      await webhook('customer.subscription.created', subscription(customer, 'active'));
      res.writeHead(303, { location: f.success_url });
      return res.end();
    }
    const portal = url.pathname.match(/^\/portal\/(cus_\w+)$/);
    if (portal && req.method === 'GET') return send(200, 'text/html', page('Test billing portal', `<form method="post"><button name="do" value="cancel">Cancel plan</button> <button name="do" value="fail">Fail a payment</button></form>`));
    if (portal && req.method === 'POST') {
      const what = new URLSearchParams(await readBody(req)).get('do');
      if (what === 'cancel') await webhook('customer.subscription.deleted', subscription(portal[1], 'canceled'));
      else await webhook('invoice.payment_failed', { id: id('in'), customer: portal[1] });
      res.writeHead(303, { location: url.searchParams.get('back') || APP });
      return res.end();
    }

    // Google sign-in
    if (url.pathname === '/google/.well-known/openid-configuration') return json(200, { issuer: GOOGLE, authorization_endpoint: `${GOOGLE}/auth`, token_endpoint: `${GOOGLE}/token`, jwks_uri: `${GOOGLE}/keys` });
    if (url.pathname === '/google/keys') return json(200, { keys: [{ ...googleKeys.publicKey.export({ format: 'jwk' }), kid: 'e2e', alg: 'RS256', use: 'sig' }] });
    if (url.pathname === '/google/auth' && req.method === 'GET') {
      return send(200, 'text/html', page('Test Google sign-in', `<form method="post"><input type="hidden" name="q" value="${esc(url.search.slice(1))}"><label>Email <input name="email" value="teacher@school.example"></label> <button>Continue</button> <button name="cancel" value="1">Cancel</button></form>`));
    }
    if (url.pathname === '/google/auth' && req.method === 'POST') {
      const f = new URLSearchParams(await readBody(req));
      const q = new URLSearchParams(f.get('q') || '');
      const back = new URL(q.get('redirect_uri'));
      back.searchParams.set('state', q.get('state') || '');
      if (f.get('cancel')) back.searchParams.set('error', 'access_denied');
      else {
        const code = id('code');
        googleCodes.set(code, { email: f.get('email'), nonce: q.get('nonce'), challenge: q.get('code_challenge'), aud: q.get('client_id') });
        back.searchParams.set('code', code);
      }
      res.writeHead(303, { location: back.toString() });
      return res.end();
    }
    if (url.pathname === '/google/token' && req.method === 'POST') {
      const f = new URLSearchParams(await readBody(req));
      const got = googleCodes.get(f.get('code'));
      googleCodes.delete(f.get('code'));
      if (!got || createHash('sha256').update(f.get('code_verifier') || '').digest('base64url') !== got.challenge) return json(400, { error: 'invalid_grant' });
      const t = Math.floor(Date.now() / 1000);
      return json(200, { id_token: idToken({ iss: GOOGLE, aud: got.aud, sub: 'g-' + got.email, email: got.email, email_verified: true, name: 'Test Teacher', nonce: got.nonce, iat: t, exp: t + 3600 }), access_token: 'x' });
    }

    // The email the server sent
    if (url.pathname === '/mail') {
      const to = (url.searchParams.get('to') || '').toLowerCase();
      return json(200, mail.filter((m) => !to || m.to.includes(to)));
    }
    if (url.pathname === '/health') return json(200, { ok: true });
    send(404, 'text/plain', 'not found');
  } catch (e) {
    send(500, 'text/plain', String(e && e.message));
  }
}).listen(HTTP_PORT, '127.0.0.1');

/** Decode a single-part message's body (nodemailer sends plain text as 7bit, quoted-printable or base64). */
function decode(raw) {
  const split = raw.indexOf('\n\n');
  const head = raw.slice(0, split), body = raw.slice(split + 2);
  const header = (name) => (head.match(new RegExp(`^${name}:\\s*(.*(?:\\n[ \\t].*)*)`, 'im')) || [])[1]?.replace(/\n[ \t]+/g, ' ').trim() || '';
  const enc = header('Content-Transfer-Encoding').toLowerCase();
  let text = body;
  if (enc === 'quoted-printable') text = Buffer.from(body.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
  else if (enc === 'base64') text = Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8');
  let subject = header('Subject').replace(/\?=\s+=\?/g, '?==?'); // the space between encoded words isn't text
  subject = subject.replace(/=\?utf-8\?([BQ])\?([^?]*)\?=/gi, (_, kind, s) => kind.toUpperCase() === 'B' ? Buffer.from(s, 'base64').toString('utf8') : Buffer.from(s.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, (__, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8'));
  return { subject, text: text.trim() };
}

// A minimal SMTP server: enough for nodemailer, without TLS or sign-in.
createTcp((sock) => {
  sock.write('220 classroomstack-e2e ESMTP\r\n');
  let buf = '', inData = false, msg = { to: [], lines: [] };
  sock.on('data', (chunk) => {
    buf += chunk.toString('latin1');
    let i;
    while ((i = buf.indexOf('\r\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 2);
      if (inData) {
        if (line === '.') {
          inData = false;
          const raw = Buffer.from(msg.lines.join('\n'), 'latin1').toString('latin1');
          mail.push({ to: msg.to, ...decode(raw), at: new Date().toISOString() });
          msg = { to: [], lines: [] };
          sock.write('250 OK\r\n');
        } else msg.lines.push(line.startsWith('..') ? line.slice(1) : line);
        continue;
      }
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === 'EHLO') sock.write('250-classroomstack-e2e\r\n250 8BITMIME\r\n');
      else if (cmd === 'HELO') sock.write('250 classroomstack-e2e\r\n');
      else if (cmd === 'RCPT') { msg.to.push((line.match(/<([^>]+)>/) || [])[1]?.toLowerCase() || ''); sock.write('250 OK\r\n'); }
      else if (cmd === 'DATA') { inData = true; sock.write('354 End with .\r\n'); }
      else if (cmd === 'QUIT') { sock.write('221 Bye\r\n'); sock.end(); }
      else sock.write('250 OK\r\n'); // MAIL, RSET, NOOP
    }
  });
  sock.on('error', () => {});
}).listen(SMTP_PORT, '127.0.0.1');

console.log(`e2e fakes: Stripe and mail at http://127.0.0.1:${HTTP_PORT}, SMTP at ${SMTP_PORT}`);
