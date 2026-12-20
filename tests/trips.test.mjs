// Pure trip/event logic (spec 004).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FIX_AGE_MS,
  buildEvent,
  buildTrip,
  coordsFromFix,
  countVisibleEvents,
  crewLine,
  defaultStartTime,
  eventsOldestFirst,
  extraInProgress,
  formatSavedAt,
  newId,
  notesPreview,
  onThisPhone,
  remoteWins,
  sightingCount,
  starredOnly,
  tripNotes,
  tripYear,
  tripsForYear,
  visibleEventsNewestFirst,
  yearOptions,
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

test("buildTrip saves the captain and mate, trimmed, with blanks as null (FR-29)", () => {
  const trip = buildTrip({ boatName: "Kai", time: "09:50", captain: " Clint ", mate: "", now: NOW });
  assert.equal(trip.captain, "Clint");
  assert.equal(trip.mate, null);
  const none = buildTrip({ boatName: "Kai", time: "09:50", now: NOW });
  assert.equal(none.captain, null);
  assert.equal(none.mate, null);
});

test("a new trip is not starred and has no notes (FR-34, FR-35)", () => {
  const trip = buildTrip({ boatName: "Kai", time: "09:50", now: NOW });
  assert.equal(trip.starred, false);
  assert.equal(trip.notes, null);
});

test("tripNotes trims, caps at 1,000 characters, and stores blank as null (spec 007 Q6)", () => {
  assert.equal(tripNotes("  Calm sea.\nLots of breaches.  "), "Calm sea.\nLots of breaches.");
  assert.equal(tripNotes("   "), null);
  assert.equal(tripNotes(null), null);
  assert.equal(tripNotes("a".repeat(1200)).length, 1000);
});

test("notesPreview is the first line of the notes (spec 007 Q3)", () => {
  assert.equal(notesPreview("Calm sea.\nLots of breaches."), "Calm sea.");
  assert.equal(notesPreview("\n  Mother and calf\nnear the bow"), "Mother and calf");
  assert.equal(notesPreview(null), "");
  assert.equal(notesPreview(undefined), ""); // a trip from before spec 007
});

test("crewLine shows only the crew that is set (FR-29)", () => {
  assert.equal(crewLine({ captain: "Clint", mate: "Bree" }), "Capt. Clint · Mate Bree");
  assert.equal(crewLine({ captain: "Clint", mate: null }), "Capt. Clint");
  assert.equal(crewLine({ captain: null, mate: "Sam" }), "Mate Sam");
  assert.equal(crewLine({}), ""); // a trip from before spec 006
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

// ---------- Review (spec 005) ----------

const localIso = (...parts) => new Date(...parts).toISOString();
const reviewTrip = (id, startTime, createdAt = startTime) => ({ id, startTime, createdAt });

test("tripYear uses the local start time, so a late Dec 31 trip stays in that year", () => {
  assert.equal(tripYear(reviewTrip("a", localIso(2025, 11, 31, 23, 30))), 2025);
  assert.equal(tripYear(reviewTrip("b", localIso(2026, 0, 1, 0, 15))), 2026);
});

test("yearOptions: current year plus every year with trips, newest first (OQ-9)", () => {
  const trips = [
    reviewTrip("a", localIso(2024, 5, 1, 9, 30)),
    reviewTrip("b", localIso(2026, 0, 2, 9, 30)),
    reviewTrip("c", localIso(2024, 6, 1, 9, 30)),
  ];
  assert.deepEqual(yearOptions(trips, NOW), [2026, 2024]);
  assert.deepEqual(yearOptions([], NOW), [2026], "the current year is always offered");
  assert.deepEqual(yearOptions(trips, NOW, 2020), [2026, 2024, 2020], "the viewed year stays listed");
});

test("tripsForYear filters to one year, newest first, ties broken by creation time", () => {
  const trips = [
    reviewTrip("early", localIso(2026, 11, 19, 7, 0)),
    reviewTrip("other-year", localIso(2025, 11, 19, 9, 30)),
    reviewTrip("same-slot-first", localIso(2026, 11, 19, 9, 30), localIso(2026, 11, 19, 9, 0)),
    reviewTrip("same-slot-second", localIso(2026, 11, 19, 9, 30), localIso(2026, 11, 19, 9, 5)),
    reviewTrip("older-day", localIso(2026, 2, 1, 14, 30)),
  ];
  assert.deepEqual(
    tripsForYear(trips, 2026).map((t) => t.id),
    ["same-slot-second", "same-slot-first", "early", "older-day"],
  );
  assert.deepEqual(tripsForYear(trips, 2025).map((t) => t.id), ["other-year"]);
  assert.deepEqual(tripsForYear(trips, 2023), []);
});

test("starredOnly keeps starred trips, in order; trips from before spec 007 aren't starred (Q8)", () => {
  const a = { id: "a", starred: true };
  const b = { id: "b", starred: false };
  const c = { id: "c" };
  const d = { id: "d", starred: true };
  assert.deepEqual(starredOnly([a, b, c, d]).map((t) => t.id), ["a", "d"]);
  assert.deepEqual(starredOnly([b, c]), []);
});

test("countVisibleEvents counts sightings per trip and skips deleted ones (FR-22)", () => {
  const counts = countVisibleEvents([
    { tripId: "a", deletedAt: null },
    { tripId: "a", deletedAt: null },
    { tripId: "a", deletedAt: "2026-12-19T18:05:00.000Z" },
    { tripId: "b", deletedAt: null },
    { tripId: "c", deletedAt: "2026-12-19T18:05:00.000Z" },
  ]);
  assert.equal(counts.get("a"), 2);
  assert.equal(counts.get("b"), 1);
  assert.equal(counts.get("c") ?? 0, 0);
  assert.equal(sightingCount(1), "1 sighting");
  assert.equal(sightingCount(0), "0 sightings");
});

test("eventsOldestFirst reads as a timeline and hides deleted events (Q3)", () => {
  const events = [
    { id: "a", timestamp: "2026-12-19T18:00:00.000Z", deletedAt: null },
    { id: "b", timestamp: "2026-12-19T18:02:00.000Z", deletedAt: null },
    { id: "c", timestamp: "2026-12-19T18:01:00.000Z", deletedAt: "2026-12-19T18:05:00.000Z" },
    { id: "d", timestamp: "2026-12-19T18:01:30.000Z", deletedAt: null },
  ];
  assert.deepEqual(eventsOldestFirst(events).map((e) => e.id), ["a", "d", "b"]);
});

// ---------- Cloud backup (spec 003) ----------

test("remoteWins: only a later change replaces the phone's copy (FR-32)", () => {
  const local = { id: "a", updatedAt: "2026-12-19T10:00:00.000Z" };
  assert.equal(remoteWins({ ...local, updatedAt: "2026-12-19T10:00:01.000Z" }, local), true);
  assert.equal(remoteWins({ ...local }, local), false, "the same version is left alone");
  assert.equal(remoteWins({ ...local, updatedAt: "2026-12-19T09:00:00.000Z" }, local), false);
  assert.equal(remoteWins(local, undefined), true, "a record new to this phone is added");
});

test("extraInProgress keeps the trip started or continued last (D-004)", () => {
  const t = (id, status, updatedAt, deletedAt = null) => ({ id, status, updatedAt, createdAt: updatedAt, deletedAt });
  const trips = [
    t("old", "inProgress", "2026-12-19T08:00:00.000Z"),
    t("new", "inProgress", "2026-12-19T09:00:00.000Z"),
    t("done", "ended", "2026-12-19T10:00:00.000Z"),
    t("gone", "inProgress", "2026-12-19T11:00:00.000Z", "2026-12-19T11:00:00.000Z"),
  ];
  assert.deepEqual(extraInProgress(trips).map((x) => x.id), ["old"]);
  assert.deepEqual(extraInProgress(trips.slice(1)), []);
});

test("onThisPhone: a trip belongs to the phone that started or continued it; older trips to any (Q16)", () => {
  assert.equal(onThisPhone({ phoneId: "p1" }, "p1"), true);
  assert.equal(onThisPhone({ phoneId: "p2" }, "p1"), false);
  assert.equal(onThisPhone({}, "p1"), true);
  assert.equal(onThisPhone({ phoneId: null }, "p1"), true);
});

test("extraInProgress leaves other phones' trips in progress alone (Q16)", () => {
  const t = (id, phoneId, updatedAt) => ({ id, phoneId, status: "inProgress", updatedAt, createdAt: updatedAt, deletedAt: null });
  const trips = [
    t("mine-old", "p1", "2026-12-19T08:00:00.000Z"),
    t("theirs", "p2", "2026-12-19T09:00:00.000Z"),
    t("mine-new", "p1", "2026-12-19T10:00:00.000Z"),
    t("theirs-newest", "p2", "2026-12-19T11:00:00.000Z"),
  ];
  assert.deepEqual(extraInProgress(trips, "p1").map((x) => x.id), ["mine-old"]);
  assert.deepEqual(extraInProgress(trips, "p2").map((x) => x.id), ["theirs"]);
});

test("formatSavedAt shows just the time today, and the date on other days", () => {
  const now = new Date(2026, 11, 19, 15, 0);
  assert.equal(formatSavedAt(new Date(2026, 11, 19, 9, 52).toISOString(), now, "en-US"), "9:52 AM");
  assert.equal(formatSavedAt(new Date(2026, 11, 18, 9, 52).toISOString(), now, "en-US"), "Dec 18, 9:52 AM");
});
