// Config files must stay valid when the owner edits them (FR-10, FR-11, OQ-1, OQ-2).

import { test } from "node:test";
import assert from "node:assert/strict";
import { BEHAVIORS, RETIRED_BEHAVIORS, behaviorLabel } from "../web/js/config/behaviors.js";
import { BOATS, findBoat } from "../web/js/config/boats.js";
import { GROUPING, TILES, TRIP_COLORS } from "../web/js/config/map.js";

test("exactly 12 behaviors for the 6×2 grid (FR-10)", () => {
  assert.equal(BEHAVIORS.length, 12);
});

test("behavior keys are unique, stable-looking, and labelled", () => {
  const keys = BEHAVIORS.map((b) => b.key);
  assert.equal(new Set(keys).size, keys.length, "duplicate behavior key");
  for (const { key, label } of BEHAVIORS) {
    assert.match(key, /^[a-z0-9_]+$/, `key should be lower_snake_case: ${key}`);
    assert.ok(label.trim().length > 0, `missing label for ${key}`);
  }
  assert.equal(behaviorLabel("breach"), "Breach");
  assert.equal(behaviorLabel("retired_key"), "retired_key");
});

test("the owner's grid order and colors (spec 006)", () => {
  assert.deepEqual(BEHAVIORS.slice(0, 2).map((b) => b.label), ["Breach", "Spyhop"]);
  assert.deepEqual(BEHAVIORS.slice(8, 11).map((b) => b.label), ["Mother", "Calf", "Escort"]);
  assert.equal(BEHAVIORS.at(-1).label, "Other");
  for (const { key, tone } of BEHAVIORS) {
    assert.ok(tone === undefined || ["red", "green", "orange", "crew"].includes(tone), `bad tone for ${key}`);
  }
});

test("renamed behaviors relabel old sightings; retired ones keep their old name (spec 006 Q8)", () => {
  assert.equal(behaviorLabel("head_lunge"), "Chin slap");
  assert.equal(behaviorLabel("competition_pod"), "Comp pod");
  assert.equal(behaviorLabel("peduncle_throw"), "Tail throw"); // spec 009 Q3
  assert.equal(behaviorLabel("fluke_up_dive"), "Fluke");
  assert.equal(behaviorLabel("blow"), "Blow");
  assert.equal(behaviorLabel("logging"), "Logging (resting)");
  assert.equal(behaviorLabel("mother_calf"), "Mother & calf");
  const live = new Set(BEHAVIORS.map((b) => b.key));
  for (const { key } of RETIRED_BEHAVIORS) assert.ok(!live.has(key), `${key} is both live and retired`);
});

test("Kai and Aloha exist with valid, unique HH:MM slots (FR-3 – FR-5)", () => {
  assert.deepEqual(BOATS.map((b) => b.name), ["Kai", "Aloha"]);
  for (const boat of BOATS) {
    assert.match(boat.id, /^[a-z0-9_-]+$/);
    assert.notEqual(boat.id, "other", '"other" is reserved for the free-text boat');
    assert.ok(boat.slots.length > 0, `${boat.name} has no time slots`);
    assert.equal(new Set(boat.slots).size, boat.slots.length, `${boat.name} has duplicate slots`);
    for (const slot of boat.slots) {
      assert.match(slot, /^([01]\d|2[0-3]):[0-5]\d$/, `${boat.name} slot ${slot}`);
    }
  }
  assert.equal(findBoat("kai").name, "Kai");
  assert.deepEqual(findBoat("kai").slots, ["07:30", "09:50", "12:20", "14:40", "17:00"]); // spec 006
  assert.deepEqual(findBoat("aloha").slots, ["07:00", "09:20", "11:50", "14:10", "16:00"]);
  assert.equal(findBoat("nope"), undefined);
});

// ---------- Map (spec 008) ----------

/** WCAG contrast ratio between two "#rrggbb" colors. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("30 different trip colors, each with a readable pin number (spec 008 Q5)", () => {
  assert.equal(TRIP_COLORS.length, 30);
  assert.equal(new Set(TRIP_COLORS.map((c) => c.fill)).size, 30, "duplicate trip color");
  for (const { fill, text } of TRIP_COLORS) {
    assert.match(fill, /^#[0-9a-f]{6}$/);
    assert.ok(contrast(fill, text) >= 4.5, `pin number hard to read on ${fill}`);
  }
});

test("map grouping numbers and tiles are set (spec 008 Q1, Q4)", () => {
  assert.deepEqual(GROUPING, { radiusM: 250, gapMs: 20 * 60_000 });
  assert.match(TILES.url, /^https:\/\/tile\.openstreetmap\.org\/\{z\}\/\{x\}\/\{y\}\.png$/);
  assert.match(TILES.credit, /OpenStreetMap/);
});
