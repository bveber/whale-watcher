# Developer Setup

How to run Whale Watch Log locally, test it quickly, and put it on a real phone for user testing. Assumes no prior familiarity with the project.

The app is a static, installable web app (a PWA): plain HTML/CSS/JavaScript in `web/`, with no framework and no build step (see `DECISIONS.md`, D-002). The earlier native iOS scaffold is no longer in the repo; it is kept in the Git history (D-005).

## 1. Prerequisites

- **Node.js 20+** (22 recommended): used for the dev server and tests only. The app itself has no dependencies.
- **Google Chrome**: the local end-to-end tests drive it.
- Optional: Xcode's **iOS Simulator**, for real Mobile Safari on the Mac.
- For real-device testing: an iPhone (Safari) or Android phone (Chrome).

```
git clone <repo-url>
cd whale-watcher
npm install        # test tools only (Playwright, fake-indexeddb)
```

## 2. Run locally

```
npm run dev        # http://localhost:8080 with live reload (use this while coding)
npm start          # production-like: offline caching on (use to test offline mode)
```

**`npm run dev`** is the fast loop. Save a file and the open page updates by itself:
- **CSS changes** are swapped in place, so you stay on the same screen.
- **Any other change** reloads the page. You land back on the same screen with your trips intact, because trips are saved in the browser and the current screen is in the URL.
- Offline caching is off, so you never see a stale copy. If an earlier `npm start` left a service worker behind, dev mode removes it on the first load.

Use `PORT=3000 npm run dev` to change the port. Both commands also print a **Network** URL for phones on the same Wi-Fi (§3.4); live reload works there too.

| Path | Purpose |
|---|---|
| `web/index.html`, `web/js/app.js` | App shell and entry point (storage + hash router) |
| `web/js/config/behaviors.js` | **The 12 behavior buttons, their grid order and colors** (FR-11). Edit labels, order and `tone` here. Also the words of the **GoPro in the water** quick note (`GOPRO_NOTE`, spec 009). |
| `web/js/config/boats.js` | **Kai and Aloha start-time slots** (FR-4, FR-5). |
| `web/js/config/crew.js` | **Captain and mate names** (FR-29), the same for every boat. |
| `web/js/screens/` | Home, trip setup, logging, Review (trip list, trip detail, map) and Backup screens |
| `web/js/event-editor.js` | The sighting edit sheet, shared by logging and trip detail, and the pop-up after **Other** (spec 009) |
| `web/js/crew-fields.js` | The Captain and Mate dropdowns, shared by trip setup and trip detail |
| `web/js/trip-extras.js` | The star button and Trip notes box, and the **Trip ended** panel (spec 007) |
| `web/js/config/map.js` | **The map** (spec 008): where map pictures come from, the pin grouping (250 m, 20 minutes) and the 30 trip colors |
| `web/vendor/leaflet/` | Leaflet 1.9.4, the map library, copied unchanged (D-010). Don't edit it. |
| `web/js/config/cloud.js` | **The Firebase project's web API key and project ID** (§5.1), and which area each copy of the app saves to |
| `web/js/cloud/` | Cloud backup: sign-in, Firestore requests, and the backup engine (spec 003) |
| `firebase/firestore.rules` | Who may read and write saved trips; pasted into Firebase (§5.1) |
| `web/js/db.js` | On-device storage (IndexedDB) |
| `web/js/trips.js` | Pure trip/event logic (unit-tested) |
| `web/sw.js` | Service worker: offline app shell (NFR-1) |
| `tests/` | Unit tests (`npm test`); `tests/helpers/fake-firebase.mjs` is a pretend Firebase for unit and e2e tests |
| `e2e/`, `playwright.config.mjs` | End-to-end UX flows (`npm run test:e2e`) |

**Editing the config files:** the order in `behaviors.js` is the grid order, left to right and top to bottom. Never change a behavior's `key` once trips have been logged with it; change its `label` instead. To drop a behavior, move it to `RETIRED_BEHAVIORS`, so old sightings keep its name. `npm test` fails if there aren't exactly 12 behaviors, or if a key or time slot is invalid.

**Text sizes:** the app's text sizes are named at the top of `web/css/styles.css` (`--text-small`, `--text-body`, `--text-large`, `--text-button`, `--text-title`, spec 009). Change them there to make all text bigger or smaller. The behavior buttons are the exception: `logging.js` sizes each label to fill its button.

**Adding a file under `web/`:** add it to `PRECACHE_URLS` in `web/sw.js` and bump `CACHE_VERSION`. `npm test` fails if a JS module or a file under `web/vendor/` is missing from that list.

**Updating Leaflet:** run `npm pack leaflet@<version>` in an empty folder outside the repo and unpack it. Check its `shasum` against `npm view leaflet@<version> dist.shasum`. Copy `dist/leaflet.js`, `dist/leaflet.css` and `LICENSE` over the files in `web/vendor/leaflet/`, bump `CACHE_VERSION`, and record the new version in DECISIONS.md. Then run `npm run check` and look at the map on a phone.

## 3. UX testing protocol

There are two stages. Run Stage 1 on every change, and Stage 2 on a real phone before merging a PR.

### 3.1 Stage 1: rapid validation (about 1 minute, no phone)

```
npm run check      # = npm test + npm run test:e2e
```

- **`npm test`** (seconds): unit tests for trip/event logic, config validity and on-device storage, including "trips survive a restart" and the version 1 → 2 upgrade. They run against an in-memory IndexedDB. Cloud backup is tested against a pretend Firebase: sign-in, saving with and without signal, restore, retries and access rules.
- **`npm run test:e2e`** (about 10 s): Playwright opens the app at **iPhone size with a faked GPS position** and clicks through the core flows:
  - home shows exactly two actions;
  - start a Kai trip → log 3 behaviors → edit one, delete one → reload mid-trip → Resume → End trip (two taps);
  - the grid's first buttons are Breach and Spyhop;
  - bigger text (spec 009): each behavior label fits inside its button, **Fluke** is bigger than **Tail throw**, no label is smaller than before, the buttons keep their height, and the labels are refitted on a shorter screen;
  - the pop-up after **Other** (spec 009): the sighting is counted before it opens; **GoPro in the water** saves the note and closes it; a typed note saves by itself and survives a reload, with GoPro going before it; **‹ Back**, the phone's Back and a tap on the dimmed screen close it without logging anything else; no other behavior opens it; the logging list shows "Other · GoPro in the water";
  - the crew step (spec 006): Captain and Mate dropdowns, **Other…** with a typed name, Back, the Other boat form, and the crew on trip cards and trip detail (changed there and kept after a reload);
  - rapid repeat taps;
  - the Other boat form;
  - the "trip already in progress" sheet;
  - logging with location permission denied;
  - Review (spec 005): trips by year with counts and the In progress badge, an empty year, trip detail oldest first, editing from detail, Continue trip (including the "end the other trip?" sheet), and Delete trip with Undo. These use Playwright's fake clock to log trips "in 2025" and "in 2026".
  - Trip notes and the star (spec 007): the **Trip ended** panel after End trip (star, notes, **Done**, the phone's Back, not shown again after a reload, not shown after **End & start new**); the ★ and notes line on cards; star and notes on trip detail, kept after a reload; **Starred only** across years and Back, with **Show all trips**; trip detail's **Done** saves and goes Home, with **Continue trip** outlined under it.
  - The map and locations (spec 008), with map pictures blocked so tests never contact OpenStreetMap: **Show on map** from the trip list, one pin per trip and place with its count, the pin panel listing each sighting with its time, **Open trip**, **‹ Back** to the map and then the list, each trip card's own **Show on map**, **Starred only** on the map, a single trip's map, each sighting's "Lat …, Long …" on trip detail, and no location or **Show on map** when location is off.
  - Cloud backup (spec 003), with Firebase faked: the whole app works signed out and sends nothing; no backup line before setup; sign in, log with no signal, and it saves once signal returns; restore after the storage is wiped; a wrong password; sign out with changes still waiting; another phone's trip in progress shows **Continue trip**, which moves it to this phone.
- Locally, Playwright drives your **installed Google Chrome** with iPhone emulation, because current Playwright doesn't support its own WebKit build on older macOS such as macOS 12. **GitHub CI runs the same tests in real WebKit (Safari's engine) and Chromium** on every PR (`.github/workflows/ci.yml`).
- If a test fails, `npx playwright show-trace test-results/<test>/trace.zip` replays it step by step with screenshots. In CI, the traces are uploaded as the `playwright-traces` artifact.
- To watch the flows run: `npx playwright test --headed`, or `npx playwright test --ui`.

### 3.2 Optional by-hand check (2 minutes): browser device mode

- **Chrome or Brave:** open DevTools (Cmd+Opt+I), press Cmd+Shift+M, and pick an iPhone.
- **Fake GPS:** in DevTools, open ⋮ → More tools → **Sensors** → Location, and pick a city or enter coordinates. Choose "Location unavailable" to test logging without a position.
- **Inspect saved trips:** DevTools → Application → **IndexedDB → whale-watch-log**. Use **Clear site data** to start fresh.
- **Under `npm start`** (not `npm run dev`), the service worker serves cached files first. Tick **Update on reload** in DevTools → Application → Service workers, or the first reload after an edit shows the old version.

### 3.3 iOS Simulator (real Mobile Safari)

1. Run `npm run dev` (or `npm start` to test offline mode).
2. Open Xcode → Open Developer Tool → **Simulator** and boot an iPhone.
3. In the Simulator's Safari, open `http://localhost:8080`. `localhost` counts as secure, so GPS and offline mode work.
4. Check things emulation can't show you: the native **time wheel** on the Other screen, and Share → **Add to Home Screen**.
5. **Fake GPS:** the Simulator's menu bar → Features → Location → Custom Location.
6. **Debug:** desktop Safari → Develop → Simulator → localhost.

### 3.4 Real phone over Wi-Fi (layout and feel only)

Open the **Network** URL printed by `npm run dev` on a phone on the same Wi-Fi. Phones only allow GPS and offline mode on HTTPS, so over this plain-HTTP address **coordinates will be empty** and the app won't work offline. For the full experience, use a PR preview (§3.5) or a tunnel (§3.6).

### 3.5 Stage 2: real-phone test on a GitHub Pages PR preview (no merge)

Every pull request gets its own live HTTPS copy of the app:

```
https://<github-user>.github.io/whale-watcher/pr-preview/pr-<N>/
```

1. Push the branch and open a PR. A draft PR is fine.
2. Within about a minute, a bot comment on the PR shows the preview link and a **QR code**. Scan it with your phone's camera.
3. The preview updates on every push to the PR. It's deleted automatically when the PR is closed or merged.
4. Each preview keeps **its own trips**, separate from the live app and from other previews, even on the same phone.

**Real-phone checklist (about 10 minutes, ideally outdoors once):**
- [ ] The preview opens. Add it to the Home Screen and launch it from the icon: it opens full screen.
- [ ] Log a trip → Kai → a time slot. Pick a captain and a mate, then **Start trip**. The location permission prompt appears; allow it. "📍 GPS on" shows.
- [ ] Tap 5 or so behaviors, including two quick taps on the same one. Every tap appears instantly, newest first, with 📍.
- [ ] The buttons are easy to hit one-handed and readable in sunlight, and the colors are easy to tell apart. About 3 recent sightings still show under the grid.
- [ ] Every behavior label fits inside its button, and the mixed sizes (big **Fluke**, smaller **Tail throw**) are easy to read. The text on other screens is easier to read, and nothing is cut off.
- [ ] Tap **Other**: the pop-up opens. Tap **GoPro in the water**: it closes and the list shows "Other · GoPro in the …". Tap **Other** again, type a note with the phone keyboard (the keyboard mustn't hide **Done**), then tap **Done**.
- [ ] With the pop-up open, tap the dimmed screen above it: it closes and nothing else is logged. It's quick to close when a whale breaches straight after.
- [ ] Tap an event and change its behavior and note, then tap another event and delete it (two taps).
- [ ] The screen doesn't dim or lock while you're on the logging screen.
- [ ] Swipe the app closed and reopen it: Home shows **Resume trip**, and all events are intact.
- [ ] Turn on airplane mode and reopen the app: it still loads, and logging still works (no 📍 is expected after the GPS fix goes stale).
- [ ] Log a trip → Other: type a boat name, check the time wheel, start the trip.
- [ ] End trip takes exactly one extra tap. The **Trip ended** panel opens over Home: tap **☆ Star this trip**, type a trip note with the phone keyboard (the keyboard mustn't hide **Done**), then tap **Done**. Home has no Resume button.
- [ ] Review: the trip appears for this year with the right number of sightings and the crew. Open it, change the captain, edit a note, then Continue trip and log one more sighting.
- [ ] Open a trip in Review, change its note, then tap **Done** (the big button at the bottom): Home opens. Back in Review, the note is there.
- [ ] Review: the starred trip shows ★ and the first line of its notes. Tap **☆ Starred only**: only starred trips show. Open one and go back: the filter is still on.
- [ ] Open a trip in Review: each sighting shows "Lat …, Long …". Enter one sighting into Happywhale from there.
- [ ] Review → **Show on map**: pins show where you were, with the right counts. Sightings made while the boat sat still share one pin. Trips are easy to tell apart by color. The **+** and **−** buttons zoom. Tap a pin, then **Open trip**, then **‹ Back**: you're on the map again.
- [ ] In **Review**, tap a trip card's own **Show on map**: only that trip's pins show, and **‹ Back** returns to the list. The button is easy to hit without opening the trip by mistake.
- [ ] Tap a pin with many sightings: each one shows with its time, matching trip detail. Scroll down to **Open trip**; nothing shows above the panel's top edge while scrolling.
- [ ] Turn on airplane mode and open the map: the pins still show, with "The map needs signal. Your pins are still here."
- [ ] Delete a test trip (two taps), then tap **Undo**: it comes back with its sightings.
- [ ] **Backup** (once Firebase is set up, §5): inside the Home Screen app, tap **Back up trips**, type the logbook password and tap **Sign in**. Home shows "✓ Trips saved online".
- [ ] In airplane mode, log a trip: Home says "Trips will save online when there's signal". Turn signal back on and reopen the app: it turns to "✓ Trips saved online", and the trip shows on the Firebase website under `previews → pr-<N>`.
- [ ] Remove the app from the Home Screen, add it again, and sign in: the trips come back in **Review**.
- [ ] With a second phone signed in to the same preview: a trip logged on one shows in **Review** on the other after reopening the app. Two trips can be in progress at once, one on each phone.

### 3.6 Alternative: an HTTPS tunnel to your Mac (no push needed)

To test unpushed changes on a phone with real GPS:

```
brew install cloudflared
npm run dev                                   # terminal 1
cloudflared tunnel --url http://localhost:8080   # terminal 2
```

Open the `https://….trycloudflare.com` address it prints on your phone. **While the tunnel runs, anyone with that URL can reach your dev server**, so stop it with Ctrl+C when you're done.

## 4. Publishing (GitHub Pages)

Everything is served from the **`gh-pages` branch**, which the workflows maintain. Don't edit that branch by hand.
- `.github/workflows/pages.yml`: on every push to `main`, runs the unit tests, then publishes `web/` to the root of `gh-pages`. That is the live app, at `https://<github-user>.github.io/whale-watcher/`.
- `.github/workflows/preview.yml`: publishes each PR to `gh-pages/pr-preview/pr-<N>/` (§3.5).

### 4.1 One-time setup

1. Let the workflows create the `gh-pages` branch: opening any PR, or merging to `main`, does this.
2. **Settings → Pages → Build and deployment → Source:** choose **Deploy from a branch**, branch **`gh-pages`**, folder **`/ (root)`**.
3. If a workflow fails with a 403 or "permission denied" when pushing, go to **Settings → Actions → General → Workflow permissions** and select **Read and write permissions**.

Notes:
- The live app's root shows a 404 until `main` has been deployed once with the current workflow.
- GitHub Pages on a **private** repo requires a paid GitHub plan.
- The URLs are public, but they only serve app code. Trip data stays on each phone, plus a signed-in person's copy in Firebase (§5, NFR-6).

### 4.2 Installing on a tester's phone

- **iPhone:** open the URL in **Safari** → Share → **Add to Home Screen**.
- **Android:** open it in Chrome → ⋮ → **Install app**.

Testers should **always launch from the Home Screen icon**. Safari can delete a website's saved data after about 7 days without a visit, but Home Screen apps are exempt (OQ-10 / D-003). The app shows a reminder banner when it's opened in a browser tab.

### 4.3 Shipping updates

Merge to `main`. Installed copies fetch the update in the background and show it on the **next** launch.

### 4.4 Debugging on a real iPhone

On the iPhone, turn on Settings → Safari → Advanced → **Web Inspector**. Connect it to the Mac by cable, then open desktop Safari → **Develop → [your iPhone] → [the page]**.

## 5. Cloud backup (Firebase)

Signed-in phones copy their trips to one shared logbook: a Firestore database in a Firebase project, behind one password (spec 003, D-008). The app talks to it directly with plain web requests: GitHub Pages still serves only the app's files.

### 5.1 One-time setup (about 15 minutes, on the Firebase website)

The Firebase website's menus change from time to time. If a menu named below isn't there, use these direct links for this project (`whale-watch-log`), or the search box at the top of the page: [Authentication](https://console.firebase.google.com/project/whale-watch-log/authentication), [Firestore](https://console.firebase.google.com/project/whale-watch-log/firestore), [API keys](https://console.cloud.google.com/apis/credentials?project=whale-watch-log).

1. Go to <https://console.firebase.google.com>, sign in with a Google account, and **Create a project** (for example "whale-watch-log"). Google Analytics isn't needed: turn it off. The project starts on the free **Spark** plan, with no card needed.
2. **Add a web app:** on the project's home page, click the **Web** icon (`</>`), give it a nickname and **Register app**. Skip "Firebase Hosting". The page then shows a `firebaseConfig` block: note its `apiKey` and `projectId`. They can be found again later under ⚙ **Project settings → General → Your apps**.
3. **Sign-in:** open [Authentication](https://console.firebase.google.com/project/whale-watch-log/authentication) → **Get started**, then choose **Email/Password**, switch on the first option (not "Email link") and **Save**.
4. **Turn off sign-ups:** **Authentication → Settings → User actions**, untick **Enable create (sign-up)** and **Save**. If this setting isn't offered, skip it: the database rules (step 7) still block any other account.
5. **Add the logbook account:** **Authentication → Users → Add user**, with the email `logbook@whale-watch-log.firebaseapp.com` (the `account` in `web/js/config/cloud.js`) and the password everyone will type. No email is ever sent to that address. Then copy its **User UID** from the list. To change the password later, use the account's **⋮** menu → **Reset password**, then sign in again on each phone.
6. **Database:** open [Firestore](https://console.firebase.google.com/project/whale-watch-log/firestore) (the **Cloud Firestore** card, not **Storage**: Storage is for files and needs a paid plan) and click **Create database**. Leave the Database ID as **(default)**, choose the **Standard** edition, a US location (for example `us-west1`), and **Start in production mode**. This stays on the free plan; if a screen asks to upgrade, stop.
7. **Rules:** in **Firestore Database → Rules**, replace everything with the contents of [`firebase/firestore.rules`](../firebase/firestore.rules), make sure the User UID in the list is the logbook account's, and click **Publish**. Keep the repo's copy the same.
8. **Limit the web key to the app's address:** open <https://console.cloud.google.com/apis/credentials>, pick the project, and open **Browser key (auto created by Firebase)**. Under **Application restrictions** choose **Websites** and add `https://<github-user>.github.io/*`, then **Save**. That covers the live app and the PR previews. Cloud backup then doesn't work from a computer's local copy (`localhost`), which the automated tests don't need: they use a pretend Firebase.
9. Put the `apiKey` and `projectId` in `web/js/config/cloud.js` (or send them to Claude). Neither is a secret: the rules and the password protect the trips.

Free-plan limits: 20,000 saves and 50,000 reads a day, and 1 GiB of storage. A 30-sighting trip is about 31 saves. If a limit were ever reached, saving would simply wait until the next day.

### 5.2 Check that no other account can read the trips (once)

1. In **Firestore Database → Rules**, open the **Rules Playground**.
2. Simulation type **get**, location `users/<logbook User UID>/trips/test`.
3. Turn on **Authenticated**, provider **password**, and enter a made-up UID. **Run**: it must say **Denied**.
4. Enter the logbook account's UID instead and **Run** again: it must say **Allowed**.

### 5.3 Where saved trips are

In **Firestore Database → Data**:
- `users → <logbook User UID> → trips` and `events`: the live app's trips, from every phone.
- `previews → pr-<N>` (a PR preview) or `previews → dev` (a local copy) `→ users → …`: test trips, kept apart from real ones.

A deleted trip stays there with `deletedAt` filled in, so it could be rescued if ever needed. Editing records by hand on this page doesn't reach the phones, so ask Claude for help with that.

## 6. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Edits don't show up after reloading | You're on `npm start`, so the service worker served the cached copy. Use `npm run dev`, or reload again, or enable "Update on reload" (§3.2). |
| `npm run test:e2e` says Chrome isn't found | Install Google Chrome, or run `npx playwright install chromium` and remove `channel: "chrome"` from `playwright.config.mjs`. |
| e2e passes locally but fails in CI on `iphone-webkit` | A Safari-engine difference. Download the `playwright-traces` artifact from the CI run and open it with `npx playwright show-trace`. |
| No 📍 on events | Location permission was denied, or the page is on plain HTTP (§3.4), or there's no fresh GPS fix (indoors). Check the status line under the grid. |
| App doesn't work offline | Opened over plain HTTP on a LAN IP (no service worker). Use `localhost`, the Simulator, a PR preview, or a tunnel. |
| No PR preview comment | Check the PR's "Deploy PR preview" check. A 403 error means you need §4.1 step 3. If the link 404s for the first minute, Pages is still publishing. |
| Live site 404 after switching the Pages source | `main` hasn't been deployed to `gh-pages` yet. Run the "Deploy web app" workflow from the Actions tab. |
| No "Add to Home Screen" on iPhone | It's only in **Safari's** Share sheet. |
| Installed app stuck on an old version | Close it fully and reopen it twice (the first launch fetches, the next shows). As a last resort, delete the icon and add it again. |
| Phone can't reach the dev server's Network URL | The macOS firewall is blocking `node`, the devices are on different networks, or the Wi-Fi isolates clients. |
