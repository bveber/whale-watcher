// Trip setup (FR-3 – FR-9, FR-29): boat -> start time -> captain and mate -> logging screen.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { BOATS, findBoat } from "../config/boats.js";
import { buildTrip, defaultStartTime, formatSlot } from "../trips.js";
import { crewFields } from "../crew-fields.js";
import { startLocation } from "../location.js";
import { requestPersistentStorage } from "../safety.js";
import { field, screenHeader } from "../ui.js";

const LOCATION_NOTE = "📍 Your location is saved with each sighting. Your phone may ask for permission.";

/** Visible error line: a failed tap must never look like "nothing happened". */
function errorLine() {
  const el = h("p", { class: "error", role: "alert", hidden: true });
  return {
    el,
    show(err) {
      console.error(err);
      el.textContent = `Couldn't start the trip (${err?.message ?? err}). Please try again.`;
      el.hidden = false;
    },
  };
}

async function startTrip({ store }, boatName, time, crew) {
  const trip = buildTrip({ boatName, time, ...crew });
  await store.startTrip(trip); // also ends any other in-progress trip (Q5)
  // Q7: ask for location when the trip starts; Q9: guard against eviction.
  startLocation();
  requestPersistentStorage();
  navigate(`/trip/${trip.id}`, { replace: true });
}

export function renderBoatPicker(root) {
  root.replaceChildren(
    h(
      "main",
      { class: "screen" },
      screenHeader("Which boat?", { backTo: "/" }),
      h(
        "div",
        { class: "choice-list" },
        BOATS.map((boat) => h("button", { type: "button", class: "btn btn--primary", onclick: () => navigate(`/setup/${boat.id}`) }, boat.name)),
        h("button", { type: "button", class: "btn btn--secondary", onclick: () => navigate("/setup/other") }, "Other"),
      ),
    ),
  );
}

export function renderSlots(root, ctx, boatId) {
  const boat = findBoat(boatId);
  if (!boat) {
    navigate("/setup", { replace: true });
    return;
  }
  root.replaceChildren(
    h(
      "main",
      { class: "screen" },
      screenHeader(`${boat.name}: start time`, { backTo: "/setup" }),
      h(
        "div",
        { class: "choice-list" },
        boat.slots.map((slot) =>
          h(
            "button",
            { type: "button", class: "btn btn--primary", onclick: () => navigate(`/setup/${boat.id}/${slot}`) },
            formatSlot(slot),
          ),
        ),
      ),
    ),
  );
}

/** After picking a time: optional captain and mate, then Start trip (spec 006 Q2). */
export function renderCrew(root, ctx, boatId, slot) {
  const boat = findBoat(boatId);
  if (!boat || !boat.slots.includes(slot)) {
    navigate(boat ? `/setup/${boat.id}` : "/setup", { replace: true });
    return;
  }
  const crew = crewFields();
  const submit = h("button", { type: "submit", class: "btn btn--primary" }, "Start trip");
  const error = errorLine();

  const form = h(
    "form",
    {
      class: "form",
      onsubmit: async (event) => {
        event.preventDefault();
        if (submit.disabled) return; // a double tap must not create two trips
        submit.disabled = true;
        await startTrip(ctx, boat.name, slot, crew.values()).catch((err) => {
          submit.disabled = false;
          error.show(err);
        });
      },
    },
    crew.el,
    submit,
    error.el,
  );

  root.replaceChildren(
    h(
      "main",
      { class: "screen" },
      screenHeader(`${boat.name} · ${formatSlot(slot)}`, { backTo: `/setup/${boat.id}` }),
      form,
      h("p", { class: "screen__note" }, LOCATION_NOTE),
    ),
  );
}

export function renderOther(root, ctx) {
  const name = h("input", {
    id: "boat-name",
    type: "text",
    autocomplete: "off",
    autocapitalize: "words",
    maxlength: "60",
    enterkeyhint: "next",
    required: true,
  });
  const time = h("input", { id: "start-time", type: "time", required: true });
  time.value = defaultStartTime();
  const crew = crewFields();
  const submit = h("button", { type: "submit", class: "btn btn--primary", disabled: true }, "Start trip");
  const error = errorLine();

  const update = () => {
    submit.disabled = !name.value.trim() || !time.value;
  };
  name.addEventListener("input", update);
  time.addEventListener("input", update);
  time.addEventListener("change", update);

  const form = h(
    "form",
    {
      class: "form",
      onsubmit: async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        await startTrip(ctx, name.value, time.value, crew.values()).catch((err) => {
          update();
          error.show(err);
        });
      },
    },
    field("Boat name", name),
    field("Start time", time),
    crew.el,
    submit,
    error.el,
  );

  root.replaceChildren(h("main", { class: "screen" }, screenHeader("Other boat", { backTo: "/setup" }), form, h("p", { class: "screen__note" }, LOCATION_NOTE)));
}
