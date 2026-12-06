import { ART_INVENTORY as previous } from "./andromeda-native-deck-inventory-v2.mjs";

// The captured V2 measurement keeps the reviewed whole body, but its sampled
// east notch places the old endpoint just outside (both endpoints were ground).
// Deepen this explicit approach onto visible paving. No body remeasurement,
// coordinate-conversion change, inferred ramp or admission relaxation.
export const ART_INVENTORY = Object.freeze({ ...previous, annotationRevision: 3,
  accesses: previous.accesses.map(access =>
    access.regionId === "native_access_west_pod_east"
      ? { ...access, pixelPath: [[376,544],[270,525]] }
      : access),
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    savedMeasurementDiagnosis:
      "build/ticket-24-industrial-common-boundary-diagnostic-v1/andromeda-west-pod-access-diagnosis.json",
    measuredBodiesUnchanged: true,
    accessChange: "West pod east approach high endpoint moves from the rim notch onto the visible top. Remains a tabletop approach proposal, not independent native stair approval.",
  },
});
