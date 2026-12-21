// Edit sheet for one sighting (FR-15, FR-16), shared by the logging screen and
// trip detail (spec 005), and the pop-up after Other (FR-39, spec 009). Every
// change saves automatically; there is no Save button. Only the behavior, the
// note and deletion can change: a sighting's time and GPS location are never
// edited (OQ-8, spec 005).

import { h } from "./dom.js";
import { BEHAVIORS, GOPRO_NOTE, behaviorLabel } from "./config/behaviors.js";
import { EVENT_NOTE_MAX, formatClockSeconds, withGoProNote } from "./trips.js";
import { autoSaver, field, openSheet, sheetHeader, twoTapConfirm } from "./ui.js";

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
  const note = h("textarea", { id: "edit-note", rows: 3, maxlength: String(EVENT_NOTE_MAX), placeholder: "Optional note" });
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

/**
 * The pop-up after Other is logged (FR-39, spec 009): one tap on GoPro in the
 * water, or a typed note. The sighting is already saved, so closing it any
 * way keeps a plain Other. onChange(updated) is called after each saved change.
 */
export function openOtherSheet({ store, event, onChange }) {
  const saver = autoSaver();
  // No autofocus: the keyboard would cover the GoPro button (spec 009 Q6).
  const note = h("textarea", { id: "other-note", rows: 2, maxlength: String(EVENT_NOTE_MAX) });
  const saveNote = (text) => store.updateEvent(event.id, { note: text }).then(onChange);
  const saveTyped = () => saveNote(note.value);
  note.addEventListener("input", () => saver.later(saveTyped));
  note.addEventListener("blur", () => saver.flush());

  const close = () => sheet.dialog.close();
  const gopro = h("button", { type: "button", class: "btn btn--primary" }, GOPRO_NOTE);
  gopro.addEventListener("click", () => {
    saver.now(() => saveNote(withGoProNote(note.value, GOPRO_NOTE)));
    close();
  });

  const title = `${behaviorLabel(event.behaviorType)} · ${formatClockSeconds(event.timestamp)}`;
  const sheet = openSheet(
    [
      sheetHeader(title, close, saver.status),
      h(
        "div",
        { class: "form" },
        gopro,
        field("What did you see? (optional)", note),
        h("p", { class: "sheet__hint" }, "Changes save automatically."),
        h("button", { type: "button", class: "btn btn--secondary", onclick: close }, "Done"),
      ),
    ],
    { label: "Other" },
  );
  sheet.closed.then(() => saver.stop());
}

/** Close any open sheet: call from a screen's cleanup when leaving it. */
export function closeSheets() {
  document.querySelectorAll("dialog.sheet").forEach((d) => d.close());
}
