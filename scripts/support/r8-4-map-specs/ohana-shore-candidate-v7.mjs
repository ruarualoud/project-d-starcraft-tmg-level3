// Follow-up to the saved V6 north-entry failure: actual connected north beach.
// Old V5 Room and both V6 source reports remain immutable evidence.
import { SPEC as previous } from "./ohana-shore-candidate-v6.mjs";
import { SPEC as original } from "./ohana.mjs";

// The blue light/cable glyphs are decor inside visible plateau surfaces.
// Exclude only those two measured colour specks, not any coast/mission area.
const glyphBoxes = [
  { xMin: 51, xMax: 94, yMin: 245, yMax: 298 },
  { xMin: 133, xMax: 171, yMin: 735, yMax: 783 },
];

export const SPEC = {
  ...previous, bindingVersion: "7.0.0",
  art: { ...previous.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/ohana-display-v4-candidate.png",
    sha256: "f2a38dc01cca5a71c08190e46ee86892da30b8697d9edaec38e822e20d05eda6" },
  measures: { sea: { ...previous.measures.sea,
    text: original.measures.sea.text
      + "; visual review excludes the two cyan plateau glyph bounding boxes, not water",
    fn: (hsv, r, g, b, x, y) => original.measures.sea.fn(hsv, r, g, b)
      && !glyphBoxes.some(box => x >= box.xMin && x <= box.xMax
        && y >= box.yMin && y <= box.yMax),
    pick: "all", names: undefined, namePrefix: "sea_candidate_",
  } },
  regions: previous.regions.map(region => region.regionId === "plateau_tr"
    ? { ...region,
      rings: [[[594, 968], [638, 973], [677, 954], [710, 928], [713, 878],
        [738, 860], [780, 856], [806, 862], [810, 880], [790, 890],
        [765, 872], [740, 864], [710, 858], [682, 858], [634, 845],
        [596, 866], [583, 906], [580, 942]]],
      artEvidence: "Candidate display-v4: inner rim of TR plateau after actual north coastal-road widening; northwest source no longer covers the painted LOW entry road.",
      reviewNote: "Only this new northwestern cliff tip/inner rim follows the second imagegen coastal adaptation; unique western ramp remains linked and must be re-admitted under Rules." }
    : region),
  ambiguities: [...previous.ambiguities,
    "V6's candidate4/5 is historical: CHAR PLAINS P2 had only2 isolated northern entry witnesses. V7 paints a connected north apron and remaps the visibly retreated TR inner rim. All frozen task coordinates and base/collision standards remain unchanged.",
    "V7 remeasures all real sea components using the existing map predicate; no assumed reuse of V6 component indices or deletion of ocean by failed-task labels. Texture re-render outside the requested north adaptation still prevents pixel-identity claims.",
  ],
  review: { ...previous.review,
    method: "frozen_five_card_connected_coastal_entries_imagegen_review_candidate_v2" },
};
export default SPEC;
