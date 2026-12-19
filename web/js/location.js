// Background GPS fix for tagging events (FR-27).
//
// While a trip is being logged we keep a watch running and remember the
// latest fix. Logging an event reads that fix synchronously, so a tap never
// waits on GPS (NFR-2). Stale or missing fixes give null coordinates.

import { coordsFromFix } from "./trips.js";

let watchId = null;
let lastFix = null;
let status = "off"; // off | waiting | on | denied | insecure | unavailable
const listeners = new Set();

function setStatus(next) {
  if (next !== status) {
    status = next;
    listeners.forEach((fn) => fn(status));
  }
}

/** Start watching position. The first call triggers the browser's permission prompt. */
export function startLocation() {
  if (watchId !== null) return;
  if (!("geolocation" in navigator)) {
    setStatus("unavailable");
    return;
  }
  if (!window.isSecureContext) {
    // Browsers refuse GPS on plain-HTTP pages (e.g. the dev server's LAN URL).
    setStatus("insecure");
    return;
  }
  setStatus("waiting");
  watchId = navigator.geolocation.watchPosition(
    (position) => {
      lastFix = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        timestamp: Date.now(),
      };
      setStatus("on");
    },
    (error) => {
      setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "waiting");
    },
    { enableHighAccuracy: true, maximumAge: 10_000 },
  );
}

export function stopLocation() {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
  lastFix = null;
  setStatus("off");
}

/** Coordinates for an event logged right now: never blocks, never backfills. */
export function currentCoords() {
  return coordsFromFix(lastFix);
}

export function locationStatus() {
  return status;
}

export function onLocationStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
