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

/**
 * Build a new in-progress trip. The date is always today's (FR-7); `time` is
 * the scheduled "HH:MM" start, not the moment the button was tapped.
 */
export function buildTrip({ boatName, time, now = new Date(), id = newId() }) {
  const name = String(boatName ?? "").trim();
  if (!name) throw new Error("Boat name is required");
  const match = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  if (!match) throw new Error(`Invalid start time: ${time}`);

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(match[1]), Number(match[2]));
  const stamp = now.toISOString();
  return {
    id,
    boatName: name,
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

export function formatClockSeconds(iso, locale) {
  return new Date(iso).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", second: "2-digit" });
}

export function tripTitle(trip, locale) {
  return `${trip.boatName} · ${formatClock(trip.startTime, locale)}`;
}
