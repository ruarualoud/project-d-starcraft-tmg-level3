// Ticket 24 / Slice 254-R8 (2026-09-24 revision) — official source inventory.
//
// Builds the machine-readable official-rulebook and official-layout source
// inventory required by docs/ticket-24-slice-254r8-topology-fairness-revision-v1-2026-09-24.md
// ("Source inventory / plan first"): the current Core Rules Book with download
// date, PDF digest and page references; the pre-made layout pages; the
// official card sheets and FAQ; the twenty classic RTS-inspired art seeds
// with art digests; and the deployment/mission pairing matrix status.
//
// The inventory distinguishes RULES (binding) from TERRAIN DENSITY GUIDANCE
// (advisory). No Provider calls, no credential reads, no art or dataset
// overwrites. The rulebook bytes were re-downloaded on 2026-09-24 and matched
// the mirrored snapshot byte-for-byte (recorded below); the snapshot itself is
// not modified.
//
// Run: node scripts/support/ticket-24-slice-254r8-source-inventory-v1.mjs

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-2-poc-v1");
const sha256File = (rel) => createHash("sha256")
  .update(readFileSync(path.join(ROOT, rel))).digest("hex");

const SEEDS = [
  ["sc1_lost_temple_v1", "Lost Temple", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png"],
  ["sc1_fighting_spirit_1_4_v1", "Fighting Spirit", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/fighting-spirit-display-v2.png"],
  ["sc1_circuit_breakers_v1", "Circuit Breakers", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/circuit-breakers-display-v2.png"],
  ["sc1_python_1_3_v1", "Python", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/python-display-v2.png"],
  ["sc1_blue_storm_1_2_v1", "Blue Storm", "brood_war", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png"],
  ["sc1_tau_cross_1_1_v1", "Tau Cross", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/tau-cross-display-v2.png"],
  ["sc1_destination_1_1_v1", "Destination", "brood_war", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/brood-war/destination-display-v2.png"],
  ["sc1_heartbreak_ridge_2_2_v1", "Heartbreak Ridge", "brood_war", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/brood-war/heartbreak-ridge-display-v2.png"],
  ["sc1_andromeda_1_2_v1", "Andromeda", "brood_war", "Standard", 54, 36,
    "assets/client/battlefield/maps/brood-war/andromeda-display-v2.png"],
  ["sc1_match_point_1_4_v1", "Match Point", "brood_war", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/brood-war/match-point-display-v2.png"],
  ["sc2_metalopolis_v1", "Metalopolis", "starcraft_2", "Grand Offensive", 72, 36,
    "assets/client/battlefield/maps/starcraft-2/metalopolis-display-v1.png"],
  ["sc2_shakuras_plateau_2_0_v1", "Shakuras Plateau", "starcraft_2", "Grand Offensive", 72, 36,
    "assets/client/battlefield/maps/starcraft-2/shakuras-plateau-display-v1.png"],
  ["sc2_xelnaga_caverns_v1", "Xel'Naga Caverns", "starcraft_2", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v1.png"],
  ["sc2_daybreak_v1", "Daybreak", "starcraft_2", "Standard", 54, 36,
    "assets/client/battlefield/maps/starcraft-2/daybreak-display-v1.png"],
  ["sc2_cloud_kingdom_v1", "Cloud Kingdom", "starcraft_2", "Standard", 54, 36,
    "assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v1.png"],
  ["sc2_antiga_shipyard_v1", "Antiga Shipyard", "starcraft_2", "Standard", 54, 36,
    "assets/client/battlefield/maps/starcraft-2/antiga-shipyard-display-v1.png"],
  ["sc2_ohana_v1", "Ohana", "starcraft_2", "Skirmish", 36, 36,
    "assets/client/battlefield/maps/starcraft-2/ohana-display-v1.png"],
  ["sc2_whirlwind_v1", "Whirlwind", "starcraft_2", "Grand Offensive", 72, 36,
    "assets/client/battlefield/maps/starcraft-2/whirlwind-display-v1.png"],
  ["sc2_frost_le_v1", "Frost LE", "starcraft_2", "Grand Offensive", 72, 36,
    "assets/client/battlefield/maps/starcraft-2/frost-display-v1.png"],
  ["sc2_abyssal_reef_le_v1", "Abyssal Reef", "starcraft_2", "Grand Offensive", 72, 36,
    "assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png"],
];

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const inventory = {
    schema: "starcraft_tmg_ticket_24_r8_official_source_inventory_v1",
    version: "1.0.0",
    generatedBy: "scripts/support/ticket-24-slice-254r8-source-inventory-v1.mjs",
    coreRulesBook: {
      title: "StarCraft: Tabletop Miniature Game — Core Rules Book (EN)",
      officialUrl: "https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf",
      localSnapshot: "build/source-intake/official-rules/StarCraft-TMG_EN.pdf",
      snapshotMirroredAt: "2026-09-23",
      currencyVerifiedAt: "2026-09-24",
      currencyVerification: "re-downloaded from the official URL on 2026-09-24; sha256 identical to the mirrored snapshot (byte-for-byte); snapshot not overwritten",
      sha256: sha256File("build/source-intake/official-rules/StarCraft-TMG_EN.pdf"),
      pages: 128,
      pageReferences: {
        "4.6 Gap Clearance and Model Size (RULE)": {
          page: 37,
          rulesContent: "Size 2 or lower may pass through gaps at least 1 inch wide; Size 3 or larger requires a gap at least 3 inches wide; regardless of clearance a model cannot be set where its base does not physically fit (clearance governs movement through a space, not stopping inside one); terrain openings count as gaps; applies to Move, Run, Charge, Disengage and Close Ranks; Flying Units ignore Gap Clearance during movement but must end in a legal position where the base physically fits",
        },
        "Part 7 The Battlefield / 7.1 Line of Sight (RULE)": {
          page: 45,
          rulesContent: "2D top-down LoS from any part of the acting base to any part of the target base; Full Cover blocks LoS when the terrain Effective Size >= both attacker and target; Close Quarters within 1 inch of the same terrain piece and 3 inches of each other bypasses Direct Cover/Elevation/Dead Zone",
        },
        "9.3 Battlefield Setup (setup sequence RULE + density GUIDANCE)": {
          page: 78,
          rulesContent: "Mission Markers may be placed on MID GROUND and HIGH GROUND elevation but cannot be placed on impassable terrain; on overlap the terrain piece moves as close as possible to the marker without overlapping it",
          guidanceContent: "Terrain density guidelines (advisory, Standard 36x54 scaled proportionally): 8-12 pieces total; 0-2 Size 0; 2-4 Size 1; 6-8 Size 2; 1-2 Size 3+ if available; 4-6 Grass (Size 2 special); every quarter >= 2 significant pieces and none empty or impassably dense; centre within 6 inches of table centre holds at least one significant piece; at least 2 clear fire lanes of 6 inches or wider roughly entry-edge to entry-edge; every Size 3+ standable piece has at least one ACCESS POINT reachable from ground level without passing through another Size 2+ piece",
        },
        "Pre-made battlefield layouts (official layouts corpus)": {
          standardD6Pages: [116, 117, 118, 119, 120, 121],
          skirmishD3Pages: [124, 125, 126],
          additionalLayoutPages: [122, 123, 127],
          note: "pre-made map diagrams selected by D6 (Standard 54x36) or D3 (Skirmish 36x36) per 9.3; pages carry assembly lists (Head Statue, Statue Shard, Vespene Geyser, Shrubs A/B, Protoss Banner, Temple Obelisk, Wall Sets 1-6, Lost Temple Ramp on pages 122/126) and 6-inch grid references; layout piece placements are graphical and are extracted separately (official-layout extraction workstream)",
        },
        "ISBN / colophon": { page: 128 },
      },
    },
    officialCardSheets: [
      { title: "Terran P2P Card Sheets A4 EN",
        path: "build/source-intake/official-rules/StarCraft-Terran-P2P-Card-Sheets-A4_EN.pdf",
        sha256: sha256File("build/source-intake/official-rules/StarCraft-Terran-P2P-Card-Sheets-A4_EN.pdf") },
      { title: "Zerg P2P Card Sheets A4 EN",
        path: "build/source-intake/official-rules/StarCraft-Zerg-P2P-Card-Sheets-A4_EN.pdf",
        sha256: sha256File("build/source-intake/official-rules/StarCraft-Zerg-P2P-Card-Sheets-A4_EN.pdf") },
      { title: "Protoss P2P Card Sheets A4 EN",
        path: "build/source-intake/official-rules/StarCraft-Protoss-P2P-Card-Sheets-A4_EN.pdf",
        sha256: sha256File("build/source-intake/official-rules/StarCraft-Protoss-P2P-Card-Sheets-A4_EN.pdf") },
    ],
    officialFaq: {
      title: "StarCraft TMG FAQ EN (v1, mirrored 2026-09-03)",
      path: "build/source-intake/official-rules/faq-v1-2026-09-03/StarCraft-TMG-FAQ_EN.pdf",
      sha256: sha256File("build/source-intake/official-rules/faq-v1-2026-09-03/StarCraft-TMG-FAQ_EN.pdf"),
    },
    officialDownloadsPage: {
      url: "https://starcraft-tmg.com/de/downloads",
      note: "the downloads page indexes the rulebook, card sheets and FAQ already mirrored above; the pre-made layouts ship inside the rulebook itself (last pages), not as separate downloads; no paid or credentialed source was accessed",
    },
    twentyClassicSeeds: SEEDS.map(([seedId, displayName, gameEra,
      engagementScale, widthInches, heightInches, artPath]) => ({
      seedId, displayName, gameEra, engagementScale,
      battlefield: { widthInches, heightInches },
      artPath,
      artSha256: sha256File(artPath),
      status: "classic RTS-inspired generated-original art seed; NOT the same as the rulebook pre-made layouts (kept in a separate ID namespace)",
    })),
    deploymentMissionPairingMatrix: {
      contract: "packages/product-composition/official-competitive-map-mission-compatibility-v1.mjs",
      coverage: "5 official deployment profiles x 5 official mission profiles per engagement scale (75 map x deployment / 375 map x mission x deployment combinations certified on 2026-09-16 for Skirmish and Standard); Grand Offensive has no official card geometry in the current dataset — scale-exact preview only, no formal mission rooms (documented, not invented)",
      grandOffensiveNote: "Abyssal Reef and other Grand Offensive seeds therefore run the base-aware topology and fairness diagnostics WITHOUT official deployment/mission cards; every such result is labelled scale_exact_preview_not_official_task_geometry",
    },
    rulesVersusGuidance: "RULES (4.6 gap clearance, 7.1 LoS/cover, 9.3 setup sequence incl. mission-marker/impassable resolution) bind acceptance; terrain density counts/distribution/fire-lane guidance in 9.3 are advisory diagnostics — deviations are flagged, never converted into invented legality",
    sourceRefreshPerformed: false,
    credentialsAccessed: false,
    paidProviderCalls: 0,
    trainingTruth: false,
  };
  const outPath = path.join(OUT_DIR, "official-source-inventory-v1.json");
  writeFileSync(outPath, JSON.stringify(inventory, null, 2));
  console.log(JSON.stringify({ ok: true, outPath: path.relative(ROOT, outPath),
    inventoryHash: createHash("sha256")
      .update(readFileSync(outPath)).digest("hex") }, null, 2));
}

main();
