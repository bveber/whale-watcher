// Shared UI pieces: screen header, bottom sheets, tap feedback, two-tap confirm.

import { h } from "./dom.js";
import { navigate } from "./router.js";

/** Screen header with an optional back link. */
export function screenHeader(title, { backTo, actions } = {}) {
  return h(
    "header",
    { class: "screen__header" },
    backTo ? h("button", { type: "button", class: "link-back", onclick: () => navigate(backTo) }, "‹ Back") : null,
    h("h1", { class: "screen__title" }, title),
    actions ?? null,
  );
}

/** Labelled form field. The label names only its control (`for` + `id`). */
export function field(labelText, control) {
  return h("div", { class: "field" }, h("label", { class: "field__label", for: control.id }, labelText), control);
}

let sheetCount = 0;

/**
 * Open a modal bottom sheet built from `content`; `closed` resolves when it
 * closes. Besides its own buttons, a sheet closes on:
 *   - the browser/phone Back gesture (a history entry is pushed for it, so
 *     Back closes the sheet instead of leaving the screen), and
 *   - a tap on the dimmed backdrop.
 */
export function openSheet(content, { label } = {}) {
  const id = ++sheetCount;
  const dialog = h("dialog", { class: "sheet", "aria-label": label }, h("div", { class: "sheet__body" }, content));
  document.body.append(dialog);
  dialog.showModal();

  history.pushState({ sheet: id }, "");
  const onPopState = () => {
    if (dialog.open) dialog.close();
  };
  window.addEventListener("popstate", onPopState);

  // The dialog itself has no padding, so a click whose target is the dialog
  // element landed on the backdrop.
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  return {
    dialog,
    closed: new Promise((resolve) => {
      dialog.addEventListener("close", () => {
        window.removeEventListener("popstate", onPopState);
        dialog.remove();
        if (history.state?.sheet === id) {
          // Closed by a button: drop our history entry so Back still means
          // "leave screen". history.back() is async, so resolve only once it
          // has landed; otherwise a navigation right after closing (e.g.
          // "Resume instead") would be undone by the late back step.
          window.addEventListener("popstate", () => resolve(), { once: true });
          history.back();
        } else {
          resolve();
        }
      });
    }),
  };
}

/** Sheet header: a clear "‹ Back" that closes the sheet, a title, and optional status. */
export function sheetHeader(title, onBack, status) {
  return h(
    "div",
    { class: "sheet__header" },
    h("button", { type: "button", class: "link-back", onclick: onBack }, "‹ Back"),
    h("h2", { class: "sheet__title" }, title),
    status ?? null,
  );
}

/** Sheet with a few choices. Resolves to the chosen value, or null if cancelled. */
export async function choiceSheet({ title, message, choices }) {
  let chosen = null;
  const buttons = choices.map((choice) =>
    h(
      "button",
      {
        type: "button",
        class: `btn ${choice.primary ? "btn--primary" : "btn--secondary"}`,
        onclick: () => {
          chosen = choice.value;
          sheet.dialog.close();
        },
      },
      choice.label,
    ),
  );
  const sheet = openSheet(
    [
      h("h2", { class: "sheet__title" }, title),
      message ? h("p", { class: "sheet__message" }, message) : null,
      h("div", { class: "sheet__actions" }, buttons, h("button", { type: "button", class: "btn btn--text", onclick: () => sheet.dialog.close() }, "Cancel")),
    ],
    { label: title },
  );
  await sheet.closed;
  return chosen;
}

/** Brief visual confirmation on tap (iOS web apps can't vibrate). */
export function flash(el) {
  el.classList.remove("is-flash");
  void el.offsetWidth; // restart the animation on rapid repeat taps
  el.classList.add("is-flash");
}

/**
 * Make `button` require a second tap within `ms` (FR-18 style confirm).
 * Returns a cleanup function.
 */
export function twoTapConfirm(button, { armedLabel, onConfirm, ms = 3000 }) {
  const idleLabel = button.textContent;
  let timer = null;

  function disarm() {
    clearTimeout(timer);
    timer = null;
    button.textContent = idleLabel;
    button.classList.remove("is-armed");
  }

  button.addEventListener("click", () => {
    if (timer === null) {
      button.textContent = armedLabel;
      button.classList.add("is-armed");
      timer = setTimeout(disarm, ms);
      return;
    }
    disarm();
    onConfirm();
  });
  return disarm;
}

/**
 * Saving for screens with no Save button (simple-ux rule 14), shared by trip
 * detail and the Trip ended sheet. `now(write)` saves at once (a tap);
 * `later(write)` waits for a pause in typing. Writes run in order, and one
 * still waiting is saved before another starts, or when the app is hidden.
 * Show `status` next to "Changes save automatically." and call `stop()` when
 * the screen or sheet closes. `flush()` resolves to whether the last save worked.
 */
export function autoSaver({ delayMs = 300 } = {}) {
  const status = h("span", { class: "sheet__status", role: "status" });
  let saving = Promise.resolve(true);
  let pending = null;
  let timer = null;

  function run(write) {
    status.textContent = "Saving…";
    status.dataset.state = "saving";
    saving = saving.then(write).then(
      () => {
        // Not while another change still waits to be saved: "Saved ✓" would be untrue.
        if (!pending) {
          status.textContent = "Saved ✓";
          status.dataset.state = "saved";
        }
        return true;
      },
      (err) => {
        console.error(err);
        status.textContent = "Couldn't save";
        status.dataset.state = "error";
        return false;
      },
    );
    return saving;
  }

  function flush() {
    clearTimeout(timer);
    timer = null;
    const write = pending;
    pending = null;
    return write ? run(write) : saving;
  }

  const onHide = () => {
    if (document.visibilityState === "hidden") flush();
  };
  document.addEventListener("visibilitychange", onHide);

  return {
    status,
    now(write) {
      flush();
      return run(write);
    },
    later(write) {
      if (pending && pending !== write) flush();
      clearTimeout(timer);
      pending = write;
      status.textContent = "";
      timer = setTimeout(flush, delayMs);
    },
    flush,
    stop() {
      document.removeEventListener("visibilitychange", onHide);
      return flush();
    },
  };
}
