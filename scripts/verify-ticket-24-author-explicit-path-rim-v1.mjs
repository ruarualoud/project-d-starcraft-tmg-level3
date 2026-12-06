#!/usr/bin/env node
// Captured call pattern: a measured high + an explicit native connector path,
// with no legacy centre hint. The author crashed before source normalization.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { buildMapRegions } from "./support/ticket-24-slice-254r8-4-map-authoring-v1.mjs";
const before = process.argv.includes("--before");
const out = before ? "build/ticket-24-author-explicit-path-rim-red-v1"
  : "build/ticket-24-author-explicit-path-rim-repair-v1";
const spec = { regions: [{ kind: "measured", measureKey: "high",
  semanticClass: "standable_high_ground", rulesSemantics: "standable_high_ground_surface" }],
  ramps: [{ regionId: "native_access", label: "native access", linked: "native_high",
    path: [[200,350],[400,350]], widthNormalized: 60 }], rampClearanceNorm: 50 };
const measures = { high: { predicateText: "retained whole native top", picked: [{
  name: "native_high", component: { index: 0, size: 200,
    outer: [[300,300],[350,300],[500,300],[500,500],[300,500],[300,350]], holes: [] },
}] } };
await mkdir(out, { recursive: true });
const save = data => writeFile(`${out}/report.json`, JSON.stringify(data, null, 2) + "\n");
if (before) {
  let error = null;
  try { buildMapRegions(spec, measures); } catch (e) { error = String(e.message); }
  await save({ capturedAuthorCall: spec, error, concreteUndefinedCentreCrash: error?.includes("undefined is not iterable"), providerCalls: 0 });
  assert.equal(error, null, "AUTHOR_EXPLICIT_PATH_MEASURED_HIGH_CRASH");
} else {
  const actual = buildMapRegions(spec, measures);
  const legacyHint = structuredClone(spec); legacyHint.ramps[0].centre = [300,350];
  const withCentre = buildMapRegions(legacyHint, measures);
  assert.deepEqual(actual, withCentre, "Explicit rim contact and existing matching centre must agree");
  const ramp = actual.find(r => r.regionId === "native_access");
  assert.deepEqual(ramp.geometry.path, spec.ramps[0].path, "Never rewrite the actual connector path");
  const r = { capturedAuthorCall: spec, explicitPathMeasuredHighAccepted: true,
    wholeLegacyCentreOutputEqual: true, connectorPathUnchanged: true,
    actualRegionCount: actual.length, productionRulesChanged: false, providerCalls: 0 };
  await save(r); console.log(JSON.stringify(r));
}
