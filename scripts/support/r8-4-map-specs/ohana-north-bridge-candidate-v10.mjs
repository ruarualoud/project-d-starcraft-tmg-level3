// Local tabletop adaptation of the measured V9 north neck. Artwork and
// source change together; old V9/r43 bindings never change in place.
import { SPEC as previous } from "./ohana-surface-candidate-v9.mjs";

const normalized = points => points.map(([x,y]) => [
  Number((x/1254*1000).toFixed(3)),Number(((1-y/1254)*1000).toFixed(3)),
]);
const oldNeck = normalized([[479,228],[458,209],[435,198],[416,204],[395,227]]);
const bridge = normalized([[479,228],[468,215],[456,207],[447,209],
  [439,222],[426,235],[414,249]]);
function adaptedTop(region) {
  const outer = region.rings[0];
  const first = outer.findIndex(p => p[0]===oldNeck[0][0]&&p[1]===oldNeck[0][1]);
  if(first<0 || JSON.stringify(outer.slice(first,first+oldNeck.length))!==JSON.stringify(oldNeck)) {
    throw new Error("OHANA_V10_EXPECTED_V9_BRIDGE_SOURCE_REQUIRED");
  }
  return { ...region,rings:[[
    ...outer.slice(0,first),...bridge,...outer.slice(first+oldNeck.length),
  ],...region.rings.slice(1)],
    artEvidence: "Localized display-v5: the real paved neck now joins the same two northern tops; lower cliff retreat traced on the saved original/localized crop, not from mission coordinates.",
    reviewNote: "Recess only the lower cliff boundary following new paving. Upper forest notch and southeast external slope stay as drawn. Need exact-cell full-base bridge proof and frozen task/art admission; imagegen width instructions alone are not acceptance." };
}
export const SPEC = {
  ...previous,bindingVersion:"10.0.0",
  art:{...previous.art,
    assetPath:"/assets/client/battlefield/maps/starcraft-2/ohana-display-v5-bridge-candidate.png",
    sha256:"291b13d9ecb0c72b1c602ac3e72fbef48cea6d285173d3ba03700be50c1090af"},
  regions:previous.regions.map(r=>r.regionId==="plateau_tl"?adaptedTop(r):r),
  review:{...previous.review,authoredAt:"2026-10-04",
    method:"localized_existing_bridge_bitmap_and_visible_inner_cliff_retrace_v1"},
  ambiguities:[...previous.ambiguities,
    "V10 is a deliberate tabletop-playability artwork adaptation of the existing north paved bridge, not an assertion that the historical map already has this width. Modified bitmap is restricted to one feathered ellipse; encoded pixels outside it match the saved source exactly.",
    "All other surfaces, water, walls, foliage and ramp definitions inherit V9 unchanged. Official frozen tasks and old signed Rooms are immutable. This candidate is unregistered until full art/rules/task/Room acceptance; no automatic geometry dilation, fictional access or runtime pixel inference.",
  ],
};
export default SPEC;
