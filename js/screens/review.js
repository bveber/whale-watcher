// Review (spec 005, FR-19 – FR-24): trip list by year, trip detail, editing a
// sighting, Continue / Resume, and Delete trip with Undo. Spec 006 adds the
// captain and mate (FR-29), spec 007 the star and trip notes (FR-34, FR-35)
// and Starred only (FR-21), spec 008 sighting locations and Show on map
// (FR-36, FR-38).

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { behaviorLabel } from "../config/behaviors.js";
import {
  countVisibleEvents,
  crewLine,
  eventsOldestFirst,
  formatClock,
  formatClockSeconds,
  formatCoords,
  formatTripDate,
  hasLocatedSightings,
  locatedTripIds,
  notesPreview,
  onThisPhone,
  sightingCount,
  starredOnly,
  tripTitle,
  tripYear,
  tripsForYear,
  yearOptions,
} from "../trips.js";
import { autoSaver, choiceSheet, twoTapConfirm } from "../ui.js";
import { closeSheets, openEventEditor } from "../event-editor.js";
import { crewFields } from "../crew-fields.js";
import { starToggle, tripExtras } from "../trip-extras.js";
import { logTrip } from "./home.js";

const REVIEW_ROUTE = /^#\/review(\/|$)/;

/**
 * The trip just deleted, offered for Undo on the trip list (Q5). There's no
 * timer: it is kept until another screen opens (switching year doesn't count).
 */
let pendingUndo = null;

/** History state on a screen opened from the trip list or the map, so its Back returns there. */
export const FROM_REVIEW = { fromReview: true };

// ---------- Trip list ----------

/** The trip list's address. Starred only is part of it, so Back from a trip keeps the filter (Q8). */
export const listPath = (year, starred) => `/review/${year}${starred ? "/starred" : ""}`;

export async function renderReview(root, { store }, yearParam, { starred = false } = {}) {
  const now = new Date();
  const year = yearParam ? Number(yearParam) : now.getFullYear();
  const [trips, events] = await Promise.all([store.listTrips(), store.listAllEvents()]);
  const counts = countVisibleEvents(events);
  const yearTrips = tripsForYear(trips, year);
  const shown = starred ? starredOnly(yearTrips) : yearTrips;

  const yearSelect = h(
    "select",
    { class: "year-select", "aria-label": "Year" },
    yearOptions(trips, now, year).map((y) => h("option", { value: String(y), selected: y === year }, String(y))),
  );
  // Replace, not push: Back from the list goes Home rather than through each year viewed.
  yearSelect.addEventListener("change", () => navigate(listPath(yearSelect.value, starred), { replace: true }));

  const showList = (onlyStarred) => navigate(listPath(year, onlyStarred), { replace: true });
  // Only when there is something to filter: an empty year keeps its one Log a trip button.
  const filter =
    starred || yearTrips.length
      ? starToggle({ on: starred, offLabel: "☆ Starred only", onLabel: "★ Starred only", onToggle: showList })
      : null;

  // The map shows the same trips as the list (FR-36, spec 008 Q9), and only appears when it would have pins (Q3).
  const located = locatedTripIds(events);
  const showMap = shown.some((trip) => located.has(trip.id))
    ? h(
        "button",
        {
          type: "button",
          class: "btn btn--secondary",
          onclick: () => navigate(`${listPath(year, starred)}/map`, { state: FROM_REVIEW }),
        },
        "Show on map",
      )
    : null;

  const list = shown.length
    ? h(
        "ol",
        { class: "trip-list", "aria-label": `Trips in ${year}` },
        shown.map((trip) =>
          h(
            "li",
            { class: "trip-list__item" },
            tripCard(trip, counts.get(trip.id) ?? 0, located.has(trip.id)),
            located.has(trip.id) ? cardMapButton(trip) : null,
          ),
        ),
      )
    : starred
      ? h(
          "div",
          { class: "empty" },
          h("p", { class: "empty__text" }, `No starred trips in ${year}`),
          h("button", { type: "button", class: "btn btn--primary", onclick: () => showList(false) }, "Show all trips"),
        )
      : h(
          "div",
          { class: "empty" },
          h("p", { class: "empty__text" }, `No trips in ${year}`),
          h("button", { type: "button", class: "btn btn--primary", onclick: () => logTrip(store) }, "Log a trip"),
        );

  root.replaceChildren(
    h(
      "main",
      { class: "screen review" },
      h(
        "header",
        { class: "screen__header" },
        h("button", { type: "button", class: "link-back", onclick: () => navigate("/") }, "‹ Home"),
        h("h1", { class: "screen__title" }, "Trips"),
        yearSelect,
      ),
      filter,
      showMap,
      list,
      pendingUndo ? undoBar(store) : null,
    ),
  );

  return () => {
    // The router has already moved to the next route: keep the Undo only for another year's list.
    if (!REVIEW_ROUTE.test(location.hash)) pendingUndo = null;
  };
}

function tripCard(trip, count, withMap) {
  const inProgress = trip.status === "inProgress";
  const crew = crewLine(trip);
  const notes = notesPreview(trip.notes);
  return h(
    "button",
    {
      type: "button",
      class: withMap ? "trip-card trip-card--with-map" : "trip-card",
      onclick: () => navigate(`/trips/${trip.id}`, { state: FROM_REVIEW }),
    },
    h(
      "span",
      { class: "trip-card__boat" },
      trip.boatName,
      trip.starred ? h("span", { class: "trip-card__star", role: "img", "aria-label": "Starred" }, " ★") : null,
    ),
    inProgress ? h("span", { class: "badge" }, "In progress") : null,
    h("span", { class: "trip-card__when" }, `${formatTripDate(trip.startTime)} · ${formatClock(trip.startTime)}`),
    crew ? h("span", { class: "trip-card__crew" }, crew) : null,
    notes ? h("span", { class: "trip-card__notes" }, notes) : null,
    h("span", { class: "trip-card__count" }, sightingCount(count)),
  );
}

/**
 * A trip's own map, straight from its card (spec 008 Q10, Q11). A sibling of
 * the card, since buttons can't nest; CSS places it in the card's corner.
 */
function cardMapButton(trip) {
  return h(
    "button",
    {
      type: "button",
      class: "btn btn--secondary trip-card__map",
      "aria-label": `Show on map, ${tripTitle(trip)}`,
      onclick: () => navigate(`/trips/${trip.id}/map`, { state: FROM_REVIEW }),
    },
    "Show on map",
  );
}

function undoBar(store) {
  const { trip } = pendingUndo;
  const text = h("span", { class: "undo-bar__text" }, `Deleted ${tripTitle(trip)}`);
  const button = h("button", { type: "button", class: "undo-bar__button" }, "Undo");
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await store.restoreTrip(trip.id);
      pendingUndo = null;
      navigate(location.hash.replace(/^#/, ""), { replace: true }); // re-render this list
    } catch (err) {
      console.error(err);
      text.textContent = `Couldn't restore ${tripTitle(trip)}. Please try again.`;
      button.disabled = false;
    }
  });
  return h("div", { class: "undo-bar", role: "status" }, text, button);
}

// ---------- Trip detail ----------

/** "Lat …" and "Long …" each kept on one line, so large text wraps only after the comma. */
function coordParts(where) {
  const [lat, long] = where.split(", ");
  return [h("span", { class: "nowrap" }, lat), ", ", h("span", { class: "nowrap" }, long)];
}

export async function renderTripDetail(root, { store }, tripId) {
  const trip = await store.getTrip(tripId);
  if (!trip) {
    navigate("/review", { replace: true });
    return;
  }
  let events = eventsOldestFirst(await store.listEvents(tripId));
  const inProgress = trip.status === "inProgress";
  // Another phone's trip in progress offers Continue trip, which moves it here (spec 003 Q17).
  const loggingHere = inProgress && onThisPhone(trip, store.phoneId);

  /** Back to the list or map we came from if there is one, else that year's list. */
  function backToList() {
    if (history.state?.fromReview) history.back();
    else navigate(`/review/${tripYear(trip)}`, { replace: true });
  }

  const error = h("p", { class: "error", role: "alert", hidden: true });
  const showError = (message, err) => {
    if (err) console.error(err);
    error.textContent = message;
    error.hidden = false;
  };

  const list = h("ol", { class: "sighting-list", "aria-label": "Sightings" });
  const empty = h("p", { class: "event-list__empty" }, "No sightings were logged on this trip.");
  // Outlined and under the sightings, so Done stays the one main button (spec 008 Q3).
  const showMap = h(
    "button",
    {
      type: "button",
      class: "btn btn--secondary",
      onclick: () => navigate(`/trips/${trip.id}/map`, { state: FROM_REVIEW }),
    },
    "Show on map",
  );

  function renderList() {
    list.replaceChildren(...events.map(sightingRow));
    list.hidden = events.length === 0;
    empty.hidden = events.length > 0;
    showMap.hidden = !hasLocatedSightings(events);
  }

  function sightingRow(event) {
    const where = formatCoords(event);
    return h(
      "li",
      {},
      h(
        "button",
        { type: "button", class: "sighting", onclick: () => openEditor(event) },
        h("time", { class: "sighting__time", datetime: event.timestamp }, formatClockSeconds(event.timestamp)),
        h(
          "span",
          { class: "sighting__main" },
          h("span", { class: "sighting__behavior" }, behaviorLabel(event.behaviorType)),
          event.note ? h("span", { class: "sighting__note" }, event.note) : null,
          // Read-only, for entering the sighting on Happywhale (FR-38, spec 008 Q6).
          where ? h("span", { class: "sighting__where" }, coordParts(where)) : null,
        ),
      ),
    );
  }

  function openEditor(event) {
    // FR-24: editing works the same on an ended trip.
    openEventEditor({
      store,
      event,
      onChange: (updated) => {
        events = eventsOldestFirst(events.map((e) => (e.id === updated.id ? updated : e)));
        renderList();
      },
      onDelete: (removed) => {
        events = events.filter((e) => e.id !== removed.id);
        renderList();
      },
    });
  }

  async function continueTrip() {
    try {
      // Q6: still one trip in progress on this phone (spec 003 Q16), and nothing is ended without asking.
      const active = await store.getActiveTrip();
      if (active && active.id !== trip.id) {
        const choice = await choiceSheet({
          title: "A trip is in progress",
          message: `End the current ${tripTitle(active)} trip and continue this one?`,
          choices: [{ label: "End & continue", value: "continue", primary: true }],
        });
        if (choice !== "continue") return;
      }
      await store.continueTrip(trip.id);
      navigate(`/trip/${trip.id}`);
    } catch (err) {
      showError("Couldn't continue the trip. Please try again.", err);
    }
  }

  const deleteButton = h("button", { type: "button", class: "btn btn--danger" }, "Delete trip");
  const disarmDelete = twoTapConfirm(deleteButton, {
    armedLabel: "Tap again to delete trip",
    onConfirm: async () => {
      try {
        await store.deleteTrip(trip.id);
        pendingUndo = { trip };
        backToList();
      } catch (err) {
        showError("Couldn't delete the trip. Please try again.", err);
      }
    },
  });

  const status = inProgress ? "In progress" : trip.endedAt ? `Ended ${formatClock(trip.endedAt)}` : "Ended";
  const info = tripInfoSection(store, trip);

  // The main way out after editing (spec 007 Q9 – Q12). Replace, so the phone's
  // Back from Home returns to the trip list. autoSaver has already logged a failure.
  async function done() {
    if (await info.flush()) navigate("/", { replace: true });
    else showError("Couldn't save your changes. Please try again.");
  }

  renderList();
  root.replaceChildren(
    h(
      "main",
      { class: "screen trip-detail" },
      h(
        "header",
        { class: "screen__header" },
        h("button", { type: "button", class: "link-back", onclick: backToList }, "‹ Back"),
        h("h1", { class: "screen__title" }, tripTitle(trip)),
      ),
      h(
        "p",
        { class: "trip-detail__meta" },
        `${formatTripDate(trip.startTime)} · `,
        h("span", { class: inProgress ? "badge" : null }, status),
      ),
      info.el,
      error,
      h("section", { class: "sighting-list-wrap" }, empty, list),
      showMap,
      h(
        "div",
        { class: "trip-detail__actions" },
        h(
          "button",
          { type: "button", class: "btn btn--primary", onclick: done },
          "Done",
          h("span", { class: "btn__sub" }, "Back to Home"),
        ),
        loggingHere
          ? h(
              "button",
              { type: "button", class: "btn btn--secondary", onclick: () => navigate(`/trip/${trip.id}`) },
              "Resume logging",
            )
          : h("button", { type: "button", class: "btn btn--secondary", onclick: continueTrip }, "Continue trip"),
        deleteButton,
      ),
    ),
  );

  return () => {
    info.cleanup();
    disarmDelete();
    closeSheets();
  };
}

/**
 * Captain and mate (FR-29), then the star and trip notes (FR-34, FR-35), all
 * saved automatically like sighting edits (spec 006 Q6).
 */
function tripInfoSection(store, trip) {
  const saver = autoSaver();
  const saveCrew = () => store.updateTripCrew(trip.id, crew.values());
  const crew = crewFields({ crew: trip, onChange: () => saver.later(saveCrew) });
  const extras = tripExtras({ trip, saver, store });

  return {
    el: h(
      "section",
      { class: "trip-crew", "aria-label": "About this trip" },
      crew.el,
      extras.el,
      h("p", { class: "trip-crew__hint" }, "Changes save automatically. ", saver.status),
    ),
    flush: () => saver.flush(),
    cleanup: () => saver.stop(),
  };
}
