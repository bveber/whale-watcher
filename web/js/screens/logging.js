// Live logging (FR-10 – FR-18, FR-27): 6×2 behavior grid, one tap per event,
// newest-first event list, edit sheet, End trip with a one-extra-tap confirm.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { BEHAVIORS, behaviorLabel } from "../config/behaviors.js";
import { buildEvent, formatClockSeconds, tripTitle, visibleEventsNewestFirst } from "../trips.js";
import { currentCoords, locationStatus, onLocationStatus, startLocation, stopLocation } from "../location.js";
import { allowScreenOff, keepScreenOn } from "../wakelock.js";
import { field, flash, openSheet, sheetHeader, twoTapConfirm } from "../ui.js";

/** Notes save this long after the last keystroke (and immediately on Back). */
const NOTE_SAVE_DELAY_MS = 300;

const GPS_TEXT = {
  off: "",
  waiting: "📍 Finding GPS…",
  on: "📍 GPS on",
  denied: "Location is off: sightings are saved without a position.",
  insecure: "GPS needs a secure (https) page: sightings are saved without a position.",
  unavailable: "This browser has no GPS: sightings are saved without a position.",
};

export async function renderLogging(root, { store }, tripId) {
  const trip = await store.getTrip(tripId);
  if (!trip || trip.status !== "inProgress") {
    // Continuing an ended trip belongs to Review (FR-19), not this screen.
    navigate("/", { replace: true });
    return;
  }

  let events = visibleEventsNewestFirst(await store.listEvents(tripId));

  startLocation();
  keepScreenOn();

  const gps = h("p", { class: "gps", role: "status" });
  const showGps = (status) => {
    gps.textContent = GPS_TEXT[status] ?? "";
    gps.dataset.status = status;
  };
  showGps(locationStatus());
  const unsubscribeGps = onLocationStatus(showGps);

  const error = h("p", { class: "error", role: "alert", hidden: true });
  const count = h("span", { class: "event-count" });
  const list = h("ol", { class: "event-list", "aria-label": "Logged sightings" });
  const empty = h("p", { class: "event-list__empty" }, "Tap a behavior to log it.");

  function renderList() {
    list.replaceChildren(...events.map(eventRow));
    empty.hidden = events.length > 0;
    count.textContent = `${events.length} logged`;
  }

  function eventRow(event) {
    return h(
      "li",
      {},
      h(
        "button",
        { type: "button", class: "event", onclick: () => openEditor(event) },
        h("span", { class: "event__behavior" }, behaviorLabel(event.behaviorType)),
        event.note ? h("span", { class: "event__icon", title: "Has a note", "aria-label": "has note" }, "✎") : null,
        event.latitude !== null ? h("span", { class: "event__icon", title: "Location saved", "aria-label": "location saved" }, "📍") : null,
        h("time", { class: "event__time", datetime: event.timestamp }, formatClockSeconds(event.timestamp)),
      ),
    );
  }

  async function logBehavior(behavior, button) {
    // FR-12: no confirmation. Coordinates come from the last fix, synchronously.
    const event = buildEvent({ tripId, behaviorType: behavior.key, coords: currentCoords() });
    flash(button);
    try {
      await store.addEvent(event); // committed before it is shown (NFR-4)
      events = visibleEventsNewestFirst([event, ...events]);
      error.hidden = true;
      renderList();
    } catch {
      error.textContent = `Couldn't save "${behavior.label}". Please tap it again.`;
      error.hidden = false;
    }
  }

  function replaceEvent(updated) {
    events = visibleEventsNewestFirst(events.map((e) => (e.id === updated.id ? updated : e)));
    renderList();
  }

  function openEditor(event) {
    const behaviorSelect = h(
      "select",
      { id: "edit-behavior" },
      BEHAVIORS.map((b) => h("option", { value: b.key, selected: b.key === event.behaviorType }, b.label)),
      // Keep an old key selectable if it was removed from the config.
      BEHAVIORS.some((b) => b.key === event.behaviorType) ? null : h("option", { value: event.behaviorType, selected: true }, event.behaviorType),
    );
    const note = h("textarea", { id: "edit-note", rows: 3, maxlength: "500", placeholder: "Optional note" });
    note.value = event.note ?? "";
    const status = h("span", { class: "sheet__status", role: "status" });

    // Auto-save: every change is written straight away (the note after a short
    // pause in typing). Writes are chained so they land in order.
    let saving = Promise.resolve();
    let noteTimer = null;
    let deleted = false;

    function save(changes) {
      status.textContent = "Saving…";
      status.dataset.state = "saving";
      saving = saving
        .then(() => store.updateEvent(event.id, changes))
        .then((updated) => {
          replaceEvent(updated);
          status.textContent = "Saved ✓";
          status.dataset.state = "saved";
        })
        .catch((err) => {
          console.error(err);
          status.textContent = "Couldn't save";
          status.dataset.state = "error";
        });
      return saving;
    }

    function flushNote() {
      if (noteTimer === null || deleted) return saving;
      clearTimeout(noteTimer);
      noteTimer = null;
      return save({ note: note.value });
    }

    behaviorSelect.addEventListener("change", () => save({ behaviorType: behaviorSelect.value }));
    note.addEventListener("input", () => {
      clearTimeout(noteTimer);
      status.textContent = "";
      noteTimer = setTimeout(flushNote, NOTE_SAVE_DELAY_MS);
    });
    note.addEventListener("blur", flushNote);
    // App backgrounded or closed mid-typing: save now rather than after the delay.
    const onHide = () => {
      if (document.visibilityState === "hidden") flushNote();
    };
    document.addEventListener("visibilitychange", onHide);

    const deleteButton = h("button", { type: "button", class: "btn btn--danger" }, "Delete sighting");
    const sheet = openSheet(
      [
        sheetHeader(`Sighting · ${formatClockSeconds(event.timestamp)}`, () => sheet.dialog.close(), status),
        h(
          "div",
          { class: "form" },
          field("Behavior", behaviorSelect),
          field("Note", note),
          h("p", { class: "sheet__hint" }, "Changes save automatically."),
          deleteButton,
        ),
      ],
      { label: "Edit sighting" },
    );
    sheet.closed.then(() => {
      document.removeEventListener("visibilitychange", onHide);
      flushNote();
    });

    twoTapConfirm(deleteButton, {
      armedLabel: "Tap again to delete",
      onConfirm: async () => {
        deleted = true;
        clearTimeout(noteTimer);
        noteTimer = null;
        await saving;
        await store.deleteEvent(event.id);
        events = events.filter((e) => e.id !== event.id);
        renderList();
        sheet.dialog.close();
      },
    });
  }

  const endButton = h("button", { type: "button", class: "btn btn--end" }, "End trip");
  const disarmEnd = twoTapConfirm(endButton, {
    armedLabel: "Tap again to end",
    onConfirm: async () => {
      await store.endTrip(tripId);
      navigate("/", { replace: true });
    },
  });

  const grid = h(
    "div",
    { class: "behavior-grid", role: "group", "aria-label": "Log a behavior" },
    BEHAVIORS.map((behavior) => {
      const button = h("button", { type: "button", class: "behavior", dataset: { key: behavior.key } }, behavior.label);
      button.addEventListener("click", () => logBehavior(behavior, button));
      return button;
    }),
  );

  renderList();
  root.replaceChildren(
    h(
      "main",
      { class: "screen screen--logging" },
      h(
        "header",
        { class: "screen__header" },
        h("button", { type: "button", class: "link-back", onclick: () => navigate("/") }, "‹ Home"),
        h("h1", { class: "screen__title" }, tripTitle(trip)),
        endButton,
      ),
      grid,
      h("div", { class: "log-meta" }, gps, count),
      error,
      h("section", { class: "event-list-wrap" }, empty, list),
    ),
  );

  return () => {
    unsubscribeGps();
    disarmEnd();
    stopLocation();
    allowScreenOff();
    document.querySelectorAll("dialog.sheet").forEach((d) => d.close());
  };
}
