// Home screen (FR-1, FR-2): Resume trip (if one is in progress), Log a trip, Review.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { tripTitle } from "../trips.js";
import { dismissInstallBanner, shouldShowInstallBanner } from "../safety.js";
import { choiceSheet } from "../ui.js";

export async function renderHome(root, { store }) {
  const active = await store.getActiveTrip();
  const status = h("p", { class: "home__status", role: "status" });

  async function logTrip() {
    if (!active) {
      navigate("/setup");
      return;
    }
    // Spec 004 Q5: one trip in progress at a time; never force a path (FR-20).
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
        h("button", { type: "button", class: `btn ${active ? "btn--secondary" : "btn--primary"}`, onclick: logTrip }, "Log a trip"),
        h(
          "button",
          { type: "button", class: "btn btn--secondary", onclick: () => (status.textContent = "Review is coming in a future update.") },
          "Review",
        ),
        status,
      ),
    ),
  );
}
