# Developer Setup

How to run Whale Watch Log locally, emulate a phone while developing, and put it on a real phone for user testing. Assumes no prior familiarity with the project.

The app is a static, installable web app (a PWA): plain HTML/CSS/JavaScript in `web/`, no framework and no build step (see `DECISIONS.md`, D-002). The native iOS version is archived in `archive/ios/`.

## 1. Prerequisites

- **Node.js 18+** (only for the dev server and tests; the app itself has no dependencies, and there's no `npm install` step).
- A desktop browser with device emulation: Chrome, Brave, Edge or Safari.
- For real-device testing: a phone running a current browser (iOS Safari 16.4+ or Android Chrome) and, for the offline and installed-app features, an HTTPS host (see §4).

```
git clone <repo-url>
cd whale-watcher
```

## 2. Run locally

```
npm start          # serves web/ at http://localhost:8080
npm test           # smoke tests (Node's built-in test runner)
```

Use `PORT=3000 npm start` to change the port. The server sends `Cache-Control: no-cache` and also prints a **Network** URL for testing on a phone over Wi-Fi (§3.3).

Project layout:

| Path | Purpose |
|---|---|
| `web/index.html` | App shell and Home screen (FR-1) |
| `web/css/styles.css` | Mobile-first styles (portrait, safe-area insets, ≥44px tap targets) |
| `web/js/app.js` | Entry point; registers the service worker |
| `web/sw.js` | Service worker that caches the app shell for offline use (NFR-1) |
| `web/manifest.webmanifest`, `web/icons/` | Makes the app installable to the Home Screen |
| `scripts/serve.mjs` | Zero-dependency dev server |
| `tests/` | Smoke tests |

## 3. Emulating a phone during development

### 3.1 Desktop browser device mode (fastest loop)

- **Chrome, Brave or Edge:** open DevTools (Cmd+Opt+I), click the **Toggle device toolbar** icon (Cmd+Shift+M), and choose a device such as "iPhone 14 Pro". This simulates the viewport size, pixel density and touch events.
- **Safari:** enable Settings → Advanced → "Show features for web developers", then **Develop → Enter Responsive Design Mode** (Cmd+Opt+R).

Device mode doesn't emulate iOS Safari's own quirks, such as the toolbar shrinking the viewport, the Home Screen install flow and storage eviction. Check those on the iOS Simulator or a real phone.

**Service worker while developing:** the service worker serves cached files first and refreshes them in the background, so after you edit a file the *first* reload can still show the old version. In Chrome DevTools → Application → Service workers, tick **Update on reload** (or "Bypass for network") while you work.

### 3.2 iOS Simulator (real Mobile Safari, if Xcode is installed)

1. Run `npm start`.
2. Open Xcode → Open Developer Tool → Simulator, and boot an iPhone.
3. In the Simulator's Safari, go to `http://localhost:8080`. The Simulator shares the Mac's network, so `localhost` works and counts as a secure context, which means the service worker runs too.
4. To test the installed experience: Share → **Add to Home Screen**, then launch it from the Home Screen.
5. To debug: on the Mac, open Safari → **Develop → Simulator → localhost**.

### 3.3 Real phone on the same Wi-Fi (quick look, online only)

Open the **Network** URL that `npm start` prints (for example `http://192.168.0.10:8080`) on the phone. This is good for checking layout and feel with a real thumb. Browsers only allow service workers and geolocation on HTTPS or `localhost`, so over a plain-HTTP LAN address **offline mode and GPS (FR-27) won't work**. For those, use §4.

If the phone can't connect, check that the Mac's firewall allows incoming connections for `node`, and that the phone isn't on a guest or isolated Wi-Fi network.

## 4. Publishing for user testing on a real phone

The app is static, so any HTTPS static host works. The repo includes a GitHub Pages workflow (`.github/workflows/pages.yml`) that runs the tests and deploys `web/` on every push to `main`.

### 4.1 One-time setup (GitHub Pages)

1. On GitHub, go to the repo's **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. Push to `main` (or run the "Deploy web app" workflow manually from the Actions tab).
3. The app is published at `https://<github-user>.github.io/whale-watcher/`.

Notes:
- GitHub Pages on a **private** repo requires a paid GitHub plan. Alternatives with free HTTPS: Netlify, Cloudflare Pages or Vercel, each pointed at the `web/` folder with no build command.
- The URL is public, but nothing sensitive is served: it's just the app code. Trip data stays on each tester's phone (NFR-6).

### 4.2 Installing on a tester's phone

**iPhone (Safari):**
1. Open the URL in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Launch it from the Home Screen icon. It opens full-screen without Safari's address bar and works offline after the first load.

**Android (Chrome):** open the URL, then tap **⋮ → Install app** (or **Add to Home screen**).

Testers should **always use the Home Screen icon**, not a browser tab. On iOS, Safari can delete a website's stored data after about 7 days without a visit, but installed Home Screen apps are exempt from this. This will matter once trips are saved locally (FR-25; see OQ-10).

### 4.3 Shipping updates

Push to `main`. Installed copies pick up the new version in the background and show it on the **next** launch after that (stale-while-revalidate). If you add or remove files that must work offline, update `PRECACHE_URLS` in `web/sw.js` and bump `CACHE_VERSION`. The smoke test fails if a precached file is missing.

### 4.4 Debugging on a real iPhone

On the iPhone, turn on Settings → Safari → Advanced → **Web Inspector**. Connect the phone to the Mac by cable, then in desktop Safari open **Develop → [your iPhone] → [the page]**.

## 5. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Edits don't show up after reloading | The service worker served the cached copy. Reload once more, or enable "Update on reload" in DevTools → Application → Service workers. |
| App doesn't work offline | It was opened over plain HTTP on a LAN IP (no service worker). Use `localhost`, the iOS Simulator, or the HTTPS deployment. |
| No "Add to Home Screen" option on iPhone | It's only offered in Safari's Share sheet. Other iOS browsers vary, so open the link in Safari. |
| Installed app is stuck on an old version | Close it fully and reopen it: the first launch fetches the update and the next launch shows it. As a last resort, delete the Home Screen icon and add it again. |
| Phone can't reach the `npm start` Network URL | macOS firewall is blocking `node`, the devices are on different networks, or the Wi-Fi isolates clients. |
| Pages deploy fails with "Pages not enabled" | Do §4.1 step 1 (set the Source to GitHub Actions). |
