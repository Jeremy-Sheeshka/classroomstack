# Running the hosted service

This is for whoever runs classroomstack.com: the owner, or someone helping. It covers deploying,
settings, payments, email, backups, restoring, updates, monitoring, and what to do when something goes
wrong. Self-hosters only need [self-host.md](self-host.md).

## What runs where

| Part | Where | How |
|---|---|---|
| The app and its server (app.classroomstack.com) | A virtual server in Canada (owner action O04) | Docker Compose: `classroomstack` and Caddy (HTTPS) |
| The marketing site (classroomstack.com) | Cloudflare Pages | `scripts/deploy-production.mjs` (The site and the free app, below) |
| The free app, until the hosted service opens (app.classroomstack.com) | Cloudflare Pages | The same script |
| Payments | Stripe | Checkout, the customer portal, and webhooks to the server |
| Email | An email delivery service (O06) | SMTP, from `SMTP_URL` |
| Backups | A storage bucket in Canada | Nightly, copied off the server |

## Deploy

On a fresh Linux server with Docker and Compose, with app.classroomstack.com pointing at it (O05) and
ports 80 and 443 open:

```sh
git clone https://github.com/Jeremy-Sheeshka/classroomstack.git
cd classroomstack
cp /safe/place/hosted.env .env      # the settings below; never commit this file
docker compose -f docker-compose.yml -f docker-compose.hosted.yml up -d --build
curl -s https://app.classroomstack.com/health
```

`/health` answers `{"ok":true,"version":…,"auth":"multi","billing":true}` when it's running.

## Staging

Try every change on a private copy first:

- `node scripts/deploy-staging.mjs --site` deploys the site as a Cloudflare Pages preview (after
  `npx wrangler login` once, O02). Put the preview behind Cloudflare Access.
- `node scripts/deploy-staging.mjs --app https://staging.example.ca` records a staging server set up as
  above with Stripe's test keys, or `--local-app` runs the paid service in Docker on this computer.
- Each run ends with `node scripts/check-staging.mjs`, which checks every page and the server's answers.

## The site and the free app

The site and, until the hosted service opens, the free app are static builds on Cloudflare Pages. One
script builds, checks and deploys both, and it never deploys to production without your say-so.

**Once (owner actions O02 and O05):**

1. A Cloudflare account, with classroomstack.com's DNS on Cloudflare.
2. On this computer, `npx wrangler login`, then make the two Pages projects:
   ```sh
   npx wrangler pages project create classroomstack-site --production-branch=main
   npx wrangler pages project create classroomstack-app --production-branch=main
   ```
3. In the Cloudflare dashboard, give each project its custom domain: classroomstack.com (and www) for
   `classroomstack-site`, app.classroomstack.com for `classroomstack-app`.
4. For the Deploy action on GitHub: an API token with the Cloudflare Pages: Edit permission, saved with
   your account ID as the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

**Each time:**

1. `node scripts/deploy-production.mjs` is a dry run: it builds both (the site as `LAUNCH` says, What the
   site offers), runs the site and budget checks, serves both here the way Pages does (with their
   `_headers` files) and smoke-tests them: every page in the sitemap, a missing page's 404, the security
   headers, year-long caching of build files, the join page and offline files, and the app starting in
   a browser with no errors.
2. `node scripts/deploy-production.mjs --staging` does the same, then deploys both as previews (the
   `staging` branch) and smoke-tests them there.
3. `node scripts/deploy-production.mjs --production --confirm=classroomstack.com` deploys to production,
   from a clean `main` that's the same as GitHub's and that CI has passed. It waits until both addresses
   serve the new build, then smoke-tests them there.

Or run the same from GitHub: Actions → Deploy → Run workflow (staging, or production with
classroomstack.com typed in).

**To roll back:** Cloudflare dashboard → the Pages project → Deployments → the last good one → Rollback.

**When the hosted service opens,** app.classroomstack.com moves from Pages to the server (Deploy, above):
point its DNS at the server and take the custom domain off `classroomstack-app`. The address stays the
same, so the work teachers keep in their browsers stays with it.

## Settings (`.env`)

| Setting | Value for the hosted service |
|---|---|
| `DOMAIN` | `app.classroomstack.com` |
| `AUTH_MODE` | `multi` (set by `docker-compose.hosted.yml`) |
| `BILLING` | `on` (set by `docker-compose.hosted.yml`) |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys: `sk_live_…` (`sk_test_…` on staging) |
| `STRIPE_WEBHOOK_SECRET` | From the webhook endpoint below: `whsec_…` |
| `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY` | The Pro prices' ids: `price_…` |
| `STRIPE_TAX` | `on` once Stripe Tax is set up for GST/HST/PST (ask an accountant: O03, O08) |
| `STRIPE_TRIAL_DAYS` | Days of Pro before the first payment, such as `30`; `0` for none |
| `STRIPE_API_URL` | Leave it out (Stripe's own API). Only the end-to-end tests change it |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sign in with Google: a "Web application" OAuth client in Google Cloud with the redirect URI `https://app.classroomstack.com/api/v1/auth/google/callback` (O07). Leave them out to offer email only |
| `GOOGLE_ISSUER` | Leave it out (Google's own). Only the end-to-end tests change it |
| `SMTP_URL` | The email service's SMTP address, such as `smtps://user:password@smtp.example.com:465` |
| `MAIL_FROM` | `Classroom Stack <no-reply@classroomstack.com>` |
| `MAX_UPLOAD_MB` | `100` |
| `QUOTA_MB` | Leave at `0`: with billing on, each plan's storage applies (Free 100 MB, Pro 10 GB) |
| `SIGNUP_DOMAINS` | Leave empty: anyone can make an account |
| `LOG_LEVEL` | `info` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Not used (they're for single mode) |
| `ADMIN_EMAILS` | Your own email: it opens Settings → This server (the admin page) |

The image sets `HOST`, `PORT`, `DATA_DIR` and `WEB_DIR`, and Compose sets `TRUST_PROXY` and sets `BASE_URL`
from `DOMAIN`. Every setting is checked when the server starts; a wrong one stops it with a clear message in
the logs.

## Payments (Stripe)

1. **Product:** in Stripe → Products, make "Classroom Stack Pro" with two recurring prices in CAD: monthly
   and yearly (the amounts in `packages/catalog/src/plans.js`; confirm them first, O12). Copy each
   price's id into `.env`.
2. **Webhook:** Developers → Webhooks → Add endpoint `https://app.classroomstack.com/api/v1/billing/webhook`
   with these events: `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`. Copy its
   signing secret into `STRIPE_WEBHOOK_SECRET`.
3. **Customer portal:** Settings → Billing → Customer portal: allow updating the payment method, switching
   between monthly and yearly, cancelling at the end of the period, and seeing invoices.
4. **Tax:** set up Stripe Tax and your registrations before turning on `STRIPE_TAX` (O03).
5. **Test it** on staging with test keys: subscribe with card `4242 4242 4242 4242`, see Pro in
   Settings, cancel in the portal, and check the account goes back to Free with its work kept.

The server handles each Stripe event once (`billing_events`), so Stripe's retries are safe. A failed
payment keeps Pro while Stripe retries, and emails the teacher.

## School plans

A school pays by invoice (Stripe → Invoicing, or your own invoice), for a number of teachers, for the
school year. Then give those teachers the School plan by email, until the end of the year:

```sh
docker compose exec classroomstack node server/src/admin.ts grant school 2027-08-31 \
  lee@sd52.bc.ca park@sd52.bc.ca --note "Example Elementary, invoice 1042"
docker compose exec classroomstack node server/src/admin.ts grants          # who has it, until when
docker compose exec classroomstack node server/src/admin.ts revoke park@sd52.bc.ca
```

Or in the app: Settings → This server → School plans. It applies as soon as each teacher signs in, or makes an account with that email. On the end date the
account goes back to Free, and keeps all its work. To see how the service is doing without looking at
anyone's details: `node server/src/admin.ts stats`. For a teacher who can't sign up by themselves,
`node server/src/admin.ts create-user <email>` makes an account with a temporary password.

## Email

Password resets, the welcome email, team invitations and payment notices go out through `SMTP_URL`.
Set up SPF, DKIM and DMARC for classroomstack.com with the email service (O06). If email isn't working,
reset a password by hand: `docker compose exec classroomstack node server/src/admin.ts reset-password <email>`.

## Backups

Everything is in the `classroomstack-data` volume: the database and uploaded files. Every night,
`scripts/backup-offsite.sh` makes a backup inside the container, deletes the ones older than 30 days,
copies what's left to `/srv/backups` in place of the old copy, and makes the bucket the same (rclone
sync). So no backup is kept anywhere longer than 30 days: the privacy policy promises that a deleted
account is gone from backups within 30 days (O17). If tonight's backup is missing, it stops before it
touches the bucket.

Once: install rclone on the server, and set up a remote for a storage bucket in Canada with
`rclone config` (here it's called `canada-bucket`). Then, as root:

```sh
# /etc/cron.d/classroomstack: every night at 02:00 (cron emails root if it fails)
0 2 * * * root cd /srv/classroomstack && BUCKET=canada-bucket:classroomstack-backups scripts/backup-offsite.sh
```

Once a month, run the restore drill, and note the date here. It restores the newest backup from the
bucket into a throwaway copy of the service, which must start and hold its accounts:

```sh
cd /srv/classroomstack && BUCKET=canada-bucket:classroomstack-backups scripts/restore-drill.sh
```

`node scripts/check-backups.mjs` practises both on your own computer, with Docker and a stand-in bucket.

## Restore

1. `docker compose stop classroomstack`
2. Copy the backup into the volume, replacing `classroomstack.sqlite` and the `files` folder in `/data`.
   Delete `classroomstack.sqlite-wal` and `classroomstack.sqlite-shm` first if they're there: they belong
   to the old database.
3. `docker compose start classroomstack`, then check `/health`, sign in to a test account, and open a
   stack with a picture in it.

`scripts/check-selfhost.mjs` practises exactly this on a copy, and `npm run launch-check` runs it (D13).

## Updates

```sh
cd /srv/classroomstack
docker compose exec -T classroomstack node server/src/admin.ts backup /data/backups   # first, always
git pull
docker compose -f docker-compose.yml -f docker-compose.hosted.yml up -d --build
curl -s https://app.classroomstack.com/health
```

The database updates itself at start (numbered migrations, each run once). To go back, check out the
previous commit and rebuild; if a migration ran, restore the backup you just made.

Teachers see "A new version of Classroom Stack is ready" with an "Update now" button on their next visit, so nothing reloads in
the middle of a lesson. The app keeps working offline throughout.

## Watching it

- **Is it up?** Point an uptime monitor at `https://app.classroomstack.com/health` every few minutes.
- **Logs:** `docker compose logs -f classroomstack`. Each line is JSON with a level, a message and
  details. Logs never contain passwords, sign-in tokens or student information.
- **Disk:** `df -h` and the volume's size; uploaded files are the biggest part.
- **Accounts:** `docker compose exec classroomstack node server/src/admin.ts users`.

## When something goes wrong

### The app is down

1. Check `/health` and `docker compose ps`. Restart with `docker compose restart classroomstack`.
2. Read the last log lines for the reason: a bad setting stops the server at start and says which one.
3. If the disk is full, free space (old backups, Docker images: `docker image prune`) and restart.
4. Teachers aren't stranded: the app keeps working offline from their browsers and syncs when the server
   is back.

### A payment problem

Look up the customer in Stripe, and the webhook's delivery attempts (Developers → Webhooks). A teacher
whose plan didn't update: resend the event from Stripe; the server ignores events it has already handled.

### A suspected data breach

Act straight away, and write down what you find and when.

1. **Contain it.** Rotate whatever may have leaked: Stripe keys (and the webhook secret), the SMTP
   password, the server's SSH keys. Then sign everyone out and cancel unused reset links:
   `docker compose exec classroomstack node server/src/admin.ts sign-out-everyone`.
2. **Work out what happened:** what information, whose, and how. The logs and the host's access logs help.
3. **Tell people.** If there's a real risk of significant harm, tell the affected teachers without
   delay, with what happened and what they can do, and report it to the Office of the Information and
   Privacy Commissioner for BC. Tell any school district that uses the service as soon as you know,
   because their own rules require it. Check the details with your lawyer (O08).
4. **Fix the cause,** then review this runbook and the security checklist.

### A request about someone's information

Teachers can download and delete everything themselves (Settings). For anything else (seeing, correcting
or deleting what's held about them), answer within 30 days. Deleting an account removes it at once; its
copies leave the backups within 30 days. Settings → This server finds the account, and its Delete asks
you to type the account's email.

On the hosted service, the admin page doesn't download a teacher's work: it's theirs to share, and a
school paying for their plan doesn't own it. Turning an account off doesn't cancel its subscription;
deleting it does, or cancel it in Stripe.

## What the site offers

The site can launch before the hosted service and the public code: the free app in the browser, with
no accounts. `LAUNCH` in `apps/site/src/site.js` says what's open, and the copy follows it:

- `paid: true` once the hosted service takes accounts and payments (O03, O04, O06, O12): Sign in
  appears, Pro and School show their prices, and the FAQ, terms and release notes talk about accounts.
  Until then, Pro and School say "Soon", with an email to hear when they open.
- `code: true` once the code and the image are public (O01, O14): the self-host page drops its "Coming
  with the public release" note, and the site offers a school's own server and classroom network mode.

`node scripts/check-site.mjs` checks the site as it's set, then again with everything open. To build one
other state, set `OPEN` for that build: `OPEN=paid,code npm run build -w apps/site` (or `OPEN=paid`,
`OPEN=code`, `OPEN=none`). A release note that needs a part starts with `<!-- needs: paid -->` or
`<!-- needs: code -->`, and the What's new page leaves it out until that part is open.

## Releasing a version

1. In `docs/release-notes.md`, put the new version's notes at the top. Set `"version"` in the root
   `package.json` and the workspaces' (the app shows it, and the health check reports it).
2. Commit, then tag the commit and push both: `git tag v1.0.0 && git push origin main v1.0.0`.
3. The Image workflow builds the image for amd64 and arm64, runs `scripts/check-selfhost.mjs` on it, and
   publishes `ghcr.io/jeremy-sheeshka/classroomstack` as `1.0.0`, `1.0` and `latest`. Only the public
   repo publishes; in this private one, a tag builds and checks the image without publishing it.
4. Update the hosted service (Updates, above).

## Going public (owner action O14)

The private repo's early history contains a page that was later rewritten from scratch (the old join
page). Publish the open-source repo from a fresh history so none of that comes along:

1. The licence is chosen (O01, 2026-10-31): the GNU AGPL, version 3 only, in `LICENSE`, the
   `package.json` files and the README.
2. Make a branch with the current files and no history, and check it:
   ```sh
   git checkout --orphan public
   git add -A
   git commit -m "Classroom Stack 1.0"
   node scripts/check-provenance.mjs --history public
   ```
3. Rename this private repo first (Settings → Repository name, such as `classroomstack-private`), so the
   public one can be `Jeremy-Sheeshka/classroomstack`: its image is then `ghcr.io/jeremy-sheeshka/classroomstack`,
   the name `docker-compose.yml` downloads. **Straight away, point this clone at the new name**, or the
   next `git push` would send the private history to the public repo once it takes the old name:
   ```sh
   git remote set-url origin https://github.com/Jeremy-Sheeshka/classroomstack-private.git
   git remote -v   # check it before pushing anything
   ```
   Do the same in the hosted server's clone (`/srv/classroomstack`), which deploys from the private repo.
   Then create the public repo, and push only that branch to it as `main`:
   `git push https://github.com/Jeremy-Sheeshka/classroomstack.git public:main`. Keep the private repo, with
   its full history, private.
4. Tag the first version in the public repo (Releasing a version). Then make its image public: GitHub →
   your profile → Packages → classroomstack → Package settings → Change visibility → Public.
5. Set `code: true` in `LAUNCH` (`apps/site/src/site.js`, What the site offers) and deploy the site.
6. Run `npm run launch-check` on a fresh clone of the public repo.

**Done 2026-12-01** (the ETEC 534 class launch). The public repo is `Jeremy-Sheeshka/classroomstack` at
tag `v1.0.0`, from a one-commit history (step 2's branch; `check-provenance --history` PASS). The clone's
remotes are now: **`origin` = the public repo** (where development continues) and **`archive` = the old
private repo** (the full history, on its `main`; this clone keeps it as the `private-main` branch). The
Docker image publishes from the public repo on version tags; make it public in GitHub → Packages once the
first build finishes.
