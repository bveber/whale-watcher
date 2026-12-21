// Live logging (FR-10 – FR-18, FR-27): 6×2 behavior grid, one tap per event,
// newest-first event list, edit sheet, End trip with a one-extra-tap confirm,
// then the Trip ended sheet on Home (spec 007).

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { BEHAVIORS, behaviorLabel } from "../config/behaviors.js";
import { buildEvent, formatClockSeconds, largestFit, tripTitle, visibleEventsNewestFirst } from "../trips.js";
import { currentCoords, locationStatus, onLocationStatus, startLocation, stopLocation } from "../location.js";
import { allowScreenOff, keepScreenOn } from "../wakelock.js";
import { flash, twoTapConfirm } from "../ui.js";
import { closeSheets, openEventEditor, openOtherSheet } from "../event-editor.js";
import { showTripEndedOnHome } from "./home.js";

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
  let shown = true;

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
    // "Other" says nothing by itself, so its note shows beside it (spec 009 Q7).
    const showNote = event.behaviorType === "other" && event.note;
    return h(
      "li",
      {},
      h(
        "button",
        { type: "button", class: "event", onclick: () => openEditor(event) },
        h(
          "span",
          { class: "event__behavior" },
          behaviorLabel(event.behaviorType),
          showNote ? h("span", { class: "event__note" }, ` · ${event.note}`) : null,
        ),
        event.note && !showNote ? h("span", { class: "event__icon", title: "Has a note", "aria-label": "has note" }, "✎") : null,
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
      // After the save, never before it, so Other stays one tap (FR-12, FR-39).
      // Not over another sheet (a double tap), nor once the screen has closed.
      if (behavior.key === "other" && shown && !document.querySelector("dialog.sheet[open]")) {
        openOtherSheet({ store, event, onChange: replaceEvent });
      }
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
    openEventEditor({
      store,
      event,
      onChange: replaceEvent,
      onDelete: (removed) => {
        events = events.filter((e) => e.id !== removed.id);
        renderList();
      },
    });
  }

  const endButton = h("button", { type: "button", class: "btn btn--end" }, "End trip");
  const disarmEnd = twoTapConfirm(endButton, {
    armedLabel: "Tap again to end",
    onConfirm: async () => {
      await store.endTrip(tripId);
      showTripEndedOnHome(tripId);
      navigate("/", { replace: true });
    },
  });

  const grid = h(
    "div",
    { class: "behavior-grid", role: "group", "aria-label": "Log a behavior" },
    BEHAVIORS.map((behavior) => {
      const tone = behavior.tone ? ` behavior--${behavior.tone}` : "";
      const props = { type: "button", class: `behavior${tone}`, dataset: { key: behavior.key } };
      const button = h("button", props, h("span", { class: "behavior__label" }, behavior.label));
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
  const stopFitting = fitLabelsWhileShown(grid);

  return () => {
    shown = false;
    stopFitting();
    unsubscribeGps();
    disarmEnd();
    stopLocation();
    allowScreenOff();
    closeSheets();
  };
}

/**
 * Each behavior label as big as its button allows (spec 009 Q2), refitted
 * when the grid changes size (the buttons' height follows the screen's).
 * Returns a cleanup function.
 */
function fitLabelsWhileShown(grid) {
  let lastSize = "";
  const refit = () => {
    const size = `${grid.clientWidth}x${grid.clientHeight}`;
    if (size === lastSize) return;
    fitBehaviorLabels(grid);
    lastSize = `${grid.clientWidth}x${grid.clientHeight}`;
  };
  const observer = new ResizeObserver(refit);
  observer.observe(grid);
  refit();
  return () => observer.disconnect();
}

function fitBehaviorLabels(grid) {
  const buttons = [...grid.querySelectorAll(".behavior")];
  const labels = buttons.map((button) => button.querySelector(".behavior__label"));
  // Measure every button at its CSS size first: a label being tried bigger
  // can stretch its whole grid row.
  labels.forEach((label) => label.style.removeProperty("font-size"));
  const boxes = buttons.map((button) => {
    const style = getComputedStyle(button);
    const px = (...names) => names.reduce((sum, name) => sum + (parseFloat(style[name]) || 0), 0);
    // Exact sizes: whole pixels round down, and a label 0.1px too tall grows its row.
    const { width, height } = button.getBoundingClientRect();
    return {
      floor: px("fontSize"),
      width: width - px("paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"),
      height: height - px("paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"),
    };
  });
  labels.forEach((label, i) => {
    const { floor, width, height } = boxes[i];
    if (width <= 0 || height <= 0) return; // not laid out: keep the CSS size
    // The label wraps only between words, so a word too wide for the box
    // widens the label past it and fails the test.
    const fits = (size) => {
      label.style.fontSize = `${size}px`;
      const box = label.getBoundingClientRect();
      return box.width <= width && box.height <= height;
    };
    label.style.fontSize = `${largestFit(fits, { min: floor, max: height })}px`;
  });
}
