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

/** Open a modal bottom sheet built from `content`; resolves when it closes. */
export function openSheet(content, { label } = {}) {
  const dialog = h("dialog", { class: "sheet", "aria-label": label }, content);
  document.body.append(dialog);
  dialog.showModal();
  return {
    dialog,
    closed: new Promise((resolve) => {
      dialog.addEventListener("close", () => {
        dialog.remove();
        resolve();
      });
    }),
  };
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
