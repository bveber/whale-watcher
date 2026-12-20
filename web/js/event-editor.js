// Edit sheet for one sighting (FR-15, FR-16), shared by the logging screen and
// trip detail (spec 005). Every change saves automatically; there is no Save
// button. Only the behavior, the note and deletion can change: a sighting's
// time and GPS location are never edited (OQ-8, spec 005).

import { h } from "./dom.js";
import { BEHAVIORS, behaviorLabel } from "./config/behaviors.js";
import { formatClockSeconds } from "./trips.js";
import { field, openSheet, sheetHeader, twoTapConfirm } from "./ui.js";

/** Notes save this long after the last keystroke (and immediately on Back). */
const NOTE_SAVE_DELAY_MS = 300;

/**
 * Open the edit sheet for `event`.
 *   onChange(updated) is called after each saved change;
 *   onDelete(event) after the sighting has been deleted.
 */
export function openEventEditor({ store, event, onChange, onDelete }) {
  const behaviorSelect = h(
    "select",
    { id: "edit-behavior" },
    BEHAVIORS.map((b) => h("option", { value: b.key, selected: b.key === event.behaviorType }, b.label)),
    // A retired behavior stays selectable on its old sightings only (spec 006 Q8).
    BEHAVIORS.some((b) => b.key === event.behaviorType)
      ? null
      : h("option", { value: event.behaviorType, selected: true }, behaviorLabel(event.behaviorType)),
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
        onChange(updated);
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
      onDelete(event);
      sheet.dialog.close();
    },
  });
}

/** Close any open sheet: call from a screen's cleanup when leaving it. */
export function closeSheets() {
  document.querySelectorAll("dialog.sheet").forEach((d) => d.close());
}
