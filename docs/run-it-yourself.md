# Run Classroom Stack yourself

Four ways to run it, from the simplest. Pick the one you need; each is a short list of steps.

1. [On your own computer](#1-on-your-own-computer): your classroom screen, for you. About 15 minutes, once.
2. [With students' devices](#2-with-students-devices-on-your-classroom-network): polls, exit tickets, word clouds, the Class quiz and buzzers on phones and tablets, from your laptop.
3. [On your own hardware, for others](#3-on-your-own-hardware-for-others): a spare computer, a Raspberry Pi or a school server.
4. [Make your own changes](#4-make-your-own-changes): change a tool, add one, and see it straight away.

Then [a 15-minute tour](#5-a-15-minute-tour) to try everything, and [what to do when something goes wrong](#6-when-something-goes-wrong).

You never need an account to use Classroom Stack, and students never sign in.

## What you need

- A computer with Windows 10 or 11, macOS 13 or newer, or Linux, and about 1 GB of free space.
- **Node.js 24 or newer.** It runs Classroom Stack on your computer.
- **The code.** Until the code is public, only people with access to the repository can download it.
- Chrome or Edge for the classroom screen (Firefox and Safari work too, but can't install it as an app).

## 1. On your own computer

1. **Install Node.js.** Go to [nodejs.org](https://nodejs.org), download the version marked **LTS**, run the installer and keep the choices it offers.
2. **Open a terminal**, the window where you type commands:
   - **Windows:** Start menu, type **Terminal** (or **Command Prompt**) and open it.
   - **Mac:** press Cmd+Space, type **Terminal** and press Enter.
   - **Linux:** your Terminal app.

   Type `node --version` and press Enter. It should say `v24` or a higher number. If it says the command isn't found, close the terminal, open it again, and try once more.
3. **Get the code**, in one of two ways:
   - With Git (installed with most Macs and Linux; [git-scm.com](https://git-scm.com) for Windows): type
     `git clone https://github.com/Jeremy-Sheeshka/classroomstack.git`
   - Or on the repository's page, choose **Code → Download ZIP**, and unzip it somewhere easy to find, like Documents.
4. **Go into its folder** in the terminal: type `cd classroomstack` (or `cd ` with a space, then drag the folder onto the terminal window, and press Enter).
5. **Install what it's built from:** `npm install`. This takes a few minutes, once. Warnings are normal.
6. **Start it:** `npm run classroom -- --open`. The first time, it builds the app (a minute or two), then opens **http://localhost:4173** in your browser.
7. **Make it an app** (Chrome or Edge): click the Install button at the right end of the address bar (a small screen with an arrow), then **Install**. From now on, Classroom Stack opens from the Start menu, the Dock or your app list, with or without the internet, and without the terminal.
8. **Stop it** when you like: `npm run classroom -- --stop`. The installed app keeps working.

**Where your work is kept:** in that browser, on this computer, at that address. Use the same browser each time. To keep a copy, or to move to another computer: **Settings → Download a backup here**, and on the other computer **Settings → Restore a backup**.

**Updating:** get the new code (`git pull` in the folder, or download the ZIP again over the old folder), then `npm install` and `npm run classroom -- --open`. It rebuilds by itself. Your work stays in the browser.

## 2. With students' devices, on your classroom network

Polls, exit tickets, word clouds, the Class quiz and buzzers on students' devices need a server their devices can reach. Your laptop can be that server for the room. Pupils enter or scan a code. A quiz discussion accepts responses without nicknames. Timed quiz competitions and buzzers ask for a nickname.

1. Do part 1, steps 1 to 5.
2. Start it for the room: `npm run classroom -- --network --open`.
3. The first time, it asks you to make an owner account (an email and a password). It stays on your laptop: nothing goes anywhere else.
4. The terminal shows the address students use, and a QR code. Polls and quizzes show the same code on the board.
5. Back to the everyday screen: `npm run classroom -- --stop`, then `npm run classroom -- --open`. Your stacks are the same in both.

**If students' devices can't reach your laptop,** the school network probably keeps devices apart (many do, on purpose). Ask your district's IT staff, or bring a small travel router: your laptop and the students' devices join its Wi-Fi, which needs no internet at all. See [Classroom network](self-host.md#classroom-network).

## 3. On your own hardware, for others

The same app with its server, on a spare computer, a Raspberry Pi 4 or 5 (64-bit Raspberry Pi OS), or a school server. One installation includes all classroom and collaboration features. It runs in Docker, which keeps it separate from everything else on the computer.

**Install Docker first:** Docker Desktop on Windows or a Mac ([docker.com](https://www.docker.com/products/docker-desktop/)); on Linux or a Raspberry Pi, Docker Engine ([docs.docker.com/engine/install](https://docs.docker.com/engine/install/)).

### Without a domain name: one classroom, a home server, or trying it out

1. Get the code (part 1, step 3) and open a terminal in its folder.
2. Start it: `docker compose -f docker-compose.local.yml up -d`. The first time, it builds the app (5 to 10 minutes).
3. On that computer, open **http://localhost:4173**. The first visit asks for the owner's email and password.
4. For students' devices, find the computer's address on the network:
   - **Windows:** `ipconfig` (the IPv4 address, like 192.168.1.20);
   - **Mac:** System Settings → Wi-Fi → Details;
   - **Linux or a Raspberry Pi:** `hostname -I`.

   In the folder, make a file named `.env` with one line, `JOIN_URL=http://192.168.1.20:4173` (with your address), and run `docker compose -f docker-compose.local.yml up -d` again. Join codes and QR codes now show that address.
5. Stop it with `docker compose -f docker-compose.local.yml down`. Your work stays until you start it again.

On other computers, teachers can use `http://192.168.1.20:4173` too, but the camera, the microphone (the noise meter) and the offline copy need HTTPS. For those, use a domain name.

### With a domain name and HTTPS: a whole school

Follow [Self-hosting](self-host.md): put `DOMAIN=classroom.myschool.ca` in `.env`, then `docker compose up -d`. It gets and renews the HTTPS certificate by itself. That page also covers teachers' accounts, sign-in with Google, the admin page, backups, restoring, updating and logs.

## 4. Make your own changes

1. Do part 1, steps 1 to 5.
2. **Start the editing version:** `npm run dev`, then open **http://localhost:5173**. Change a file and save it: the page updates by itself.
3. **Find your way around:**

   | To change | Look in |
   |---|---|
   | A tool (what it shows and does) | `apps/web/src/components/widgets/<Name>Widget.vue` |
   | The list of tools: names, sizes, categories, descriptions | `packages/catalog/src/tools.js` |
   | The words on screen, in English | `apps/web/src/locales/en-CA.js` and `apps/web/src/locales/en-CA/widgets.js` |
   | The same words in French | `apps/web/src/locales/fr-CA/` |
   | The tools on the dock, for everyone | `dock: true` in `packages/catalog/src/tools.js` |
   | The starter templates | `packages/templates/src/` |
   | The server (accounts, sync, polls) | `server/src/` |
   | The marketing site | `apps/site/src/` |

4. **Try a small change first.** In `apps/web/src/locales/en-CA/widgets.js`, find `sample: 'Welcome back!'` under `bubbles`, change the words, save, and add Bubble letters to a screen: new ones start with your words.
5. **Add a tool** in four steps (CONTRIBUTING.md has the details): add it to `packages/catalog/src/tools.js`; write `apps/web/src/components/widgets/<Name>Widget.vue` (copy a short one, like `TrafficLightWidget.vue`, to start); register it in `apps/web/src/widgets.js`; add its words in English and French.
6. **Check your work:**
   - `npm run verify:quick`: lint, types, the unit tests and the check that nothing was copied from other products (about a minute). Run it before every commit.
   - `npm run e2e`: the browser tests, the way a teacher would click (about 40 minutes for all of them). One file at a time is quicker: `npx playwright test e2e/wave8.spec.mjs --project=laptop`. The first time, `npx playwright install chromium` gets the browser they use.
   - `npm run shots -- catalog`: a picture of every tool in `.shots/`, to look at.
7. **See it the way teachers will:** `npm run classroom -- --open` (it rebuilds when the code has changed).
8. **Keep your changes:** `git add -A` then `git commit -m "What I changed"`.

Read [CONTRIBUTING.md](../CONTRIBUTING.md) before a bigger change: only original work, no student data leaves the computer unless the teacher chooses, every word in English and French.

## 5. A 15-minute tour

To try everything after setting it up, or after a change:

1. **Home:** under Start with a ready-made stack, open **Morning meeting**.
2. **The dock** (the bar at the bottom): add a Timer and start it; add the Name picker; add the Noise meter and allow the microphone.
3. **All tools** (the last button on the dock): find **Participation tracker** and click its pin, so it stays on your dock. Add it, and add a few made-up students.
4. **Certificates** (All tools → Make and print): Set up, choose a design, give Ben a different award, Done. **Award it** for the celebration; **Print all** shows the print preview.
5. **Poster maker:** choose a picture, 3 sheets across; Print shows the sheets and the page on putting them together.
6. **Bubble letters:** type your class's name; try White, to colour in; print it across 2 sheets.
7. **Step by step:** Next, then the arrow keys; Edit, choose A story in speech bubbles.
8. **Present** (top right): Spotlight (L), Shade (S), the arrow keys between screens, Exit (Esc).
9. **My class → Routines:** Start from an idea, save it, then **Try it now**: music, a timer and a message, by themselves.
10. **Settings:** switch the language to Français and back; download a backup.
11. Stop the server (`npm run classroom -- --stop`) and open the installed app: it still works.

## 6. When something goes wrong

- **"npm: command not found" or "'npm' is not recognized":** Node.js isn't installed yet, or the terminal was open before you installed it. Close the terminal and open it again.
- **On Windows, "running scripts is disabled on this system":** use Command Prompt instead of PowerShell, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once in PowerShell.
- **"Is something else using port 4173?":** another copy is running. `npm run classroom -- --stop`, or start on another port: `npm run classroom -- --open --port 4174` (its stacks are separate: each address keeps its own).
- **A blank page after an update:** reload with Ctrl+Shift+R (Cmd+Shift+R on a Mac).
- **Docker on Linux says "permission denied":** put `sudo` in front of the command, or add yourself to the docker group (`sudo usermod -aG docker $USER`, then sign out and back in).
- **Students' devices can't join:** see part 2.

Parts 1, 3 (without a domain name) and 4 were followed on Linux on 2026-10-27, from a fresh copy of the code. Windows and macOS use the same commands; their menus are described as those systems name them, and haven't been tried on them yet.
