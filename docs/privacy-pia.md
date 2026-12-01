# Privacy and PIA helper

For school district privacy officers and anyone completing a privacy impact assessment (PIA) for
Classroom Stack. The public privacy policy is at https://classroomstack.com/privacy/; this page has the
detail behind it. Everything here describes what the code does today, and the file it's in.

## In one paragraph

Classroom Stack is a classroom screen for teachers. Students never have accounts and are never asked for
their names. By default, everything a teacher makes stays in their own browser. With an account, a
teacher's stacks sync to a server: the hosted service in Canada, or a district's own server. Student
information (class lists, attendance and behaviour notes) stays on the teacher's computer unless the
teacher turns on syncing for that one class.

## The three ways it's used

| | Where the data lives | Who runs the server |
|---|---|---|
| **Free** (no account) | Only in the teacher's browser (IndexedDB), plus backup files they download | Nobody: there's no server |
| **Pro** (the hosted service) | The teacher's browser, and servers in Canada | Classroom Stack |
| **Self-hosted** | The teacher's browser, and the district's own server | The district |

## What's collected, and where it's kept

### In the teacher's browser (all three ways)

| Information | Includes student information? | Notes |
|---|---|---|
| Classes, stacks, screens and widgets | Only if the teacher types it into a widget | A name picker or seating chart uses the class list |
| Class lists | Yes: names, optional groups, tags and notes | Kept on the computer by default |
| Attendance | Yes | Kept on the computer by default |
| The student log (behaviour notes, points, rewards spent) | Yes | Kept on the computer by default |
| Files the teacher adds | Whatever the teacher adds | Stored in the browser; linked folders are only read |
| Settings, templates, planner, lessons | No | |
| Small browser settings (localStorage) | No | `cs_palette_v1` and `cs.myClass` (interface choices); with an account, `classroomstack.linked` (which account this browser syncs with) and `classroomstack.account` (the signed-in teacher's email, name and plan, so the app works offline); on a student's device, `classroomstack.voter` (a random id for polls) |

### On the server (Pro and self-hosted)

| Information | Notes | Code |
|---|---|---|
| Teacher's email and optional name | For sign-in and account emails | `server/src/auth/accounts.ts` |
| Password | Only as a scrypt hash (none for an account made with Google) | `server/src/auth/passwords.ts` |
| Google sign-in (if the teacher uses it) | Google tells the server the teacher's email address and name, and that Google checked the email. Nothing else from the Google account | `server/src/auth/google.ts` |
| Sign-in sessions and emailed links | Only as SHA-256 hashes; sessions last 30 days, reset links an hour, sign-in links 15 minutes | `server/src/auth/tokens.ts` |
| The teacher's documents and files | A copy of what's in their browser, minus student information (below) | `server/src/store/sql.ts` |
| Student information | Only for a class where the teacher turned off "Keep student information on this computer only". Turning it back on deletes that class's student documents from the server | `apps/web/src/data/sync.js`, `packages/core/src/schemas.ts` (`STUDENT_COLLECTIONS`) |
| Plan and payment status (hosted service) | Stripe customer and subscription ids, the plan and when it ends. No card details | `server/src/api/billing.ts` |
| Teams and shares | Team names and members; shared copies of stacks (teacher notes removed) | `server/src/api/teams.ts`, `server/src/api/shares.ts` |
| Logs | Events such as sign-ins and errors, with no passwords, tokens or student information | `server/src/log.ts` |

### Students' own devices (polls, exit tickets, word clouds, the Class quiz and buzzers; Pro or self-hosted)

- Students go to the join page and type a 6-digit code. For polls, exit tickets and word clouds they're
  never asked for names.
- For the Class quiz and buzzers, each student types a name to show on the board (letters and numbers,
  up to 20; a nickname is fine, and teachers can ask for one). It's kept with the answers, in memory.
- Their device sends the answer and a random id kept on that device (so a second answer replaces the
  first). No cookies.
- Answers and names are kept in the server's memory only, never written to disk, and are gone when the
  teacher ends the room or after two idle hours (`server/src/api/rooms.ts`, `server/src/api/quiz.ts`).
- A wrong code is rate-limited per network address, so codes can't be guessed.

## Who else is involved

| Party | What for | What they receive |
|---|---|---|
| Hosting provider (hosted service) | Servers in Canada | The server's data, encrypted in transit |
| Stripe (hosted service) | Pro payments | The teacher's email and payment details (entered on Stripe's own page) |
| Email delivery service (hosted service) | Account emails | The teacher's email address and the message |
| Websites the teacher adds | Videos, embedded pages, links | Only when the teacher adds them; YouTube videos use privacy-enhanced mode (youtube-nocookie.com) |

The app itself has no advertising, analytics or tracking, and makes no other network calls.
A self-hosted server sends nothing to Classroom Stack or anyone else, unless the district sets up email.

## Security

- HTTPS only (HTTP Strict Transport Security), with a strict Content Security Policy.
- The session cookie is `httpOnly`, `SameSite=Lax`, and `__Host-` prefixed on HTTPS.
- Every write checks it comes from the app's own address; sign-in, sign-up and resets are rate-limited.
- Every query is limited to the signed-in teacher's workspace. The admin page (Settings → This server) is
  only for the server's admins, and logs each action; on the hosted service it can't download anyone's work.
- Passwords are at least 12 characters, and common or email-based ones are refused.
- The full list: [security-checklist.md](security-checklist.md) (OWASP ASVS level 1).

## Retention and deletion

- **Free:** the teacher controls it in their browser. Clearing the browser's site data deletes it.
- **Accounts:** kept while the account exists. Deleting the account (Settings) deletes its documents,
  files and sessions straight away and cancels any subscription. On the hosted service, copies leave the
  nightly backups within 30 days (`server/src/admin.ts prune-backups`).
- **Students' answers:** in memory only, two hours at most after the last activity.
- **Exports:** a teacher can download everything at any time, as a backup file that opens in any browser.

## For a self-hosted district server

- Choose `AUTH_MODE=multi` with `SIGNUP_DOMAINS` set to the district's email domain, so only staff can make
  accounts.
- Decide whether teachers may sync student information, and tell them. The setting is per class, and
  it's off by default.
- Choose the admins (`ADMIN_EMAILS`) and tell teachers who they are. On the admin page they can reset a
  teacher's password, turn an account off, delete it, and download a teacher's work to hand it over to
  whoever takes on the class. They don't see student information that a teacher keeps on their computer.
  Every one of these actions is logged, with who did it.
- Back up the data volume, and keep backups as long as the district's retention schedule says.
- See [self-host.md](self-host.md) for setting it up.

## Questions a PIA usually asks

| Question | Answer |
|---|---|
| Do students need accounts? | No. |
| What student personal information is collected? | None by default. Teachers may record names, attendance and behaviour notes, kept on their own computer unless they choose to sync a class. |
| Where is it stored? | In the teacher's browser; on servers in Canada (hosted service); or on the district's server (self-hosted). |
| Is it shared with third parties? | No. Stripe and the email service only ever see the teacher's information. |
| Is it used for advertising or analytics? | No. |
| Can it be deleted? | Yes, by the teacher at any time; on the hosted service, gone from backups within 30 days. |
| Can a district keep everything in-house? | Yes, by self-hosting. |
| Who do we contact? | hello@classroomstack.com |
