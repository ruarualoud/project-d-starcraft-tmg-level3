// Same frozen artwork and all80 V19 contours; only the explicit compiler
// policy changes. This does not certify complete native-art shore coverage.
import { SPEC as previous } from "./ohana-northeast-shallows-candidate-v19.mjs";
export const SPEC = {
  ...previous,
  bindingVersion: "20.0.0",
  review: {
    ...previous.review,
    authoredAt: "2026-10-05",
    method: "native_v19_contours_positive_area_covering_cells_v1",
    coveringCellIntersectionPolicy: "positive_area_polygon_cell_v1",
  },
};
export default SPEC;
