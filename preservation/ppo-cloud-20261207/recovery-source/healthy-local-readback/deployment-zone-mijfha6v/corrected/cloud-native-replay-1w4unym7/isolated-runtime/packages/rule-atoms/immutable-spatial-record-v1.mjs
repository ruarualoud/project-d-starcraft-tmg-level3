import { types } from "node:util";

const immutableSpatialRecords = new WeakSet();

export function deeplyImmutableSpatialRecord(value) {
  return visit(value, new WeakSet());
}

function visit(value, visiting) {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object") return ["string", "boolean"].includes(typeof value)
    || (typeof value === "number" && Number.isFinite(value));
  if (immutableSpatialRecords.has(value)) return true;
  if (types.isProxy(value) || !Object.isFrozen(value) || visiting.has(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (Array.isArray(value) ? prototype !== Array.prototype
    : prototype !== Object.prototype && prototype !== null) return false;
  visiting.add(value);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !descriptor || !("value" in descriptor)
      || !visit(descriptor.value, visiting)) {
      visiting.delete(value);
      return false;
    }
  }
  visiting.delete(value);
  immutableSpatialRecords.add(value);
  return true;
}
