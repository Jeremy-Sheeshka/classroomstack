# Security checklist (OWASP ASVS 4.0.3, level 1)

This covers Classroom Stack's server and app against the level 1 requirements that apply. Each item says where it's done, or why it doesn't apply.

`node scripts/check-security.mjs` fails if any item is still `[ ]`, or if `npm audit` finds a high or critical issue.

## V2 Authentication

- [x] 2.1.1 Passwords are at least 12 characters. See `passwordProblem` in `server/src/auth/passwords.ts`.
- [x] 2.1.2 Passwords of 64 characters and more are allowed; the maximum is 200.
- [x] 2.1.3 Passwords are never cut short (only NFKC-normalised).
- [x] 2.1.4 Any printable Unicode is allowed, including spaces and emoji.
- [x] 2.1.5 Teachers can change their password: `POST /api/v1/auth/password`, and Settings → Change password.
- [x] 2.1.6 Changing it needs the current password. See `test/auth.test.ts`.
- [x] 2.1.7 Common and patterned passwords are refused, as are ones made from the email. No outside breach service is used, because the password would have to leave the server.
- [x] 2.1.8 A strength hint (based on length) shows while typing a new password.
- [x] 2.1.9 There are no composition rules.
- [x] 2.1.10 Passwords never expire on a schedule.
- [x] 2.1.11 Pasting and password managers work: the fields have `autocomplete` set.
- [x] 2.1.12 A Show/Hide toggle reveals the password being typed.
- [x] 2.2.1 Sign-in, sign-up and resets are rate-limited per address and account. Live-poll codes have their own limit on wrong guesses.
- [x] 2.2.2 Email is used only for password recovery, never as a second factor.
- [x] 2.2.3 An email goes out whenever a password is changed or reset.
- [x] 2.3.1 Passwords the admin command makes are random, 16 characters long, and must be changed at the next sign-in (`password_temporary`).
- [x] 2.5.1 Reset links are random, single-use, last an hour, and are stored only as SHA-256 hashes.
- [x] 2.5.2 There are no password hints or security questions.
- [x] 2.5.3 Recovery never shows the current password.
- [x] 2.5.4 There are no shared or default accounts. `ADMIN_EMAIL` is the owner's own account.
- [x] 2.5.6 Recovery uses the emailed one-time link, and it signs out every other session.
- [x] 2.7–2.8 (one-time codes): N/A. There are no OTP authenticators.

## V3 Session management

- [x] 3.1.1 The session token never appears in a URL. It's only in the cookie.
- [x] 3.2.1 A new token is issued at every sign-in, setup, reset and password change.
- [x] 3.2.2 Tokens have 256 bits of randomness (`randomBytes(32)`).
- [x] 3.2.3 The cookie is HttpOnly and SameSite=Lax, and Secure on https. Only its SHA-256 hash is stored.
- [x] 3.3.1 Signing out deletes the session on the server.
- [x] 3.3.2 Sessions last 30 days and renew as they're used, which is level 1's limit.
- [x] 3.4.1–3.4.3 The Secure, HttpOnly and SameSite attributes are all set.
- [x] 3.4.4 On https the cookie is `__Host-cs_session`. See `test/auth.test.ts` ("headers").
- [x] 3.4.5 The cookie's path is `/`, the whole app, with no Domain attribute.
- [x] 3.7.1 Changing the password and deleting the account both need the current password again.

## V4 Access control

- [x] 4.1.1 Every rule is enforced on the server. Each query is limited to the signed-in teacher's workspace.
- [x] 4.1.2 Nothing about who someone is comes from the request body. The workspace always comes from the session.
- [x] 4.1.3 Least privilege: students have no accounts and can only read a live poll and vote.
- [x] 4.1.5 Access control fails closed: no session means 401, and someone else's room or file means 404.
- [x] 4.2.1 Direct object references are scoped to the workspace. See `test/sync.test.ts` ("never shows one teacher another teacher's work").
- [x] 4.2.2 CSRF: every API write must come from the app's own origin (Origin or Sec-Fetch-Site), and the cookie is SameSite=Lax.
- [x] 4.3.1 Admin interfaces: N/A on the web. Admin tasks are a command on the server (`server/src/admin.ts`).
- [x] 4.3.2 Directory browsing is off. Static serving lists nothing.

## V5 Validation, sanitisation and encoding

- [x] 5.1.1–5.1.4 Every request body is checked with zod schemas, which set types, lengths and allowed values.
- [x] 5.1.5 Redirects go only to Stripe's own pages, from Stripe's API responses, or back to the app.
- [x] 5.2.1 Vue escapes all text. Print windows escape with `esc()`.
- [x] 5.2.6 SSRF: the server fetches nothing a teacher supplies. It only calls Stripe's API.
- [x] 5.2.7 Uploaded SVG is served with a sandbox CSP and never placed into a page.
- [x] 5.3.1 Output is encoded for its context: JSON for the API, Vue for the HTML.
- [x] 5.3.4 Every SQL query is parameterised (`node:sqlite` prepared statements).
- [x] 5.3.8 OS command injection: N/A. The server runs no commands built from input.
- [x] 5.5.1–5.5.3 Only JSON is parsed. There's no object deserialisation.

## V7 Errors and logging

- [x] 7.1.1 Passwords, tokens and cookies are never logged. See `server/src/log.ts`.
- [x] 7.1.2 Student information is never logged.
- [x] 7.4.1 Unexpected errors show a generic message ("Something went wrong on the server."); details go only to the log.

## V8 Data protection

- [x] 8.2.1 API responses are `Cache-Control: no-store`.
- [x] 8.2.2 The browser keeps the teacher's own work (the app works offline by design). Signing out can remove it, for shared computers.
- [x] 8.2.3 Signing out can clear this browser's copy, and the teacher chooses it.
- [x] 8.3.1 The only secret in a URL is the reset link's one-time token. The app removes it from the address right after use, and Referrer-Policy keeps it from leaking.
- [x] 8.3.2 Teachers can download everything (`/api/v1/account/export`) and delete their account (`/api/v1/account/delete`).
- [x] 8.3.4 Student information is identified as sensitive. It stays on the teacher's computer unless they choose otherwise, class by class (`syncStudents`), and the server refuses it otherwise.

## V9 Communications

- [x] 9.1.1 HTTPS everywhere: Caddy for self-hosting, and the host for the Pro service. HSTS is set when `BASE_URL` is https.
- [x] 9.1.2–9.1.3 Caddy's modern TLS defaults (TLS 1.2 and later).

## V10 Malicious code

- [x] 10.3.1 App updates come from the same origin through the service worker.
- [x] 10.3.2 Subresource integrity: N/A. No third-party scripts are loaded, and the CSP allows only `'self'`.
- [x] 10.3.3 Subdomain takeover: DNS is checked at launch (owner action O05).

## V11 Business logic

- [x] 11.1.1 Changes are handled one at a time, newest edit winning. Billing events are handled once each.
- [x] 11.1.2 Limits on sign-ups, sign-ins, resets, live-poll rooms and votes.

## V12 Files

- [x] 12.1.1 Uploads are capped (`MAX_UPLOAD_MB`), along with storage quotas.
- [x] 12.3.1–12.3.3 File names never become paths. Keys must match `[A-Za-z0-9._-]` and are stored under their SHA-256.
- [x] 12.4.1 Files are stored outside the web root, in `DATA_DIR/files`.
- [x] 12.4.2 Antivirus: N/A. Files are each teacher's own and only served back to them, with nosniff, downloaded rather than opened when they aren't media, and SVG sandboxed.
- [x] 12.5.1 The web server serves only the built app.
- [x] 12.5.2 Uploads are never run as HTML: `Content-Disposition: attachment`, nosniff, and the SVG sandbox.
- [x] 12.6.1 SSRF: N/A. The server fetches nothing a teacher gives it.

## V13 API

- [x] 13.1.1 The API uses JSON throughout.
- [x] 13.1.3 API addresses carry no secrets.
- [x] 13.2.1 Only the intended HTTP methods answer. Anything else is a 404.
- [x] 13.2.2 Every JSON body is checked against a schema.
- [x] 13.2.3 CSRF protection covers the API: the same-origin check on writes.

## V14 Configuration

- [x] 14.2.1 Dependencies are kept up to date. `check-security.mjs` fails on any high or critical `npm audit` finding, so this item can't be true while one is open.
- [x] 14.3.2 There are no debug modes or endpoints in production.
- [x] 14.3.3 No server or framework version headers are sent.
- [x] 14.4.1 Every response has a content type with a charset.
- [x] 14.4.2 API responses have `Content-Disposition: attachment; filename="api.json"`.
- [x] 14.4.3 A strict CSP, with `default-src 'self'`.
- [x] 14.4.4 `X-Content-Type-Options: nosniff` is sent.
- [x] 14.4.5 HSTS is sent on https.
- [x] 14.4.6 Referrer-Policy is `strict-origin-when-cross-origin`.
- [x] 14.4.7 `frame-ancestors 'none'`: the app can't be framed by other sites.
- [x] 14.5.3 There are no CORS headers: other origins can't read the API.
