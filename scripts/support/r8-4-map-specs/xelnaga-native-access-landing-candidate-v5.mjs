// Access-only proposal derived from V4's retained whole-body measurements.
// No new pixel measurement, no tolerance/radius change and no old Room edit.
import { SPEC as previous } from "./xelnaga-native-paired-shore-candidate-v4.mjs";

export const SPEC = {
  ...previous, bindingVersion: "5.0.0",
  ramps: previous.ramps.map(ramp => ramp.regionId === "ramp_west_upper_east"
    ? { ...ramp, path: [ramp.path[0], [222 / 1254 * 1000,
      (1 - 476 / 1254) * 1000]] }
    : ramp),
  ambiguities: [...previous.ambiguities,
    "V4's west-middle high endpoint is 30 milli-inches from retained inscribed cells, while its ground endpoint and entire segment are dry. Native crop confirms the adjacent interior tiled top. Move only that proposed high endpoint from native (222,480) to (222,476); ground endpoint, width and the other four paths stay unchanged. A compiler pass is not full-base or visual ramp certification.",
    "Reuse the saved V4.0.0 measurement snapshot explicitly as the unchanged floor/water input; V5 changes only access authoring and its derived cliff hint. Do not relabel the snapshot as V5 measurement or rerun image extraction.",
  ],
};
export default SPEC;
