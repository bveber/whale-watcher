// App entry point: open on-device storage, then route between screens.
//
// The service worker caches the app shell so it keeps working with no signal
// on the boat (NFR-1). Browsers only allow service workers on HTTPS or
// localhost, so on a plain-HTTP LAN address this is skipped and the app
// simply runs online-only. It is also skipped under `npm run dev`.

import { createBackup } from "./cloud/sync.js";
import { FIREBASE, cloudAreaFor } from "./config/cloud.js";
import { dbNameFor, openDb } from "./db.js";
import { h } from "./dom.js";
import { createRouter, navigate } from "./router.js";
import { renderBackup } from "./screens/backup.js";
import { renderHome } from "./screens/home.js";
import { renderBoatPicker, renderCrew, renderOther, renderSlots } from "./screens/setup.js";
import { renderLogging } from "./screens/logging.js";
import { renderMap } from "./screens/map.js";
import { renderReview, renderTripDetail } from "./screens/review.js";

// `npm run dev` sets window.__WWL_DEV__ so edits are never served from cache.
if ("serviceWorker" in navigator && window.isSecureContext && !window.__WWL_DEV__) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.error("Service worker registration failed:", err);
    });
  });
}

const root = document.getElementById("app");

try {
  const store = await openDb(dbNameFor(location.pathname));
  // A newer copy of the app (in another tab) is upgrading the database: step
  // aside and reload into the new version rather than block it (spec 003).
  store.db.onversionchange = () => {
    store.close();
    location.reload();
  };
  const backup = createBackup({ store, config: FIREBASE, area: cloudAreaFor(location) });
  const ctx = { store, backup };

  const router = createRouter(
    root,
    [
      { pattern: /^\/$/, render: (r) => renderHome(r, ctx) },
      { pattern: /^\/setup$/, render: (r) => renderBoatPicker(r, ctx) },
      { pattern: /^\/setup\/other$/, render: (r) => renderOther(r, ctx) },
      { pattern: /^\/setup\/([a-z0-9_-]+)$/, render: (r, boatId) => renderSlots(r, ctx, boatId) },
      {
        pattern: /^\/setup\/([a-z0-9_-]+)\/(\d{2}:\d{2})$/,
        render: (r, boatId, slot) => renderCrew(r, ctx, boatId, slot),
      },
      { pattern: /^\/trip\/([0-9a-f-]+)$/, render: (r, tripId) => renderLogging(r, ctx, tripId) },
      { pattern: /^\/review$/, render: (r) => renderReview(r, ctx, null) },
      { pattern: /^\/review\/(\d{4})$/, render: (r, year) => renderReview(r, ctx, year) },
      { pattern: /^\/review\/(\d{4})\/starred$/, render: (r, year) => renderReview(r, ctx, year, { starred: true }) },
      {
        pattern: /^\/review\/(\d{4})(\/starred)?\/map$/,
        render: (r, year, starred) => renderMap(r, ctx, { year, starred: Boolean(starred) }),
      },
      { pattern: /^\/trips\/([0-9a-f-]+)$/, render: (r, tripId) => renderTripDetail(r, ctx, tripId) },
      { pattern: /^\/trips\/([0-9a-f-]+)\/map$/, render: (r, tripId) => renderMap(r, ctx, { tripId }) },
      { pattern: /^\/backup$/, render: (r) => renderBackup(r, ctx) },
      // A bad year or trip link lands on this year's trips rather than Home.
      { pattern: /^\/(review|trips)\//, render: () => navigate("/review", { replace: true }) },
    ],
    () => navigate("/", { replace: true }),
  );
  router.start();
  backup.start();
} catch (err) {
  console.error(err);
  root.replaceChildren(
    h(
      "main",
      { class: "screen" },
      h("h1", { class: "screen__title" }, "Can't open storage"),
      h("p", {}, "This browser isn't letting the app save trips (private browsing can cause this). Open it in a normal Safari or Chrome tab, or from the Home Screen."),
    ),
  );
}
