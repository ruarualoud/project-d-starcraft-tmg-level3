// Offline source intake only. Reuses extracted PDF images/text; never invents
// terrain attributes, infers pixels at runtime, or grants Room admission.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const SOURCE_URL = "https://archon-studio.com/files/manuals/sc/StarCraft-TMG_EN.pdf";
const PIECES = ["Head Statue", "Statue Shard", "Vespene Geyser", "Shrubs A",
  "Shrubs B", "Protoss Banner", "Temple Obelisk", "Wall Set 1", "Wall Set 2",
  "Wall Set 3", "Wall Set 4", "Wall Set 5", "Wall Set 6", "Lost Temple Ramp"];
const LAYOUTS = [
  ...Array.from({ length: 6 }, (_, i) => ({ mapId: `standard-d6-${i + 1}`,
    pdfPage: 118 + i, printedPage: 116 + i, engagementScale: "Standard",
    widthInches: 54, heightInches: 36, selectionDie: "D6", outcome: i + 1 })),
  ...Array.from({ length: 3 }, (_, i) => ({ mapId: `skirmish-d3-${i + 1}`,
    pdfPage: 124 + i, printedPage: 122 + i, engagementScale: "Skirmish",
    widthInches: 36, heightInches: 36, selectionDie: "D3", outcome: i + 1 })),
];

function fail(code, detail) { throw new Error(`${code}:${detail}`); }
function assertColour(image) {
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i] !== image.data[i + 1] || image.data[i + 1] !== image.data[i + 2]) {
      return true;
    }
  }
  return false;
}

export function measureOfficialPremadeBoardFrameV1(mask) {
  const { width, height, data } = mask;
  const rows = new Uint32Array(height);
  const columns = new Uint32Array(width);
  let opaquePixels = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (data[offset] !== data[offset + 1] || data[offset] !== data[offset + 2]) {
        fail("OFFICIAL_LAYOUT_SOFT_MASK_NOT_GREYSCALE", `${x},${y}`);
      }
      if (data[offset] < 128) continue;
      rows[y] += 1;
      columns[x] += 1;
      opaquePixels += 1;
    }
  }
  // Use the dominant rectangle, not a stray alpha pixel or decoration outside
  // the table. This measures the PDF clipping frame, not a terrain contour.
  const maximumRow = Math.max(...rows);
  const maximumColumn = Math.max(...columns);
  const denseRows = [...rows.keys()].filter((y) => rows[y] >= maximumRow * 0.9);
  const denseColumns = [...columns.keys()].filter((x) => (
    columns[x] >= maximumColumn * 0.9));
  if (!denseRows.length || !denseColumns.length) fail("OFFICIAL_LAYOUT_FRAME_EMPTY", "alpha");
  const x = denseColumns[0];
  const y = denseRows[0];
  const frameWidth = denseColumns.at(-1) - x + 1;
  const frameHeight = denseRows.at(-1) - y + 1;
  let insidePixels = 0;
  for (let yy = y; yy < y + frameHeight; yy += 1) {
    for (let xx = x; xx < x + frameWidth; xx += 1) {
      if (data[(yy * width + xx) * 4] >= 128) insidePixels += 1;
    }
  }
  const rectangularCoverage = insidePixels / (frameWidth * frameHeight);
  if (rectangularCoverage < 0.99) fail("OFFICIAL_LAYOUT_FRAME_NOT_RECTANGULAR",
    String(rectangularCoverage));
  return { x, y, width: frameWidth, height: frameHeight,
    rectangularCoverage, opaquePixelsOutsideFrame: opaquePixels - insidePixels,
    measurement: "pdf_soft_mask_dominant_rectangle_v1",
    alphaThreshold: 128, dominantAxisThreshold: 0.9 };
}

export function officialPremadeSourcePixelToBattlefieldV1(point, frame, battlefield) {
  // Pixel EDGE coordinates, not centres. Both ART and all future annotations
  // use this same transform. The embedded image is already landscape.
  return { x: (point.x - frame.x) / frame.width * battlefield.widthInches,
    y: (1 - (point.y - frame.y) / frame.height) * battlefield.heightInches };
}

function parseAssembly(text, map) {
  const assemblyText = text.split("ASSEMBLY REQUIRES:")[1];
  if (!assemblyText) fail("OFFICIAL_LAYOUT_ASSEMBLY_MISSING", map.mapId);
  const assembly = PIECES.flatMap((name) => {
    const expression = new RegExp(`(\\d+)\\s*×\\s*${name.split(" ").join("\\s+")}(?![A-Za-z0-9])`, "g");
    const matches = [...assemblyText.matchAll(expression)];
    if (matches.length > 1) fail("OFFICIAL_LAYOUT_ASSEMBLY_DUPLICATE", name);
    return matches.map((match) => ({ piece: name, count: Number(match[1]),
      rulesProfileStatus: "unassigned_requires_explicit_terrain_agreement" }));
  });
  if (assembly.length < 13 || assembly.some((entry) => entry.count < 1)) {
    fail("OFFICIAL_LAYOUT_ASSEMBLY_INCOMPLETE", map.mapId);
  }
  return assembly;
}

export async function intakeOfficialPremadeLayoutSourcesV1(input) {
  const pdfBytes = await readFile(input.sourcePdf);
  const extractedFiles = await readdir(input.imagesDirectory);
  const pageTexts = (await readFile(input.pageTextFile, "utf8")).split("\f");
  const out = path.resolve(input.outputDirectory);
  await mkdir(out, { recursive: true });
  const source = { url: SOURCE_URL, sha256: sha256(pdfBytes),
    byteLength: pdfBytes.length, localPath: path.relative(ROOT, input.sourcePdf),
    liveRemoteByteEqualityVerified: false, officialRulesSnapshotUpdated: false };
  const maps = [];
  for (const map of LAYOUTS) {
    const matchingText = pageTexts.filter((text) => text.includes("ASSEMBLY REQUIRES:")
      && new RegExp(`(?:^|\\n)\\s*${map.printedPage}\\s*(?:\\n|$)`).test(text));
    if (matchingText.length !== 1) fail("OFFICIAL_LAYOUT_PAGE_TEXT_AMBIGUOUS", map.mapId);
    const candidates = [];
    for (const file of extractedFiles.filter((name) => new RegExp(
      `^source-${map.pdfPage}-\\d+\\.png$`).test(name))) {
      const bytes = await readFile(path.join(input.imagesDirectory, file));
      const png = PNG.sync.read(bytes);
      if (png.width * png.height >= 300000 && assertColour(png)) {
        candidates.push({ file, bytes, png });
      }
    }
    if (candidates.length !== 1) fail("OFFICIAL_LAYOUT_IMAGE_AMBIGUOUS", map.mapId);
    const candidate = candidates[0];
    const maskFile = candidate.file.replace(/(\d+)\.png$/u, (_, number) => (
      `${String(Number(number) + 1).padStart(3, "0")}.png`));
    const maskBytes = await readFile(path.join(input.imagesDirectory, maskFile));
    const mask = PNG.sync.read(maskBytes);
    if (mask.width !== candidate.png.width || mask.height !== candidate.png.height) {
      fail("OFFICIAL_LAYOUT_MASK_DIMENSIONS_MISMATCH", map.mapId);
    }
    const frame = measureOfficialPremadeBoardFrameV1(mask);
    const art = new PNG({ width: frame.width, height: frame.height });
    for (let yy = 0; yy < frame.height; yy += 1) {
      const start = ((yy + frame.y) * candidate.png.width + frame.x) * 4;
      candidate.png.data.copy(art.data, yy * frame.width * 4, start,
        start + frame.width * 4);
    }
    const artBytes = PNG.sync.write(art);
    const artFile = `${map.mapId}-source-board.png`;
    await writeFile(path.join(out, artFile), artBytes);
    const battlefield = { widthInches: map.widthInches, heightInches: map.heightInches,
      origin: "bottom_left" };
    const corners = [
      { x: frame.x, y: frame.y }, { x: frame.x + frame.width, y: frame.y },
      { x: frame.x + frame.width, y: frame.y + frame.height },
      { x: frame.x, y: frame.y + frame.height },
    ].map((point) => officialPremadeSourcePixelToBattlefieldV1(point, frame, battlefield));
    const expectedCorners = [{ x: 0, y: map.heightInches },
      { x: map.widthInches, y: map.heightInches },
      { x: map.widthInches, y: 0 }, { x: 0, y: 0 }];
    if (JSON.stringify(corners) !== JSON.stringify(expectedCorners)) {
      fail("OFFICIAL_LAYOUT_AXIS_CALIBRATION_INVALID", map.mapId);
    }
    maps.push({ ...map, battlefield, sourceFrame: frame,
      embeddedImage: { file: candidate.file, sha256: sha256(candidate.bytes),
        width: candidate.png.width, height: candidate.png.height,
        softMaskFile: maskFile, softMaskSha256: sha256(maskBytes) },
      displayArt: { path: path.relative(ROOT, path.join(out, artFile)),
        sha256: sha256(artBytes), width: frame.width, height: frame.height,
        operations: "crop_pdf_clipping_margin_only_no_redraw_or_resize" },
      coordinateTransform: { version: "official_premade_embedded_frame_v1",
        sourceOrigin: "top_left_pixel_edge", targetOrigin: "bottom_left_inches",
        formula: "x=(px-frame.x)/frame.width*W; y=(1-(py-frame.y)/frame.height)*H",
        pdfPageDisplaysEmbeddedImage: "quarter_turn_counterclockwise",
        perAxisPixelToInch: { x: map.widthInches / frame.width,
          y: map.heightInches / frame.height }, corners },
      assembly: parseAssembly(matchingText[0], map),
      conversionStatus: "source_and_scale_ready_terrain_annotations_pending",
      machineTranscribedTerrainCoordinatesAvailable: false,
      runtimePixelInferenceAllowed: false, roomAdmitted: false, trainingTruth: false });
  }
  const manifest = { schema: "starcraft_tmg_official_premade_layout_source_intake_v1",
    version: "1.0.0", source, maps,
    counts: { total: maps.length, standard: maps.filter((m) => m.selectionDie === "D6").length,
      skirmish: maps.filter((m) => m.selectionDie === "D3").length },
    sourceIntakeComplete: true, electronicMapConversionComplete: false,
    terrainRulesAuthorityGranted: false, trainingTruth: false };
  await writeFile(path.join(out, "source-manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]);
    return pairs;
  }, []));
  for (const name of ["source-pdf", "images", "page-text", "out"]) {
    if (!options[name]) fail("OFFICIAL_LAYOUT_ARGUMENT_MISSING", name);
  }
  const manifest = await intakeOfficialPremadeLayoutSourcesV1({
    sourcePdf: path.resolve(options["source-pdf"]),
    imagesDirectory: path.resolve(options.images),
    pageTextFile: path.resolve(options["page-text"]), outputDirectory: path.resolve(options.out),
  });
  console.log(JSON.stringify({ sourceIntakeComplete: manifest.sourceIntakeComplete,
    electronicMapConversionComplete: manifest.electronicMapConversionComplete,
    counts: manifest.counts, assemblyTotals: manifest.maps.map((map) => ({
      mapId: map.mapId, count: map.assembly.reduce((sum, piece) => sum + piece.count, 0),
      imageSize: [map.displayArt.width, map.displayArt.height] })) }));
}
