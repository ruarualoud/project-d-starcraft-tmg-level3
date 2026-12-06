// V12 exposed a real stale-connector failure after the oversized west top
// was removed. Preserve that failure; retrace only the visible open approach.
import { SPEC as previous } from "./ohana-art-boundary-candidate-v12.mjs";
const normalized = points => points.map(([x,y]) => [
  Number((x/1254*1000).toFixed(3)), Number(((1-y/1254)*1000).toFixed(3)),
]);
export const SPEC = {
  ...previous,
  bindingVersion: "13.0.0",
  ramps: previous.ramps.map(ramp => ramp.regionId === "ramp_pwp_southeast"
    ? { ...ramp, label: "west paved platform open eastern paved descent",
      path: normalized([[348,487],[252,450]]),
      artEvidence: "Native display-v5 crop (65,290,290,340): horizontal tiled top ends at the open eastern paving, which descends toward the central lane. The southern retaining rock face near y530–580 is NOT a gate. Trace ground (348,487) to inner top (252,450); width remains the existing 50-normalized proposal and requires whole-base admission.",
      reviewNote: "Candidate-only correction of stale mouth. Retains connector ID for lineage, not old geometry approval. No new stairs/bitmap, mission coordinates, fake south-rock crossing or high-surface dilation." }
    : ramp),
  review: { ...previous.review,
    method: "native_art_inner_rim_and_visible_open_approach_retrace_v1" },
  ambiguities: [...previous.ambiguities,
    "V12 compile failed SEMANTIC_RULES_RAMP_DISCONNECTED:ramp_pwp_southeast, confirming that its inherited connector relied on the oversized west surface. V13 relocates that candidate connector to the visible eastern paved opening; compilation is not visual, whole-base, task or signed-Room acceptance.",
  ],
};
export default SPEC;
