// Native grid-labelled crop (660,220,470,400), saved display-v5. The old
// east annotation included its vegetation recess and descending aprons.
// This is independent pixel interpretation; source/compiled geometry is not imported.
import { ART_INVENTORY as previous } from "./ohana-art-inventory-v5.mjs";
const eastTop = [[782,308],[803,302],[824,299],[839,308],[857,305],
  [877,300],[898,289],[920,298],[941,306],[966,301],[996,300],
  [1020,298],[1040,314],[1046,336],[1052,352],[1064,369],
  [1062,391],[1055,400],[1061,420],[1057,445],[1043,463],
  [1021,474],[1002,475],[991,494],[975,507],[954,519],
  [930,525],[912,530],[892,528],[874,517],[861,502],
  [853,481],[841,466],[844,444],[844,421],[833,406],
  [815,408],[801,405],[791,397],[780,401],[764,393],
  [755,382],[754,369],[756,346],[771,338],[770,326]];
export const ART_INVENTORY = Object.freeze({
  ...previous,
  regions: previous.regions.map(region => region.regionId === "art_east_middle_main_top"
    ? { ...region, pixelRing:eastTop,
      note:"Native labelled crop shows the actual inner horizontal rim. Old annotation's x700,y250 approach and vegetated west concavity are not the horizontal top. Northwest stone approach and southwest descending paving require separate ramp classification." }
    : region),
  exclusions:[...previous.exclusions,{
    regionId:"art_east_mid_vegetated_cliff_recess",
    pixelRing:[[786,421],[812,415],[829,426],[828,451],[833,463],
      [810,479],[786,469],[773,450]],
    forbiddenSemanticClasses:["standable_high_ground"],
    note:"Visible west vegetation pocket below the high retaining cliff, not an internal stair or horizontal elevated floor.",
  }],
  annotationRevisionEvidence:{
    ...previous.annotationRevisionEvidence,
    previousInventory:"ohana-art-inventory-v5.mjs",
    reason:"Native labelled east-platform crop distinguishes the inner elevated top from the forested cliff recess and two visible descending paved approaches; review reference corrected before source.",
  },
});
