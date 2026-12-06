#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { projectOfficialProductCatalogueV1 } from "../packages/source-data/official-product-catalogue-projection-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(
  ROOT,
  "apps/starcraft-tmg-expo/assets/data/official-product-catalogue-v1.json",
);

async function main() {
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  const catalogue = projectOfficialProductCatalogueV1({...source, sourceBinding:{sourceLockHash:source.lock.lockHash}});
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(catalogue, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({ output: path.relative(ROOT, OUTPUT),
    source: catalogue.source })}\n`);
}

await main();
