#!/usr/bin/env node
// Native artwork / source / saved real cells, never a new compilation or Room.
// Deliberately no artwork acceptance without independent reviewed references.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { polygonUnion, rectangleUnion, boundary } from
  "./support/art-class-mask-boundary-review-v1.mjs";
import { CLASS_COLOURS } from "./support/ticket-24-slice-254r8-render-kit-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const indexFile = args[0] || "build/ticket-24-map-compiler-corpus-combined-v1/report.json";
const outputArg = args[1] || "build/ticket-24-art-corpus-review-v1";
const sourceOnly = args.includes("--source-only");
function inside(relative) {
  const filename = path.resolve(root, relative.replace(/^\//u, ""));
  assert.ok(filename.startsWith(root + path.sep), "ART_REVIEW_PATH_OUTSIDE_WORKTREE");
  return filename;
}
const output = inside(outputArg);
const readJson = async filename => JSON.parse(await readFile(inside(filename), "utf8"));
const digest = value => createHash("sha256").update(value).digest("hex");
const save = async (name, value) => writeFile(path.join(output, name), JSON.stringify(value, null, 2) + "\n");
const index = await readJson(indexFile);
const selected = args.find(a => a.startsWith("--slugs="))?.slice(8).split(",");
assert.ok(!selected || selected.every(slug => index.maps.some(map => map.slug === slug)));
const maps = index.maps.filter(map => !selected || selected.includes(map.slug));
await mkdir(output, { recursive: true });
const pxPoint = (p, width, height) => [p.x / 1000 * width, (1 - p.y / 1000) * height];
function painted(art, layers, kind) {
  const image = Buffer.from(art);
  for (const { semanticClass, mask, edges } of layers) {
    const colour = CLASS_COLOURS[semanticClass];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] && !edges[i]) continue;
      const opacity = edges[i] ? 0.88 : kind === "source" ? 0.08 : 0.20;
      for (let channel = 0; channel < 3; channel++) {
        image[i * 4 + channel] = Math.round(image[i * 4 + channel] * (1 - opacity)
          + colour[channel] * opacity);
      }
    }
  }
  return image;
}
const columns = ["NATIVE ART — NO RULES", "AUTHORED SOURCE — NOT ART TRUTH",
  ...(!sourceOnly ? ["ACTUAL SAVED RULE CELLS"] : [])];
const htmlEscape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
function heading(text, width, height = 28) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#101820"/><text x="9" y="19" font-family="sans-serif" font-size="12" fill="#deecf7">${htmlEscape(text)}</text></svg>`);
}
const panelWidth = 460, rowHeight = 370, headerHeight = 58;
const rows = [], contacts = [];
for (const map of maps) {
  const begin = performance.now();
  const row = { slug: map.slug, seedId: map.seedId, sourceFile: map.sourceFile,
    candidateBindingFile: map.candidateBindingFile,
    candidateGeometryFile: sourceOnly ? null : map.candidateGeometryFile,
    sourceOnly, actualCompiledGeometryAvailable: false,
    fullMapArtworkAccepted: false, independentArtworkReferenceComplete: false,
    nativeToSourceClassification: "requires independent native-art review",
    sourceRecompiled: false, roomMutations: 0, providerCalls: 0 };
  try {
    const binding = await readJson(map.candidateBindingFile);
    const geometry = sourceOnly ? null : await readJson(map.candidateGeometryFile);
    if (geometry) assert.equal(binding.bindingHash, geometry.bindingHash);
    assert.equal(binding.bindingHash, map.candidateBindingHash);
    if (geometry) assert.equal(geometry.semanticRulesGeometryHash, map.candidateGeometryHash);
    const artFile = inside(binding.art.assetPath);
    const encodedArt = await readFile(artFile);
    const { data: art, info } = await sharp(encodedArt).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    assert.deepEqual({ width, height }, binding.art.pixelSize, "ART_PIXEL_SIZE_DRIFT");
    row.artAssetPath = binding.art.assetPath; row.artSha256 = digest(encodedArt);
    row.bindingHash = binding.bindingHash; row.geometryHash = geometry?.semanticRulesGeometryHash ?? null;
    row.actualCompiledGeometryAvailable = Boolean(geometry);
    row.pixelSize = { width, height }; row.battlefield = binding.battlefield;
    const classes = [...new Set((geometry?.regions ?? binding.regions
      .filter(region => region.geometry.kind === "polygon")).map(region => region.semanticClass))];
    const sourceLayers = [], actualLayers = [], measurements = [];
    for (const semanticClass of classes) {
      const shapes = binding.regions.filter(region => region.semanticClass === semanticClass
        && region.geometry.kind === "polygon").map(region => region.geometry.rings
          .map(ring => ring.map(point => pxPoint(point, width, height))));
      const cells = (geometry?.regions ?? []).filter(region => region.semanticClass === semanticClass)
        .flatMap(region => region.footprintCells);
      const source = polygonUnion(width, height, shapes);
      const actual = geometry ? rectangleUnion(width, height, cells, binding.battlefield) : null;
      let sourcePixels = 0, actualPixels = 0, sourceWithoutActualPixels = 0, actualOutsideSourcePixels = 0;
      for (let i = 0; i < source.length; i++) {
        sourcePixels += source[i];
        if (actual) {
          actualPixels += actual[i];
          sourceWithoutActualPixels += source[i] && !actual[i] ? 1 : 0;
          actualOutsideSourcePixels += actual[i] && !source[i] ? 1 : 0;
        }
      }
      measurements.push({ semanticClass, sourcePixels, actualPixels: geometry ? actualPixels : null,
        sourceWithoutActualPixels: geometry ? sourceWithoutActualPixels : null,
        actualOutsideSourcePixels: geometry ? actualOutsideSourcePixels : null,
        interpretation: "source-vs-cell sampling only, neither is independent artwork truth; halos and inscribed surfaces are not automatically defects" });
      sourceLayers.push({ semanticClass, mask: source, edges: boundary(source, width, height) });
      if (actual) actualLayers.push({ semanticClass, mask: actual, edges: boundary(actual, width, height) });
    }
    row.sourceActualClassMeasurements = measurements;
    const sourceImage = painted(art, sourceLayers, "source");
    const actualImage = geometry ? painted(art, actualLayers, "actual") : null;
    for (const [name, data] of [["source", sourceImage],
      ...(actualImage ? [["actual", actualImage]] : [])]) {
      const filename = `${map.slug}-${name}-native.png`;
      await sharp(data, { raw: { width, height, channels: 4 } }).png().toFile(path.join(output, filename));
      row[`${name}NativeImage`] = filename;
    }
    const panels = await Promise.all([art, sourceImage, ...(actualImage ? [actualImage] : [])].map(data =>
      sharp(data, { raw: { width, height, channels: 4 } })
        .resize(panelWidth, rowHeight - headerHeight, { fit: "contain", background: "#0e1219" })
        .png().toBuffer()));
    const labels = columns.map((text, i) => ({ input: heading(text, panelWidth), left: i * panelWidth, top: 28 }));
    const contact = await sharp({ create: { width: panelWidth * columns.length, height: rowHeight, channels: 4,
      background: "#0e1219" } }).composite([
      { input: heading(`${map.slug} / ${binding.battlefield.widthInches}x${binding.battlefield.heightInches}in / NOT ACCEPTED${sourceOnly ? " / ACTUAL RULES NOT COMPILED" : ""}`, panelWidth * columns.length), left: 0, top: 0 },
      ...labels, ...panels.map((input, i) => ({ input, left: i * panelWidth, top: headerHeight })),
    ]).png().toBuffer();
    const contactFile = `${map.slug}-three-layer-review.png`;
    await writeFile(path.join(output, contactFile), contact);
    row.threeLayerReviewImage = contactFile;
    contacts.push({ slug: map.slug, input: contact });
    row.status = sourceOnly ? "native_source_images_ready_actual_geometry_absent"
      : "three_layer_images_ready_independent_art_reference_pending";
  } catch (error) {
    row.status = "input_or_projection_failure"; row.failure = String(error.message);
  }
  row.elapsedMilliseconds = Math.round(performance.now() - begin);
  rows.push(row);
  await save("maps-progress.json", rows);
  console.log(JSON.stringify({ slug: row.slug, status: row.status, failure: row.failure ?? null,
    elapsedMilliseconds: row.elapsedMilliseconds }));
}
const galleries = [];
for (let start = 0; start < contacts.length; start += 5) {
  const group = contacts.slice(start, start + 5);
  const filename = `five-map-review-${start / 5 + 1}.png`;
  await sharp({ create: { width: panelWidth * columns.length, height: rowHeight * group.length,
    channels: 4, background: "#0e1219" } }).composite(group.map((row, i) =>
    ({ input: row.input, left: 0, top: i * rowHeight }))).png().toFile(path.join(output, filename));
  galleries.push({ filename, slugs: group.map(row => row.slug) });
}
const report = { schema: "ticket24_art_source_saved_cell_corpus_review_v1",
  compilerCorpusIndex: indexFile, mapCount: rows.length, maps: rows, galleries,
  sourceOnly,
  reviewImageReadyCount: rows.filter(row => row.threeLayerReviewImage).length,
  independentCompleteArtworkAcceptanceCount: 0,
  fullMapAcceptedCount: 0, sourceRecompilations: 0, providerCalls: 0, roomCreations: 0,
  legend: CLASS_COLOURS,
  caveat: "Native artwork is shown for independent review. Source/cell masks preserve holes and actual cell unions; ordinary unlabelled ground is valid. Pixel differences are not artwork verdicts or continuous physical-legality proofs. Image annotations occur at native resolution before resizing." };
await save("report.json", report);
const body = rows.filter(row => row.threeLayerReviewImage).map(row =>
  `<section><h2>${htmlEscape(row.slug)} — independent ART review pending</h2><img src="${row.threeLayerReviewImage}"/><p><a href="${row.sourceNativeImage}">Native-size source outline</a>${row.actualNativeImage ? ` · <a href="${row.actualNativeImage}">Native-size actual-cell outline</a>` : " · Actual Rules not compiled; no actual-cell image exists."}</p></section>`).join("\n");
await writeFile(path.join(output, "review.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ART / source / actual review</title><style>body{background:#0e1219;color:#d3e4ef;font:15px sans-serif;margin:16px}img{width:100%;max-width:1380px;height:auto}a{color:#79c9df}section{border-top:1px solid #314452;padding:12px 0}</style><h1>ART / source${sourceOnly ? " — actual Rules absent" : " / actual saved cells"}</h1><p>Diagnostic only. None of these images certifies a playable map. ${sourceOnly ? "Two columns: native artwork and authored source only. Actual geometry is absent, not fabricated." : "Three columns: native artwork, authored source, actual saved Rules cells."}</p>${body}</html>`);
console.log(JSON.stringify({ report: path.relative(root, path.join(output, "report.json")),
  mapCount: rows.length, reviewImageReadyCount: report.reviewImageReadyCount,
  independentCompleteArtworkAcceptanceCount: 0, sourceRecompilations: 0 }));
