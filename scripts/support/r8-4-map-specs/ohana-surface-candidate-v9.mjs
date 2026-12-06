// Isolated source retrace of the SAME saved display-v4 art. Never replace a
// frozen Room, infer terrain at runtime, or change official task coordinates.
import { SPEC as previous } from "./ohana-shore-candidate-v8.mjs";

const normalized = points => points.map(([x, y]) => [
  Number((x / 1254 * 1000).toFixed(3)),
  Number(((1 - y / 1254) * 1000).toFixed(3)),
]);
const surface = (regionId, label, points, evidence) => ({
  kind: "hand", regionId, label, semanticClass: "standable_high_ground",
  rulesSemantics: "standable_high_ground_surface", rings: [normalized(points)],
  artEvidence: evidence,
  reviewNote: "Inner horizontal rim traced on the saved 1254-square art; separate candidate coverage/overlap, full-base access and frozen task admission required.",
});

export const SPEC = {
  ...previous, bindingVersion: "9.0.0",
  regions: [
    ...previous.regions.filter(region => !["plateau_tl", "plateau_br"].includes(region.regionId)),
    surface("plateau_tl", "connected northwest and north-central tiled plateau", [
      [78,104],[85,80],[120,57],[159,55],[191,45],[235,44],[283,44],
      [329,51],[344,96],[348,135],[356,163],[370,179],[389,175],
      [399,151],[396,129],[397,110],[401,87],[423,69],[458,61],
      [498,65],[540,74],[562,95],[565,121],[552,162],[533,190],
      [519,211],[513,228],[495,244],[479,228],[458,209],[435,198],
      [416,204],[395,227],[406,258],[403,286],[389,308],[369,316],
      [347,315],[320,298],[291,294],[267,269],[247,273],[222,266],
      [199,272],[178,261],[146,262],[115,249],[94,231],[80,207],
      [77,175],[79,145],
    ], "north-link crop (315,95,145,150): contiguous paved bridge between TL and north-central top; same-level tabletop surface, not a fictitious ground gap. North-southeast crop (430,170,190,170): external descending pavement is the real access, not the old internal east connector."),
    surface("plateau_br", "southeast main walled plateau", [
      [833,935],[856,924],[875,917],[899,923],[920,940],[947,955],
      [981,956],[1003,947],[1030,961],[1058,967],[1101,970],
      [1140,979],[1171,1001],[1185,1032],[1183,1072],[1178,1111],
      [1160,1151],[1131,1175],[1095,1194],[1051,1204],[1000,1208],
      [958,1205],[923,1186],[909,1161],[907,1114],[898,1084],
      [883,1062],[863,1045],[847,1035],[837,1032],[844,1008],
      [828,983],[820,958],
    ], "east-lower-br-link crop (930,830,170,210): vegetated/rocky separation, not the old north gate or continuous high ground. br-northwest-link crop (740,920,200,200): retain the visibly paved diagonal external access into the main southeast top."),
    surface("plateau_south_mid_east", "south-central east tiled plateau", [
      [741,995],[763,1003],[781,1025],[793,1061],[801,1091],
      [800,1119],[790,1148],[774,1169],[741,1184],[711,1185],
      [683,1172],[659,1151],[649,1132],[650,1112],[657,1093],
      [680,1069],[696,1044],[712,1020],[726,1004],
    ], "south-east-northwest crop (620,875,230,225): own visible northwest paved slope. south-centre-link crop (575,1040,140,200): separate from BC across cliff/vegetation; do not merge the two surfaces."),
    surface("plateau_east_lower", "east lower coastal tiled plateau", [
      [1134,683],[1164,699],[1181,725],[1184,760],[1180,800],
      [1166,838],[1139,867],[1107,880],[1074,875],[1044,862],
      [1016,845],[991,826],[984,811],[993,794],[1021,776],
      [1050,757],[1078,733],[1102,705],[1118,687],
    ], "east-lower-northwest crop (865,620,300,210): broad paved slope west/northwest of the top. The vegetation below its southern retaining rim is not part of this high surface or the BR surface."),
  ],
  ramps: [
    ...previous.ramps.filter(ramp => !["ramp_ptl_east", "ramp_pbr_north",
      "ramp_pbr_northwest", "ramp_pbc_northeast"].includes(ramp.regionId)),
    { regionId: "ramp_ptl_southeast", label: "connected north plateau southeast slope",
      linked: "plateau_tl", path: normalized([[551,291],[492,222]]),
      widthNormalized: 42, artEvidence: "Visible descending paved slope in north-southeast crop; width follows the paving, not a task target clearance." },
    { regionId: "ramp_pbr_northwest", label: "BR northwest diagonal paved slope",
      linked: "plateau_br", path: normalized([[819,1106],[886,1048]]),
      widthNormalized: 42, artEvidence: "Visible paved diagonal in br-northwest-link crop, not vegetation north of BR." },
    { regionId: "ramp_pbc_north", label: "small BC north earthen slope",
      linked: "plateau_bc", path: normalized([[528,1015],[548,1100]]),
      widthNormalized: 42, artEvidence: "bc-north crop (420,960,260,160): uninterrupted dirt/grass approach into the small BC top; old east gate points into the gap between two distinct platforms." },
    { regionId: "ramp_psme_northwest", label: "south-central east northwest paved slope",
      linked: "plateau_south_mid_east", path: normalized([[669,948],[727,1027]]),
      widthNormalized: 42, artEvidence: "Visible descending paving in south-east-northwest crop, bounded by a retaining wall on one side and palms on the other." },
    { regionId: "ramp_pel_northwest", label: "east lower northwest paved slope",
      linked: "plateau_east_lower", path: normalized([[997,726],[1065,795]]),
      widthNormalized: 46, artEvidence: "Visible broad northwest paved slope in east-lower-northwest crop." },
  ],
  review: { ...previous.review, authoredAt: "2026-10-04",
    method: "same_art_inner_surface_and_actual_external_connector_retrace_v1" },
  ambiguities: [...previous.ambiguities,
    "V9 is an isolated same-art tabletop height interpretation. The north bridge is contiguous same-level high ground, not a ground/high/ground teleport. Surface IDs changed only in the new candidate; V8.1 signed Room r43 remains immutable.",
    "Three previously unclassified horizontal tops prompted this repair. Accesses are crop-backed; no blind automatic hull, mission carve-out, fake internal bridge or pixel-height claim. Full inventory and visual acceptance remain pending.",
  ],
};
export default SPEC;
