// Offline isometry over an authored map. Official tasks stay in board space.
// Reuses the existing full-board art-overlay renderer; no image regeneration.
import assert from "node:assert/strict";

export function mirrorSemanticMapHorizontallyV1(binding) {
  assert.equal(binding.normalizedSpace?.width, 1000);
  assert.equal(binding.normalizedSpace?.origin, "bottom_left");
  assert.equal(binding.art?.origin, "top_left");
  assert.match(binding.art?.sha256 || "", /^[a-f0-9]{64}$/u);
  assert.deepEqual(binding.review?.sourceTopologyAnchors || [], [],
    "Authored topology anchors require an explicit coordinate transform");
  const point = value => ({ ...value, x: Number((1000 - value.x).toFixed(6)) });
  const raw = structuredClone(binding);
  raw.schema = "starcraft_tmg_competitive_map_semantic_geometry_binding_v1";
  raw.regions = binding.regions.map(region => ({ ...structuredClone(region),
    geometry: region.geometry.kind === "polygon"
      ? { ...region.geometry, rings: region.geometry.rings.map(ring =>
        ring.map(point).reverse()) }
      : { ...region.geometry, path: region.geometry.path.map(point) } }));
  raw.art.overlays = [{
    overlayId: `${binding.seedId}-horizontal-base-art-v1`,
    assetPath: binding.art.assetPath,
    sha256: binding.art.sha256,
    rectangleNormalized: { xMin: 0, xMax: 1000, yMin: 0, yMax: 1000 },
    flipX: true,
  }, ...(binding.art.overlays || []).map(overlay => {
    const rectangle = overlay.rectangleNormalized;
    const result = { ...structuredClone(overlay), rectangleNormalized: {
      ...rectangle,
      xMin: Number((1000 - rectangle.xMax).toFixed(6)),
      xMax: Number((1000 - rectangle.xMin).toFixed(6)),
    } };
    if (overlay.flipX) delete result.flipX;
    else result.flipX = true;
    return result;
  })];
  raw.review.method = "horizontal_isometry_of_reviewed_native_map_v1";
  raw.review.ambiguities = [...binding.review.ambiguities,
    `Horizontal isometry of binding ${binding.bindingHash}: artwork layers, polygon holes, cliffs and ground-to-high access paths reflected together; frozen official task coordinates unchanged.`];
  for (const key of ["geometryHash", "bindingHash", "transform", "counts"]) delete raw[key];
  return raw;
}
