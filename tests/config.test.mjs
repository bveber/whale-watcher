// Config files must stay valid when the owner edits them (FR-10, FR-11, OQ-1, OQ-2).

import { test } from "node:test";
import assert from "node:assert/strict";
import { BEHAVIORS, behaviorLabel } from "../web/js/config/behaviors.js";
import { BOATS, findBoat } from "../web/js/config/boats.js";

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
