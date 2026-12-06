// Isolated native coast repair; exact shared source contours, no tolerance
// widening or synthetic mission holes. Original frozen Rooms remain intact.
import { SPEC as previous } from "./ohana-native-vegetation-candidate-v15.mjs";
import { COASTAL_ROCK_ART_REGIONS as rocks } from "./ohana-art-coastal-rock-inventory-v8.mjs";

const norm = ring => ring.map(([x,y])=>[
  Number((x/1254*1000).toFixed(3)),Number(((1-y/1254)*1000).toFixed(3)),
]);
const ringOf = id => rocks.find(r=>r.regionId==="art_coastal_rock_"+id).pixelRing;
const water = (id,rings)=>({kind:"hand",regionId:id,label:id.replaceAll("_"," "),
  semanticClass:"impassable_water",rulesSemantics:"blocks_movement_and_placement",
  rasterResolutionMilliInches:125,rings:rings.map(norm),
  artEvidence:"Native labelled coast crops: water shoreline/hole follows actual rock contour; formerly simplified colour outline crossed rock.",
  reviewNote:"Coastal candidate only; shared source boundary is legal, compiled solid/water ownership and actual Rules still require evidence.",
});
const correctedWater = [
  water("sea_candidate_1",[
    [[975,3],[1245,3],[1251,141],[1245,147],[1238,141],[1245,122],
      [1238,116],[1232,110],[1201,116],[1176,91],[1151,97],[1194,72],
      [1182,47],[1163,53],[1144,41],[1113,66],[1082,34],[1006,41],[975,28]],
    ringOf("northeast_outer_islet"),
  ]),
  water("sea_candidate_2",[
    [[16,661],[47,674],[60,705],[83,721],[103,729],[89,744],[84,758],
      [89,777],[108,789],[122,799],[103,806],[101,819],[92,832],
      [81,837],[69,836],[54,844],[48,853],[45,868],[49,882],
      [28,889],[9,893],[3,668],[9,668]],
    ringOf("west_mid_small_islet"),
  ]),
  water("sea_candidate_5",[
    [[9,3],[16,3],[25,3],[25,5],[14,16],[10,28],[13,40],[29,47],
      [49,44],[61,34],[65,23],[61,9],[47,3],[66,3],[110,9],
      [78,41],[72,78],[41,110],[16,166],[9,166],[3,166]],
  ]),
];

export const SPEC = {
  ...previous,bindingVersion:"16.0.0",
  regions:previous.regions.flatMap(region=>{
    if(region.kind==="measured"&&region.semanticClass==="impassable_water") {
      return [{...region,exclude:correctedWater.map(water=>water.regionId)},
        ...correctedWater];
    }
    if(region.regionId==="plateau_west_mid") return [{...region,rings:[norm([
      [138,683],[240,668],[330,662],[400,670],[403,720],[445,880],
      [420,951],[350,989],[250,999],[161,984],[144,945],[149,892],
      [153,843],[160,813],[176,795],[194,778],[214,754],[215,728],
      [200,713],[181,706],[161,696],[145,692],
    ])],artEvidence:"Native southwest coast crop: high tiled top follows inner wall east of the blue bay/large rock island, not inherited straight x128px line through the rock.",
      reviewNote:region.reviewNote+" V16 corrects the western concave rim from native ART; previous task greens are not inherited."}];
    return [region];
  }).concat(rocks.map(r=>({kind:"hand",regionId:r.regionId.replace("art_coastal_rock_","coastal_rock_"),
    label:r.regionId.replace("art_coastal_rock_","").replaceAll("_"," "),
    semanticClass:"impassable_structure",rulesSemantics:"blocks_movement_and_placement",
    rasterResolutionMilliInches:125,rings:[norm(r.pixelRing)],
    artEvidence:r.note,reviewNote:"Native coast solid candidate; source/reference equality is by construction, not independent final ART approval.",
  }))),
  review:{...previous.review,authoredAt:"2026-10-04",method:"native_coastal_rock_and_shared_shore_source_repair_v1",
    impassableCellOwnershipPolicy:"exclusive_inscribed_high_structure_water_v1"},
  ambiguities:[...previous.ambiguities,
    "V16 adds ten native coastal rock candidates and corrects three water contours plus the west-mid high rim. Other ocean/rock/cliff families remain incomplete; no Room/task/ART promotion.",
    "Adjacent water/rock polygons share true ART boundaries. Independent covering rasterization may overlap Rules cells at those seams; explicit single ownership is required, not artificial sand gaps or deleting rocks.",
  ],
};
export default SPEC;
