#!/usr/bin/env node

// Localize an imagegen shoreline proposal to two reviewed sites. This is an
// art candidate only: no semantic water contour or official Room is changed.
// Pixel identity outside the two feathered ellipses is enforced. Imagegen
// supplies the new visual content; this script only limits its scope.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const argument = name => process.argv.slice(2).find(arg=>arg.startsWith(`--${name}=`))
  ?.slice(name.length+3);
const scoped = Boolean(argument("source"));
const SOURCE = path.resolve(ROOT,argument("source")
  || "assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png");
const DIR = path.resolve(ROOT,argument("output-dir")
  || "build/ticket-24-lost-temple-marker-art-candidate-v1");
const GENERATED = path.resolve(ROOT,argument("generated")
  || path.join(DIR,"lost-temple-shoreline-imagegen-preview.png"));
const OUTPUT = path.resolve(ROOT,argument("output-asset")
  || path.join(DIR,"lost-temple-shoreline-localized-candidate.png"));
const REPORT = path.join(DIR, "localized-candidate-report.json");
const site = argument("site")?.split(",").map(Number);
assert.ok(!scoped || site?.length===4 && site.every(Number.isFinite)
  && site[2]>0 && site[3]>0,"scoped edit requires reviewed cx,cy,rx,ry");
assert.ok([SOURCE,GENERATED,OUTPUT].every(p=>p.startsWith(ROOT+path.sep))
  &&DIR.startsWith(path.join(ROOT,"build")+path.sep));
assert.ok(OUTPUT!==SOURCE && OUTPUT!==GENERATED,"preserve source and full proposal");
const SITES = scoped ? [{name:argument("site-name")||"reviewed_site",
  cx:site[0],cy:site[1],rx:site[2],ry:site[3]}] : [
  { name: "northwest_water_system", cx: 512, cy: 341, rx: 100, ry: 95 },
  { name: "south_lake_system", cx: 1024, cy: 683, rx: 115, ry: 100 },
];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const originalBytes = await readFile(SOURCE);
const generatedBytes = await readFile(GENERATED);
const original = await sharp(originalBytes).ensureAlpha().raw()
  .toBuffer({ resolveWithObject: true });
const generated = await sharp(generatedBytes).ensureAlpha().raw()
  .toBuffer({ resolveWithObject: true });
assert.deepEqual(original.info, generated.info,
  "imagegen candidate must retain original canvas and channels");
if(!scoped){assert.equal(original.info.width,1536);assert.equal(original.info.height,1024);}
const { width, height, channels } = original.info;
assert.equal(channels, 4);
const output = Buffer.from(original.data);
let changedPixels = 0;
let changedOutsideMask = 0;
const siteChanged = Object.fromEntries(SITES.map((site) => [site.name, 0]));
for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    const strengths = SITES.map((site) => {
      const d = Math.hypot((x - site.cx) / site.rx,
        (y - site.cy) / site.ry);
      if (d >= 1) return 0;
      if (d <= 0.78) return 1;
      const t = (1 - d) / 0.22;
      return t * t * (3 - 2 * t);
    });
    const strength = Math.max(...strengths);
    if (strength === 0) continue;
    const i = (y * width + x) * channels;
    let changed = false;
    for (let c = 0; c < 3; c += 1) {
      const value = Math.round(original.data[i + c] * (1 - strength)
        + generated.data[i + c] * strength);
      if (value !== original.data[i + c]) changed = true;
      output[i + c] = value;
    }
    if (changed) {
      changedPixels += 1;
      if (strength === 0) changedOutsideMask += 1;
      const owner = strengths.indexOf(strength);
      siteChanged[SITES[owner].name] += 1;
    }
  }
}
assert.equal(changedOutsideMask, 0);
const outputBytes = await sharp(output,
  { raw: { width, height, channels } }).png().toBuffer();
// Independently inspect the encoded output, rather than calling an
// unreachable inside-mask branch an outside-pixel check.
const encoded = await sharp(outputBytes).ensureAlpha().raw().toBuffer();
for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
  if(SITES.some(s=>Math.hypot((x-s.cx)/s.rx,(y-s.cy)/s.ry)<1))continue;
  const i=(y*width+x)*channels;
  if(encoded.subarray(i,i+channels).some((v,c)=>v!==original.data[i+c]))changedOutsideMask++;
}
assert.equal(changedOutsideMask,0);
await mkdir(DIR,{recursive:true});
await mkdir(path.dirname(OUTPUT),{recursive:true});
await writeFile(OUTPUT, outputBytes);
const body = { schema: scoped ? "ticket24_scoped_imagegen_patch_composite_v1"
  : "ticket24_lost_temple_imagegen_patch_composite_v1",
  sourceAsset: path.relative(ROOT, SOURCE), sourceHash: hash(originalBytes),
  generatedAsset: path.relative(ROOT, GENERATED),
  generatedHash: hash(generatedBytes),
  outputAsset: path.relative(ROOT, OUTPUT), outputHash: hash(outputBytes),
  sites: SITES, changedPixels, changedOutsideMask, siteChanged,
  artAcceptance: false, semanticBindingUpdated: false,
  officialRoomAccepted: false, trainingTruth: false,
  caveat: "Only a localized bitmap proposal. Dry marker footprints, shore connectivity, art seams and matching semantic polygons require separate review." };
const report = { ...body,
  reportHash: hash(Buffer.from(JSON.stringify(body))) };
await writeFile(REPORT, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ output: body.outputAsset, outputHash:
  body.outputHash, changedPixels, changedOutsideMask,
  siteChanged, reportHash: report.reportHash }));
