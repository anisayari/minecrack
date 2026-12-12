/** Version 1 is shared by browser saves and one-use desktop transfers. */
export function validSave(data) {
  return !!(
    data?.version === 1 &&
    typeof data.seed === "string" &&
    data.player && typeof data.player === "object" && !Array.isArray(data.player) &&
    data.inventory?.counts && typeof data.inventory.counts === "object" &&
    !Array.isArray(data.inventory.counts) && Array.isArray(data.inventory.slots)
  );
}

export function restoreVitals(data) {
  const meter = (value) => Number.isFinite(value)
    ? Math.max(0, Math.min(100, value))
    : 100;
  return {
    health: meter(data.health),
    hunger: meter(data.hunger),
    air: meter(data.air),
  };
}

/** Keep the backup requirement across failed transfer writes and later retries. */
export function createSaveWriter(key) {
  const backupKey = `${key}-before-transfer`;
  let backupPending = false;
  return {
    beginTransfer() {
      backupPending = true;
    },
    write(storage, snapshot) {
      const encoded = JSON.stringify(snapshot);
      if (encoded === undefined) throw new TypeError("Expected a JSON snapshot");
      if (!backupPending) {
        storage.setItem(key, encoded);
        return;
      }

      const previous = storage.getItem(key);
      if (previous !== encoded) {
        const backup = previous === null ? null : storage.getItem(backupKey);
        const changed = previous !== null && previous !== backup;
        if (changed) storage.setItem(backupKey, previous);
        try {
          storage.setItem(key, encoded);
        } catch (error) {
          // A failed Web Storage write leaves the primary untouched. Check
          // both values for intervening edits before restoring the backup.
          if (
            changed &&
            storage.getItem(key) === previous &&
            storage.getItem(backupKey) === previous
          ) {
            if (backup === null) storage.removeItem(backupKey);
            else storage.setItem(backupKey, backup);
          }
          throw error;
        }
      }
      backupPending = false;
    },
  };
}
