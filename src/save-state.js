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
