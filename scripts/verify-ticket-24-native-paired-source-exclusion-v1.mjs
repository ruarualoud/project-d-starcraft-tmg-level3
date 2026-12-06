#!/usr/bin/env node
// Regression for captured Daybreak paired-negative reinsertion. Exercise the
// real shared author CLI, not a replacement polygon or alternate Rules path.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [parent, inventory, outputArg, version] = process.argv.slice(2);
assert.ok(parent && inventory && outputArg && version,
  "Usage: <parent-binding> <native-inventory-module> <new-output> <new-version>");
const output = path.resolve(root, outputArg);
assert.ok(output.startsWith(root + path.sep));
execFileSync(process.execPath, ["scripts/author-ticket-24-native-family-source-v1.mjs",
  parent, inventory, outputArg, version], { cwd: root, stdio: "pipe" });
const source = JSON.parse(readFileSync(path.join(output, "report.json"), "utf8"));
const report = { schema: "ticket24_native_paired_source_exclusion_regression_v1",
  parent, inventory, version, bindingHash: source.bindingHash,
  pairedBoundaryMeasureCount: source.pairedBoundaryMeasureCount,
  sourceConflicts: source.sourceSeparation.violations,
  allUnrelatedSourceObjectsEqual: source.allUnrelatedSourceObjectsEqual,
  actualRulesExecuted: false, fullArtworkAccepted: false, providerCalls: 0,
  certified: source.pairedBoundaryMeasureCount > 0
    && source.sourceSeparation.overlapFree && source.allUnrelatedSourceObjectsEqual };
writeFileSync(path.join(output, "exclusion-regression.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
assert.ok(report.certified, "REVIEWED_PAIRED_NEGATIVE_REINSERTED_BY_MEASUREMENT");
