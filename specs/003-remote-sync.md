# Spec 003 — Save trips online (cloud backup)

| | |
|---|---|
| **Status** | In Progress |
| **Type** | Feature |
| **Branch** | `003-remote-sync-claude` |
| **Requirements touched** | FR-25 (also saved online), NFR-1, NFR-2, NFR-4 (unchanged, must still hold), NFR-6 (amended), overview "Out of scope" (accounts); new FR-30 – FR-33; REQUIREMENTS.md §4 data model |
| **Owner request (verbatim)** | "I would like to save user data remotely as well" · 2026-12-19: "The next thing I would like to work on is saving this data in the cloud. That might mean that this should change from a github page. My preferences are for AWS or Google Cloud, but am open to other low cost options because this realistically only needs to support 1-2 users. Github pages might be OK too, but I want to make sure the data is saved somewhere off the browser in the event the browser cache is cleared or something unexpected happens to the phone." |

This replaces the first draft of spec 003, which picked Supabase. That draft was written before the app could store trips at all (specs 004–006 built that since), and it was never approved.

## 1. Interpretation

After this ships:

- **Trips are copied online by themselves.** Every trip, sighting, note and crew change is saved on the phone first, exactly as today. Then the app copies it to a database run by Google (**Firebase**, part of Google Cloud) whenever the phone has signal.
- **Nothing on the boat changes.** Logging never waits for the internet (NFR-1, NFR-2). With no signal, changes wait on the phone and go online later.
- **Trips come back after a disaster.** If Safari's storage is cleared, the app is removed from the Home Screen, or the phone is lost, sign in on the new phone (or the re-added app) and every trip comes back.
- **Each person has their own account.** You create the 1–2 accounts yourself on the Firebase website. Nobody else can sign up.
- **Sign in once per phone.** A small **Back up trips** link at the bottom of Home opens a new **Backup** screen with **Email**, **Password** and **Sign in**. You can do this for her. The app then stays signed in.
- **One small line on Home.** After sign-in, the link becomes a status line: "✓ Trips saved online", or "Trips will save online when there's signal". The two big buttons, and every other screen, stay as they are.
- **The app stays on GitHub Pages**, at the same address. PR previews keep working. A preview saves to a separate test area, so phone testing never touches real trips.
- **It costs nothing.** Firebase's free plan needs no credit card. A trip with 30 sightings is about 31 saves, and the free daily limit is 20,000.
- **You can see every saved trip** on the Firebase website.

### Out of scope
- Sharing trips between people, or seeing someone else's trips in the app.
- Export (CSV etc.): still a v2 idea.
- Saving while the app is closed. iPhones don't let web apps do that, so the app saves while it is open and catches up the next time it opens.
- Deleting an account, or online data, inside the app. You do that on the Firebase website.
- Moving the app off GitHub Pages (Q3).
- Showing sightings on a map.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer |
|---|----------|-----------------------------------|--------------|
| 1 | **What is it for?** A backup in case a phone is lost or reset, or also keeping two devices of the same person in step? | **Both.** The main goal is backup and restore. The same code also brings in changes made on the account's other device each time the app opens (for example your phone and an iPad). |  Approved as proposed (2026-12-19). |
| 2 | **Which cloud service?** See the options table below. | **A: Firebase (Google Cloud).** |  Approved as proposed (2026-12-19). |
| 3 | **Do we need to leave GitHub Pages?** | **No.** GitHub Pages only hands out the app's files. Trips go straight from the phone to Firebase, so the website never sees them. Moving would mean rebuilding the PR preview setup for no gain. |  Approved as proposed (2026-12-19). |
| 4 | **Who has an account?** | **One account per person, created by you** on the Firebase website. Sign-ups are turned off, and the database only accepts the accounts you list. *Alternative (not chosen):* one shared account for both of you. Then starting a trip on one phone could end a trip still going on the other, because only one trip is ever in progress (D-004). |  Approved as proposed (2026-12-19). |
| 5 | **How does she sign in?** | **Email and password**, typed once per phone. *Not chosen:* a link sent by email, because on iPhone it opens in Safari, which keeps its storage apart from the Home Screen app, so the app would stay signed out. *Not chosen:* "Sign in with Google", because its pop-up is unreliable inside Home Screen apps. |  Approved as proposed (2026-12-19). |
| 6 | **Must she sign in to use the app?** | **No.** The app works fully while signed out, as it does today. The first sign-in on a phone also copies online the trips already on it. |  **Owner, 2026-12-19: yes, signing in is optional.** |
| 7 | **Where is sign-in, and how many taps?** | Home → **Back up trips** (a small link under **Review**) → the **Backup** screen → type email and password → **Sign in**. Then the link becomes the status line, which opens the same screen. The two big Home buttons don't move. Nothing is added to the logging screen or Review. |  Approved as proposed (2026-12-19). |
| 8 | **The words she sees.** The UX rules (`simple-ux` rule 4) say no tech words. "Back up" and "online" are fairly everyday, but please check. | Home link: "Back up trips". Status: "✓ Trips saved online" or "Trips will save online when there's signal". If sign-in stops working (for example after a password change): "Trips aren't saving online. Tap to sign in again." |  Approved as proposed (2026-12-19). |
| 9 | **Are GPS locations saved online too?** | **Yes.** They are part of each sighting. The Backup screen says so in one line. |  **Owner, 2026-12-19: yes, GPS locations are saved online too.** |
| 10 | **Deleted trips** | A delete is copied online too, so a deleted trip doesn't come back after a restore. The online copy keeps the trip marked as deleted, so it could still be rescued from the Firebase website. **Undo** works as today. |  Approved as proposed (2026-12-19). |
| 11 | **Signing out** | **Sign out** on the Backup screen takes a second tap ("Tap again to sign out"). If some changes aren't online yet, the second-tap label says so: "3 changes aren't online yet. Tap again to sign out". Trips stay on the phone after signing out. |  Approved as proposed (2026-12-19). |
| 12 | **PR previews** | A preview saves to its own test area in the same Firebase database, under the same accounts. You can test backup and restore on your phone without touching real trips. |  Approved as proposed (2026-12-19). |
| 13 | **No new library (D-002).** Google offers a Firebase code library for websites. | **Don't use it.** The app talks to Firebase with plain web requests, in about 300 lines of our own code. That keeps the app free of outside code and keeps it small. *Alternative (not chosen):* copy Google's library into the app. Less of our own code, but about 300 KB more to download, and it needs a D-002 decision. |  Approved as proposed (2026-12-19). |
| 14 | **Test tools** | **No new tools.** Automated tests use a pretend Firebase inside the tests. Google's Firebase emulator would need Java and another install, so it isn't used. The one thing the tests can't check, that one account can't read another's trips, you check once in the Firebase website's **Rules Playground**. The steps go in DEV_SETUP. |  Approved as proposed (2026-12-19). |
| 15 | **Spec number** | Keep **003**, replacing the old draft, because D-003 and REQUIREMENTS.md already point to "spec 003" for this. |  Approved as proposed (2026-12-19). |

**Overlaps:** `OPEN_QUESTIONS.md` is empty. D-003 settled OQ-10 (Safari clearing storage) with the **Add to Home Screen** banner and a request for persistent storage. Both stay. Backup adds a way to recover. Changes made while offline can still be lost if the phone is wiped before it gets signal.

### Cloud options (Q2)

| | **A. Firebase (Google Cloud)**, recommended | B. AWS | C. Supabase (the old draft's pick) |
|---|---|---|---|
| Cost for 1–2 people | $0 | About $0, within the "always free" limits | $0 |
| Credit card | Not needed | Needed. New accounts leave the free plan after 6 months and switch to pay-as-you-go. | Not needed |
| Goes to sleep? | Never | Never | **Yes.** Free projects pause after a week of no use, such as the off-season. Saving waits until you wake it on its website, or pay $25 a month. |
| Your setup | About 15 minutes of clicking on one website | Several services to set up and connect (sign-in, database, a small server program and its web address), with permissions to get right | About 10 minutes |
| Code we write | Only in the app, no server | The app plus a small server program to look after | Only in the app |
| Looking at your trips | Firebase website, trip by trip | AWS console, the least friendly | Spreadsheet-like tables, the best for analysis |

Firebase is Google Cloud, so it matches your preference. It never sleeps, needs no card and no server. AWS works too, but has more pieces and more upkeep for the same result. Cloudflare is also free and never sleeps, but like AWS it needs a server program we would write.

## 3. Technical details

### Proposed requirement changes (applied to `REQUIREMENTS.md` once approved)
- **NFR-6 (amended):** "No analytics or tracking. Trip and event data, including coordinates, leaves the device only for a signed-in user, only to the project's Firebase database over HTTPS, and is readable only by that user (and the owner as the Firebase project's administrator). GitHub Pages serves only the app's files."
- **Overview, Out of scope:** "Multi-user accounts, sharing, or social features" becomes "Sharing or social features. Accounts exist only so each person can back up their own trips (spec 003)."
- **FR-25:** add "For a signed-in user, the data is also copied online (FR-31)."
- **FR-30:** A user can sign in with an email and password on the **Backup** screen, and sign out. Accounts are created by the owner; there is no sign-up. Using the app doesn't require signing in.
- **FR-31:** While signed in, every change is saved on the device first, then copied online automatically whenever the app is open and has signal. This never blocks or slows logging.
- **FR-32:** Signing in on a device brings back all of that account's trips. Trips already on the device are added to the account. While signed in, each app launch also brings in changes from the account's other devices.
- **FR-33:** Home shows a one-line backup status that opens the **Backup** screen. Signing out takes a second tap and says first how many changes aren't online yet.

### Firebase setup (owner, one time; steps go in `DEV_SETUP.md`)
1. Create a Firebase project on the free Spark plan, and add a Web app to get its configuration (project ID and web API key).
2. **Authentication:** turn on Email/Password sign-in, untick **Enable create (sign-up)** under **Settings → User actions**, and add the 1–2 users.
3. **Firestore:** create the database (Standard edition, a US region) and paste in the rules from the repo's `firebase/firestore.rules`.
4. In Google Cloud's **Credentials** page, limit the web API key to the site's address and `localhost`.
5. Send me the project ID, the web API key and each account's **User UID**. None of these is a secret: the rules and the account passwords protect the data.

### UI / navigation
| Route | Screen |
|---|---|
| `#/` | Home: unchanged, plus one link-style line under the buttons (FR-33), at least 44 px tall |
| `#/backup` | **New Backup screen**, `screenHeader` with **‹ Back** (to Home) |

- **Backup, signed out:** title "Back up trips", one sentence ("Save your trips online, so they're safe if this phone is lost or reset. Sighting locations are saved too."), **Email** and **Password** fields (`autocomplete="username"` / `"current-password"` so iCloud Keychain can fill them; 16 px or more so iOS doesn't zoom), and a big **Sign in** button.
  - Wrong details: "That email or password didn't work. Please check them and try again."
  - No signal: "There's no signal right now. Please try again when you have signal."
- **Backup, signed in:** "Saving trips for name@example.com", the status ("✓ All trips saved online · last saved 9:52 AM" or "3 changes waiting for signal"), and **Sign out** with `twoTapConfirm` (Q11). No "Save now" button, because saving happens by itself.
- After **Sign in** succeeds, the app goes back to Home, where the status line shows.

### Data model
- **`DB_VERSION` 1 → 2.** The upgrade adds two stores and leaves trips and events untouched:
  - `outbox`: one entry per record waiting to go online, keyed `trips:<id>` or `events:<id>`, so repeated edits to one sighting collapse into one entry;
  - `meta`: small key/value items: the account (`uid`, `email`, refresh token), the download checkpoint, and the last-saved time. It's kept in IndexedDB rather than `localStorage`, because IndexedDB is what we ask the browser to keep (D-003).
- **Every `Store` write adds its outbox entries in the same transaction** (`#write` gains the `outbox` store), so a crash can't save a change without queuing it (NFR-4). Writes queue whether or not anyone is signed in. Every sign-in queues every record, deleted ones included (`queueAll`), so trips logged before the upgrade or while signed out go up too.
- **Trip and Event fields don't change.** Online, they live at `users/{uid}/trips/{id}` and `users/{uid}/events/{id}`. A preview uses `previews/{pr}/users/{uid}/…` (Q12), picked from the page address like `dbNameFor()`.
- **Online only:** `savedAt`, set by Firestore's own clock, which is the download checkpoint, because phone clocks can be wrong.
- **New `Store` methods:** `pendingChanges(limit)` (queued entries with their records as they are now), `countPending()`, `clearOutbox(entries)` (removes an entry only if its `rev` hasn't moved on, meaning the record wasn't changed again), `queueAll()`, `applyRemote({ trips, events })` (one transaction, adds no outbox entries), `getMeta` / `setMeta` / `deleteMeta`, and an `onChange` hook that backup listens to.

### New files
- `web/js/config/cloud.js`: Firebase project ID and web API key, `cloudConfigured()`, and `cloudAreaFor(location)` (the live area, a preview's area, or a shared `dev` area).
- `web/js/cloud/http.js`: one POST with a timeout, turning failures into a `CloudError`.
- `web/js/cloud/auth.js`: sign-in and token refresh over Firebase Auth's REST endpoints (`accounts:signInWithPassword`, `securetoken.googleapis.com/v1/token`).
- `web/js/cloud/firestore.js`: pure encode/decode between our records and Firestore's REST value format; `commit` (batched writes with a `savedAt` server-time transform) and `runQuery` (records with `savedAt` after the checkpoint).
- `web/js/cloud/sync.js`: the backup engine (below), plus pure helpers for the Home line and retry timing. The merge rules (`remoteWins`, `extraInProgress`) are in `trips.js`.
- `web/js/screens/backup.js`: the Backup screen.
- `firebase/firestore.rules`: a signed-in user may read and write only under their own `uid`, and only if that `uid` is in the listed accounts. Outside `web/`, so it isn't precached.

### Logic & edge cases
- **When it saves:** at app start, about 3 seconds after a change, when signal returns (`online`), and when the app comes back on screen (`visibilitychange`). Only one run at a time. Not while signed out.
- **Upload:** read the outbox and the current records, send them in batches of up to 200 per `commit`, then `clearOutbox` the ones sent. A record edited while its upload was in flight stays queued and goes next time.
- **Download:** after each upload run and at start. Fetch trips and events with `savedAt` after the checkpoint, then merge: the newer `updatedAt` wins, and a record with an outbox entry is never overwritten (its local change is newer by definition). A first sign-in has no checkpoint, so it downloads everything: that is the restore (FR-32).
- **One trip in progress (D-004):** if a download leaves more than one trip in progress (for example, the same person used two devices), the newest stays in progress and the others are ended, through the normal `Store` write so the change goes online too.
- **The logging screen doesn't redraw for downloads.** Downloaded changes show on the next screen opened. Logging keeps going on the trip as it was.
- **Failures never interrupt her.** No signal, a slow network, Firebase's daily limit or an expired token all count as "waiting". Retries back off (5 s, 30 s, 2 min, then every 5 min while open). Only a rejected refresh token (password changed, account disabled) changes the status to "Trips aren't saving online. Tap to sign in again."
- **Sign-out:** clears the account and checkpoint from `meta`. Trips and the outbox stay on the phone. If someone then signs in to a different account on that phone, the trips on it are added to that account. That's rare, and it's the same rule as a first sign-in.
- **Offline (NFR-1):** every new file under `web/` goes into `PRECACHE_URLS`, and `CACHE_VERSION` goes from `v4` to `v5`. Firebase requests go to Google's addresses, which the service worker already leaves alone (it only handles same-origin GETs).
- **iOS Safari:** a Home Screen app keeps its storage apart from Safari, so she signs in inside the Home Screen app, and signing in inside Safari doesn't carry over. The Backup screen doesn't need to explain this. You set it up from the Home Screen app.
- **Upgrade safety:** opening the app after this ships upgrades the database to version 2 with every trip in place. A tab still running the old version gets a `versionchange` event and reloads, so the upgrade isn't blocked.

### Implementation notes (found while building)
- **Built before the Firebase setup (task 2).** Everything except the real-phone check runs against a pretend Firebase, so the code didn't wait for it. `web/js/config/cloud.js` is still empty. Until it's filled in, the app behaves exactly as before, and Home shows no backup line.
- **Home's line is hidden until Firebase is set up**, so the live app never offers a sign-in that can't work.
- **Dev copies save to their own area.** `localhost` and Wi-Fi addresses (DEV_SETUP §3.4) save under `previews/dev/`, not with real trips. Only the GitHub Pages address saves real trips. A custom domain would need one line in `cloudAreaFor`.
- **After Sign in**, the screen waits up to 15 seconds for the first save and restore, so **Review** already shows the restored trips. Then it goes Home.
- **A setup problem stays on the Backup screen.** If the account works but its User UID isn't in the database rules, the Backup screen says so (a message meant for you while setting up, citing DEV_SETUP §5.1).
- **"Trips will save online when there's signal" shows for a few seconds after each change, even with signal.** Changes are gathered for 3 seconds, so a burst of taps goes up in one request. The line then turns to "✓ Trips saved online".
- **Downloads overlap by one minute.** Each download starts a minute before the newest save already seen, so two phones saving at almost the same moment can't miss each other. Re-reading a record changes nothing.
- **The pretend Firebase** is in `tests/helpers/fake-firebase.mjs`, shared by the unit and e2e tests. The e2e tests feed the app a test config by intercepting `cloud.js`. The app has no test hooks.
- **Offline cache:** `config/cloud.js`, `cloud/auth.js`, `cloud/firestore.js`, `cloud/http.js`, `cloud/sync.js` and `screens/backup.js` are precached under one bump, `v4` → `v5`.

### Testing approach
- **Unit (`npm test`, uses `fake-indexeddb` as today):**
  - the v1 → v2 upgrade keeps existing trips and events;
  - every `Store` write queues an outbox entry in the same transaction; repeated edits collapse; `clearOutbox` keeps an entry whose record changed in the meantime;
  - Firestore value encoding round-trips every field, including `null` coordinates and notes;
  - merge rules: newer wins, a queued local change is never overwritten, deletes come through, and two in-progress trips become one;
  - `cloudAreaFor()` gives the live area, the right preview area, or the dev area;
  - the upload and download runs against a fake `fetch`, including a failure part-way and the retry timing.
- **E2E (`npm run test:e2e`)**, with Firebase faked by Playwright's `page.route`:
  - signed out, Home looks as before plus the **Back up trips** link;
  - sign in, log sightings with the network cut, restore it: the status becomes "✓ Trips saved online";
  - clear the site's storage, sign in again: the trips come back (restore);
  - a wrong password shows the plain message;
  - **Sign out** with changes still waiting shows the count on its second tap.
- **Rules (owner, once):** in the **Rules Playground**, check that account B can't read account A's trips. Steps in DEV_SETUP.
- **Real phone (PR preview, inside the Home Screen app):** sign in; log a trip in airplane mode; turn signal back on, and the status turns to "✓ Trips saved online"; see the trip in the Firebase website's preview area; remove the app from the Home Screen, add it again, sign in, and the trip comes back.

## 4. Task list

- [x] Write the Firebase setup steps in `DEV_SETUP.md` and `firebase/firestore.rules`
- [ ] Owner: set up Firebase and send the project ID, web API key and account UIDs
- [x] Database version 2: `outbox` and `meta` stores; every write queues in the same transaction (FR-31, NFR-4) + unit tests
- [x] Firebase sign-in, token refresh and Firestore requests over plain `fetch` + unit tests
- [x] Backup engine: upload, download, merge, retry and when it runs (FR-31, FR-32) + unit tests
- [x] Backup screen and the Home status line (FR-30, FR-33)
- [x] Precache list and cache version bump (`v4` → `v5`)
- [x] E2E flows (see Testing approach)
- [x] Docs: `DECISIONS.md` (D-007), `REQUIREMENTS.md` (NFR-6, overview, FR-25, FR-30 – FR-33, §4 data model), `DEV_SETUP.md` (rules check), `OPEN_QUESTIONS.md` if anything stays open
- [ ] Manual real-phone check on the PR preview (owner)
- [ ] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☑ (2026-12-19, "This all sounds good")
