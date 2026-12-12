import test from "node:test";
import assert from "node:assert/strict";
import { validSave, restoreVitals } from "../src/save-state.js";

test("save and handoff use the same structure checks", () => {
  const version1 = { version: 1, seed: "archipelago", player: {}, inventory: { counts: {}, slots: [] } };
  assert(validSave(version1));
  assert(!validSave({ ...version1, player: [] }));
  assert(!validSave({ ...version1, inventory: { counts: "missing", slots: [] } }));
  assert(!validSave({ ...version1, version: 2 }));
  assert(!validSave(null));
});

test("loading preserves death, hunger and underwater air while bounding invalid meters", () => {
  const saved = { health: 0, hunger: 0, air: 35.4 };
  assert.deepEqual(restoreVitals(saved), saved);
  assert.deepEqual(restoreVitals({ health: -1, hunger: 180, air: null }),
    { health: 0, hunger: 100, air: 100 });
  assert.deepEqual(restoreVitals({}), { health: 100, hunger: 100, air: 100 });
});
