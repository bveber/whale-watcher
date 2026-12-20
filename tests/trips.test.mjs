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
  distanceMeters,
  eventsOldestFirst,
  extraInProgress,
  formatCoords,
  formatSavedAt,
  groupSightings,
  hasLocatedSightings,
  largestFit,
  locatedTripIds,
  mapPins,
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
  withGoProNote,
  yearOptions,
} from "../web/js/trips.js";
import { GOPRO_NOTE } from "../web/js/config/behaviors.js";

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

// ---------- Map and locations (spec 008) ----------

const MAUI = { latitude: 20.8, longitude: -156.5 };
const GROUPING = { radiusM: 250, gapMs: 20 * 60_000 };
/** A sighting `minutes` after 10:00 and `metersNorth` of MAUI. */
const sighting = (id, minutes, metersNorth = 0, extra = {}) => ({
  id,
  tripId: "t1",
  behaviorType: "breach",
  timestamp: new Date(Date.UTC(2026, 11, 19, 20, minutes)).toISOString(),
  latitude: MAUI.latitude + metersNorth / 111_195,
  longitude: MAUI.longitude,
  deletedAt: null,
  ...extra,
});
const ids = (groups) => groups.map((g) => g.events.map((e) => e.id));

test("distanceMeters: one degree of latitude is about 111 km, and a point is 0 m from itself", () => {
  assert.ok(Math.abs(distanceMeters(MAUI, { ...MAUI, latitude: MAUI.latitude + 1 }) - 111_195) < 1);
  assert.equal(distanceMeters(MAUI, MAUI), 0);
});

test("groupSightings: a boat sitting still gives one pin (FR-37)", () => {
  const groups = groupSightings([sighting("a", 0), sighting("b", 5, 40), sighting("c", 12, 90)], GROUPING);
  assert.deepEqual(ids(groups), [["a", "b", "c"]]);
  assert.equal(groups[0].latitude, sighting("a", 0).latitude); // the pin sits at the first sighting
  assert.equal(groups[0].last, sighting("c", 12).timestamp);
});

test("groupSightings: coming back to the same spot after 30 minutes starts a new pin", () => {
  assert.deepEqual(ids(groupSightings([sighting("a", 0), sighting("b", 30)], GROUPING)), [["a"], ["b"]]);
});

test("groupSightings: exactly 20 minutes still joins; just over does not", () => {
  const exactly = groupSightings([sighting("a", 0), sighting("b", 20)], GROUPING);
  assert.deepEqual(ids(exactly), [["a", "b"]]);
  const later = { ...sighting("b", 20), timestamp: new Date(Date.parse(sighting("b", 20).timestamp) + 1000).toISOString() };
  assert.deepEqual(ids(groupSightings([sighting("a", 0), later], GROUPING)), [["a"], ["b"]]);
});

test("groupSightings: a slow drift is measured from the group's first sighting", () => {
  const drift = [0, 1, 2, 3, 4].map((i) => sighting(`s${i}`, i * 2, i * 100));
  assert.deepEqual(ids(groupSightings(drift, GROUPING)), [["s0", "s1", "s2"], ["s3", "s4"]]);
});

test("groupSightings: skips sightings with no location and deleted ones, and sorts by time", () => {
  const events = [
    sighting("late", 10),
    sighting("nowhere", 5, 0, { latitude: null, longitude: null }),
    sighting("gone", 6, 0, { deletedAt: "2026-12-19T21:00:00.000Z" }),
    sighting("early", 0),
  ];
  assert.deepEqual(ids(groupSightings(events, GROUPING)), [["early", "late"]]);
});

test("mapPins never mixes trips, skips deleted trips, and colors trips in date order (FR-36, Q5)", () => {
  const trip = (id, day, extra = {}) => ({
    id,
    startTime: new Date(Date.UTC(2026, 11, day, 19)).toISOString(),
    createdAt: "2026-12-01T00:00:00.000Z",
    deletedAt: null,
    ...extra,
  });
  const trips = [trip("later", 19), trip("gone", 10, { deletedAt: "x" }), trip("empty", 5), trip("first", 1)];
  const events = [
    sighting("a", 0, 0, { tripId: "later" }),
    sighting("b", 1, 0, { tripId: "first" }),
    sighting("c", 2, 0, { tripId: "gone" }),
    sighting("d", 3, 0, { tripId: "empty", latitude: null, longitude: null }),
  ];
  const pins = mapPins(trips, events, { ...GROUPING, colorCount: 30 });
  assert.deepEqual(pins.map((p) => [p.trip.id, p.color, p.events.length]), [["first", 0, 1], ["later", 1, 1]]);
});

test("mapPins: colors start again after colorCount trips (Q5)", () => {
  const trips = Array.from({ length: 32 }, (_, i) => ({
    id: `t${i}`,
    startTime: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
    createdAt: "2026-01-01T00:00:00.000Z",
  }));
  const events = trips.map((t, i) => sighting(`e${i}`, 0, 0, { tripId: t.id }));
  const colors = mapPins(trips, events, { ...GROUPING, colorCount: 30 }).map((p) => p.color);
  assert.deepEqual(colors.slice(28), [28, 29, 0, 1]);
});

test("formatCoords: 5 decimal places, minus for west, and nothing without a location (FR-38, Q7)", () => {
  assert.equal(formatCoords({ latitude: 20.791234567, longitude: -156.512345678 }), "Lat 20.79123, Long -156.51235");
  assert.equal(formatCoords({ latitude: null, longitude: null }), "");
});

test("locatedTripIds lists trips with a visible, located sighting (Q10)", () => {
  const events = [
    sighting("a", 0, 0, { tripId: "here" }),
    sighting("b", 0, 0, { tripId: "nowhere", latitude: null, longitude: null }),
    sighting("c", 0, 0, { tripId: "gone", deletedAt: "x" }),
  ];
  assert.deepEqual([...locatedTripIds(events)], ["here"]);
});

test("hasLocatedSightings ignores deleted sightings and ones without a location (Q3)", () => {
  assert.equal(hasLocatedSightings([sighting("a", 0)]), true);
  assert.equal(hasLocatedSightings([sighting("a", 0, 0, { deletedAt: "x" })]), false);
  assert.equal(hasLocatedSightings([sighting("a", 0, 0, { latitude: null, longitude: null })]), false);
  assert.equal(hasLocatedSightings([]), false);
});

test("largestFit finds the exact edge, and keeps min when nothing fits (spec 009 Q2)", () => {
  for (const edge of [22, 23, 37, 59, 60]) {
    let calls = 0;
    const fits = (size) => (calls++, size <= edge);
    assert.equal(largestFit(fits, { min: 22, max: 60 }), edge);
    assert.ok(calls <= 8, `binary search, not a scan (${calls} tries)`);
  }
  assert.equal(largestFit(() => false, { min: 22, max: 60 }), 22);
  assert.equal(largestFit(() => true, { min: 22, max: 60 }), 60);
  assert.equal(largestFit(() => true, { min: 22, max: 10 }), 22, "a box smaller than the floor keeps the floor");
  assert.equal(largestFit((s) => s <= 30, { min: 20.5, max: 40.9 }), 30, "whole sizes only");
});

test("withGoProNote puts the GoPro words first, once, within 500 characters (spec 009 Q4)", () => {
  assert.equal(GOPRO_NOTE, "GoPro in the water");
  assert.equal(withGoProNote("", GOPRO_NOTE), "GoPro in the water");
  assert.equal(withGoProNote(null, GOPRO_NOTE), "GoPro in the water");
  assert.equal(withGoProNote("  Two whales near the boat ", GOPRO_NOTE), "GoPro in the water. Two whales near the boat");
  assert.equal(withGoProNote("GoPro in the water. Two whales", GOPRO_NOTE), "GoPro in the water. Two whales");
  const long = withGoProNote("x".repeat(500), GOPRO_NOTE);
  assert.equal(long.length, 500);
  assert.ok(long.startsWith("GoPro in the water. x"));
});
