// The star button and the Trip notes box (FR-34, FR-35, spec 007), shared by
// the Trip ended sheet and trip detail. Both save through the caller's
// autoSaver: the star at once, the notes after a pause in typing.

import { h } from "./dom.js";
import { TRIP_NOTES_MAX, countVisibleEvents, sightingCount, tripTitle } from "./trips.js";
import { autoSaver, field, openSheet, sheetHeader } from "./ui.js";

/** A toggle button labelled by its state as well as its color (simple-ux rule 10). */
export function starToggle({ on, offLabel, onLabel, onToggle }) {
  const button = h("button", { type: "button", class: "btn btn--secondary btn--star" });
  const show = () => {
    button.textContent = on ? onLabel : offLabel;
    button.setAttribute("aria-pressed", String(on));
    button.classList.toggle("is-on", on);
  };
  button.addEventListener("click", () => {
    on = !on;
    show();
    onToggle(on);
  });
  show();
  return button;
}

/** The star button and Trip notes box for `trip`, saving through `saver` (an autoSaver). */
export function tripExtras({ trip, saver, store }) {
  const star = starToggle({
    on: Boolean(trip.starred),
    offLabel: "☆ Star this trip",
    onLabel: "★ Starred",
    onToggle: (starred) => saver.now(() => store.updateTripExtras(trip.id, { starred })),
  });

  const notes = h("textarea", {
    id: "trip-notes",
    rows: 3,
    maxlength: String(TRIP_NOTES_MAX),
    placeholder: "e.g. Calm sea, lots of breaches",
  });
  notes.value = trip.notes ?? "";
  const saveNotes = () => store.updateTripExtras(trip.id, { notes: notes.value });
  notes.addEventListener("input", () => saver.later(saveNotes));
  notes.addEventListener("blur", () => saver.flush());

  return { el: h("div", { class: "trip-extras" }, star, field("Trip notes (optional)", notes)) };
}

/**
 * The Trip ended sheet, shown on Home right after End trip (FR-17, spec 007
 * Q2). The trip is already ended and saved, so closing it at once loses nothing.
 */
export async function openTripEnded(store, tripId) {
  const [trip, events] = await Promise.all([store.getTrip(tripId), store.listEvents(tripId)]);
  if (!trip) return;
  const count = countVisibleEvents(events).get(trip.id) ?? 0;
  const saver = autoSaver();
  const extras = tripExtras({ trip, saver, store });
  const sheet = openSheet(
    [
      sheetHeader("Trip ended", () => sheet.dialog.close(), saver.status),
      h(
        "div",
        { class: "form" },
        h("p", { class: "sheet__message" }, `${tripTitle(trip)} · ${sightingCount(count)}`),
        extras.el,
        h("p", { class: "sheet__hint" }, "Changes save automatically. You can change these later in Review."),
        h("button", { type: "button", class: "btn btn--primary", onclick: () => sheet.dialog.close() }, "Done"),
      ),
    ],
    { label: "Trip ended" },
  );
  sheet.closed.then(() => saver.stop());
}
