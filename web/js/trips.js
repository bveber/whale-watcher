// Pure trip/event logic: no DOM, no storage. Unit-tested in tests/trips.test.mjs.

/**
 * New random (v4) UUID. crypto.randomUUID() only exists on HTTPS/localhost
 * pages, but the app is also opened over plain HTTP on a LAN address during
 * development (DEV_SETUP §3.4), so fall back to crypto.getRandomValues(),
 * which works everywhere.
 */
export function newId(cryptoImpl = globalThis.crypto) {
  if (typeof cryptoImpl.randomUUID === "function") return cryptoImpl.randomUUID();
  const bytes = cryptoImpl.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A GPS fix older than this is not "current" and is not stored (FR-27). */
export const MAX_FIX_AGE_MS = 30_000;

/** A crew name as stored: trimmed, or null when blank (FR-29). */
export function crewName(name) {
  const trimmed = String(name ?? "").trim();
  return trimmed || null;
}

/** Trip notes are capped at this many characters (spec 007 Q6). */
export const TRIP_NOTES_MAX = 1000;

/** Trip notes as stored: trimmed and capped, or null when blank (FR-34). */
export function tripNotes(text) {
  const trimmed = String(text ?? "").trim().slice(0, TRIP_NOTES_MAX).trim();
  return trimmed || null;
}

/** A sighting's note is capped at this many characters (the edit sheet's box). */
export const EVENT_NOTE_MAX = 500;

/**
 * The note after "GoPro in the water" is tapped (spec 009 Q4): the GoPro words
 * first, then anything already typed. Tapping it twice doesn't repeat them.
 */
export function withGoProNote(note, gopro) {
  const typed = String(note ?? "").trim();
  if (typed.startsWith(gopro)) return typed;
  return (typed ? `${gopro}. ${typed}` : gopro).slice(0, EVENT_NOTE_MAX).trim();
}

/**
 * Build a new in-progress trip. The date is always today's (FR-7); `time` is
 * the scheduled "HH:MM" start, not the moment the button was tapped.
 */
export function buildTrip({ boatName, time, captain, mate, now = new Date(), id = newId() }) {
  const name = String(boatName ?? "").trim();
  if (!name) throw new Error("Boat name is required");
  const match = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  if (!match) throw new Error(`Invalid start time: ${time}`);

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(match[1]), Number(match[2]));
  const stamp = now.toISOString();
  return {
    id,
    boatName: name,
    captain: crewName(captain),
    mate: crewName(mate),
    starred: false,
    notes: null,
    startTime: start.toISOString(),
    createdAt: stamp,
    endedAt: null,
    status: "inProgress",
    updatedAt: stamp,
    deletedAt: null,
  };
}

/** Coordinates from the latest GPS fix, or nulls if there is none or it is stale. */
export function coordsFromFix(fix, now = Date.now(), maxAgeMs = MAX_FIX_AGE_MS) {
  if (!fix || now - fix.timestamp > maxAgeMs) {
    return { latitude: null, longitude: null };
  }
  return { latitude: fix.latitude, longitude: fix.longitude };
}

/** Build a new event for a one-tap behavior log (FR-12, FR-13, FR-27). */
export function buildEvent({ tripId, behaviorType, coords, now = new Date(), id = newId() }) {
  const stamp = now.toISOString();
  return {
    id,
    tripId,
    behaviorType,
    timestamp: stamp,
    latitude: coords?.latitude ?? null,
    longitude: coords?.longitude ?? null,
    note: null,
    createdAt: stamp,
    updatedAt: stamp,
    deletedAt: null,
  };
}

/** Visible events, most recent first (FR-14). */
export function visibleEventsNewestFirst(events) {
  return events
    .filter((event) => !event.deletedAt)
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : a.timestamp > b.timestamp ? -1 : 0));
}

/** Current local time rounded down to 5 minutes, as "HH:MM" (default for "Other"). */
export function defaultStartTime(now = new Date()) {
  const minutes = Math.floor(now.getMinutes() / 5) * 5;
  return `${String(now.getHours()).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** "HH:MM" -> locale display, e.g. "9:30 AM". */
export function formatSlot(time, locale) {
  const [h, m] = time.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

export function formatClock(iso, locale) {
  return new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

/** When trips were last saved online (Backup screen): "9:52 AM" today, otherwise "Dec 18, 9:52 AM". */
export function formatSavedAt(iso, now = new Date(), locale) {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return formatClock(iso, locale);
  return `${date.toLocaleDateString(locale, { month: "short", day: "numeric" })}, ${formatClock(iso, locale)}`;
}

export function formatClockSeconds(iso, locale) {
  return new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

export function tripTitle(trip, locale) {
  return `${trip.boatName} · ${formatClock(trip.startTime, locale)}`;
}

/** "Capt. Clint · Mate Bree", only the parts that are set, or "" (FR-29). Older trips have no crew fields. */
export function crewLine(trip) {
  return [trip.captain && `Capt. ${trip.captain}`, trip.mate && `Mate ${trip.mate}`].filter(Boolean).join(" · ");
}

/** The first line of a trip's notes, for its card (spec 007 Q3); "" when there are none. */
export function notesPreview(notes) {
  return String(notes ?? "").trim().split("\n")[0].trim();
}

// ---------- Review (spec 005) ----------

/** The local year a trip belongs to: that of its start time. */
export function tripYear(trip) {
  return new Date(trip.startTime).getFullYear();
}

/**
 * Years for the Review dropdown (OQ-9): the current year plus every year with
 * trips, newest first. `alsoInclude` keeps the year being viewed listed even
 * once its last trip is deleted.
 */
export function yearOptions(trips, now = new Date(), alsoInclude) {
  const years = new Set([now.getFullYear(), ...trips.map(tripYear)]);
  if (Number.isInteger(alsoInclude)) years.add(alsoInclude);
  return [...years].sort((a, b) => b - a);
}

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const newestFirst = (a, b) => compare(b.startTime, a.startTime) || compare(b.createdAt, a.createdAt);

/** One year's trips, newest first by start time, then by creation time. */
export function tripsForYear(trips, year) {
  return trips.filter((trip) => tripYear(trip) === year).sort(newestFirst);
}

/** Only the starred trips, for Starred only (FR-21, spec 007 Q8). Older trips have no star. */
export function starredOnly(trips) {
  return trips.filter((trip) => trip.starred === true);
}

/** Map of trip id -> number of sightings that aren't deleted. */
export function countVisibleEvents(events) {
  const counts = new Map();
  for (const event of events) {
    if (!event.deletedAt) counts.set(event.tripId, (counts.get(event.tripId) ?? 0) + 1);
  }
  return counts;
}

/** Visible events, oldest first: trip detail reads as a timeline (Q3). */
export function eventsOldestFirst(events) {
  return visibleEventsNewestFirst(events).reverse();
}

/** "Sat, Dec 19" */
export function formatTripDate(iso, locale) {
  return new Date(iso).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" });
}

export function sightingCount(n) {
  return `${n} ${n === 1 ? "sighting" : "sightings"}`;
}

// ---------- Map and locations (spec 008) ----------

const EARTH_RADIUS_M = 6_371_000;

/** Great-circle (haversine) distance in meters between two { latitude, longitude }. */
export function distanceMeters(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(s));
}

const hasLocation = (event) => event.latitude != null && event.longitude != null;

/** Whether any visible sighting has a location: Show on map only appears then (spec 008 Q3). */
export function hasLocatedSightings(events) {
  return events.some((event) => !event.deletedAt && hasLocation(event));
}

/** Ids of the trips with a visible, located sighting: the cards that get Show on map (spec 008 Q10). */
export function locatedTripIds(events) {
  return new Set(events.filter((event) => !event.deletedAt && hasLocation(event)).map((event) => event.tripId));
}

/**
 * One trip's visible, located sightings in pin groups (FR-37, spec 008 Q4). A
 * sighting joins the current group if it is within `radiusM` of the group's
 * first sighting and at most `gapMs` after its last one. Measuring from the
 * first sighting stops a slowly drifting boat stretching one pin forever.
 */
export function groupSightings(events, { radiusM, gapMs }) {
  const groups = [];
  let group = null;
  for (const event of eventsOldestFirst(events).filter(hasLocation)) {
    const near = group && distanceMeters(group, event) <= radiusM;
    if (near && Date.parse(event.timestamp) - Date.parse(group.last) <= gapMs) {
      group.events.push(event);
      group.last = event.timestamp;
    } else {
      const { latitude, longitude, timestamp } = event;
      group = { latitude, longitude, last: timestamp, events: [event] };
      groups.push(group);
    }
  }
  return groups;
}

/**
 * Pins for the trips on a map (FR-36, FR-37). Groups never mix trips. Trips
 * with a pin get a color index in date order, starting again after
 * `colorCount` (spec 008 Q5).
 */
export function mapPins(trips, events, { radiusM, gapMs, colorCount }) {
  const byTrip = new Map();
  for (const event of events) {
    if (!byTrip.has(event.tripId)) byTrip.set(event.tripId, []);
    byTrip.get(event.tripId).push(event);
  }
  const oldestFirst = trips
    .filter((trip) => !trip.deletedAt)
    .sort((a, b) => compare(a.startTime, b.startTime) || compare(a.createdAt, b.createdAt));

  const pins = [];
  let colored = 0;
  for (const trip of oldestFirst) {
    const groups = groupSightings(byTrip.get(trip.id) ?? [], { radiusM, gapMs });
    if (!groups.length) continue;
    const color = colored++ % colorCount;
    for (const group of groups) pins.push({ ...group, trip, color });
  }
  return pins;
}

/** "Lat 20.79123, Long -156.51234" for Happywhale (FR-38, spec 008 Q7), or "" with no location. */
export function formatCoords(event) {
  if (!hasLocation(event)) return "";
  return `Lat ${event.latitude.toFixed(5)}, Long ${event.longitude.toFixed(5)}`;
}

// ---------- Behavior labels (spec 009) ----------

/**
 * The largest whole size from `min` to `max` for which `fits(size)` is true,
 * assuming bigger never fits better. `min` when nothing fits: the floor
 * (spec 009 Q2: never smaller than before).
 */
export function largestFit(fits, { min, max }) {
  let lo = Math.ceil(min);
  let hi = Math.floor(max);
  if (hi <= lo || !fits(lo)) return lo;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// ---------- Cloud backup (spec 003) ----------

/** A downloaded record replaces the phone's copy only if it was changed later (FR-32). */
export function remoteWins(remote, local) {
  return !local || remote.updatedAt > local.updatedAt;
}

/**
 * Whether a trip is this phone's: the phone that started or last continued it.
 * With one shared logbook, each phone has its own trip in progress (spec 003
 * Q16, D-008). Trips from before then have no phoneId and count as this phone's.
 */
export function onThisPhone(trip, phoneId) {
  return !trip.phoneId || trip.phoneId === phoneId;
}

/**
 * This phone's trips to end when more than one of them is in progress, for
 * example after a download: all but the one started or continued most
 * recently (D-004, D-008). Other phones' trips are left alone.
 */
export function extraInProgress(trips, phoneId) {
  const active = trips.filter((trip) => trip.status === "inProgress" && !trip.deletedAt && onThisPhone(trip, phoneId));
  active.sort((a, b) => compare(b.updatedAt, a.updatedAt) || compare(b.createdAt, a.createdAt));
  return active.slice(1);
}
