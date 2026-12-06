// Shared offline native-pixel -> author-spec seam. No image classifier, map
// template, task coordinates, base sizes or runtime Rules live here. Native
// contours/holes and access proposals are map-specific reviewed INPUTS.
import assert from "node:assert/strict";

export function authorNativeArtTerrainFamilyV1({ art, seedId, inventory }) {
  assert.equal(inventory.seedId, seedId, "NATIVE_FAMILY_SEED_MISMATCH");
  assert.equal(inventory.pixelOrigin, "top_left");
  assert.deepEqual(inventory.pixelSize, art.pixelSize, "NATIVE_FAMILY_PIXEL_SIZE_MISMATCH");
  assert.equal(inventory.artSha256, art.sha256, "NATIVE_FAMILY_ASSET_MISMATCH");
  assert.equal(inventory.rulesAuthority, false);
  const { width, height } = art.pixelSize;
  assert.ok(width > 0 && height > 0);
  const normalized = point => {
    assert.ok(Array.isArray(point) && point.length === 2);
    const [x, y] = point;
    assert.ok(Number.isFinite(x) && Number.isFinite(y)
      && x >= 0 && x <= width && y >= 0 && y <= height, "NATIVE_FAMILY_POINT_OUTSIDE_ART");
    return [Math.round(x / width * 1000000) / 1000,
      Math.round((1 - y / height) * 1000000) / 1000];
  };
  const regions = [], byId = new Map();
  const add = region => {
    assert.ok(typeof region.regionId === "string" && region.regionId.length > 0);
    assert.ok(!byId.has(region.regionId), "NATIVE_FAMILY_DUPLICATE_ID");
    byId.set(region.regionId, region); regions.push(region);
  };
  for (const reference of inventory.regions) {
    const pixelRings = reference.pixelRings ?? [reference.pixelRing];
    assert.ok(pixelRings.length > 0 && pixelRings.every(ring => ring.length >= 3));
    const regionId = reference.sourceRegionId ?? reference.regionId;
    assert.ok(typeof reference.rulesSemantics === "string" && reference.rulesSemantics.length > 0,
      "NATIVE_FAMILY_RULE_SEMANTICS_REQUIRED");
    const rings = pixelRings.map(ring => ring.map(normalized));
    add({ kind: "hand", regionId, label: reference.label ?? regionId.replaceAll("_", " "),
      semanticClass: reference.expectedSemanticClass, rulesSemantics: reference.rulesSemantics,
      rings, artEvidence: `Native ${inventory.familyId ?? "reviewed family"}: ${reference.regionId}`,
      reviewNote: reference.note ?? "Offline native annotation; not full ART or Rules admission.",
      ...(reference.rasterResolutionMilliInches ? {
        rasterResolutionMilliInches: reference.rasterResolutionMilliInches } : {}),
    });
    if (reference.sourceRimRegionId) {
      assert.equal(reference.expectedSemanticClass, "standable_high_ground");
      const outer = rings[0];
      add({ kind: "handPolyline", regionId: reference.sourceRimRegionId,
        label: `${regionId} outer rim`, linkedRegionId: regionId,
        path: [...outer, outer[0]], artEvidence: `Same native outer rim: ${reference.regionId}`,
        reviewNote: "Connected surface joins remain internal, not artificial cliffs; access widths and physical crossing require independent approval.",
      });
    }
  }
  const ramps = (inventory.accesses ?? []).map(access => {
    assert.equal(byId.get(access.linkedRegionId)?.semanticClass, "standable_high_ground",
      "NATIVE_FAMILY_ACCESS_TARGET_INVALID");
    assert.ok(!byId.has(access.regionId), "NATIVE_FAMILY_DUPLICATE_ID");
    byId.set(access.regionId, access);
    assert.ok(access.pixelPath.length >= 2);
    // Scalar pixel widths are isotropic only for square native artwork.
    // Rectangular artwork must explicitly supply the compiler's normalized
    // width, rather than silently stretch a pixel width along one axis.
    assert.ok(access.widthNormalized || width === height, "NATIVE_FAMILY_ANISOTROPIC_WIDTH_REQUIRED");
    const widthNormalized = access.widthNormalized ?? access.widthPixels / width * 1000;
    assert.ok(Number.isFinite(widthNormalized) && widthNormalized > 0);
    return { regionId: access.regionId, label: access.label ?? access.regionId.replaceAll("_", " "),
      linked: access.linkedRegionId, path: access.pixelPath.map(normalized),
      widthNormalized: Math.round(widthNormalized * 1000) / 1000,
      approachPolicy: "authored_ground_high_endpoints_v1",
      artEvidence: `Native ${inventory.familyId ?? "reviewed family"}: explicit ground-to-top proposal`,
      reviewNote: "Do not promote from field presence: actual native ramp boundary, whole-base route, official task and signed Room evidence remain separate.",
    };
  });
  return { regions, ramps, provenance: { seedId, familyId: inventory.familyId ?? null,
    artSha256: inventory.artSha256, runtimePixelInference: false,
    fullMapArtworkAccepted: false, rulesAuthority: false } };
}
