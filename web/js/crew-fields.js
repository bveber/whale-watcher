// Captain and mate dropdowns (FR-29, spec 006), shared by trip setup and trip
// detail. Choosing "Other…" shows a text box for a name that isn't listed.

import { h } from "./dom.js";
import { CAPTAINS, MATES } from "./config/crew.js";
import { field } from "./ui.js";

const OTHER = "__other";

function crewField({ id, label, otherLabel, names, value, onChange }) {
  const listed = !value || names.includes(value);
  const select = h(
    "select",
    { id },
    h("option", { value: "", selected: !value }, "Not set"),
    names.map((name) => h("option", { value: name, selected: name === value }, name)),
    h("option", { value: OTHER, selected: !listed }, "Other…"),
  );
  const other = h("input", {
    id: `${id}-other`,
    type: "text",
    autocomplete: "off",
    autocapitalize: "words",
    maxlength: "40",
    enterkeyhint: "done",
  });
  if (!listed) other.value = value;
  const otherField = field(otherLabel, other);
  otherField.hidden = listed;

  select.addEventListener("change", () => {
    otherField.hidden = select.value !== OTHER;
    if (!otherField.hidden) other.focus();
    onChange?.();
  });
  other.addEventListener("input", () => onChange?.());

  return {
    el: h("div", { class: "crew-field" }, field(label, select), otherField),
    value: () => (select.value === OTHER ? other.value : select.value),
  };
}

/**
 * Captain and Mate fields, starting from `crew` ({ captain, mate }).
 * onChange is called on every change; values() gives the names as typed or picked.
 */
export function crewFields({ crew = {}, onChange } = {}) {
  const captain = crewField({
    id: "crew-captain",
    label: "Captain (optional)",
    otherLabel: "Captain's name",
    names: CAPTAINS,
    value: crew.captain,
    onChange,
  });
  const mate = crewField({
    id: "crew-mate",
    label: "Mate (optional)",
    otherLabel: "Mate's name",
    names: MATES,
    value: crew.mate,
    onChange,
  });
  return {
    el: h("div", { class: "crew-fields" }, captain.el, mate.el),
    values: () => ({ captain: captain.value(), mate: mate.value() }),
  };
}
