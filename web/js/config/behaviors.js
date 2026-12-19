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
// PLACEHOLDER LIST (OQ-1): replace with the owner's real behaviors and order.

export const BEHAVIORS = [
  { key: "blow", label: "Blow" },
  { key: "breach", label: "Breach" },
  { key: "pec_slap", label: "Pec slap" },
  { key: "tail_slap", label: "Tail slap" },
  { key: "fluke_up_dive", label: "Fluke-up dive" },
  { key: "spyhop", label: "Spyhop" },
  { key: "head_lunge", label: "Head lunge" },
  { key: "peduncle_throw", label: "Peduncle throw" },
  { key: "logging", label: "Logging (resting)" },
  { key: "competition_pod", label: "Competition pod" },
  { key: "mother_calf", label: "Mother & calf" },
  { key: "other", label: "Other" },
];

const LABELS = new Map(BEHAVIORS.map((b) => [b.key, b.label]));

/** Display label for a saved behavior key (falls back to the key itself). */
export function behaviorLabel(key) {
  return LABELS.get(key) ?? key;
}
