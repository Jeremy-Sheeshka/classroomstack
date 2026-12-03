# Privacy and PIA helper

For school district privacy officers and anyone completing a privacy impact assessment (PIA) for
Classroom Stack. The public privacy policy is at https://classroomstack.com/privacy/; this page has the
detail behind it. Everything here describes what the code does today, and the file it's in.

## In one paragraph

Classroom Stack is a classroom screen for teachers. Students never have accounts and can choose nicknames for quizzes or buzzers. By default, everything a teacher makes stays in their own browser. With an account, a
teacher's stacks sync to a server: one operated by the teacher, school or hosting provider. Student
lists, attendance and behaviour collections stay on the device unless the teacher enables them for that class. Widget state, free text and attached files can still contain learner information and sync with the board.

## Where the app runs

| | Where the data lives | Who runs the server |
|---|---|---|
| **Browser** (no account) | Only in the teacher's browser (IndexedDB), plus backup files they download | Nobody: there's no server |
| **Self-hosted** | The teacher's browser, and the district's own server | The district |

## What's collected, and where it's kept

### In the teacher's browser (all installations)

| Information | Includes student information? | Notes |
|---|---|---|
| Classes, stacks, screens and widgets | Can include typed names, roster IDs, activity history or seating assignments | A name picker or seating chart uses the class list |
| Class lists | Yes: names, optional groups, tags and notes | Kept on the computer by default |
| Attendance | Yes | Kept on the computer by default |
| The student log (behaviour notes, points, rewards spent) | Yes | Kept on the computer by default |
| Files the teacher adds | Whatever the teacher adds | Stored in the browser; linked folders are only read |
| Settings, templates, planner, lessons | May include names in free text or saved widgets | |
| Small browser settings (localStorage) | May identify the teacher or device | `cs_palette_v1` and `cs.myClass` (interface choices); with an account, `classroomstack.linked` (which account this browser syncs with) and `classroomstack.account` (the signed-in teacher's email and name, so the app works offline); on a student's device, `classroomstack.voter` (a random id for polls) |

### On the server (when connected)

| Information | Notes | Code |
|---|---|---|
| Teacher's email and optional name | For sign-in and account emails | `server/src/auth/accounts.ts` |
| Password | Only as a scrypt hash (none for an account made with Google) | `server/src/auth/passwords.ts` |
| Google sign-in (if the teacher uses it) | Google tells the server the teacher's email address and name, and that Google checked the email. Nothing else from the Google account | `server/src/auth/google.ts` |
| Sign-in sessions and emailed links | Only as SHA-256 hashes; sessions last 30 days, reset links an hour, sign-in links 15 minutes | `server/src/auth/tokens.ts` |
| The teacher's documents and files | General synced board content and stored files can contain identifying details, including student IDs inside widgets | `server/src/store/sql.ts` |
| Dedicated roster, attendance and behaviour collections | Only for a class where the teacher turned off "Keep class lists, attendance and behaviour notes on this computer". Turning it back on deletes that class's student documents from the server | `apps/web/src/data/sync.js`, `packages/core/src/schemas.ts` (`STUDENT_COLLECTIONS`) |
| Teams and shares | Team names and members; shared lesson copies omit teacher notes, named activity records and live codes. Check authored titles, drawings, text and attachments | `server/src/api/teams.ts`, `server/src/api/shares.ts` |
| Logs | Events such as sign-ins and errors, with no passwords, tokens or student information | `server/src/log.ts` |

### Students' own devices (polls, exit tickets, word clouds, the Class quiz and buzzers on a server)

- Students go to the join page and type a 6-digit code. For polls, exit tickets and word clouds they're
  never asked for names.
- In a quiz discussion the room keeps one choice per device per question. The teacher reveals the distribution. Timed quiz competitions keep a nickname, response timing and points. Buzzers also ask for a name.
- A random browser identifier associates answers with a device. A poll or open exit ticket allows revisions. In either quiz mode a device can submit once per question.
- Answers and names are kept in the server's memory only, never written to disk, and are gone when the
  teacher ends the room or after two idle hours on the next room lookup or creation (`server/src/api/rooms.ts`, `server/src/api/quiz.ts`).
- A wrong code is rate-limited per network address, so codes can't be guessed.

## Who else is involved

| Party | What for | What they receive |
|---|---|---|
| Hosting provider chosen by the operator | Region selected by that operator | The server's data, encrypted in transit |
| Email delivery service, if configured | Account emails | The teacher's email address and the message |
| Websites the teacher adds | Videos, embedded pages, links | Only when the teacher adds them; YouTube videos use privacy-enhanced mode (youtube-nocookie.com) |

The app itself has no advertising, analytics or tracking SDK.
Optional Google sign-in contacts the configured identity provider. Operators can also configure email or offsite backups.

## Security

- Configure HTTPS for a networked installation. HTTPS deployments set HTTP Strict Transport Security. The server also sends a Content Security Policy.
- The session cookie is `httpOnly`, `SameSite=Lax`, and `__Host-` prefixed on HTTPS.
- Every write checks it comes from the app's own address; sign-in, sign-up and resets are rate-limited.
- Every query is limited to the signed-in teacher's workspace. The admin page (Settings → This server) is
  restricted to admins. Operational actions are logged. Downloading another workspace through the admin API requires the operator to enable ADMIN_EXPORT.
- Passwords are at least 12 characters, and common or email-based ones are refused.
- The full list: [security-checklist.md](security-checklist.md) (OWASP ASVS level 1).

## Retention and deletion

- **Browser.** Teachers can remove browser data in Settings. Downloaded files and copies on other devices have their own lifetimes.
- **Account.** Deleting an account removes its sessions and personal workspace. A workspace shared by another account survives. The operator chooses retention for server logs and backups. Its pruning command takes an explicit number of days.
- **Live room.** Ending the room removes it. After two idle hours, the server discards it on the next room sweep. A process restart also clears it.
- **Shares and exports.** The owner can revoke a live share link. Downloads and colleagues' imported copies persist independently.

## For a self-hosted district server

- Choose `AUTH_MODE=multi` with `SIGNUP_DOMAINS` set to the district's email domain, so only staff can make
  accounts.
- Decide whether teachers may sync student information, and tell them. The setting is per class, and
  it's off by default.
- Choose the admins (`ADMIN_EMAILS`) and tell teachers who they are. On the admin page they can reset a
  teacher's password, turn an account off, delete it, and, with ADMIN_EXPORT enabled, download a teacher's work to hand it over to
  whoever takes on the class. They don't see student information that a teacher keeps on their computer.
  Every one of these actions is logged, with who did it.
- Back up the data volume, and keep backups as long as the district's retention schedule says.
- See [self-host.md](self-host.md) for setting it up.

## Questions a PIA usually asks

| Question | Answer |
|---|---|
| Do students need accounts? | No. |
| What student personal information is collected? | A board can be used with no learner information. Teachers may record names, attendance and behaviour notes, kept on their own computer unless they choose to sync a class. |
| Where is it stored? | In the teacher's browser and, for sync or live activities, on the chosen server. Confirm the server and backup regions with its operator. |
| Is it shared with third parties? | The operator controls hosting, optional email and Google sign-in. Check the configured providers. |
| Is it used for advertising or analytics? | No. |
| Can it be deleted? | Teachers control the active copy. Check the operator's separate backup expiry and any exports. |
| Can a district keep everything in-house? | Yes, by self-hosting. |
| Who do we contact? | The operator of the installation, through a private channel established by the school. |
