// Generate an inspectable attribute draft, not a Rules/Room-approved map.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createOfficialPremadeTerrainAgreementDraftV1,
  createOfficialPremadeSizeGuardedTerrainPieceV1 } from
  "../../packages/product-composition/official-premade-terrain-authoring-agreement-v1.mjs";

export async function produceOfficialPremadeTerrainAgreementDraftV1(input) {
  const geometry = JSON.parse(await readFile(input.geometryFile, "utf8"));
  const sizeEvidence = JSON.parse(await readFile(input.sizeEvidenceFile, "utf8"));
  const draft = createOfficialPremadeTerrainAgreementDraftV1({ geometry, sizeEvidence });
  await mkdir(input.outputDirectory, { recursive: true });
  await writeFile(path.join(input.outputDirectory, "terrain-agreement-draft.json"), JSON.stringify(draft, null, 2));
  const rows = draft.entries.map(entry => `| ${entry.instanceId} | ${entry.pieceCandidates.join(" / ")} | ${entry.attributes.size ?? "未知"} | ${entry.pendingFields.join(", ")} |`);
  const text = ["# 官方首图地形属性草案", "", "待明确约定；没有规则或房间准入。空值不是Size0。",
    "", `地图：${draft.mapId}；${draft.counts.instances}件，已知Size${draft.counts.knownSizes}件，未知${draft.counts.unknownSizes}件。`,
    "", "| 实例 | 组件候选 | Size | 待明确字段 |", "| --- | --- | --- | --- |", ...rows,
    "", "组件身份、地形组、属性和源码轮廓分别记录。草丛A/B未按配额识别；图像孔洞不是已约定规则开口。",
    "Size事实来自已冻结官方示例；其余值由明确电子桌面约定/实际setup提供，不从图像颜色或旧分类推断。", ""].join("\n");
  await writeFile(path.join(input.outputDirectory, "terrain-agreement-review.md"), text);
  let verification = null;
  if (input.verifyNullSize) {
    const attrs = { size: null, terrainKind: "ordinary", heightTier: "ground_level",
      standableHorizontalSurface: false, blocksPlacement: false, openingsPolicy: "no_openings_agreed" };
    const footprint = { minXMilliInches: 1000, maxXMilliInches: 2000, minYMilliInches: 1000, maxYMilliInches: 2000 };
    let nullRejected = false; let error = null;
    try { createOfficialPremadeSizeGuardedTerrainPieceV1({ id: "null-size-fixture", attributes: attrs, footprint }); }
    catch (e) { error = e.message; nullRejected = error.startsWith("PREMADE_TERRAIN_SIZE_EXPLICIT_NUMBER_REQUIRED"); }
    const explicitZero = createOfficialPremadeSizeGuardedTerrainPieceV1({ id: "explicit-zero-fixture",
      attributes: { ...attrs, size: 0 }, footprint });
    verification = { concreteBug: "unknown_null_size_coerced_to_zero_at_existing_kernel_boundary",
      nullRejected, error, explicitZeroPreserved: explicitZero.size === 0,
      passed: nullRejected && explicitZero.size === 0, fixtureOnly: true, rulesKernelChanged: false,
      draftAccepted: false, roomMutated: false, rulesAuthorityGranted: false, trainingTruth: false };
    await writeFile(path.join(input.outputDirectory, "null-size-guard-verification.json"), JSON.stringify(verification, null, 2));
  }
  return { draft, verification };
}
if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]); return pairs;
  }, []));
  for (const key of ["geometry", "size-evidence", "out"]) if (!options[key]) throw new Error("PREMADE_TERRAIN_DRAFT_ARGUMENT_MISSING");
  const result = await produceOfficialPremadeTerrainAgreementDraftV1({ geometryFile: path.resolve(options.geometry),
    sizeEvidenceFile: path.resolve(options["size-evidence"]), outputDirectory: path.resolve(options.out),
    verifyNullSize: options["verify-null-size"] === "true" });
  console.log(JSON.stringify({ counts: result.draft.counts, status: result.draft.status,
    verification: result.verification, rulesAuthorityGranted: false }));
  if (result.verification && !result.verification.passed) process.exitCode = 1;
}
