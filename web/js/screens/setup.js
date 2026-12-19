// Trip setup (FR-3 – FR-9): boat -> start time -> create trip -> logging screen.

import { h } from "../dom.js";
import { navigate } from "../router.js";
import { BOATS, findBoat } from "../config/boats.js";
import { buildTrip, defaultStartTime, formatSlot } from "../trips.js";
import { startLocation } from "../location.js";
import { requestPersistentStorage } from "../safety.js";
import { field, screenHeader } from "../ui.js";

const LOCATION_NOTE = "📍 Your location is saved with each sighting. Your phone may ask for permission.";

async function startTrip({ store }, boatName, time) {
  const trip = buildTrip({ boatName, time });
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
  let busy = false;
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
            {
              type: "button",
              class: "btn btn--primary",
              onclick: async () => {
                if (busy) return; // a double tap must not create two trips
                busy = true;
                await startTrip(ctx, boat.name, slot).catch(() => (busy = false));
              },
            },
            formatSlot(slot),
          ),
        ),
      ),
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
  const submit = h("button", { type: "submit", class: "btn btn--primary", disabled: true }, "Start trip");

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
        await startTrip(ctx, name.value, time.value).catch(update);
      },
    },
    field("Boat name", name),
    field("Start time", time),
    submit,
  );

  root.replaceChildren(h("main", { class: "screen" }, screenHeader("Other boat", { backTo: "/setup" }), form, h("p", { class: "screen__note" }, LOCATION_NOTE)));
}
