import test from "node:test";
import assert from "node:assert/strict";
import { createSaveWriter } from "../src/save-state.js";

const key = "test";
const backup = "test-before-transfer";
const original = '{"draft":"first"}';
const archived = '{"draft":"earlier"}';
const incoming = { draft: "second" };

function fixture() {
  const records = new Map([[key, original], [backup, archived]]);
  const storage = {
    getItem: name => records.get(name) ?? null,
    setItem: (name, value) => records.set(name, value),
    removeItem: name => records.delete(name),
  };
  const writer = createSaveWriter(key);
  writer.beginTransfer();
  return { records, storage, writer };
}

test("denied reads and backup writes leave the transfer pending until retry", () => {
  for (const method of ["getItem", "setItem"]) {
    const { records, storage, writer } = fixture();
    const denied = {
      ...storage,
      [method]() { throw new Error("storage unavailable"); },
    };
    assert.throws(() => writer.write(denied, incoming), /storage unavailable/);
    assert.equal(records.get(key), original);
    assert.equal(records.get(backup), archived);
    writer.write(storage, incoming);
    assert.equal(records.get(backup), original);
    assert.deepEqual(JSON.parse(records.get(key)), incoming);
    writer.write(storage, { draft: "third" });
    assert.equal(records.get(backup), original);
  }
});

test("a full primary slot restores the previous backup or removes the new one", () => {
  for (const hasBackup of [true, false]) {
    const { records, storage, writer } = fixture();
    if (!hasBackup) records.delete(backup);
    const before = new Map(records);
    const full = {
      ...storage,
      setItem(name, value) {
        if (name === key) throw new Error("quota");
        storage.setItem(name, value);
      },
    };
    assert.throws(() => writer.write(full, incoming), /quota/);
    assert.deepEqual(records, before);
    writer.write(storage, incoming);
    assert.equal(records.get(backup), original);
    assert.deepEqual(JSON.parse(records.get(key)), incoming);
  }
});

test("rollback does not replace an independent backup", () => {
  const { records, storage, writer } = fixture();
  const full = {
    ...storage,
    setItem(name, value) {
      if (name === key) {
        records.set(backup, "other writer");
        throw new Error("quota");
      }
      storage.setItem(name, value);
    },
  };
  assert.throws(() => writer.write(full, incoming), /quota/);
  assert.equal(records.get(backup), "other writer");
  assert.equal(records.get(key), original);
});

test("identical transfers and empty destinations preserve the earlier backup", () => {
  for (const empty of [true, false]) {
    const { records, storage, writer } = fixture();
    if (empty) records.delete(key);
    else records.set(key, JSON.stringify(incoming));
    writer.write(storage, incoming);
    assert.equal(records.get(backup), archived);
    assert.deepEqual(JSON.parse(records.get(key)), incoming);
  }
});

test("invalid JSON cannot consume the pending backup", () => {
  const { records, storage, writer } = fixture();
  const cycle = {};
  cycle.self = cycle;
  for (const value of [cycle, undefined]) {
    assert.throws(() => writer.write(storage, value), TypeError);
    assert.equal(records.get(backup), archived);
    assert.equal(records.get(key), original);
  }
  writer.write(storage, incoming);
  assert.equal(records.get(backup), original);
});
