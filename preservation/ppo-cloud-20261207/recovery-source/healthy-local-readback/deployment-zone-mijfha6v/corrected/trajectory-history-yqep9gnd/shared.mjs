import { createHash } from "node:crypto";
import { canonicalStarcraftTmgJson } from "file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs";

// Keep the canonicalizer's property order, including numeric keys. Stream the
// steps array in its original position in that encoding.
export function hashPlayerViewTrajectory(trajectory) {
  const { contentIdentity, steps, ...header } = trajectory;
  if (!Array.isArray(steps)) throw new TypeError("trajectory.steps must be an array");
  const ordered = JSON.parse(canonicalStarcraftTmgJson({ ...header, steps: [] }));
  const hash = createHash("sha256");
  hash.update("{");
  for (const [index, key] of Object.keys(ordered).entries()) {
    if (index) hash.update(",");
    hash.update(JSON.stringify(key) + ":");
    if (key !== "steps") {
      hash.update(JSON.stringify(ordered[key]));
      continue;
    }
    hash.update("[");
    for (let i = 0; i < steps.length; i++) {
      if (i) hash.update(",");
      hash.update(canonicalStarcraftTmgJson(steps[i]));
    }
    hash.update("]");
  }
  hash.update("}");
  return hash.digest("hex");
}

// Memoize only the latest value of each projected field for each acting seat.
// Equality uses the complete JSON bytes. Changed fields are still stored in full.
export function createViewerStateInterner() {
  const seats = new Map();
  function reuse(cache, key, value) {
    if (value === null || typeof value !== "object") return value;
    const text = JSON.stringify(value);
    const previous = cache.get(key);
    if (previous?.text === text) return previous.value;
    // Own the shared value and prevent one sample from mutating another.
    // A later seat view often extends the prior log with complete entries.
    // Match the entire serialized prefix and its delimiter before sharing it.
    let owned;
    if (key === "log" && Array.isArray(value) && Array.isArray(previous?.value) && previous.value.length > 0
        && text[previous.text.length - 1] === "," && text.startsWith(previous.text.slice(0, -1))) {
      const appended = JSON.parse("[" + text.slice(previous.text.length));
      owned = Object.freeze([...previous.value, ...freeze(appended)]);
    } else {
      owned = freeze(JSON.parse(text));
    }
    cache.set(key, { text, value: owned });
    return owned;
  }
  function freeze(node) {
    if (node && typeof node === "object") {
      for (const child of Object.values(node)) freeze(child);
      Object.freeze(node);
    }
    return node;
  }
  return function intern(view, seat) {
    if (!seats.has(seat)) seats.set(seat, { fields: new Map(), board: new Map() });
    const cache = seats.get(seat);
    return Object.fromEntries(Object.entries(view).map(([key, value]) => {
      if (key === "board" && value && typeof value === "object" && !Array.isArray(value)) {
        return [key, Object.fromEntries(Object.entries(value).map(
          ([field, child]) => [field, reuse(cache.board, field, child)],
        ))];
      }
      return [key, reuse(cache.fields, key, value)];
    }));
  };
}
