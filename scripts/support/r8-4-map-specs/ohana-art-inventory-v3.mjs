// Independent positive/negative annotations from the localized bridge
// pixels, not from source polygons or task target positions. Still partial.
import { ART_INVENTORY as previous } from "./ohana-art-inventory-v2.mjs";
export const ART_INVENTORY = Object.freeze({
  ...previous,
  artSha256:"291b13d9ecb0c72b1c602ac3e72fbef48cea6d285173d3ba03700be50c1090af",
  regions:[...previous.regions,
    {regionId:"art_north_adapted_paved_bridge",label:"widened existing northern paved connection",
      expectedSemanticClass:"standable_high_ground",
      pixelRing:[[356,210],[378,194],[395,179],[411,164],[435,162],
        [451,174],[465,193],[459,204],[446,208],[437,222],[425,235],
        [411,246],[393,239],[374,226]],
      note:"Visible paved horizontal top, inner retaining rim; cliff/palm notch below excluded. This is an artwork adaptation, not an inherited official width or a task-shaped mask."},
  ],
  exclusions:[...previous.exclusions,
    {regionId:"art_north_bridge_lower_cliff_pocket",
      forbiddenSemanticClasses:["standable_high_ground"],
      pixelRing:[[435,244],[450,233],[461,235],[456,250],[444,263],[432,266]],
      note:"Lower retreating retaining wall/rock and vegetation pocket remains outside the horizontal bridge top; widening the bridge must not fill the whole pocket."},
  ],
  fullMapInventoryComplete:false,
});
