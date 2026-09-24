// R8-3 review composites: [official art original | rules overlay] side by
// side per map at desktop and 390px widths, for readability review at the
// users' real sizes. Reads the gate's screenshots; writes composites next to
// them. Offline, no Provider.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EVIDENCE = path.join(ROOT,
  "build/ticket-24-slice-254r8-3-same-version-wiring-v1/browser-evidence");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const composites = [];
for (const slug of ["lost-temple", "blue-storm", "abyssal-reef"]) {
  for (const viewport of ["desktop", "narrow-390"]) {
    const art = PNG.sync.read(readFileSync(path.join(EVIDENCE,
      `${slug}-${viewport}-art-original.png`)));
    const rules = PNG.sync.read(readFileSync(path.join(EVIDENCE,
      `${slug}-${viewport}-rules-overlay.png`)));
    const gap = 8;
    const out = new PNG({ width: art.width + rules.width + gap,
      height: Math.max(art.height, rules.height) });
    // dark backdrop
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i] = 2; out.data[i + 1] = 6; out.data[i + 2] = 23;
      out.data[i + 3] = 255;
    }
    art.data.copy(out.data, 0); // placeholder; real blit below
    const blit = (src, x0) => {
      for (let y = 0; y < src.height; y += 1) {
        src.data.copy(out.data, ((y * out.width) + x0) * 4,
          y * src.width * 4, (y + 1) * src.width * 4);
      }
    };
    const fresh = new PNG({ width: out.width, height: out.height });
    for (let i = 0; i < fresh.data.length; i += 4) {
      fresh.data[i] = 2; fresh.data[i + 1] = 6; fresh.data[i + 2] = 23;
      fresh.data[i + 3] = 255;
    }
    out.data = fresh.data;
    blit(art, 0);
    blit(rules, art.width + gap);
    const file = path.join(EVIDENCE, `${slug}-${viewport}-side-by-side.png`);
    writeFileSync(file, PNG.sync.write(out));
    composites.push({ name: path.basename(file),
      sha256: sha256(readFileSync(file)) });
  }
}
console.log(JSON.stringify({ ok: true, composites }, null, 2));
