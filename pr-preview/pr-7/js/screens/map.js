// Map of sightings in Review (spec 008, FR-36, FR-37): the trips on the trip
// list (a year, or its starred trips), or one trip. Sightings are grouped into
// pins by trip, time and place; tapping a pin lists its sightings and opens the trip.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { behaviorLabel } from "../config/behaviors.js";
import { GROUPING, TILES, TRIP_COLORS } from "../config/map.js";
import {
  formatClockSeconds,
  formatTripDate,
  mapPins,
  sightingCount,
  starredOnly,
  tripTitle,
  tripsForYear,
} from "../trips.js";
import { openSheet, sheetHeader } from "../ui.js";
import { closeSheets } from "../event-editor.js";
import { FROM_REVIEW, listPath } from "./review.js";

/** Zoom for a map with a single pin: about 2 km across on a phone. */
const SINGLE_PIN_ZOOM = 14;

let leafletLoading = null;

/** Leaflet (D-010) is loaded only when a map opens, so the rest of the app starts as fast as before. */
function loadLeaflet() {
  const load = (el) =>
    new Promise((resolve, reject) => {
      el.addEventListener("load", resolve, { once: true });
      el.addEventListener("error", () => reject(new Error(`Couldn't load ${el.src ?? el.href}`)), { once: true });
      document.head.append(el);
    });
  leafletLoading ??= Promise.all([
    load(h("link", { rel: "stylesheet", href: "vendor/leaflet/leaflet.css" })),
    load(h("script", { src: "vendor/leaflet/leaflet.js" })),
  ]).then(
    () => window.L,
    (err) => {
      leafletLoading = null;
      throw err;
    },
  );
  return leafletLoading;
}

/** `{ year, starred }` for the trip list's trips, or `{ tripId }` for one trip. */
export async function renderMap(root, { store }, { year, starred = false, tripId }) {
  let trips, events, title, backPath;
  if (tripId) {
    const trip = await store.getTrip(tripId);
    if (!trip) {
      navigate("/review", { replace: true });
      return;
    }
    trips = [trip];
    events = await store.listEvents(tripId);
    title = tripTitle(trip);
    backPath = `/trips/${tripId}`;
  } else {
    const [all, allEvents] = await Promise.all([store.listTrips(), store.listAllEvents()]);
    const yearTrips = tripsForYear(all, Number(year));
    trips = starred ? starredOnly(yearTrips) : yearTrips;
    events = allEvents;
    title = `Map · ${year}`;
    backPath = listPath(year, starred);
  }
  const pins = mapPins(trips, events, { ...GROUPING, colorCount: TRIP_COLORS.length });

  function back() {
    if (history.state?.fromReview) history.back();
    else navigate(backPath, { replace: true });
  }

  const offline = h(
    "p",
    { class: "screen__note", role: "status", hidden: navigator.onLine },
    "The map needs signal. Your pins are still here.",
  );
  const error = h("p", { class: "error", role: "alert", hidden: true });
  const mapEl = h("div", { class: "map", "aria-label": "Map" });

  root.replaceChildren(
    h(
      "main",
      { class: "screen map-screen" },
      h(
        "header",
        { class: "screen__header" },
        h("button", { type: "button", class: "link-back", onclick: back }, "‹ Back"),
        h("h1", { class: "screen__title" }, title),
      ),
      offline,
      error,
      pins.length ? mapEl : h("p", { class: "empty__text" }, "No sightings with a location."),
    ),
  );
  if (!pins.length) return;

  const showOffline = () => (offline.hidden = false);
  const hideOffline = () => (offline.hidden = true);
  window.addEventListener("offline", showOffline);

  let map = null;
  const cleanup = () => {
    window.removeEventListener("offline", showOffline);
    closeSheets();
    map?.remove();
  };

  let L;
  try {
    L = await loadLeaflet();
  } catch (err) {
    console.error(err);
    error.textContent = "Couldn't open the map. Please go back and try again.";
    error.hidden = false;
    return cleanup;
  }

  map = L.map(mapEl, { zoomSnap: 0.5 });
  // The view comes first: markers only get their element once the map has one.
  const points = pins.map((pin) => [pin.latitude, pin.longitude]);
  if (points.length === 1) map.setView(points[0], SINGLE_PIN_ZOOM);
  else map.fitBounds(points, { padding: [48, 48], maxZoom: 16 });
  map.attributionControl.setPrefix(false); // just the © OpenStreetMap credit their rules require
  L.tileLayer(TILES.url, { maxZoom: TILES.maxZoom, attribution: TILES.credit })
    .on("tileerror", showOffline)
    .on("tileload", hideOffline)
    .addTo(map);

  for (const pin of pins) {
    const color = TRIP_COLORS[pin.color];
    const label = `${tripTitle(pin.trip)}, ${sightingCount(pin.events.length)}`;
    const style = `background:${color.fill};color:${color.text}`;
    const dot = h("span", { class: "map-pin__dot", style }, String(pin.events.length));
    const icon = L.divIcon({ className: "map-pin", html: dot, iconSize: [48, 48] });
    const marker = L.marker([pin.latitude, pin.longitude], { icon, title: label, riseOnHover: true }).addTo(map);
    marker.getElement().setAttribute("aria-label", label);
    marker.on("click", () => openPin(pin));
  }

  return cleanup;
}

/** The pin panel: which trip, each sighting with its time (spec 008 Q12), and Open trip. */
function openPin(pin) {
  const { trip } = pin;
  // groupSightings already keeps a pin's sightings oldest first.
  const rows = pin.events.map((event) =>
    h(
      "li",
      { class: "pin-sighting" },
      h("time", { class: "sighting__time", datetime: event.timestamp }, formatClockSeconds(event.timestamp)),
      h("span", { class: "sighting__behavior" }, behaviorLabel(event.behaviorType)),
    ),
  );

  async function openTrip() {
    sheet.dialog.close();
    await sheet.closed; // let the sheet's history entry go first
    navigate(`/trips/${trip.id}`, { state: FROM_REVIEW });
  }

  const sheet = openSheet(
    [
      sheetHeader(tripTitle(trip), () => sheet.dialog.close()),
      h("p", { class: "sheet__message" }, `${formatTripDate(trip.startTime)} · ${sightingCount(pin.events.length)}`),
      h("ol", { class: "pin-sightings", "aria-label": "Sightings" }, rows),
      h(
        "div",
        { class: "sheet__actions" },
        h("button", { type: "button", class: "btn btn--primary", onclick: openTrip }, "Open trip"),
      ),
    ],
    { label: tripTitle(trip) },
  );
}
