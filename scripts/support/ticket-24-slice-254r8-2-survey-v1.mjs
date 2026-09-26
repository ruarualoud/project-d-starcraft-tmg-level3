// R8-2 survey: run the review predicates for Blue Storm and Abyssal Reef and
// list measured components (size, bbox, anchor) for the human review pick.
import {
  asciiGrid, cleanGridMajority, loadPng, maskGrid, measureComponents,
  ringAreaNorm2, ringBoundsNorm, textureMap,
} from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const which = process.argv[2];
const predName = process.argv[3];

const MAPS = {
  "blue-storm": {
    art: "assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png",
    predicates: {
      // platform dark-teal tops (textured, mid-dark, teal hue)
      platform: ({ h, s, v }) => h >= 183 && h <= 202 && s >= 0.75 && v >= 0.055 && v < 0.18,
      // pure-black crevasse/void
      void: ({ v }) => v < 0.05,
      // grey rock (rims + ridge bands): low saturation, mid-high value
      rock: ({ h, s, v }) => s < 0.32 && v >= 0.22 && !(h >= 183 && h <= 202 && v < 0.18),
      // bright mineral crystal specks
      crystal: ({ h, s, v }) => h >= 195 && h <= 220 && s >= 0.5 && v >= 0.5,
    },
  },
  "abyssal-reef": {
    art: "assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png",
    predicates: {
      // saturated cyan open water
      water: ({ s }, r, g, b) => s >= 0.45 && b >= g * 0.9 && b > r + 20,
      // purple coral rock
      coral: ({ h, s, v }, r, g, b) => h >= 220 && h <= 300 && s >= 0.18 && v < 0.55 && b > g,
      // dark moss / vegetation bands (b ~ g, green-teal, darker)
      moss: ({ h, s, v }, r, g, b) => b <= g * 1.06 && s >= 0.18 && v < 0.55
        && h >= 150 && h <= 210,
      // bright cyan crystal formations (high texture discriminator applied later)
      crystal: ({ h, s, v }) => h >= 180 && h <= 200 && s >= 0.7 && v >= 0.6,
    },
  },
};

const map = MAPS[which];
const png = loadPng(map.art);
const tex = textureMap(png);
const names = predName ? [predName] : Object.keys(map.predicates);
for (const name of names) {
  const grid = cleanGridMajority(maskGrid(png, map.predicates[name], tex), 2);
  const comps = measureComponents(grid, { minCells: 12 });
  console.log(`\n== ${which} / ${name}: ${comps.length} components (>=12 cells) ==`);
  comps.slice(0, 30).forEach((comp) => {
    const b = ringBoundsNorm(comp.outer);
    console.log(`  [${comp.index}] cells=${comp.size} areaN2=${Math.round(ringAreaNorm2(comp.outer))}`
      + ` bbox=(${b.xMin}-${b.xMax}, ${b.yMin}-${b.yMax})`
      + ` anchor=(${comp.anchorNormalized.map((v) => v.toFixed(0))})`
      + ` pts=${comp.outer.length} holes=${comp.holes.length}`);
  });
  if (predName) console.log(asciiGrid(grid));
}
