// Native coordinate crops reviewed in the unchanged assets. The shared
// author transports these data; it does not invent a mouth from a centroid.
import { METALOPOLIS_NATIVE_PLATFORM_FAMILY_V2 as metalopolis } from
  "./native-raised-tiled-platform-families-v2.mjs";
import { SHAKURAS_NATIVE_PLATFORM_FAMILY_V3 as shakuras } from
  "./native-raised-tiled-platform-families-v3.mjs";

function withAccesses(previous, entries, pixelCorrections = {}) {
  return Object.freeze({ ...previous, annotationRevision: 4,
    regions: previous.regions.map(region => pixelCorrections[region.sourceRegionId]
      ? { ...region, pixelRing: pixelCorrections[region.sourceRegionId] } : region),
    accesses: entries.map(([name, target, pixelPath, widthPixels]) => ({
      regionId: `native_access_${name}`, linkedRegionId: `native_${target}`,
      pixelPath,
      // The production scalar width is measured on the map's X axis. These
      // two rectangular assets have isotropic inch/pixel scale at72x36in.
      widthNormalized: widthPixels / previous.pixelSize.width * 1000,
      nativeMouthWidthPixels: widthPixels,
    })),
    annotationRevisionEvidence: { ...previous.annotationRevisionEvidence,
      sourceBlind: false, accessCoordinateReviewDirectory:
        "build/ticket-24-native-access-coordinate-review-v1",
      accessReviewScope: "Visible tiled-rim breaks/steps; widths and ground-to-top directions are native proposals, not physical clearance or full-map approval.",
      replacedWholeOutlines: Object.keys(pixelCorrections),
    },
    remainingFamilies: [...previous.remainingFamilies,
      "full_physical_access_and_official_task_verification"],
  });
}

export const METALOPOLIS_NATIVE_ACCESS_FAMILY_V4 = withAccesses(metalopolis, [
  ["mnw_east", "platform_northwest", [[546,206],[469,173]],56],
  ["mnw_south", "platform_northwest", [[278,356],[247,315]],54],
  ["mne_west", "platform_northeast", [[1237,211],[1315,194]],56],
  ["mne_south", "platform_northeast", [[1475,371],[1480,296]],54],
  ["msw_north", "platform_southwest", [[211,488],[265,549]],54],
  ["msw_east", "platform_southwest", [[533,673],[455,649]],56],
  ["mse_west", "platform_southeast", [[1253,691],[1323,623]],56],
  ["mse_north", "platform_southeast", [[1574,480],[1560,545]],54],
  ["mniw_south", "platform_north_inner_west", [[779,295],[777,224]],44],
  ["mnie_south", "platform_north_inner_east", [[1013,299],[1020,218]],44],
  ["mcw_north", "platform_centre_west", [[810,340],[764,394]],44],
  ["mcw_south", "platform_centre_west", [[816,531],[751,467]],44],
  ["mce_north", "platform_centre_east", [[954,334],[1008,393]],44],
  ["mce_south", "platform_centre_east", [[954,535],[1000,470]],44],
  ["msiw_north", "platform_south_inner_west", [[789,557],[775,647]],44],
  ["msie_north", "platform_south_inner_east", [[994,560],[1019,647]],44],
], {
  // V2 cut across the actual east apron and southern paving. Retrace the
  // whole roof from the current native grid, not around an endpoint probe.
  native_platform_southwest: [[109,581],[181,581],[207,554],[243,522],
    [246,481],[285,480],[318,495],[337,497],[357,521],[409,520],
    [427,538],[452,556],[446,574],[445,594],[478,626],[486,641],
    [484,671],[464,702],[444,730],[417,761],[393,785],[365,789],
    [338,790],[302,810],[251,809],[224,796],[205,778],[181,755],
    [160,760],[130,752],[109,740],[89,718],[88,692],[95,676],
    [114,656],[109,636],[107,612]],
});

export const SHAKURAS_NATIVE_ACCESS_FAMILY_V4 = withAccesses(shakuras, [
  ["snw_east", "platform_northwest", [[492,211],[432,204]],48],
  ["snw_south", "platform_northwest", [[207,333],[237,243]],48],
  ["sne_west", "platform_northeast", [[1275,239],[1359,213]],48],
  ["sne_south", "platform_northeast", [[1584,324],[1546,234]],48],
  ["ssw_north", "platform_southwest", [[196,547],[215,615]],48],
  ["ssw_east", "platform_southwest", [[491,682],[425,647]],54],
  ["sse_north", "platform_southeast", [[1415,531],[1424,613]],48],
  ["sse_east", "platform_southeast", [[1701,650],[1613,675]],48],
]);
