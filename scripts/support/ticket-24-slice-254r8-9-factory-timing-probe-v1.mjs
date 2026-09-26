#!/usr/bin/env node
// Ticket 24 R8-9 slowness diagnosis probe — times each phase of the real
// Standard-2000 room factory boot for a given map seed. Not a gate; writes a
// timing JSON so the R8-9 wiring gate can be scoped inside the budget.
import path from "node:path";
import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const seedId = process.argv[2] || "sc1_lost_temple_v1";
const marks = [];
const mark = (label) => marks.push({ label, atMs: Date.now() - startedAt });
const startedAt = Date.now();
mark("start");

const { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } = await import(
  path.join(ROOT, "scripts/support/official-development-tranche-source-lock-fixture-v1.mjs"));
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
mark("source-lock-fixture-load");

const { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } = await import(
  path.join(ROOT, "packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs"));
const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
mark("adapter-catalogue");

const { compileOfficialCompetitiveMapTwoLayerV1 } = await import(
  path.join(ROOT, "packages/product-composition/official-competitive-map-two-layer-compiler-v1.mjs"));
const compilation = compileOfficialCompetitiveMapTwoLayerV1({
  adapterCatalogue: catalogue, seedId, elementSelections: [], passageSelections: [] });
mark("two-layer-compile");

const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
  path.join(ROOT, "packages/product-composition/official-standard-room-factory-v1.mjs"));
const serverSeatPlan = ["player1", "player2"].map((sideKey) => ({
  label: `${sideKey}Supervisor`, seatKey: sideKey, roleMode: "supervisor",
  principalType: "human" }));
const factory = createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
  mapConfiguration: { seedId }, roomId: `ticket24-r8-9-probe-${seedId}` });
mark("factory-boot");

const manifest = factory.state.board?.battlefieldMapManifest || null;
const terrain = factory.state.board?.terrain || [];
mark("state-inspect");

await mkdir(path.join(ROOT, "build/ticket-24-slice-254r8-9-diagnosis"), { recursive: true });
const out = { seedId, marks, mapCompilationHash: manifest?.mapCompilationHash,
  mapRoomFreezeHash: manifest?.mapRoomFreezeHash,
  terrainPieceCount: terrain.length,
  compilationTerrainPieces: compilation?.terrain?.length ?? null };
await writeFile(path.join(ROOT, `build/ticket-24-slice-254r8-9-diagnosis/probe-${seedId}.json`),
  JSON.stringify(out, null, 2));
for (let i = 0; i < marks.length; i += 1) {
  const delta = i === 0 ? 0 : marks[i].atMs - marks[i - 1].atMs;
  console.log(`${String(delta).padStart(8)} ms  +${marks[i].atMs}  ${marks[i].label}`);
}
