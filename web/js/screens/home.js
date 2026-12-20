// Home screen (FR-1, FR-2): Resume trip (if one is in progress), Log a trip, Review (spec 005),
// and one small backup line under them (FR-33). Right after End trip, the Trip ended sheet (spec 007).

import { backupLine } from "../cloud/sync.js";
import { h } from "../dom.js";
import { navigate } from "../router.js";
import { tripTitle } from "../trips.js";
import { dismissInstallBanner, shouldShowInstallBanner } from "../safety.js";
import { choiceSheet } from "../ui.js";
import { closeSheets } from "../event-editor.js";
import { openTripEnded } from "../trip-extras.js";

/**
 * The trip just ended with End trip, for the Trip ended sheet. Read once, so
 * reloading Home doesn't show it again. Other ways of ending a trip don't set
 * it (spec 007 Q5).
 */
let justEnded = null;

export function showTripEndedOnHome(tripId) {
  justEnded = tripId;
}

/** "Log a trip", from Home or an empty Review year. */
export async function logTrip(store) {
  const active = await store.getActiveTrip();
  if (!active) {
    navigate("/setup");
    return;
  }
  // Spec 004 Q5: one trip in progress on this phone (spec 003 Q16); never force a path (FR-20).
  const choice = await choiceSheet({
    title: "A trip is in progress",
    message: `End the current ${tripTitle(active)} trip and start a new one?`,
    choices: [
      { label: "End & start new", value: "new", primary: true },
      { label: "Resume instead", value: "resume" },
    ],
  });
  if (choice === "new") {
    await store.endTrip(active.id);
    navigate("/setup");
  } else if (choice === "resume") {
    navigate(`/trip/${active.id}`);
  }
}

export async function renderHome(root, { store, backup }) {
  const active = await store.getActiveTrip();
  const line = backupLine(await backup.status());

  const banner = shouldShowInstallBanner()
    ? h(
        "aside",
        { class: "banner", "aria-label": "Install tip" },
        h("p", {}, "Add this app to your Home Screen so your trips are kept safe: tap ", h("strong", {}, "Share"), ", then ", h("strong", {}, "Add to Home Screen"), "."),
        h("button", {
          type: "button",
          class: "banner__close",
          "aria-label": "Dismiss",
          onclick: (e) => {
            dismissInstallBanner();
            e.currentTarget.closest(".banner").remove();
          },
        }, "×"),
      )
    : null;

  // Deliberately small and below the main buttons: signing in is optional (spec 003 Q6, Q7).
  const backupButton = line
    ? h("button", { type: "button", class: "home__backup", onclick: () => navigate("/backup") })
    : null;
  const showLine = ({ kind, text }) => {
    backupButton.dataset.kind = kind;
    backupButton.textContent = text;
  };
  if (line) showLine(line);

  root.replaceChildren(
    h(
      "main",
      { class: "screen home" },
      h("h1", { class: "home__title" }, "Whale Watch Log"),
      banner,
      h(
        "div",
        { class: "home__actions" },
        active
          ? h(
              "button",
              { type: "button", class: "btn btn--primary btn--resume", onclick: () => navigate(`/trip/${active.id}`) },
              "Resume trip",
              h("span", { class: "btn__sub" }, tripTitle(active)),
            )
          : null,
        h("button", { type: "button", class: `btn ${active ? "btn--secondary" : "btn--primary"}`, onclick: () => logTrip(store) }, "Log a trip"),
        h("button", { type: "button", class: "btn btn--secondary", onclick: () => navigate("/review") }, "Review"),
      ),
      backupButton,
    ),
  );
  const unsubscribe = backup.subscribe((current) => {
    const next = backupLine(current);
    if (next) showLine(next);
  });
  if (justEnded) {
    const tripId = justEnded;
    justEnded = null;
    openTripEnded(store, tripId).catch((err) => console.error(err));
  }
  return () => {
    unsubscribe();
    closeSheets();
  };
}
