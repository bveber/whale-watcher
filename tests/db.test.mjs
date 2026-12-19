// On-device storage, run against an in-memory IndexedDB (FR-2, FR-15, FR-16,
// FR-25, FR-26, NFR-4).

import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { dbNameFor, openDb } from "../web/js/db.js";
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
