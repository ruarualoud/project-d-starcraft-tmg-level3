import { DAYBREAK_NATIVE_PLATFORM_FAMILY_V3 as previous } from
  "./native-raised-tiled-platform-families-v3.mjs";

// Native review, not source subtraction used as ART truth: the NE/East pads
// have a real dark rim between them. West/SW instead share a tiled walkway;
// this tabletop surface includes that paving at one high-ground tier.
const outlines = {
  native_pad_northwest: [[132,124],[165,101],[165,81],[178,54],[205,28],
    [229,24],[250,38],[269,28],[300,29],[326,51],[347,47],[370,76],
    [394,53],[421,88],[416,102],[430,124],[430,145],[413,158],
    [425,184],[405,194],[386,209],[371,223],[352,230],[333,230],
    [314,242],[295,229],[278,230],[273,208],[260,195],[245,197],
    [237,218],[212,214],[198,199],[191,177],[174,173],[156,172],
    [146,157],[131,152],[127,137]],
  native_pad_east_middle: [[1136,345],[1150,323],[1184,325],[1210,337],
    [1235,320],[1245,306],[1263,299],[1280,278],[1290,272],
    [1310,252],[1330,238],[1345,237],[1365,215],[1385,213],
    [1400,222],[1420,225],[1440,239],[1460,243],[1488,266],
    [1508,293],[1512,331],[1490,364],[1468,389],[1457,409],
    [1430,425],[1407,419],[1385,438],[1355,447],[1320,437],
    [1295,414],[1265,443],[1237,425],[1203,403],[1171,390],[1162,367]],
};
const westSouthwest = [[158,482],[187,473],[198,463],[211,473],
  [232,494],[254,515],[278,525],[295,513],[314,523],[327,532],
  [340,535],[361,559],[383,581],[400,607],[387,628],[401,641],
  [385,663],[373,681],[354,676],[333,659],[319,648],[302,646],
  [274,675],[263,692],[252,701],[285,708],[323,696],[357,708],
  [390,707],[426,705],[462,724],[491,749],[490,783],[505,809],
  [510,839],[536,869],[529,903],[503,929],[472,939],[454,963],
  [425,970],[393,991],[370,976],[344,981],[311,966],[287,951],
  [264,946],[244,962],[218,943],[192,927],[167,902],[146,870],
  [137,839],[144,806],[167,781],[188,740],[170,741],[150,733],
  [128,723],[110,733],[91,738],[66,722],[44,699],[26,674],
  [24,648],[24,620],[42,602],[61,609],[86,585],[102,577],
  [114,557],[130,557],[135,541],[147,527],[153,511],[149,500]];
const originalWest = previous.regions.find(r => r.sourceRegionId === "native_pad_west_middle");
const regions = previous.regions.filter(r => ![
  "native_pad_west_middle", "native_pad_southwest"].includes(r.sourceRegionId))
  .map(r => outlines[r.sourceRegionId] ? { ...r, pixelRing: outlines[r.sourceRegionId] } : r);
regions.push({ ...originalWest, regionId: "art_native_pad_west_southwest",
  sourceRegionId: "native_pad_west_southwest", label: "connected west and southwest paving",
  pixelRing: westSouthwest, rasterResolutionMilliInches: 125,
  note: "One visible connected tiled body including the western stair/walkway; cliff only on its external rim, not a fictitious ground gap between old component labels.",
});
regions.push({ regionId: "art_native_north_middle_rim_machinery",
  sourceRegionId: "monument_east", label: "north middle rim machinery",
  pixelRing: [[939,285],[949,286],[952,297],[961,305],[963,315],
    [951,322],[942,319],[925,312],[926,301],[935,297]],
  expectedSemanticClass: "impassable_structure",
  rulesSemantics: "blocks_movement_and_placement",
  note: "Native mechanical rim device, not the distant central white hexagon. Preserve the old source identity for lineage; replace its incorrect broad footprint. Central monuments remain a separate pending family.",
});
const accesses = [
  ["nw_east","pad_northwest",[[479,254],[375,190]],55],
  ["nc_northwest","pad_north_middle",[[588,172],[687,221]],60],
  ["nc_southeast","pad_north_middle",[[992,380],[872,292]],60],
  ["ne_southwest","pad_northeast",[[963,328],[1070,237]],60],
  ["em_southwest","pad_east_middle",[[1094,446],[1215,371]],60],
  ["wsw_north","pad_west_southwest",[[139,450],[191,550]],65],
  ["sc_northwest","pad_south_middle",[[583,573],[652,694]],60],
  ["sc_northeast","pad_south_middle",[[956,610],[830,700]],60],
  ["se_northwest","pad_southeast",[[1018,706],[1180,816]],60],
].map(([name,target,pixelPath,widthPixels]) => ({
  regionId: `native_access_${name}`, linkedRegionId: `native_${target}`, pixelPath,
  widthNormalized: widthPixels / previous.pixelSize.width * 1000,
  nativeMouthWidthPixels: widthPixels,
}));

export const ART_INVENTORY = Object.freeze({ ...previous, annotationRevision: 4,
  sourceClassesReplaced: ["standable_high_ground", "impassable_structure"],
  sourceRegionIdsReplaced: [...previous.regions.map(r => r.sourceRegionId), "monument_east"],
  regions, accesses,
  annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
    nativeReviewDirectory: "build/ticket-24-daybreak-native-shared-rim-review-v1",
    connectedSurfaceLineage: { native_pad_west_southwest:
      ["native_pad_west_middle", "native_pad_southwest"] },
    disconnectedSurfaceIds: ["native_pad_northeast", "native_pad_east_middle"],
    sourceBlind: false,
    allOtherSourceFamiliesPreserved: true,
    remainingPropsAndCoastIndependentReviewRequired: true,
  },
  fullMapInventoryComplete: false, completeSemanticClasses: [],
});
