// Shared producer for all official layouts. Inputs must already contain
// reviewed native contours and an explicit terrain agreement. This produces
// a candidate Room input, not a registered/playable map or a task verdict.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createOfficialPremadeMapAuthoringV1 } from
  "../../packages/product-composition/official-premade-map-authoring-v1.mjs";
import { compileOfficialSemanticRoomTerrainInputV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";

export async function produceOfficialPremadeMapAuthoringV1(input) {
  const sourceGeometry = JSON.parse(await readFile(input.sourceGeometryFile, "utf8"));
  const terrainAgreement = JSON.parse(await readFile(input.terrainAgreementFile, "utf8"));
  const authored = createOfficialPremadeMapAuthoringV1({ sourceGeometry, terrainAgreement,
    artAssetPath: input.artAssetPath, displayName: input.displayName, review: input.review });
  const prepared = compileOfficialSemanticRoomTerrainInputV1(authored.semanticTerrain);
  const receipt = { schema: "starcraft_tmg_official_premade_map_authoring_production_receipt_v1",
    ...authored.receipt, sourceGeometryInput: input.sourceGeometryFile,
    terrainAgreementInput: input.terrainAgreementFile,
    bindingHash: prepared.binding.bindingHash,
    semanticRulesGeometryHash: prepared.geometry.semanticRulesGeometryHash,
    overlayHash: prepared.overlay.receipt.overlayHash,
    actualRuleRows: prepared.overlay.rows.length,
    status: "authored_candidate_not_room_admission",
    groupLifecycleAndWholeGroupSightNotCertified:
      prepared.overlay.receipt.groupLifecycleAndWholeGroupSightNotCertified === true,
    taskAndRosterAdmissionPerformed: false, roomMutationPerformed: false,
    assetPublicationVerified: false, electronicMapConversionComplete: false,
    rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  await mkdir(input.outputDirectory, { recursive: true });
  for (const [name, value] of [
    ["authored-map.json", authored], ["semantic-room-input.json", authored.semanticTerrain],
    ["semantic-rules-geometry.json", prepared.geometry], ["room-terrain-overlay.json", prepared.overlay],
    ["authoring-production-receipt.json", receipt],
  ]) await writeFile(path.join(input.outputDirectory, name), JSON.stringify(value, null, 2));
  return receipt;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]); return pairs;
  }, []));
  for (const name of ["source", "agreement", "asset-path", "author", "authored-at", "out"]) {
    if (!options[name] || options[name].startsWith("--")) throw new Error(`PREMADE_MAP_AUTHORING_ARGUMENT_REQUIRED:${name}`);
  }
  const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const resolveInput = value => {
    const file = path.resolve(workspace, value);
    if (!file.startsWith(`${workspace}${path.sep}`)) throw new Error("PREMADE_MAP_AUTHORING_PATH_OUTSIDE_WORKTREE");
    return file;
  };
  const receipt = await produceOfficialPremadeMapAuthoringV1({
    sourceGeometryFile: resolveInput(options.source), terrainAgreementFile: resolveInput(options.agreement),
    artAssetPath: options["asset-path"], displayName: options["display-name"],
    review: { author: options.author, authoredAt: options["authored-at"] },
    outputDirectory: resolveInput(options.out),
  });
  console.log(JSON.stringify(receipt));
}
