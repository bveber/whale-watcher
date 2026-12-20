// Cloud backup (spec 003): copy queued changes online, bring in the other
// phones' changes to the shared logbook, and retry quietly when there's no signal.
//
// The phone stays the main copy. Nothing here is awaited by a screen that
// logs or edits trips (NFR-1, NFR-2); failures only change the status line.

import { needsSignInAgain, refreshIdToken, signInWithPassword } from "./auth.js";
import { CloudError } from "./http.js";
import { saveRecords, savedSince } from "./firestore.js";
import { cloudConfigured } from "../config/cloud.js";

/** Wait after a change, so a burst of taps goes up in one request. */
export const CHANGE_DELAY_MS = 3_000;

/** Waits between tries after a failure: 5 s, 30 s, 2 min, then every 5 min while the app is open. */
export const RETRY_DELAYS_MS = [5_000, 30_000, 120_000, 300_000];

export function retryDelay(failures) {
  return RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length) - 1];
}

/**
 * Downloads start this long before the newest save already seen: two phones
 * saving at nearly the same moment can't slip past each other. Re-reading a
 * record is harmless, because the merge keeps the newer copy.
 */
export const OVERLAP_MS = 60_000;

const UPLOAD_BATCH = 200; // Firestore allows 500 writes per commit
const DOWNLOAD_PAGE = 300;

/** Firestore times carry 0–9 decimals: compare them as milliseconds (also safe for Safari's parser). */
const toMs = (timestamp) => Date.parse(timestamp.replace(/(\.\d{3})\d+/, "$1"));

/**
 * The line Home shows (FR-33, spec 003 Q8), or null before backup is set up.
 * `kind` is for styling only: the words carry the meaning.
 */
export function backupLine(status) {
  if (!status.configured) return null;
  if (!status.signedIn) return { kind: "signedOut", text: "Back up trips" };
  if (status.problem === "signInAgain") return { kind: "problem", text: "Trips aren't saving online. Tap to sign in again." };
  if (status.pending > 0 || status.problem) return { kind: "waiting", text: "Trips will save online when there's signal" };
  return { kind: "saved", text: "✓ Trips saved online" };
}

export function createBackup({
  store,
  config,
  area,
  fetch = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  timers = globalThis,
}) {
  const configured = cloudConfigured(config);
  const listeners = new Set();
  let token = null;
  let running = null;
  let again = false;
  let failures = 0;
  let timer = null;
  /** null, "waiting" (no signal or a Firebase hiccup), "notAllowed" (not in the rules' list) or "signInAgain". */
  let problem = null;

  async function status() {
    const account = configured ? await store.getMeta("account") : undefined;
    if (!account) return { configured, signedIn: false };
    return {
      configured,
      signedIn: true,
      pending: await store.countPending(),
      problem,
      lastSavedAt: (await store.getMeta("lastSavedAt")) ?? null,
    };
  }

  async function notify() {
    if (listeners.size === 0) return;
    const current = await status();
    for (const listener of listeners) listener(current);
  }

  function schedule(ms) {
    timers.clearTimeout(timer);
    timer = timers.setTimeout(() => {
      timer = null;
      run();
    }, ms);
  }

  async function idTokenFor(account) {
    if (token?.uid === account.uid && token.expiresAt > now()) return token.idToken;
    token = await refreshIdToken({ fetch, apiKey: config.apiKey, refreshToken: account.refreshToken, now: now() });
    if (token.refreshToken !== account.refreshToken) {
      await store.setMeta("account", { ...account, refreshToken: token.refreshToken });
    }
    return token.idToken;
  }

  async function upload(ctx) {
    for (;;) {
      const changes = await store.pendingChanges(UPLOAD_BATCH);
      if (changes.length === 0) return;
      const present = changes.filter((change) => change.record);
      if (present.length > 0) {
        await saveRecords({ ...ctx, changes: present.map(({ entry, record }) => ({ storeName: entry.storeName, record })) });
      }
      await store.clearOutbox(changes.map((change) => change.entry));
    }
  }

  async function download(ctx) {
    const checkpoint = await store.getMeta("checkpoint");
    const since = checkpoint ? new Date(toMs(checkpoint) - OVERLAP_MS).toISOString() : null;
    let newest = checkpoint;
    const found = { trips: [], events: [] };
    for (const collectionId of ["trips", "events"]) {
      let after = null;
      for (;;) {
        const page = await savedSince({ ...ctx, collectionId, since, after, limit: DOWNLOAD_PAGE });
        for (const doc of page) {
          found[collectionId].push(doc.record);
          if (!newest || toMs(doc.savedAt) > toMs(newest)) newest = doc.savedAt;
        }
        if (page.length < DOWNLOAD_PAGE) break;
        after = page.at(-1);
      }
    }
    if (found.trips.length > 0 || found.events.length > 0) await store.applyRemote(found, new Date(now()));
    if (newest !== checkpoint) await store.setMeta("checkpoint", newest);
  }

  async function runOnce() {
    const account = configured ? await store.getMeta("account") : undefined;
    if (!account) return "signedOut";
    const ctx = { fetch, projectId: config.projectId, area, uid: account.uid, idToken: await idTokenFor(account) };
    await upload(ctx);
    await download(ctx);
    await store.setMeta("lastSavedAt", new Date(now()).toISOString());
    return "saved";
  }

  function failed(err) {
    if (!(err instanceof CloudError)) console.error("Backup failed:", err);
    if (needsSignInAgain(err)) {
      token = null;
      problem = "signInAgain";
      return problem;
    }
    if (err?.status === 401) token = null;
    problem = err?.status === 403 ? "notAllowed" : "waiting";
    failures++;
    schedule(retryDelay(failures));
    return problem;
  }

  /**
   * Upload, then download, once. A call during a run asks for one more run
   * after it. Resolves to "saved", "signedOut", "waiting", "notAllowed" or
   * "signInAgain"; never rejects.
   */
  function run() {
    if (running) {
      again = true;
      return running;
    }
    timers.clearTimeout(timer);
    running = (async () => {
      let result;
      try {
        result = await runOnce();
        failures = 0;
        problem = null;
      } catch (err) {
        result = failed(err);
      }
      running = null;
      await notify();
      if (again) {
        again = false;
        run();
      }
      return result;
    })();
    return running;
  }

  return {
    configured,
    status,
    run,

    /** Listen for status changes; returns the function that stops listening. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** A trip or sighting changed on this phone (Store.onChange). */
    changed() {
      notify();
      schedule(CHANGE_DELAY_MS);
    },

    /**
     * Sign in to the shared logbook with its password (FR-30, Q5), add every
     * trip on this phone to it, then save and bring the logbook's trips back
     * (FR-32). Rejects with a CloudError if the sign-in itself fails;
     * otherwise resolves to the first run's result.
     */
    async signIn(password) {
      const signedIn = await signInWithPassword({
        fetch,
        apiKey: config.apiKey,
        email: config.account,
        password,
        now: now(),
      });
      await store.deleteMeta("checkpoint", "lastSavedAt");
      await store.setMeta("account", { uid: signedIn.uid, refreshToken: signedIn.refreshToken });
      token = signedIn;
      problem = null;
      failures = 0;
      await store.queueAll();
      await notify();
      return run();
    },

    /** Trips and queued changes stay on the phone (spec 003 Q11). */
    async signOut() {
      timers.clearTimeout(timer);
      await store.deleteMeta("account", "checkpoint", "lastSavedAt");
      token = null;
      problem = null;
      failures = 0;
      await notify();
    },

    /** Save on app start, on every change, when signal returns, and when the app comes back on screen. */
    start({ win = globalThis.window, doc = globalThis.document } = {}) {
      if (!configured) return;
      store.onChange = () => this.changed();
      win?.addEventListener("online", () => run());
      doc?.addEventListener("visibilitychange", () => {
        if (doc.visibilityState === "visible") run();
      });
      run();
    },
  };
}
