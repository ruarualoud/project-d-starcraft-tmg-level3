// Same saved art; restore the real east-platform inner rim and two visible
// paved access routes. No mission coordinates or independent review mask imports.
import { SPEC as previous } from "./ohana-art-access-candidate-v13.mjs";
const normalized = points => points.map(([x,y]) => [
  Number((x/1254*1000).toFixed(3)), Number(((1-y/1254)*1000).toFixed(3)),
]);
const top = [[780,306],[802,300],[824,297],[839,306],[857,303],
  [877,298],[898,287],[920,296],[942,304],[966,299],[996,298],
  [1021,296],[1042,313],[1048,335],[1054,351],[1066,368],
  [1064,392],[1057,401],[1063,420],[1059,446],[1045,465],
  [1022,476],[1003,477],[993,496],[976,509],[955,521],
  [931,527],[912,532],[891,530],[872,519],[859,503],
  [851,482],[839,467],[842,444],[842,422],[831,408],
  [815,410],[800,407],[790,399],[780,403],[762,395],
  [753,383],[752,369],[754,345],[769,337],[768,326]];
const approachPolicy = "authored_ground_high_endpoints_v1";
export const SPEC = {
  ...previous, bindingVersion:"14.0.0",
  regions:previous.regions.map(region => region.regionId === "plateau_east_mid"
    ? { ...region,rings:[normalized(top)],
      artEvidence:"Native display-v5 crop (660,220,470,400): inner east-platform retaining rim; actual forest pocket is recessed, northwest/southwest descending pavement is approach terrain rather than a fictitious enlarged high top.",
      reviewNote:"Same bitmap; high extent retraced from visible horizontal surface, not route/mission masks. Explicit125 inscribed cells retained, complete ART/Ramp/Task/Room admission remains separate." }
    : region),
  ramps:[...previous.ramps.map(ramp => ramp.regionId === "ramp_pem_west"
    ? { ...ramp,label:"east platform southwest paved descent",
      path:normalized([[785,559],[889,484]]),widthNormalized:50,approachPolicy,
      artEvidence:"Native crop shows open diagonal southwest paving (785,559) toward the horizontal interior (889,484); the old west stair endpoint (759,433) lies in a forested cliff pocket. Declared path has ground first and high second; neither endpoint may be extrapolated.",
      reviewNote:"Candidate actual paving interpretation, not approved topology. Whole-base routes and authoritative terrain Rules must prove width and both directions." }
    : ramp),{
    regionId:"ramp_pem_northwest",label:"east platform northwest stone descent",
    linked:"plateau_east_mid",path:normalized([[705,297],[794,358]]),
    widthNormalized:48,approachPolicy,
    artEvidence:"Native crop shows the northwest stepped/paved opening from low lane (705,297) into the top (794,358); do not classify that entire outer approach as high ground.",
    reviewNote:"Second visible access, not an invented escape from the old closed west pocket. Exact authored endpoints, full-base clearance and same-version task/Room admission required.",
  }],
  review:{...previous.review,method:"native_east_rim_and_two_authored_endpoint_approaches_v1"},
  ambiguities:[...previous.ambiguities,
    "V14 corrects both the east art-reference interpretation and source, removing forest/descending aprons from high ground. Two actual openings replace the false west stair; all other V13 regions/accesses keep their semantics. No V11/V13 admission or Room is inherited.",
    "Explicit authored_ground_high_endpoints_v1 compiles as semantic Rules geometry1.3.0 and retains exactly the reviewed ground/high endpoints. Older absent-policy sources keep their old derivation; no historical Room or map is silently migrated.",
  ],
};
export default SPEC;
