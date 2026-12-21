// The 12 behavior buttons on the logging screen (FR-10, FR-11).
//
// ORDER = GRID POSITION: read left-to-right, top-to-bottom in a 2-column,
// 6-row grid. Put the most frequent behaviors first (top of the grid).
//
//   [ 1 ] [ 2 ]
//   [ 3 ] [ 4 ]
//   ...
//   [11 ] [12 ]
//
// `key` is what gets saved on each event: never change a key once trips
// have been logged with it (rename the `label` instead). Keys must be unique.
//
// `tone` colors the button: "red", "green", "orange" or "crew" (the shared
// mother/calf/escort color); leave it out for the default dark blue.
//
// The owner's list and order (spec 006, D-006). Tail throw and Fluke were
// Peduncle throw and Fluke-up dive until spec 009.

export const BEHAVIORS = [
  { key: "breach", label: "Breach", tone: "red" },
  { key: "spyhop", label: "Spyhop", tone: "green" },
  { key: "pec_slap", label: "Pec slap" },
  { key: "tail_slap", label: "Tail slap" },
  { key: "head_lunge", label: "Chin slap" },
  { key: "peduncle_throw", label: "Tail throw" },
  { key: "fluke_up_dive", label: "Fluke" },
  { key: "competition_pod", label: "Comp pod", tone: "orange" },
  { key: "mother", label: "Mother", tone: "crew" },
  { key: "calf", label: "Calf", tone: "crew" },
  { key: "escort", label: "Escort", tone: "crew" },
  { key: "other", label: "Other" },
];

// The quick note offered after Other is tapped (spec 009 Q4, Q5).
export const GOPRO_NOTE = "GoPro in the water";

// Behaviors that no longer have a button. Past sightings keep their old
// name, because Escort, Calf and Mother are different behaviors (spec 006 Q8).
export const RETIRED_BEHAVIORS = [
  { key: "blow", label: "Blow" },
  { key: "logging", label: "Logging (resting)" },
  { key: "mother_calf", label: "Mother & calf" },
];

const LABELS = new Map([...RETIRED_BEHAVIORS, ...BEHAVIORS].map((b) => [b.key, b.label]));

/** Display label for a saved behavior key (falls back to the key itself). */
export function behaviorLabel(key) {
  return LABELS.get(key) ?? key;
}
