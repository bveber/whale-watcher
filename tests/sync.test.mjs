// The backup engine (spec 003: FR-31, FR-32, FR-33), with an in-memory
// IndexedDB and a pretend Firebase.

import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../web/js/db.js";
import { CHANGE_DELAY_MS, RETRY_DELAYS_MS, backupLine, createBackup, retryDelay } from "../web/js/cloud/sync.js";
import { buildEvent, buildTrip } from "../web/js/trips.js";
import { FakeFirebase, TEST_CONFIG } from "./helpers/fake-firebase.mjs";

let counter = 0;
const at = (minutes) => new Date(Date.UTC(2026, 11, 19, 19, minutes));
const trip = (overrides = {}) => buildTrip({ boatName: "Kai", time: "09:50", now: at(0), ...overrides });
const sighting = (tripId, behaviorType, minutes) =>
  buildEvent({ tripId, behaviorType, coords: { latitude: 20.79, longitude: -156.51 }, now: at(minutes) });

function fakeTimers() {
  let nextId = 1;
  const waiting = new Map();
  return {
    setTimeout: (fn, ms) => {
      waiting.set(nextId, { fn, ms });
      return nextId++;
    },
    clearTimeout: (id) => waiting.delete(id),
    delays: () => [...waiting.values()].map((t) => t.ms),
  };
}

async function setup({ fake = new FakeFirebase(), area = "", config = TEST_CONFIG } = {}) {
  const store = await openDb(`sync-db-${++counter}`);
  const timers = fakeTimers();
  const backup = createBackup({ store, config, area, fetch: fake.fetch, timers, now: () => at(59).getTime() });
  store.onChange = () => backup.changed();
  return { store, fake, timers, backup };
}

const savedPaths = (fake, area) => fake.saved("uid-a", area).map((x) => x.path).sort();

test("Home's line: hidden until set up, then the link, waiting, saved or sign in again (Q8)", () => {
  assert.equal(backupLine({ configured: false, signedIn: false }), null);
  assert.equal(backupLine({ configured: true, signedIn: false }).text, "Back up trips");
  const signedIn = { configured: true, signedIn: true, pending: 0, problem: null };
  assert.equal(backupLine(signedIn).text, "✓ Trips saved online");
  assert.equal(backupLine({ ...signedIn, pending: 3 }).text, "Trips will save online when there's signal");
  assert.equal(backupLine({ ...signedIn, problem: "waiting" }).text, "Trips will save online when there's signal");
  assert.equal(backupLine({ ...signedIn, problem: "notAllowed" }).kind, "waiting");
  assert.equal(backupLine({ ...signedIn, problem: "signInAgain" }).text, "Trips aren't saving online. Tap to sign in again.");
});

test("retries wait 5 s, 30 s, 2 min, then 5 min", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(retryDelay), [5_000, 30_000, 120_000, 300_000, 300_000, 300_000]);
  assert.deepEqual(RETRY_DELAYS_MS.length, 4);
});

test("signing in copies the trips already on the phone online, GPS included (FR-31, Q9)", async () => {
  const { store, fake, backup } = await setup();
  const t = trip();
  await store.startTrip(t, at(0));
  const e = await store.addEvent(sighting(t.id, "breach", 1));

  assert.deepEqual(await backup.status(), { configured: true, signedIn: false });
  assert.equal(await backup.signIn("a@example.com", "whales"), "saved");
  assert.deepEqual(savedPaths(fake), [`events/${e.id}`, `trips/${t.id}`]);
  const online = fake.saved().find((x) => x.path === `events/${e.id}`).record;
  assert.equal(online.latitude, 20.79);
  assert.equal(online.longitude, -156.51);

  const status = await backup.status();
  assert.equal(status.email, "a@example.com");
  assert.equal(status.pending, 0);
  assert.equal(status.lastSavedAt, at(59).toISOString());
  assert.equal(backupLine(status).text, "✓ Trips saved online");
  store.close();
});

test("with no signal, changes wait on the phone and go up once signal returns (FR-31, NFR-1)", async () => {
  const { store, fake, backup, timers } = await setup();
  await backup.signIn("a@example.com", "whales");
  fake.offline = true;

  const t = trip();
  await store.startTrip(t, at(1));
  await store.addEvent(sighting(t.id, "breach", 2));
  assert.deepEqual(timers.delays(), [CHANGE_DELAY_MS], "a change asks for a save a few seconds later");

  assert.equal(await backup.run(), "waiting");
  assert.deepEqual(timers.delays(), [5_000], "then retries");
  assert.equal(await backup.run(), "waiting");
  assert.deepEqual(timers.delays(), [30_000]);
  const waiting = await backup.status();
  assert.equal(waiting.pending, 2);
  assert.equal(backupLine(waiting).text, "Trips will save online when there's signal");

  fake.offline = false;
  assert.equal(await backup.run(), "saved");
  assert.equal(savedPaths(fake).length, 2);
  assert.equal(backupLine(await backup.status()).text, "✓ Trips saved online");
  assert.deepEqual(timers.delays(), [], "no retry after a good save");
  store.close();
});

test("signing in on a new phone brings every trip back, deletes included (FR-32)", async () => {
  const fake = new FakeFirebase();
  const old = await setup({ fake });
  await old.backup.signIn("a@example.com", "whales");
  const kept = trip();
  const deleted = trip({ boatName: "Aloha" });
  await old.store.startTrip(deleted, at(0));
  await old.store.addEvent(sighting(deleted.id, "spyhop", 1));
  await old.store.startTrip(kept, at(2));
  await old.store.updateTripCrew(kept.id, { captain: "Clint", mate: "Bree" }, at(3));
  const e = await old.store.addEvent(sighting(kept.id, "breach", 4));
  await old.store.updateEvent(e.id, { note: "right by the boat" }, at(5));
  await old.store.deleteTrip(deleted.id, at(6));
  await old.backup.run();
  old.store.close(); // the phone is lost

  const fresh = await setup({ fake });
  assert.equal(await fresh.backup.signIn("a@example.com", "whales"), "saved");
  const trips = await fresh.store.listTrips();
  assert.deepEqual(trips.map((x) => x.id), [kept.id], "the deleted trip stays deleted");
  assert.equal(trips[0].captain, "Clint");
  assert.equal(trips[0].status, "inProgress");
  const events = await fresh.store.listEvents(kept.id);
  assert.equal(events[0].note, "right by the boat");
  assert.equal(events[0].latitude, 20.79);
  assert.equal((await fresh.store.listAllEvents()).length, 2);
  assert.equal(await fresh.store.countPending(), 0, "nothing restored is sent back up");
  fresh.store.close();
});

test("later changes from the account's other device come in on the next run, once (FR-32)", async () => {
  const { store, fake, backup } = await setup();
  await backup.signIn("a@example.com", "whales");
  const t = trip();
  fake.seed("trips", { ...t, status: "ended", endedAt: at(30).toISOString(), updatedAt: at(30).toISOString() });
  await backup.run();
  assert.equal((await store.listTrips())[0].status, "ended");

  fake.seed("events", sighting(t.id, "breach", 10));
  fake.seed("trips", { ...t, status: "ended", captain: "Zach", updatedAt: at(40).toISOString() });
  const before = fake.requests.length;
  await backup.run();
  assert.equal((await store.listTrips())[0].captain, "Zach");
  assert.equal((await store.listAllEvents()).length, 1);
  assert.ok(fake.requests.length - before <= 3, "only what changed is asked for: token refresh is reused");
  store.close();
});

test("a rejected sign-in stops retries and asks to sign in again; trips stay (FR-33)", async () => {
  const { store, fake, backup, timers } = await setup();
  await backup.signIn("a@example.com", "whales");
  await store.startTrip(trip(), at(1));
  fake.revoked.add("uid-a");
  // A new app launch has no token in memory and must refresh it.
  const relaunched = createBackup({ store, config: TEST_CONFIG, area: "", fetch: fake.fetch, timers, now: () => at(59).getTime() });
  assert.equal(await relaunched.run(), "signInAgain");
  assert.deepEqual(timers.delays().filter((ms) => ms !== CHANGE_DELAY_MS), [], "no point retrying");
  assert.equal(backupLine(await relaunched.status()).kind, "problem");
  assert.equal((await store.listTrips()).length, 1);
  store.close();
});

test("an account missing from the rules' list keeps its trips waiting on the phone", async () => {
  const fake = new FakeFirebase({ allowed: [] });
  const { store, backup } = await setup({ fake });
  await store.startTrip(trip(), at(1));
  assert.equal(await backup.signIn("a@example.com", "whales"), "notAllowed");
  const status = await backup.status();
  assert.equal(status.problem, "notAllowed");
  assert.equal(status.pending, 1);
  store.close();
});

test("a failed sign-in rejects and leaves the phone signed out", async () => {
  const { store, backup } = await setup();
  await assert.rejects(backup.signIn("a@example.com", "nope"), { code: "INVALID_LOGIN_CREDENTIALS" });
  assert.equal((await backup.status()).signedIn, false);
  store.close();
});

test("signing out keeps trips and waiting changes on the phone (Q11)", async () => {
  const { store, fake, backup } = await setup();
  await backup.signIn("a@example.com", "whales");
  fake.offline = true;
  await store.startTrip(trip(), at(1));
  await backup.signOut();
  assert.equal((await backup.status()).signedIn, false);
  assert.equal((await store.listTrips()).length, 1);
  assert.equal(await store.countPending(), 1);
  assert.equal(await backup.run(), "signedOut", "nothing is sent while signed out");
  store.close();
});

test("a preview saves to its own test area, never to real trips (Q12)", async () => {
  const { store, fake, backup } = await setup({ area: "previews/pr-9/" });
  await store.startTrip(trip(), at(1));
  await backup.signIn("a@example.com", "whales");
  assert.equal(savedPaths(fake, "previews/pr-9/").length, 1);
  assert.deepEqual(savedPaths(fake, ""), []);
  store.close();
});

test("before Firebase is set up, backup does nothing and Home shows no line", async () => {
  const { store, fake, backup } = await setup({ config: { apiKey: "", projectId: "" } });
  await store.startTrip(trip(), at(1));
  assert.equal(await backup.run(), "signedOut");
  assert.equal(backupLine(await backup.status()), null);
  assert.equal(fake.requests.length, 0);
  store.close();
});

test("many changes go up in batches and a big restore comes down in pages", async () => {
  const fake = new FakeFirebase();
  const { store, backup } = await setup({ fake });
  const t = trip();
  await store.startTrip(t, at(0));
  for (let i = 0; i < 450; i++) await store.addEvent(sighting(t.id, "breach", 1));
  await backup.signIn("a@example.com", "whales");
  assert.equal(fake.saved().length, 451);
  assert.equal(fake.requests.filter((r) => r.path.endsWith(":commit")).length, 3);

  const fresh = await setup({ fake });
  await fresh.backup.signIn("a@example.com", "whales");
  assert.equal((await fresh.store.listAllEvents()).length, 450);
  store.close();
  fresh.store.close();
});
