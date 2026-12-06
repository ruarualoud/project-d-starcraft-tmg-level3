// V4 failures stay frozen. Only the two captured approach proposals change;
// the common access-only author preserves all parent surfaces and blockers.
import { METALOPOLIS_NATIVE_ACCESS_FAMILY_V4 as metalopolis,
  SHAKURAS_NATIVE_ACCESS_FAMILY_V4 as shakuras } from
  "./native-raised-platform-access-families-v4.mjs";

function corrected(previous, id, pixelPath, reason) {
  return Object.freeze({ ...previous, annotationRevision: 5,
    accesses: previous.accesses.map(access => access.regionId === id
      ? { ...access, pixelPath } : access),
    annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
      revisedAccessRegionIds: [id], revisedAccessReason: reason,
      causalReportDirectory: "build/ticket-24-native-access-rejected-source-causal-v1",
      surfacesAndBlockersUnchanged: true,
    },
  });
}

export const METALOPOLIS_NATIVE_ACCESS_FAMILY_V5 = corrected(metalopolis,
  "native_access_mce_south", [[970,515],[1038,461]],
  "The V4 high endpoint was outside the native centre-east floor. The unchanged native grid shows the southwest stair and interior paving northeast of it.");

export const SHAKURAS_NATIVE_ACCESS_FAMILY_V5 = corrected(shakuras,
  "native_access_sse_east", [[1720,677],[1613,675]],
  "The V4 ground endpoint was inside the actual chasm_east_north covering cell, although its source pixel was clear. Use the visible southeast approach below that blocker; retain the old high endpoint, source contour, blocker and tolerance.");
