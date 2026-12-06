// Publication step for already-extracted frozen source art. Copies bytes,
// not pixels: no source refresh, redraw, scale change or terrain inference.
import { constants } from "node:fs";
import { mkdir, readFile, copyFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createOfficialPremadeMapRoomSourceCatalogueV1 } from
  "../../packages/product-composition/official-premade-map-room-source-v1.mjs";

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const fail = (code, detail = "") => { throw new Error(`${code}${detail ? `:${detail}` : ""}`); };
const inside = (root, filename) => filename.startsWith(`${root}${path.sep}`);

export async function publishOfficialPremadeMapSourceArtV1({ sourceManifestFile, root, outputDirectory }) {
  const manifest = JSON.parse(await readFile(sourceManifestFile, "utf8"));
  const catalogue = createOfficialPremadeMapRoomSourceCatalogueV1();
  if (manifest.sourceIntakeComplete !== true || manifest.trainingTruth !== false
    || manifest.source.sha256 !== catalogue.source.sha256
    || !Array.isArray(manifest.maps) || manifest.maps.length !== catalogue.seeds.length
    || new Set(manifest.maps.map(row => row.mapId)).size !== catalogue.seeds.length) {
    fail("PREMADE_ART_FROZEN_SOURCE_MANIFEST_REQUIRED");
  }
  const assetDirectory = path.join(root, "assets/client/battlefield/maps");
  // Validate the entire input set before publishing any row; existing assets
  // are reused only if their bytes match, never silently overwritten.
  const prepared = [];
  for (const seed of catalogue.seeds) {
    const row = manifest.maps.find(candidate => candidate.mapId === seed.seedId);
    const sourceFile = path.resolve(root, row?.displayArt?.path || "");
    const assetFile = path.join(assetDirectory, `${seed.seedId}.png`);
    if (!row || !inside(path.join(root, "build"), sourceFile)
      || row.pdfPage !== seed.pdfPage || row.printedPage !== seed.printedPage
      || row.widthInches !== seed.battlefield.widthInches || row.heightInches !== seed.battlefield.heightInches
      || row.displayArt.sha256 !== seed.artSha256
      || row.displayArt.width !== seed.pixelSize.width || row.displayArt.height !== seed.pixelSize.height
      || row.displayArt.operations !== "crop_pdf_clipping_margin_only_no_redraw_or_resize") {
      fail("PREMADE_ART_SOURCE_ROW_MISMATCH", seed.seedId);
    }
    const bytes = await readFile(sourceFile);
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (!bytes.subarray(0, 8).equals(signature) || bytes.toString("ascii", 12, 16) !== "IHDR"
      || bytes.readUInt32BE(16) !== seed.pixelSize.width || bytes.readUInt32BE(20) !== seed.pixelSize.height
      || sha(bytes) !== seed.artSha256) fail("PREMADE_ART_ACTUAL_BYTES_MISMATCH", seed.seedId);
    let existing = null;
    try { existing = await readFile(assetFile); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    if (existing && sha(existing) !== seed.artSha256) fail("PREMADE_ART_EXISTING_ASSET_CONFLICT", seed.seedId);
    prepared.push({ seed, sourceFile, assetFile, bytes: bytes.length, reused: Boolean(existing) });
  }
  await mkdir(assetDirectory, { recursive: true });
  const assets = [];
  for (const row of prepared) {
    if (!row.reused) await copyFile(row.sourceFile, row.assetFile, constants.COPYFILE_EXCL);
    if (sha(await readFile(row.assetFile)) !== row.seed.artSha256) fail("PREMADE_ART_PUBLISHED_BYTES_MISMATCH", row.seed.seedId);
    assets.push({ seedId: row.seed.seedId, assetPath: `/assets/client/battlefield/maps/${row.seed.seedId}.png`,
      sha256: row.seed.artSha256, pixelSize: row.seed.pixelSize, bytes: row.bytes, reused: row.reused });
  }
  const result = { schema: "starcraft_tmg_official_premade_map_source_art_publication_v1",
    version: "1.0.0", sourceManifestFile, source: catalogue.source, assets,
    publishedLocalAssets: assets.length, publishedBytes: assets.reduce((n, row) => n + row.bytes, 0),
    originalSourceBytesPreserved: true, localAssetPublicationVerified: true,
    httpDeliveryVerified: false, webScreenshotVerified: false, sourceRefreshPerformed: false,
    terrainAttributesApproved: false, roomAdmitted: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "source-art-publication.json"), JSON.stringify(result, null, 2));
  return result;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const options = Object.fromEntries(args.flatMap((arg, index) => arg.startsWith("--") ? [[arg.slice(2), args[index + 1]]] : []));
  if (!options.manifest || !options.out) fail("PREMADE_ART_PUBLICATION_ARGUMENT_REQUIRED");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const result = await publishOfficialPremadeMapSourceArtV1({ root,
    sourceManifestFile: path.resolve(options.manifest), outputDirectory: path.resolve(options.out) });
  console.log(JSON.stringify({ ...result, assets: result.assets.map(row => ({ seedId: row.seedId, bytes: row.bytes, reused: row.reused })) }));
}
