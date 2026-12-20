# Spec 003 — Save trips online (cloud backup)

| | |
|---|---|
| **Status** | In Progress (revision 2) |
| **Type** | Feature |
| **Branch** | `003-remote-sync-claude` |
| **Requirements touched** | FR-2, FR-25 (also saved online), NFR-1, NFR-2 (unchanged, must still hold), NFR-4 (one trip in progress *per phone*), NFR-6 (amended), overview "Out of scope" (accounts, sharing); new FR-30 – FR-33; REQUIREMENTS.md §4 data model |
| **Owner request (verbatim)** | "I would like to save user data remotely as well" · 2026-12-19: "The next thing I would like to work on is saving this data in the cloud. That might mean that this should change from a github page. My preferences are for AWS or Google Cloud, but am open to other low cost options because this realistically only needs to support 1-2 users. Github pages might be OK too, but I want to make sure the data is saved somewhere off the browser in the event the browser cache is cleared or something unexpected happens to the phone." · 2026-12-20: "What if I want users to be able to see and edit each others trips?" · "Is it possible to have an anonymous un-logged in user be able to log data and retrieve it?" · "Let's do option B" |

This replaces the first draft of spec 003, which picked Supabase. That draft was written before the app could store trips at all (specs 004–006 built that since), and it was never approved.

**Revision 2 (2026-12-20).** Revision 1 (approved 2026-12-19) gave each person their own account and their own trips. During Firebase setup, the owner asked for trips everyone can see and edit, without a username for each person. Revision 2 makes it **one shared logbook behind one password** (option B). Most of the built code stays. What changes: the **Backup** screen asks only for a password, and the rule "one trip in progress" becomes "one trip in progress on each phone". Changed answers are marked *Revision 2* below. Q16–Q18 are new.

## 1. Interpretation

After this ships:

- **Trips are copied online by themselves.** Every trip, sighting, note and crew change is saved on the phone first, exactly as today. Then the app copies it to a database run by Google (**Firebase**, part of Google Cloud) whenever the phone has signal.
- **Nothing on the boat changes.** Logging never waits for the internet (NFR-1, NFR-2). With no signal, changes wait on the phone and go online later.
- **One shared logbook.** Every phone that's signed in sees every trip, from every phone, in **Review**, and can edit or delete any of them. A trip you log shows on her phone the next time her app opens with signal, and the other way round.
- **One password.** You make the logbook's password on the Firebase website. Nobody else can get in, and nobody can sign up.
- **Sign in once per phone.** A small **Back up trips** link at the bottom of Home opens a new **Backup** screen with **Password** and **Sign in**. You can do this for her. The phone then stays signed in.
- **Two people can log at the same time.** Each phone has its own trip in progress, so you on one boat and her on another don't get in each other's way.
- **Trips come back after a disaster.** If Safari's storage is cleared, the app is removed from the Home Screen, or the phone is lost, sign in on the new phone (or the re-added app) and every trip in the logbook comes back.
- **One small line on Home.** After sign-in, the link becomes a status line: "✓ Trips saved online", or "Trips will save online when there's signal". The two big buttons, and every other screen, stay as they are.
- **The app stays on GitHub Pages**, at the same address. PR previews keep working. A preview saves to a separate test area, so phone testing never touches real trips.
- **It costs nothing.** Firebase's free plan needs no credit card. A trip with 30 sightings is about 31 saves, and the free daily limit is 20,000.
- **You can see every saved trip** on the Firebase website.

### Out of scope
- Saving online without any password (option A, Q4). Anyone who found the app could read and change the trips.
- A separate logbook for each person, or a username for each person.
- Showing who logged a trip (Q18).
- Two phones logging into the same trip together, live. One phone can take a trip over with **Continue trip** (Q17).
- Export (CSV etc.): still a v2 idea.
- Saving while the app is closed. iPhones don't let web apps do that, so the app saves while it is open and catches up the next time it opens.
- Changing the password, or deleting online data, inside the app. You do that on the Firebase website.
- Moving the app off GitHub Pages (Q3).
- Showing sightings on a map.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer |
|---|----------|-----------------------------------|--------------|
| 1 | **What is it for?** | **Backup and restore, and one logbook shared by every phone** (revision 2). Each time the app opens, and after each save, it brings in the other phones' changes. *Original proposal:* backup and restore, plus keeping one person's two devices in step. | Approved as proposed (2026-12-19). **Owner, 2026-12-20: everyone should see and edit each other's trips.** |
| 2 | **Which cloud service?** See the options table below. | **A: Firebase (Google Cloud).** |  Approved as proposed (2026-12-19). |
| 3 | **Do we need to leave GitHub Pages?** | **No.** GitHub Pages only hands out the app's files. Trips go straight from the phone to Firebase, so the website never sees them. Moving would mean rebuilding the PR preview setup for no gain. |  Approved as proposed (2026-12-19). |
| 4 | **Who can get in?** | **Revision 2: one shared password (option B).** Behind it is one Firebase account, `logbook@whale-watch-log.firebaseapp.com`, that you create. That address belongs to the Firebase project, so it can never be someone's real mailbox, and no email is ever sent to it. Sign-ups are off, and the database accepts only that account. *Not chosen:* A, no password, because anyone who found the app (its address and code are public on GitHub) could read, change or delete trips. *Not chosen:* C, a username for each person: the same protection with more to set up and type. *Original proposal (revision 1):* one account per person. | Approved as proposed (2026-12-19). **Owner, 2026-12-20: option B, one shared password.** |
| 5 | **How does she sign in?** | **Revision 2: the password only**, typed once per phone. The app fills in the logbook account behind the scenes. *Not chosen:* a link sent by email, because on iPhone it opens in Safari, which keeps its storage apart from the Home Screen app, so the app would stay signed out. *Not chosen:* "Sign in with Google", because its pop-up is unreliable inside Home Screen apps. *Original proposal:* email and password. | Approved as proposed (2026-12-19). Changed by Q4's answer (2026-12-20). |
| 6 | **Must she sign in to use the app?** | **No.** The app works fully while signed out, as it does today. The first sign-in on a phone also copies online the trips already on it. |  **Owner, 2026-12-19: yes, signing in is optional.** |
| 7 | **Where is sign-in, and how many taps?** | Home → **Back up trips** (a small link under **Review**) → the **Backup** screen → type the password → **Sign in**. Then the link becomes the status line, which opens the same screen. The two big Home buttons don't move. Nothing is added to the logging screen or Review. |  Approved as proposed (2026-12-19). |
| 8 | **The words she sees.** The UX rules (`simple-ux` rule 4) say no tech words. "Back up" and "online" are fairly everyday, but please check. | Home link: "Back up trips". Status: "✓ Trips saved online" or "Trips will save online when there's signal". If sign-in stops working (for example after a password change): "Trips aren't saving online. Tap to sign in again." |  Approved as proposed (2026-12-19). |
| 9 | **Are GPS locations saved online too?** | **Yes.** They are part of each sighting. The Backup screen says so in one line. |  **Owner, 2026-12-19: yes, GPS locations are saved online too.** |
| 10 | **Deleted trips** | A delete is copied online too, so a deleted trip doesn't come back after a restore. Anyone signed in can delete any trip. The online copy keeps the trip marked as deleted, so it could still be rescued. **Undo** works as today. |  Approved as proposed (2026-12-19). |
| 11 | **Signing out** | **Sign out** on the Backup screen takes a second tap ("Tap again to sign out"). If some changes aren't online yet, the second-tap label says so: "3 changes aren't online yet. Tap again to sign out". Trips stay on the phone after signing out, other people's too. |  Approved as proposed (2026-12-19). |
| 12 | **PR previews** | A preview saves to its own test area in the same Firebase database, with the same password. You can test backup and restore on your phone without touching real trips. |  Approved as proposed (2026-12-19). |
| 13 | **No new library (D-002).** Google offers a Firebase code library for websites. | **Don't use it.** The app talks to Firebase with plain web requests, in about 300 lines of our own code. That keeps the app free of outside code and keeps it small. *Alternative (not chosen):* copy Google's library into the app. Less of our own code, but about 300 KB more to download, and it needs a D-002 decision. |  Approved as proposed (2026-12-19). |
| 14 | **Test tools** | **No new tools.** Automated tests use a pretend Firebase inside the tests. Google's Firebase emulator would need Java and another install, so it isn't used. The one thing the tests can't check, that an account other than the logbook's can't read trips, you check once in the Firebase website's **Rules Playground**. The steps go in DEV_SETUP. |  Approved as proposed (2026-12-19). |
| 15 | **Spec number** | Keep **003**, replacing the old draft, because D-003 and REQUIREMENTS.md already point to "spec 003" for this. |  Approved as proposed (2026-12-19). |
| 16 | **Revision 2: two people logging at the same time.** Today only one trip is ever in progress (D-004). With one logbook, starting a trip on your phone would end hers in the middle of logging. | **One trip in progress on each phone.** Home's **Start trip** question ("A trip is in progress") and **Resume trip** only look at this phone's own trip. Starting or continuing a trip ends only this phone's other trip. | **Owner, 2026-12-20: correct.** |
| 17 | **Revision 2: someone else's trip in progress.** What does her phone show for a trip you are logging right now? | It shows in **Review** with its **In progress** label, as today. Its button is **Continue trip**, not **Resume logging**. Tapping it moves the trip to this phone, asking first if this phone has its own trip going, as today. This also rescues a trip left running on a lost phone. | **Owner, 2026-12-20: correct.** |
| 18 | **Revision 2: show who logged a trip?** | **No.** **Captain** and **Mate** already show on each trip, so nothing new is added to the screens. | **Owner, 2026-12-20: correct.** |

**Overlaps:** `OPEN_QUESTIONS.md` is empty. D-003 settled OQ-10 (Safari clearing storage) with the **Add to Home Screen** banner and a request for persistent storage. Both stay. Backup adds a way to recover. Changes made while offline can still be lost if the phone is wiped before it gets signal. D-004 ("one trip in progress") is amended by Q16.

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
- **NFR-6 (amended):** "No analytics or tracking. Trip and event data, including coordinates, leaves the device only for a signed-in phone, only to the project's Firebase database over HTTPS, and is readable only by phones signed in to the shared logbook (and the owner as the Firebase project's administrator). GitHub Pages serves only the app's files."
- **NFR-4 and D-004 (amended):** at most one trip is in progress **on each phone**.
- **Overview, Out of scope:** "Multi-user accounts, sharing, or social features" becomes "Social features. One shared logbook behind one password lets the crew back up and share trips (spec 003)."
- **FR-2:** "If a trip is in progress **on this phone**…".
- **FR-25:** add "For a signed-in phone, the data is also copied online (FR-31)."
- **FR-30:** A phone can sign in to the shared logbook with its password on the **Backup** screen, and sign out. The owner sets the password; there is no sign-up. Using the app doesn't require signing in.
- **FR-31:** While signed in, every change is saved on the device first, then copied online automatically whenever the app is open and has signal. This never blocks or slows logging.
- **FR-32:** Signing in on a phone brings back every trip in the shared logbook. Trips already on the phone are added to it. While signed in, the app also brings in the other phones' changes each time it opens, and after it saves.
- **FR-33:** Home shows a one-line backup status that opens the **Backup** screen. Signing out takes a second tap and says first how many changes aren't online yet.

### Firebase setup (owner, one time; steps go in `DEV_SETUP.md`)
1. Create a Firebase project on the free Spark plan, and add a Web app to get its configuration (project ID and web API key). *Done.*
2. **Authentication:** turn on Email/Password sign-in (*done*), untick **Enable create (sign-up)** under **Settings → User actions** (*done*), and add **one** user: `logbook@whale-watch-log.firebaseapp.com`, with the password you choose for the logbook.
3. **Firestore:** create the database (Standard edition, a US location) (*done: `nam5`*) and paste in the rules from the repo's `firebase/firestore.rules`.
4. In Google Cloud's **Credentials** page, limit the web API key to `https://bveber.github.io/*` (*done*). Google refuses the `localhost` pattern. It isn't needed, because the PR previews are on the same address and the automated tests use a pretend Firebase.
5. Send me the logbook account's **User UID**. It isn't a secret: the rules and the password protect the data.

### UI / navigation
| Route | Screen |
|---|---|
| `#/` | Home: unchanged, plus one link-style line under the buttons (FR-33), at least 44 px tall |
| `#/backup` | **New Backup screen**, `screenHeader` with **‹ Back** (to Home) |

- **Backup, signed out:** title "Back up trips", one short paragraph ("Save your trips online, so they're safe if this phone is lost or reset. Everyone who signs in shares the same trips. Sighting locations are saved too."), a **Password** field (16 px or more so iOS doesn't zoom), and a big **Sign in** button.
  - A hidden username field holds "Whale Watch Log", with `autocomplete="username"` and `"current-password"`, so iCloud Keychain can offer to save and fill the password.
  - Wrong password: "That password didn't work. Please check it and try again."
  - No signal: "There's no signal right now. Please try again when you have signal."
- **Backup, signed in:** "This phone is saving to the shared logbook.", the status ("✓ All trips saved online · last saved 9:52 AM" or "3 changes waiting for signal"), and **Sign out** with `twoTapConfirm` (Q11). No "Save now" button, because saving happens by itself.
- After **Sign in** succeeds, the app goes back to Home, where the status line shows.
- **Review (Q17):** a trip in progress on another phone shows **Continue trip** where this phone's own shows **Resume logging**.

### Data model
- **`DB_VERSION` 1 → 2.** The upgrade adds two stores and leaves trips and events untouched:
  - `outbox`: one entry per record waiting to go online, keyed `trips:<id>` or `events:<id>`, so repeated edits to one sighting collapse into one entry;
  - `meta`: small key/value items: the account (`uid`, refresh token), this phone's `phoneId`, the download checkpoint, and the last-saved time. It's kept in IndexedDB rather than `localStorage`, because IndexedDB is what we ask the browser to keep (D-003).
- **Revision 2: Trip gains `phoneId`** (nullable), a random ID made once per phone and kept in `meta`. **Start trip** and **Continue trip** stamp it. A trip is "this phone's" when its `phoneId` matches, or when it has none (trips from before this change). No index changes, so `DB_VERSION` stays 2.
- **Every `Store` write adds its outbox entries in the same transaction** (`#write` gains the `outbox` store), so a crash can't save a change without queuing it (NFR-4). Writes queue whether or not anyone is signed in. Every sign-in queues every record, deleted ones included (`queueAll`), so trips logged before the upgrade or while signed out go up too.
- **Online**, trips and events live at `users/{uid}/trips/{id}` and `users/{uid}/events/{id}`, where `uid` is the one logbook account. A preview uses `previews/{pr}/users/{uid}/…` (Q12), picked from the page address like `dbNameFor()`.
- **Online only:** `savedAt`, set by Firestore's own clock, which is the download checkpoint, because phone clocks can be wrong.
- **New `Store` methods:** `pendingChanges(limit)` (queued entries with their records as they are now), `countPending()`, `clearOutbox(entries)` (removes an entry only if its `rev` hasn't moved on, meaning the record wasn't changed again), `queueAll()`, `applyRemote({ trips, events })` (one transaction, adds no outbox entries), `getMeta` / `setMeta` / `deleteMeta`, and an `onChange` hook that backup listens to.

### New files
- `web/js/config/cloud.js`: Firebase project ID, web API key, the logbook account's address, `cloudConfigured()`, and `cloudAreaFor(location)` (the live area, a preview's area, or a shared `dev` area).
- `web/js/cloud/http.js`: one POST with a timeout, turning failures into a `CloudError`.
- `web/js/cloud/auth.js`: sign-in and token refresh over Firebase Auth's REST endpoints (`accounts:signInWithPassword`, `securetoken.googleapis.com/v1/token`).
- `web/js/cloud/firestore.js`: pure encode/decode between our records and Firestore's REST value format; `commit` (batched writes with a `savedAt` server-time transform) and `runQuery` (records with `savedAt` after the checkpoint).
- `web/js/cloud/sync.js`: the backup engine (below), plus pure helpers for the Home line and retry timing. The merge rules (`remoteWins`, `extraInProgress`) are in `trips.js`.
- `web/js/screens/backup.js`: the Backup screen.
- `firebase/firestore.rules`: only the listed logbook account may read and write. Outside `web/`, so it isn't precached.

### Logic & edge cases
- **When it saves:** at app start, about 3 seconds after a change, when signal returns (`online`), and when the app comes back on screen (`visibilitychange`). Only one run at a time. Not while signed out.
- **Upload:** read the outbox and the current records, send them in batches of up to 200 per `commit`, then `clearOutbox` the ones sent. A record edited while its upload was in flight stays queued and goes next time.
- **Download:** after each upload run and at start. Fetch trips and events with `savedAt` after the checkpoint, then merge: the newer `updatedAt` wins, and a record with an outbox entry is never overwritten (its local change is newer by definition). A first sign-in has no checkpoint, so it downloads everything: that is the restore (FR-32).
- **One trip in progress per phone (Q16, D-004 amended):** `startTrip`, `continueTrip`, `restoreTrip` and `getActiveTrip` only look at this phone's trips. If a download leaves this phone with more than one trip in progress, the newest stays in progress and the others are ended, through the normal `Store` write so the change goes online too. Other phones' trips in progress are left alone.
- **Taking a trip over (Q17):** **Continue trip** on another phone's trip in progress stamps this phone's `phoneId`. The other phone's logging screen keeps working: its new sightings are separate records, so nothing is lost. Once it downloads the change, the trip simply isn't its own any more, and its Home stops offering **Resume trip**.
- **Two edits to one record:** the newer `updatedAt` wins, as for one person's two devices. Sightings are separate records, so two people adding sightings to the same trip never clash.
- **The logging screen doesn't redraw for downloads.** Downloaded changes show on the next screen opened. Logging keeps going on the trip as it was.
- **Failures never interrupt her.** No signal, a slow network, Firebase's daily limit or an expired token all count as "waiting". Retries back off (5 s, 30 s, 2 min, then every 5 min while open). Only a rejected refresh token (password changed, account disabled) changes the status to "Trips aren't saving online. Tap to sign in again."
- **Sign-out:** clears the account and checkpoint from `meta`, but keeps `phoneId`. Trips, other people's included, and the outbox stay on the phone.
- **Offline (NFR-1):** every new file under `web/` goes into `PRECACHE_URLS`, and `CACHE_VERSION` goes from `v4` to `v5`. Firebase requests go to Google's addresses, which the service worker already leaves alone (it only handles same-origin GETs).
- **iOS Safari:** a Home Screen app keeps its storage apart from Safari, so she signs in inside the Home Screen app, and signing in inside Safari doesn't carry over. The Backup screen doesn't need to explain this. You set it up from the Home Screen app.
- **Upgrade safety:** opening the app after this ships upgrades the database to version 2 with every trip in place. A tab still running the old version gets a `versionchange` event and reloads, so the upgrade isn't blocked.

### Implementation notes (found while building)
- **Built before the Firebase setup (task 2).** Everything except the real-phone check runs against a pretend Firebase, so the code didn't wait for it. Until `web/js/config/cloud.js` is filled in, the app behaves exactly as before, and Home shows no backup line.
- **Home's line is hidden until Firebase is set up**, so the live app never offers a sign-in that can't work.
- **Dev copies save to their own area.** `localhost` and Wi-Fi addresses (DEV_SETUP §3.4) save under `previews/dev/`, not with real trips. Only the GitHub Pages address saves real trips. A custom domain would need one line in `cloudAreaFor`. Since the web key is limited to the GitHub Pages address (setup step 4), a dev copy can't reach Firebase at all.
- **After Sign in**, the screen waits up to 15 seconds for the first save and restore, so **Review** already shows the restored trips. Then it goes Home.
- **A setup problem stays on the Backup screen.** If the password works but the account's User UID isn't in the database rules, the Backup screen says so (a message meant for you while setting up, citing DEV_SETUP §5.1).
- **"Trips will save online when there's signal" shows for a few seconds after each change, even with signal.** Changes are gathered for 3 seconds, so a burst of taps goes up in one request. The line then turns to "✓ Trips saved online".
- **Downloads overlap by one minute.** Each download starts a minute before the newest save already seen, so two phones saving at almost the same moment can't miss each other. Re-reading a record changes nothing.
- **The pretend Firebase** is in `tests/helpers/fake-firebase.mjs`, shared by the unit and e2e tests. The e2e tests feed the app a test config by intercepting `cloud.js`. The app has no test hooks.
- **Offline cache:** `config/cloud.js`, `cloud/auth.js`, `cloud/firestore.js`, `cloud/http.js`, `cloud/sync.js` and `screens/backup.js` are precached under one bump, `v4` → `v5`.
- *Revision 2:* **the logbook account's address lives in `config/cloud.js`** (`account`), next to the project ID and key. Backup counts as set up only when all three are filled in. The saved sign-in keeps just the account's `uid` and refresh token.
- *Revision 2:* **the phone's ID is made when the database opens**, in one transaction, so two tabs opened at the same moment agree on it. It's kept as `store.phoneId`. `onThisPhone(trip, phoneId)` in `trips.js` is the one rule every "in progress" check uses.
- *Revision 2:* the Q17 e2e flow puts another phone's trip in progress straight into the pretend Firebase, then signs in. Two real phones are only tested by hand (real-phone check).

### Testing approach
- **Unit (`npm test`, uses `fake-indexeddb` as today):**
  - the v1 → v2 upgrade keeps existing trips and events;
  - every `Store` write queues an outbox entry in the same transaction; repeated edits collapse; `clearOutbox` keeps an entry whose record changed in the meantime;
  - Firestore value encoding round-trips every field, including `null` coordinates and notes;
  - merge rules: newer wins, a queued local change is never overwritten, deletes come through, and two of this phone's in-progress trips become one;
  - *Revision 2:* another phone's trip in progress is left alone by downloads, **Start trip** and **Continue trip**; a trip with no `phoneId` counts as this phone's; **Continue trip** takes over another phone's trip;
  - `cloudAreaFor()` gives the live area, the right preview area, or the dev area;
  - the upload and download runs against a fake `fetch`, including a failure part-way and the retry timing.
- **E2E (`npm run test:e2e`)**, with Firebase faked by Playwright's `page.route`:
  - signed out, Home looks as before plus the **Back up trips** link, and nothing is sent;
  - sign in with the password, log sightings with the network cut, restore it: the status becomes "✓ Trips saved online";
  - clear the site's storage, sign in again: the trips come back (restore);
  - a wrong password shows the plain message;
  - **Sign out** with changes still waiting shows the count on its second tap;
  - *Revision 2:* a trip in progress from another phone shows in **Review** with **Continue trip**, and Home doesn't offer to resume it.
- **Rules (owner, once):** in the **Rules Playground**, check that an account other than the logbook's can't read trips. Steps in DEV_SETUP.
- **Real phone (PR preview, inside the Home Screen app):** sign in; log a trip in airplane mode; turn signal back on, and the status turns to "✓ Trips saved online"; see the trip in the Firebase website's preview area; remove the app from the Home Screen, add it again, sign in, and the trip comes back. With two phones: a trip logged on one shows in **Review** on the other.

## 4. Task list

- [x] Write the Firebase setup steps in `DEV_SETUP.md` and `firebase/firestore.rules`
- [x] Owner: set up Firebase and send the logbook account's User UID
- [x] Database version 2: `outbox` and `meta` stores; every write queues in the same transaction (FR-31, NFR-4) + unit tests
- [x] Firebase sign-in, token refresh and Firestore requests over plain `fetch` + unit tests
- [x] Backup engine: upload, download, merge, retry and when it runs (FR-31, FR-32) + unit tests
- [x] Backup screen and the Home status line (FR-30, FR-33)
- [x] Precache list and cache version bump (`v4` → `v5`)
- [x] E2E flows (see Testing approach)
- [x] Docs: `DECISIONS.md` (D-007), `REQUIREMENTS.md` (NFR-6, overview, FR-25, FR-30 – FR-33, §4 data model), `DEV_SETUP.md` (rules check), `OPEN_QUESTIONS.md` if anything stays open
- [x] *Revision 2:* password-only sign-in to the logbook account (Q4, Q5, FR-30) + unit and e2e tests
- [x] *Revision 2:* one trip in progress per phone: `phoneId`, the `Store` trip methods, merge, Home and Review (Q16, Q17) + unit and e2e tests
- [x] *Revision 2:* fill in the logbook UID in `firebase/firestore.rules`; docs: `DECISIONS.md` (D-008; D-004 and D-007 amended), `REQUIREMENTS.md` (FR-2, FR-30, FR-32, NFR-4, NFR-6, overview, §4), `DEV_SETUP.md` (§5), `CLAUDE.md` rule 6, `implement-spec` skill
- [ ] Manual real-phone check on the PR preview (owner)
- [ ] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval, revision 1: ☑ (2026-12-19, "This all sounds good")
- Owner approval, revision 2: ☑ (2026-12-20, "Q16: correct. Q17 correct. Q18: correct")
