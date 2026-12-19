// Pure trip/event logic (spec 004).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FIX_AGE_MS,
  buildEvent,
  buildTrip,
  coordsFromFix,
  defaultStartTime,
  newId,
  visibleEventsNewestFirst,
} from "../web/js/trips.js";

const NOW = new Date(2026, 11, 19, 8, 47, 12); // 19 Dec 2026, 08:47:12 local

test("buildTrip uses today's date with the chosen slot time (FR-7)", () => {
  const trip = buildTrip({ boatName: "Kai", time: "09:30", now: NOW });
  const start = new Date(trip.startTime);
  assert.deepEqual(
    [start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes()],
    [2026, 11, 19, 9, 30],
  );
  assert.equal(trip.status, "inProgress");
  assert.equal(trip.endedAt, null);
  assert.equal(trip.deletedAt, null);
  assert.equal(trip.createdAt, NOW.toISOString());
  assert.match(trip.id, /^[0-9a-f-]{36}$/);
});

test("buildTrip allows a start time earlier or later than now", () => {
  assert.equal(new Date(buildTrip({ boatName: "Kai", time: "07:00", now: NOW }).startTime).getHours(), 7);
  assert.equal(new Date(buildTrip({ boatName: "Kai", time: "14:30", now: NOW }).startTime).getHours(), 14);
});

test("buildTrip trims the Other boat name and rejects blanks or bad times", () => {
  assert.equal(buildTrip({ boatName: "  Ocean Spirit ", time: "10:00", now: NOW }).boatName, "Ocean Spirit");
  assert.throws(() => buildTrip({ boatName: "   ", time: "10:00", now: NOW }), /Boat name/);
  assert.throws(() => buildTrip({ boatName: "Kai", time: "", now: NOW }), /start time/);
  assert.throws(() => buildTrip({ boatName: "Kai", time: "9:30", now: NOW }), /start time/);
});

test("two trips with the same boat and time are both allowed (FR-8)", () => {
  const a = buildTrip({ boatName: "Kai", time: "09:30", now: NOW });
  const b = buildTrip({ boatName: "Kai", time: "09:30", now: NOW });
  assert.notEqual(a.id, b.id);
  assert.equal(a.startTime, b.startTime);
});

test("coordsFromFix uses a fresh fix and drops a stale or missing one (FR-27)", () => {
  const now = 1_000_000;
  const fix = { latitude: 20.8, longitude: -156.6, timestamp: now - 5_000 };
  assert.deepEqual(coordsFromFix(fix, now), { latitude: 20.8, longitude: -156.6 });
  assert.deepEqual(coordsFromFix({ ...fix, timestamp: now - MAX_FIX_AGE_MS - 1 }, now), { latitude: null, longitude: null });
  assert.deepEqual(coordsFromFix(null, now), { latitude: null, longitude: null });
});

test("buildEvent records behavior, device time and coordinates (FR-12, FR-13)", () => {
  const event = buildEvent({ tripId: "t1", behaviorType: "breach", coords: { latitude: 1, longitude: 2 }, now: NOW });
  assert.equal(event.tripId, "t1");
  assert.equal(event.behaviorType, "breach");
  assert.equal(event.timestamp, NOW.toISOString());
  assert.equal(event.latitude, 1);
  assert.equal(event.longitude, 2);
  assert.equal(event.note, null);
  assert.equal(event.deletedAt, null);

  const noFix = buildEvent({ tripId: "t1", behaviorType: "blow", coords: { latitude: null, longitude: null }, now: NOW });
  assert.equal(noFix.latitude, null);
  assert.equal(noFix.longitude, null);
});

test("visibleEventsNewestFirst sorts newest first and hides deleted events (FR-14)", () => {
  const events = [
    { id: "a", timestamp: "2026-12-19T18:00:00.000Z", deletedAt: null },
    { id: "b", timestamp: "2026-12-19T18:02:00.000Z", deletedAt: null },
    { id: "c", timestamp: "2026-12-19T18:01:00.000Z", deletedAt: "2026-12-19T18:05:00.000Z" },
    { id: "d", timestamp: "2026-12-19T18:01:30.000Z", deletedAt: null },
  ];
  assert.deepEqual(visibleEventsNewestFirst(events).map((e) => e.id), ["b", "d", "a"]);
});

test("defaultStartTime rounds down to 5 minutes", () => {
  assert.equal(defaultStartTime(NOW), "08:45");
  assert.equal(defaultStartTime(new Date(2026, 0, 1, 23, 59)), "23:55");
  assert.equal(defaultStartTime(new Date(2026, 0, 1, 0, 3)), "00:00");
});

test("newId works without crypto.randomUUID, as on plain-HTTP pages (regression)", () => {
  const httpOnlyCrypto = { getRandomValues: (array) => globalThis.crypto.getRandomValues(array) };
  const ids = new Set(Array.from({ length: 200 }, () => newId(httpOnlyCrypto)));
  assert.equal(ids.size, 200, "ids are unique");
  for (const id of ids) {
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  }
  assert.match(newId(), /^[0-9a-f-]{36}$/, "uses crypto.randomUUID when available");
});
