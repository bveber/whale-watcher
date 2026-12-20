// The map in Review (spec 008, D-010): where the map pictures come from, how
// sightings are grouped into pins, and the trip colors.

/** Map pictures ("tiles") from OpenStreetMap. Their rules require the credit to show on the map. */
export const TILES = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  credit: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
};

/**
 * Sightings share a pin when they are from the same trip, within this many
 * meters of the group's first sighting, and at most this long after its last
 * one (FR-37, spec 008 Q4). Tune after the real-phone test.
 */
export const GROUPING = { radiusM: 250, gapMs: 20 * 60_000 };

/**
 * Trip colors, in date order, starting again after the last (spec 008 Q5).
 * 10 hues in a light, a medium and a dark shade, ordered so trips next to each
 * other in date differ in both hue and shade. `text` is the pin number's
 * color: whichever of white or near-black reads better (at least 4.5:1).
 */
export const TRIP_COLORS = [
  { fill: "#e57373", text: "#111111" }, // 1: light red
  { fill: "#43a047", text: "#111111" }, // 2: green
  { fill: "#1a237e", text: "#ffffff" }, // 3: dark indigo
  { fill: "#a1887f", text: "#111111" }, // 4: light brown
  { fill: "#fdd835", text: "#111111" }, // 5: yellow
  { fill: "#01579b", text: "#ffffff" }, // 6: dark blue
  { fill: "#f06292", text: "#111111" }, // 7: light pink
  { fill: "#fb8c00", text: "#111111" }, // 8: orange
  { fill: "#004d40", text: "#ffffff" }, // 9: dark teal
  { fill: "#ba68c8", text: "#111111" }, // 10: light purple
  { fill: "#f44336", text: "#111111" }, // 11: red
  { fill: "#1b5e20", text: "#ffffff" }, // 12: dark green
  { fill: "#7986cb", text: "#111111" }, // 13: light indigo
  { fill: "#6d4c41", text: "#ffffff" }, // 14: brown
  { fill: "#f57f17", text: "#111111" }, // 15: dark yellow
  { fill: "#4fc3f7", text: "#111111" }, // 16: light blue
  { fill: "#d81b60", text: "#ffffff" }, // 17: pink
  { fill: "#e65100", text: "#111111" }, // 18: dark orange
  { fill: "#4db6ac", text: "#111111" }, // 19: light teal
  { fill: "#8e24aa", text: "#ffffff" }, // 20: purple
  { fill: "#b71c1c", text: "#ffffff" }, // 21: dark red
  { fill: "#81c784", text: "#111111" }, // 22: light green
  { fill: "#3949ab", text: "#ffffff" }, // 23: indigo
  { fill: "#3e2723", text: "#ffffff" }, // 24: dark brown
  { fill: "#fff176", text: "#111111" }, // 25: light yellow
  { fill: "#039be5", text: "#111111" }, // 26: blue
  { fill: "#880e4f", text: "#ffffff" }, // 27: dark pink
  { fill: "#ffb74d", text: "#111111" }, // 28: light orange
  { fill: "#26a69a", text: "#111111" }, // 29: teal
  { fill: "#4a148c", text: "#ffffff" }, // 30: dark purple
];
