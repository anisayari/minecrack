export const BLOCKS = new Set([
  "grass",
  "dirt",
  "stone",
  "sand",
  "wood",
  "leaves",
  "ore",
  "lucky",
]);
export const RECIPES = {
  pickaxe: { wood: 4, stone: 3 },
  chocolatine: { wood: 3 },
  furry: { cuir: 5 },
  lucky: { ore: 8, stone: 4 },
};
export const MAX_STACK = 999999;

export class Inventory {
  constructor(creative = false) {
    this.counts = creative
      ? {
          pickaxe: 1,
          grass: 99,
          stone: 99,
          lucky: 30,
          chocolatine: 20,
          wood: 99,
          ore: 50,
        }
      : { pickaxe: 1, grass: 12, dirt: 8, chocolatine: 3 };
    this.slots = [
      "pickaxe",
      "grass",
      "dirt",
      "chocolatine",
      null,
      null,
      null,
      null,
      null,
    ];
    this.selected = 0;
  }
  add(id, n = 1) {
    if (typeof id !== "string" || !id || Object.hasOwn(Object.prototype, id) ||
        !Number.isSafeInteger(n) || n <= 0) return;
    this.counts[id] = Math.min(MAX_STACK, (this.counts[id] || 0) + n);
    if (!this.slots.includes(id)) {
      const i = this.slots.indexOf(null);
      if (i >= 0) this.slots[i] = id;
    }
  }
  remove(id, n = 1) {
    if (!Object.hasOwn(this.counts, id) ||
        !Number.isInteger(n) || n <= 0 || this.counts[id] < n)
      return false;
    this.counts[id] -= n;
    return true;
  }
  get active() {
    return this.slots[this.selected];
  }
  get hotbar() {
    return this.slots.map((id) =>
      id ? { id, count: this.counts[id] || 0 } : null,
    );
  }
  canCraft(id) {
    if (!Object.hasOwn(RECIPES, id) || this.counts[id] >= MAX_STACK) return false;
    const recipe = RECIPES[id];
    return (
      !!recipe &&
      Object.entries(recipe).every(([k, v]) => (this.counts[k] || 0) >= v)
    );
  }
  craft(id) {
    if (!this.canCraft(id)) return false;
    for (const [k, v] of Object.entries(RECIPES[id])) this.remove(k, v);
    this.add(id);
    return true;
  }
  serialize() {
    return {
      counts: { ...this.counts },
      slots: [...this.slots],
      selected: this.selected,
    };
  }
  restore(data, allowed) {
    if (!data?.counts || typeof data.counts !== "object" ||
        Array.isArray(data.counts) || !Array.isArray(data.slots)) return false;
    const entries = Object.entries(data.counts).filter(
      ([id, n]) =>
        allowed.has(id) && Number.isInteger(n) && n >= 0 && n <= MAX_STACK,
    );
    this.counts = Object.fromEntries(entries);
    this.slots = Array.from({ length: 9 }, (_, i) =>
      allowed.has(data.slots[i]) ? data.slots[i] : null,
    );
    this.selected = Number.isInteger(data.selected)
      ? Math.max(0, Math.min(8, data.selected)) : 0;
    return true;
  }
}
