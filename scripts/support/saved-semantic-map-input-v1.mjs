// Offline evidence reuse, not a map admission or a second geometry compiler.
import path from "node:path";
import { readFile } from "node:fs/promises";
import { verifyOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { verifyOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

export async function loadSavedSemanticMapInputV1({ root, bindingFile,
  geometryFile, expectedSeedId }) {
  const filename = relative => {
    if (typeof relative !== "string" || !relative) {
      throw new Error("SAVED_SEMANTIC_MAP_FILE_REQUIRED");
    }
    const resolved = path.resolve(root, relative);
    if (!resolved.startsWith(path.resolve(root) + path.sep)) {
      throw new Error("SAVED_SEMANTIC_MAP_PATH_OUTSIDE_WORKTREE");
    }
    return resolved;
  };
  const [binding, geometry] = await Promise.all([bindingFile, geometryFile]
    .map(async relative => JSON.parse(await readFile(filename(relative), "utf8"))));
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding);
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  if (binding.seedId !== expectedSeedId || geometry.seedId !== expectedSeedId
    || binding.bindingHash !== geometry.bindingHash
    || binding.geometryHash !== geometry.bindingGeometryHash) {
    throw new Error("SAVED_SEMANTIC_MAP_SOURCE_GEOMETRY_MISMATCH");
  }
  return { binding, geometry };
}
