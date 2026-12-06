// Same art and source contour as V10. Only this candidate's connected
// northern high surface uses finer inscribed cells; historical Rooms retain
// their original frozen geometry. Never cover a cliff to rescue a task.
import { SPEC as previous } from "./ohana-north-bridge-candidate-v10.mjs";

export const SPEC = {
  ...previous, bindingVersion: "11.0.0",
  regions: previous.regions.map(region => region.regionId === "plateau_tl"
    ? { ...region, rasterResolutionMilliInches: 125 } : region),
  review: { ...previous.review,
    method: "same_art_same_contour_fine_north_surface_candidate_v1" },
  ambiguities: [...previous.ambiguities,
    "V10 source admits the real 32mm base, but 250-milli inscribed Rules cells lose the connection. V11 explicitly requests 125-milli cells for plateau_tl only, with unchanged artwork/contour and separate task/art/Room evidence; no old Room is upgraded.",
  ],
};
export default SPEC;
