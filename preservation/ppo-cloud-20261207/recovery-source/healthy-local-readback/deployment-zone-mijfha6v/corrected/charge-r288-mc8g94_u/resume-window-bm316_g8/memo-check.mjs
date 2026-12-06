import {types} from 'node:util';
export function replayMemoPlainData(value, visiting = new WeakSet(), requireFrozen = false) {
  if (value === null) return true;
  if (typeof value !== "object") return typeof value === "string"
    || typeof value === "boolean"
    || (typeof value === "number" && Number.isFinite(value) && !Object.is(value, -0));
  try {
    if (requireFrozen && (types.isProxy(value) || !Object.isFrozen(value))) return false;
    const array = Array.isArray(value);
    if (Object.getPrototypeOf(value) !== (array ? Array.prototype : Object.prototype)
      || visiting.has(value)) return false;
    const keys = Reflect.ownKeys(value);
    if (array && keys.length !== value.length + 1) return false;
    visiting.add(value);
    try {
      for (const key of keys) {
        if (typeof key !== "string") return false;
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor || !("value" in descriptor)) return false;
        if (array && key === "length") continue;
        if (!descriptor.enumerable || key === "__proto__") return false;
        if (array && (!Number.isSafeInteger(Number(key)) || Number(key) < 0
          || Number(key) >= value.length || String(Number(key)) !== key)) return false;
        if (!replayMemoPlainData(descriptor.value, visiting, requireFrozen)) return false;
      }
      return true;
    } finally { visiting.delete(value); }
  } catch { return false; }
}

