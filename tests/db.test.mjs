// On-device storage, run against an in-memory IndexedDB (FR-2, FR-15, FR-16,
// FR-25, FR-26, NFR-4).

import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DB_VERSION, dbNameFor, openDb } from "../web/js/db.js";
import { buildEvent, buildTrip, visibleEventsNewestFirst } from "../web/js/trips.js";

let counter = 0;
const freshName = () => `test-db-${++counter}`;

const at = (minutes) => new Date(Date.UTC(2026, 11, 19, 18, minutes));
const trip = (overrides = {}) => buildTrip({ boatName: "Kai", time: "09:30", now: at(0), ...overrides });
const event = (tripId, behaviorType, minutes) =>
  buildEvent({ tripId, behaviorType, coords: { latitude: 20.8, longitude: -156.6 }, now: at(minutes) });

test("PR previews get their own database; the live app and localhost share the default", () => {
  assert.equal(dbNameFor("/"), "whale-watch-log");
  assert.equal(dbNameFor("/whale-watcher/"), "whale-watch-log");
  assert.equal(dbNameFor("/whale-watcher/pr-preview/pr-3/"), "whale-watch-log:preview:pr-3");
  assert.equal(dbNameFor("/whale-watcher/pr-preview/pr-12/index.html"), "whale-watch-log:preview:pr-12");
});

test("a started trip and its events survive closing and reopening the database (FR-25, FR-26)", async () => {
  const name = freshName();
  let store = await openDb(name);
  const t = trip();
  await store.startTrip(t);
  await store.addEvent(event(t.id, "blow", 1));
  await store.addEvent(event(t.id, "breach", 2));
  store.close();

  // Simulated app kill + relaunch.
  store = await openDb(name);
  const active = await store.getActiveTrip();
  assert.equal(active?.id, t.id, "in-progress trip is offered for Resume (FR-2)");
  const events = visibleEventsNewestFirst(await store.listEvents(t.id));
  assert.deepEqual(events.map((e) => e.behaviorType), ["breach", "blow"]);
  assert.equal(events[0].latitude, 20.8);
  store.close();
});

test("starting a trip ends the previous in-progress trip (spec 004 Q5)", async () => {
  const store = await openDb(freshName());
  const first = trip();
  const second = trip({ boatName: "Aloha" });
  await store.startTrip(first, at(0));
  const { endedTripIds } = await store.startTrip(second, at(30));

  assert.deepEqual(endedTripIds, [first.id]);
  assert.equal((await store.getActiveTrip())?.id, second.id);
  const ended = await store.getTrip(first.id);
  assert.equal(ended.status, "ended");
  assert.equal(ended.endedAt, at(30).toISOString());
  store.close();
});

test("updateTripCrew changes only the crew and updatedAt (FR-29)", async () => {
  const store = await openDb(freshName());
  const t = trip({ captain: "Clint" });
  await store.startTrip(t);
  const updated = await store.updateTripCrew(t.id, { captain: "Zach", mate: "  Bree " }, at(30));
  assert.deepEqual(updated, { ...t, phoneId: store.phoneId, captain: "Zach", mate: "Bree", updatedAt: at(30).toISOString() });
  assert.deepEqual(await store.getTrip(t.id), updated);
  const cleared = await store.updateTripCrew(t.id, { captain: "", mate: null }, at(31));
  assert.equal(cleared.captain, null);
  assert.equal(cleared.mate, null);
  store.close();
});

test("updateTripExtras sets the star and notes, together or one at a time (FR-34, FR-35)", async () => {
  const store = await openDb(freshName());
  const t = trip({ captain: "Clint" });
  await store.startTrip(t);
  const starred = await store.updateTripExtras(t.id, { starred: true }, at(30));
  assert.deepEqual(starred, { ...t, phoneId: store.phoneId, starred: true, updatedAt: at(30).toISOString() });

  const noted = await store.updateTripExtras(t.id, { notes: "  Calm sea  " }, at(31));
  assert.equal(noted.starred, true, "the star is kept when only the notes change");
  assert.equal(noted.notes, "Calm sea");

  const both = await store.updateTripExtras(t.id, { starred: false, notes: " " }, at(32));
  assert.equal(both.starred, false);
  assert.equal(both.notes, null);
  assert.deepEqual(await store.getTrip(t.id), both);
  assert.deepEqual(
    (await store.pendingChanges()).map((c) => c.record.updatedAt),
    [at(32).toISOString()],
    "queued to go online (FR-31)",
  );
  store.close();
});

test("a trip from before spec 007 reads as not starred with no notes", async () => {
  const store = await openDb(freshName());
  const { starred, notes, ...old } = trip();
  await store.startTrip(old);
  const updated = await store.updateTripExtras(old.id, { notes: "Spinner dolphins too" }, at(5));
  assert.equal(updated.starred, false);
  assert.equal(updated.notes, "Spinner dolphins too");
  store.close();
});

test("ending a trip leaves no active trip (FR-17)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  const ended = await store.endTrip(t.id, at(90));
  assert.equal(ended.status, "ended");
  assert.equal(ended.updatedAt, at(90).toISOString());
  assert.equal(await store.getActiveTrip(), undefined);
  store.close();
});

test("editing an event changes its behavior and note (FR-15, FR-16)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  const e = await store.addEvent(event(t.id, "blow", 1));

  const updated = await store.updateEvent(e.id, { behaviorType: "breach", note: "  near the bow  " }, at(5));
  assert.equal(updated.behaviorType, "breach");
  assert.equal(updated.note, "near the bow");
  assert.equal(updated.updatedAt, at(5).toISOString());
  assert.equal(updated.timestamp, e.timestamp, "event time is never edited (OQ-8)");

  const cleared = await store.updateEvent(e.id, { note: "   " });
  assert.equal(cleared.note, null, "a blank note is stored as no note");
  assert.equal(cleared.behaviorType, "breach");

  const [saved] = await store.listEvents(t.id);
  assert.equal(saved.behaviorType, "breach");
  store.close();
});

test("deleting an event soft-deletes it and hides it (spec 004 Q6)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  const keep = await store.addEvent(event(t.id, "blow", 1));
  const mistap = await store.addEvent(event(t.id, "breach", 2));

  await store.deleteEvent(mistap.id, at(3));
  const all = await store.listEvents(t.id);
  assert.equal(all.length, 2, "record is kept for sync (spec 003)");
  assert.equal(all.find((e) => e.id === mistap.id).deletedAt, at(3).toISOString());
  assert.deepEqual(visibleEventsNewestFirst(all).map((e) => e.id), [keep.id]);
  store.close();
});

test("updating a missing record fails loudly", async () => {
  const store = await openDb(freshName());
  await assert.rejects(store.updateEvent("missing", { note: "x" }), /not found/);
  await assert.rejects(store.endTrip("missing"), /not found/);
  store.close();
});

test("rapid taps each create their own event (FR-12)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  await Promise.all([1, 2, 3, 4, 5].map((n) => store.addEvent(event(t.id, "blow", n))));
  assert.equal((await store.listEvents(t.id)).length, 5);
  store.close();
});

// ---------- Review (spec 005) ----------

test("editing a sighting never changes its GPS location (spec 005: no GPS edits)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  const e = await store.addEvent(event(t.id, "blow", 1));
  // Even if a caller passes coordinates, updateEvent ignores them.
  const updated = await store.updateEvent(e.id, { behaviorType: "breach", note: "x", latitude: 0, longitude: 0 });
  assert.equal(updated.latitude, 20.8);
  assert.equal(updated.longitude, -156.6);
  store.close();
});

test("listTrips and listAllEvents return everything not deleted / everything (FR-21)", async () => {
  const store = await openDb(freshName());
  const a = trip();
  const b = trip({ boatName: "Aloha" });
  await store.startTrip(a, at(0));
  await store.startTrip(b, at(10));
  await store.addEvent(event(a.id, "blow", 1));
  await store.addEvent(event(b.id, "breach", 11));
  await store.deleteTrip(b.id, at(20));

  assert.deepEqual((await store.listTrips()).map((t) => t.id), [a.id]);
  assert.equal((await store.listAllEvents()).length, 2, "deleted events are still returned; callers filter");
  store.close();
});

test("continueTrip reopens an ended trip and ends the other in-progress one (FR-19, Q6)", async () => {
  const store = await openDb(freshName());
  const first = trip();
  const second = trip({ boatName: "Aloha" });
  await store.startTrip(first, at(0));
  await store.endTrip(first.id, at(60));
  await store.startTrip(second, at(70));

  const { trip: continued, endedTripIds } = await store.continueTrip(first.id, at(80));
  assert.deepEqual(endedTripIds, [second.id]);
  assert.equal(continued.status, "inProgress");
  assert.equal(continued.endedAt, null);
  assert.equal(continued.updatedAt, at(80).toISOString());
  assert.equal((await store.getActiveTrip())?.id, first.id);
  assert.equal((await store.getTrip(second.id)).endedAt, at(80).toISOString());

  // New sightings append, and ending again sets a new endedAt.
  await store.addEvent(event(first.id, "spyhop", 81));
  assert.equal((await store.listEvents(first.id)).length, 1);
  assert.equal((await store.endTrip(first.id, at(90))).endedAt, at(90).toISOString());
  store.close();
});

test("continueTrip on a deleted or missing trip fails", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t);
  await store.deleteTrip(t.id);
  await assert.rejects(store.continueTrip(t.id), /not found/);
  await assert.rejects(store.continueTrip("missing"), /not found/);
  store.close();
});

test("deleteTrip soft-deletes the trip and its sightings (spec 005 Q5)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t, at(0));
  await store.addEvent(event(t.id, "blow", 1));
  await store.addEvent(event(t.id, "breach", 2));

  const deleted = await store.deleteTrip(t.id, at(30));
  assert.equal(deleted.deletedAt, at(30).toISOString());
  assert.equal(await store.getTrip(t.id), undefined);
  assert.equal(await store.getActiveTrip(), undefined, "Home stops offering Resume");
  assert.deepEqual(await store.listTrips(), []);

  const events = await store.listEvents(t.id);
  assert.equal(events.length, 2, "records are kept for sync (spec 003)");
  assert.ok(events.every((e) => e.deletedAt === at(30).toISOString() && e.updatedAt === at(30).toISOString()));
  await assert.rejects(store.deleteTrip("missing"), /not found/);
  store.close();
});

test("restoreTrip undoes a delete, but leaves sightings deleted earlier deleted (spec 005 Q5)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t, at(0));
  const keep = await store.addEvent(event(t.id, "blow", 1));
  const mistap = await store.addEvent(event(t.id, "breach", 2));
  await store.deleteEvent(mistap.id, at(3));
  await store.deleteTrip(t.id, at(30));

  const restored = await store.restoreTrip(t.id, at(31));
  assert.equal(restored.deletedAt, null);
  assert.equal(restored.updatedAt, at(31).toISOString());
  assert.equal(restored.status, "inProgress", "an in-progress trip comes back in progress");
  assert.equal((await store.getActiveTrip())?.id, t.id);

  const events = await store.listEvents(t.id);
  assert.deepEqual(visibleEventsNewestFirst(events).map((e) => e.id), [keep.id]);
  assert.equal(events.find((e) => e.id === keep.id).updatedAt, at(31).toISOString());
  assert.equal(events.find((e) => e.id === mistap.id).deletedAt, at(3).toISOString());
  await assert.rejects(store.restoreTrip("missing"), /not found/);
  store.close();
});

test("restoreTrip brings an in-progress trip back ended if another trip is in progress now", async () => {
  const store = await openDb(freshName());
  const first = trip();
  const second = trip({ boatName: "Aloha" });
  await store.startTrip(first, at(0));
  await store.deleteTrip(first.id, at(30));
  await store.startTrip(second, at(40));

  const restored = await store.restoreTrip(first.id, at(50));
  assert.equal(restored.status, "ended");
  assert.equal(restored.endedAt, at(30).toISOString(), "ended when it was deleted");
  assert.equal((await store.getActiveTrip())?.id, second.id, "still only one trip in progress");
  store.close();
});

// ---------- Cloud backup (spec 003) ----------

const pendingIds = async (store) => (await store.pendingChanges()).map((c) => c.entry.key).sort();

test("upgrading a version 1 database keeps every trip and event (spec 003)", async () => {
  const name = freshName();
  const t = trip();
  const e = event(t.id, "breach", 1);
  await new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("trips", { keyPath: "id" }).createIndex("status", "status");
      db.createObjectStore("events", { keyPath: "id" }).createIndex("tripId", "tripId");
    };
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(["trips", "events"], "readwrite");
      tx.objectStore("trips").put(t);
      tx.objectStore("events").put(e);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  });

  const store = await openDb(name);
  assert.equal(store.db.version, DB_VERSION);
  assert.deepEqual(await store.listTrips(), [t]);
  assert.deepEqual(await store.listEvents(t.id), [e]);
  assert.equal(await store.countPending(), 0);
  store.close();
});

test("every change is queued to go online in the same write, one entry per record (FR-31, NFR-4)", async () => {
  const store = await openDb(freshName());
  let changes = 0;
  store.onChange = () => changes++;
  const t = trip();
  await store.startTrip(t, at(0));
  const e = await store.addEvent(event(t.id, "breach", 1));
  await store.updateEvent(e.id, { note: "close to the boat" }, at(2));
  await store.updateEvent(e.id, { behaviorType: "spyhop" }, at(3));
  assert.deepEqual(await pendingIds(store), [`events:${e.id}`, `trips:${t.id}`]);
  assert.equal(changes, 4);

  const queued = (await store.pendingChanges()).find((c) => c.entry.storeName === "events");
  assert.equal(queued.record.behaviorType, "spyhop", "the record is read as it is now");
  assert.equal(queued.record.note, "close to the boat");

  await store.clearOutbox((await store.pendingChanges()).map((c) => c.entry));
  assert.equal(await store.countPending(), 0);
  assert.equal(changes, 4, "clearing the queue isn't a user change");

  await store.deleteTrip(t.id, at(10));
  assert.deepEqual(await pendingIds(store), [`events:${e.id}`, `trips:${t.id}`], "a trip delete queues its sightings too");
  store.close();
});

test("ending, continuing, crew edits and undo are all queued", async () => {
  const store = await openDb(freshName());
  const first = trip();
  const second = trip({ boatName: "Aloha" });
  await store.startTrip(first, at(0));
  await store.startTrip(second, at(1));
  const clear = async () => store.clearOutbox((await store.pendingChanges()).map((c) => c.entry));

  await clear();
  await store.continueTrip(first.id, at(2));
  assert.deepEqual(await pendingIds(store), [`trips:${first.id}`, `trips:${second.id}`].sort(), "both trips changed");

  await clear();
  await store.updateTripCrew(first.id, { captain: "Clint" }, at(3));
  await store.endTrip(second.id, at(4));
  assert.deepEqual(await pendingIds(store), [`trips:${first.id}`, `trips:${second.id}`].sort());

  await store.deleteTrip(first.id, at(5));
  await clear();
  await store.restoreTrip(first.id, at(6));
  assert.deepEqual(await pendingIds(store), [`trips:${first.id}`]);
  store.close();
});

test("clearOutbox keeps an entry whose record changed again while it was being sent", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t, at(0));
  const sent = (await store.pendingChanges()).map((c) => c.entry);
  await store.updateTripCrew(t.id, { captain: "Zach" }, at(1));
  await store.clearOutbox(sent);
  const [left] = await store.pendingChanges();
  assert.equal(left.record.captain, "Zach");
  store.close();
});

test("queueAll queues every trip and event, deleted ones included (FR-32)", async () => {
  const store = await openDb(freshName());
  const t = trip();
  await store.startTrip(t, at(0));
  const e = await store.addEvent(event(t.id, "breach", 1));
  await store.deleteEvent(e.id, at(2));
  await store.clearOutbox((await store.pendingChanges()).map((c) => c.entry));

  await store.queueAll();
  assert.deepEqual(await pendingIds(store), [`events:${e.id}`, `trips:${t.id}`]);
  store.close();
});

test("applyRemote: newer copies win, older ones and queued local changes are kept (FR-32)", async () => {
  const store = await openDb(freshName());
  let changes = 0;
  store.onChange = () => changes++;
  const t = trip();
  await store.startTrip(t, at(0));
  await store.endTrip(t.id, at(30));
  await store.clearOutbox((await store.pendingChanges()).map((c) => c.entry));
  const local = await store.getTrip(t.id);
  changes = 0;

  const older = { ...local, captain: "Old", updatedAt: at(10).toISOString() };
  assert.equal(await store.applyRemote({ trips: [older] }), 0);
  assert.equal((await store.getTrip(t.id)).captain, null);

  const newer = { ...local, captain: "Clint", updatedAt: at(40).toISOString() };
  const fromOtherPhone = event(t.id, "spyhop", 35);
  assert.equal(await store.applyRemote({ trips: [newer], events: [fromOtherPhone] }), 2);
  assert.equal((await store.getTrip(t.id)).captain, "Clint");
  assert.deepEqual(await store.listEvents(t.id), [fromOtherPhone]);
  assert.equal(await store.countPending(), 0, "downloads aren't queued to go back up");
  assert.equal(changes, 0);

  await store.updateTripCrew(t.id, { captain: "Zach" }, at(41));
  const evenNewer = { ...newer, captain: "Mark", updatedAt: at(50).toISOString() };
  assert.equal(await store.applyRemote({ trips: [evenNewer] }), 0, "a queued local change is never overwritten");
  assert.equal((await store.getTrip(t.id)).captain, "Zach");

  assert.equal(await store.applyRemote({}), 0);
  store.close();
});

test("applyRemote leaves this phone one trip in progress, and queues the one it ends (D-004)", async () => {
  const store = await openDb(freshName());
  let changes = 0;
  const here = trip();
  await store.startTrip(here, at(0));
  await store.clearOutbox((await store.pendingChanges()).map((c) => c.entry));
  store.onChange = () => changes++;

  const there = trip({ boatName: "Aloha", now: at(20) });
  await store.applyRemote({ trips: [there] }, at(25));
  assert.equal((await store.getActiveTrip())?.id, there.id, "the trip started most recently stays in progress");
  const ended = await store.getTrip(here.id);
  assert.equal(ended.status, "ended");
  assert.equal(ended.endedAt, at(25).toISOString());
  assert.deepEqual(await pendingIds(store), [`trips:${here.id}`]);
  assert.equal(changes, 1, "the ended trip goes online");
  store.close();
});

test("each phone keeps its own trip in progress (spec 003 Q16)", async () => {
  const store = await openDb(freshName());
  const here = trip();
  await store.startTrip(here, at(0));
  assert.equal((await store.getTrip(here.id)).phoneId, store.phoneId);

  const there = { ...trip({ boatName: "Aloha", now: at(20) }), phoneId: "other-phone" };
  await store.applyRemote({ trips: [there] }, at(25));
  assert.equal((await store.getActiveTrip()).id, here.id, "a download leaves both trips going");
  assert.equal((await store.getTrip(there.id)).status, "inProgress");

  const next = trip({ boatName: "Kaulana", now: at(30) });
  const { endedTripIds } = await store.startTrip(next, at(30));
  assert.deepEqual(endedTripIds, [here.id], "starting a trip ends only this phone's");
  assert.equal((await store.getTrip(there.id)).status, "inProgress");
  assert.equal((await store.getActiveTrip()).id, next.id);
  store.close();
});

test("continueTrip moves another phone's trip in progress to this phone (spec 003 Q17)", async () => {
  const store = await openDb(freshName());
  const here = trip();
  await store.startTrip(here, at(0));
  const there = { ...trip({ boatName: "Aloha", now: at(20) }), phoneId: "other-phone" };
  await store.applyRemote({ trips: [there] }, at(25));

  const { trip: taken, endedTripIds } = await store.continueTrip(there.id, at(30));
  assert.equal(taken.phoneId, store.phoneId);
  assert.equal(taken.status, "inProgress");
  assert.deepEqual(endedTripIds, [here.id]);
  assert.equal((await store.getActiveTrip()).id, there.id);
  assert.ok((await pendingIds(store)).includes(`trips:${there.id}`), "the move goes online");
  store.close();
});

test("a phone's ID is made once and kept; another phone gets its own", async () => {
  const name = freshName();
  let store = await openDb(name);
  const phoneId = store.phoneId;
  assert.ok(phoneId);
  store.close();
  store = await openDb(name);
  assert.equal(store.phoneId, phoneId);
  store.close();
  const other = await openDb(freshName());
  assert.notEqual(other.phoneId, phoneId);
  other.close();
});

test("meta values are saved, read back and deleted", async () => {
  const name = freshName();
  let store = await openDb(name);
  await store.setMeta("account", { uid: "u1", refreshToken: "r1" });
  await store.setMeta("checkpoint", "2026-12-19T00:00:00Z");
  store.close();
  store = await openDb(name);
  assert.deepEqual(await store.getMeta("account"), { uid: "u1", refreshToken: "r1" });
  await store.deleteMeta("account", "checkpoint");
  assert.equal(await store.getMeta("account"), undefined);
  assert.equal(await store.getMeta("checkpoint"), undefined);
  store.close();
});
