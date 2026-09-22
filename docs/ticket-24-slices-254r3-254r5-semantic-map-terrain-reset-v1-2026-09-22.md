# Ticket 24 / Slices 254-R3–254-R5 — Semantic map terrain reset (closure document)

Date: 2026-09-22 · Owner: Kimi (project-d-ui-lead, isolated worktree
`.worktrees/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset`) · Base:
`codex/starcraft-integration-20260921` @ `0d6c823`.

## 1. Audit summary (what exists today)

- **Twenty-map catalogue** — `official-competitive-map-seed-catalogue-v1.mjs`
  (20 seeds: 10 Brood War, 10 StarCraft II; engagement scales Skirmish 36×36in,
  Standard 54×36in, Grand Offensive 72×36in) →
  `official-competitive-map-topology-catalogue-v1.mjs` (zones/lanes/portals +
  per-element **normalized axis-aligned rectangle footprints** in [0,1000]²) →
  `official-competitive-map-tabletop-adapter-v1.mjs` (rotated rectangles
  flattened to **conservative axis-aligned Rules envelopes**, lane clearance
  audits, 5 current base profiles) →
  `official-competitive-map-two-layer-compiler-v1.mjs` v1.3 (terrain pieces are
  `axis_aligned_rectangle` milli-inch footprints + compiled openings/ramps).
- **Rules kernels** — `official-balanced-terrain-rules-kernel-v1.mjs` declares
  `boundedGeometryAuthority:
  "axis_aligned_terrain_rectangles_and_straight_clearance_lanes"`. The kernels
  and compiler are **not edited** in this slice; the semantic geometry is a new
  adjacent module whose output Codex may adopt later.
- **Lost Temple art** — `assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png`,
  1536×1024 px generated-original art; aspect 3:2 == 54×36in board. Offline
  authoring analysis (palette clustering + water/foliage/dirt/luminance class
  maps; build-time only, never runtime CV) shows: six water bodies, four
  corner jungle masses, a central jungle ring around a bare-dirt mound (the
  temple plateau), north/south dirt mains, east/west dirt shelf pockets, and
  dirt overlook shelves matching the topology's `natural_cliffs` anchors at
  normalized (345,275) and (655,725). No unambiguous "void" region exists in
  the art; darkest pixels are jungle shadow (recorded as ambiguity, §6).
- **Configurator / battle workspace** — `competitive-map-configurator.tsx`
  renders elements/terrain as axis-aligned `<Rect>`s;
  `authoritative-battle-workspace.tsx` renders the same rectangle footprints
  over art with a Rules-terrain toggle. The user rejected these rectangles
  because they do not follow the visible water/cliff/foliage contours. This
  slice does **not** restyle or extend those rectangles; it adds the new
  semantic-map module surface behind its own interface.
- **Browser verification pattern** — slice-262 style: deterministic local
  fixture, Playwright Chromium (headless shell cache), desktop + 390px touch
  contexts, sha256-recorded PNG evidence under git-ignored `build/`.

## 2. Numbered sub-slice plan (frozen before implementation)

### SS1 — Slice 254-R3: semantic-map geometry contract + Lost Temple exemplar
1. `content/competitive-map-semantic-geometry/lost-temple-semantic-geometry-v1.mjs`:
   hand-authored/reviewed binding — normalized [0,1000]² multipolygon/ring
   geometry (polygons with optional holes; open-polylines for cliff edges;
   connector paths for ramps), paired to the exact art asset path + pixel size
   and the normalized→pixel→inch coordinate transform, with per-region review
   notes and an explicit ambiguity list. Delivered 24 regions: 5 impassable
   water, 3 standable high ground, 4 cliff edges, 4 ramp connectors, 6
   grass/sight jungles, 2 ordinary-cover shelves (the planned north pool +
   central lake merged into one connected `north_lake` during authoring —
   the art shows one water system; void is absorbed, see §6).
2. `content/competitive-map-semantic-geometry/index-v1.mjs`: binding index.
3. `packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs`
   (+ `.d.mts`): schema `starcraft_tmg_official_competitive_map_semantic_geometry_v1`;
   `create/verify` for bindings and for the 20-map catalogue (Lost Temple
   `authored`, 19 honestly `pending_semantic_authoring`, list derived from the
   injected seed catalogue); projection helpers normalized↔art-pixel↔inch;
   alignment-receipt sampler (every vertex + edge midpoint → normalized, pixel,
   inch triple + ring area via shoelace). Browser-safe (RFC8785+sha256 via the
   pure client-domain portable hash; no `node:*`). Flags:
   `runtimePixelInferenceAllowed:false`, `rulesAuthorityBeforeIntegration:false`,
   `trainingTruth:false`.
4. `scripts/verify-ticket-24-slice-254r3-semantic-map-geometry-v1.mjs`:
   catalogue create/verify + hash stability; class denominator; every polygon
   is non-rectangular (≥5 vertices, ≥1 non-axis-aligned edge); ring validity,
   hole containment, ramp linkage; water ∩ high-ground disjointness; PNG header
   matches declared art pixel size; alignment receipt roundtrip + anchor
   spot-checks; ambiguities recorded. Run once after SS1 code is final.
5. Record SS1 receipt + commit (scoped).

### SS2 — Slice 254-R4: official-guideline terrain library + deterministic editor engine
6. `content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs`:
   derived contract snapshot (scale battlefields, count targets, piece
   categories with default footprints 1×1 / 2×2 / 3×2 in, base profiles with
   transit spans, clearance classes, 3in major-spacing floor, presentation-only
   theme ids) with provenance hashes. **No constant is hand-duplicated**: the
   254-R4 gate re-derives every row from the live adapter/compiler contracts
   and deep-equals the snapshot.
7. `packages/product-composition/official-competitive-map-terrain-library-v1.mjs`
   (+ `.d.mts`): browser-safe library/engine — load+verify contract; piece
   type catalogue; deterministic seeded layout generation (sha256 counter
   stream; placement honours counts, spacing, board margins and semantic
   impassable polygons when a binding is supplied); editor operations
   add / move / rotate / changeType / changeStyle / disable / enable / remove;
   live audit: count targets, min spacing, complete-base transit (all 5 current
   base profiles), mission-reachability preview (pure 0.5in-grid flood fill;
   the gate cross-checks agreement with the official
   `auditOfficialCompetitiveMapSpatialReachabilityV1` under
   `map_topology_preview` authority), certification preview
   (`editor_preview_only`, never Rules authority); presentation-only theme
   tokens for `brood_war_jungle`, `brood_war_badlands`, `brood_war_platform`,
   `starcraft_2_technology`, `starcraft_2_alien` and a per-seed theme map.
8. `scripts/verify-ticket-24-slice-254r4-terrain-library-v1.mjs`: derivation
   proof, determinism (same seed → identical hash, twice; different seed →
   different layout), target satisfaction, every editor op, induced validation
   failure (overlap/spacing/count) and restored passing state, preview↔official
   reachability agreement, `rulesAuthority:false` everywhere. Run once.
9. Record SS2 receipt + commit (scoped).

### SS3 — Slice 254-R5a: Web/App components
10. `apps/starcraft-tmg-expo/lib/level3/semantic-map-terrain-v1.ts`: UI bridge —
    binding/catalogue access, normalized→board-svg point projection, theme
    token access, library/engine re-exports, bilingual labels.
11. `apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx`:
    art + semantic overlay (SVG polygons following contours, dashed cliff
    polylines, ramp connectors), per-class StarCraft-consistent treatment,
    legend + per-class on/off chips + master boundary toggle (boundaries on by
    default), tap/hover detail card (label, class, semantics, area, vertex
    count, review note, ambiguity disclosure), `pointerEvents` hygiene so the
    board below stays interactive, 390px-usable.
12. `apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-editor.tsx`:
    seeded random generation, manual add/drag(PanResponder)/nudge/rotate/
    change type/change style/disable/remove, live validation panel (spacing,
    complete-base transit, mission reachability, certification preview badge),
    optional semantic-map underlay, theme selector demonstrating all five
    themes, desktop + 390px layouts.
13. Commit SS3 (scoped).

### SS4 — Slice 254-R5b: real-browser gate
14. `scripts/verify-ticket-24-slice-254r5-semantic-map-browser-v1.mjs`: esbuild
    harness bundling the real worktree components (react-native-web alias),
    static server, Playwright desktop 1500×1050 + 390×844 touch, named
    screenshots: Lost Temple semantic overlay, boundary-off comparison, random
    generated layout, manual edit, validation failure, restored certified
    state; sha256 artifact records + JSON report under
    `build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/`.
    Run once.
15. Final receipts, integration seam description, unresolved concerns; commit
    SS4 (scoped). No push.

## 3. Integration seam for Codex (contract, not edited backend)

- **Semantic geometry**: `official-competitive-map-semantic-geometry-v1.mjs`
  exports `createOfficialCompetitiveMapSemanticGeometryCatalogueV1`,
  `getOfficialCompetitiveMapSemanticGeometryV1`,
  `projectSemanticGeometryRegionV1` (normalized→inches polygons) and
  `createSemanticGeometryAlignmentReceiptV1`. Codex's compiler adapter can
  consume per-region inch rings in place of rectangle candidate footprints;
  the kernels' milli-inch rectangle authority and the current compiler are
  untouched here. Bindings carry `rulesAuthorityBeforeIntegration:false` —
  nothing becomes Rules truth until Codex integrates.
- **Terrain library**: `official-competitive-map-terrain-library-v1.mjs`
  exports the contract snapshot loader, layout generator, editor ops and
  `auditOfficialCompetitiveMapTerrainLayoutV1`. The editor's
  `certificationPreview` is explicitly `editor_preview_only`; room-bound
  certification stays with `certifyOfficialBalancedTerrainSetupV1` +
  `certifyAndFreezeOfficialCompetitiveMapForRoomV1`, which this slice never
  calls. The editor's pure reachability preview agrees with the official
  preview-authority audit on the same geometry (gated in 254-R4); Codex can
  swap in the official audit at integration.

## 4. Verification receipts

| Gate | Command | Runs | Result | Covers |
| --- | --- | --- | --- | --- |
| 254-R3 Lost Temple art-semantic geometry contract | `node scripts/verify-ticket-24-slice-254r3-semantic-map-geometry-v1.mjs` | 2 (1 repair) | **PASS**, exit 0, 21 checks | SS1 |
| 254-R4 official-guideline terrain library and deterministic editor | `node scripts/verify-ticket-24-slice-254r4-terrain-library-v1.mjs` | 1 | **PASS**, exit 0, 15 checks | SS2 |
| 254-R5 real-browser semantic terrain and editor screenshots | `node scripts/verify-ticket-24-slice-254r5-semantic-map-browser-v1.mjs` | 5 (4 gate-harness repairs, 0 product repairs) | **PASS**, exit 0, 17 checks, 8 screenshots | SS3, SS4 |
| 254-R5 projection-only repair mode (2026-09-23 follow-up) | `node scripts/verify-ticket-24-slice-254r5-semantic-map-browser-v1.mjs --projection-only` | 2 (fail-first + post-repair) | **PASS**, exit 0, 4 checks, 3 corrected screenshots | SS3 repair |

### 4.1 2026-09-23 follow-up: projection-only fail-first repair (Codex High finding)

- **Finding (High, now closed).** Screenshot 01 proved
  `semantic-map-terrain-layer.tsx` rendered a square `viewBox="0 0 1000 1000"`
  with the default `xMidYMid meet` over the art stretched to the 54×36 (3:2)
  board rectangle. This horizontally letterboxed every contour: west_lake's
  authored `x=0` vertices rendered ~173 px inside the board instead of on the
  art's left edge. The editor board was inspected separately and was already
  correct (aspect-correct `0 0 540 360` inches viewBox over the same-aspect
  frame — uniform CTM, no letterbox).
- **Convergence-policy violation recorded.** The five original R5 runs
  iterated gate-harness mechanics while no assertion measured the rendered
  normalized-to-screen projection, so the defect shipped through a passing
  gate. The original evidence (screenshots 01–08, `browser-report.json`,
  `reportHash 1680c3de…`) is preserved untouched; this follow-up uses a
  separate narrow mode and report instead of a sixth broad run.
- **Fail-first receipt.** The existing verifier gained a `--projection-only`
  mode comparing real DOM `svg.getScreenCTM()` + `DOMPoint` coordinates of the
  four board corners and four representative authored vertices (west_lake
  (0,797) and (0,680), north_lake (229,1000), south_lake (990,305)) against
  the art element's screen rectangle on desktop 1500×1050 and 390×844 touch,
  tolerance 1.5 px. Run 1 (before repair): **exit 1**,
  `PROJECTION_LAYER_CORNER_X_MISMATCH` (corner 0 actual screen x `405` vs art
  left edge `232` — the 173 px letterbox exactly as diagnosed).
- **Repair (projection-only, one line).** The layer Svg now sets
  `preserveAspectRatio="none"`, so the shared authored 0..1000 normalized
  system stretches per axis onto the same board rectangle as the stretched
  art — identical to the editor's `(x/1000)·width / (y/1000)·height` mapping
  and to the SS1 alignment-receipt transform. No geometry, token, art, or
  backend change.
- **Pass receipt.** Run 2 (after repair): **exit 0**, 4 checks — layer and
  editor corner/vertex DOM projections match the art rectangle on desktop and
  390px; master boundary toggle off/on on the corrected projection; zero
  browser errors. Corrected screenshots:
  `09-desktop-projection-overlay.png` (`469ba08e99532cd4…`),
  `10-desktop-projection-boundary-off.png` (`c1ba99ff20ba5461…`),
  `11-narrow-projection-overlay.png` (`112b5cf441516242…`);
  report `browser-report-projection.json` (`333816830d570ff4…`, `reportHash
  3813ba2a212036f0ab438ae0af1bffc45b2a61b2fa80e958541416e27b5315b3`), 0
  Provider calls. R3/R4 gates were not rerun (no relevant code change); the
  old full R5 mode was not rerun.
- **Pixel-level visual inspection** (`projection-pixel-inspection.json`,
  presentation-only): in corrected screenshot 09 the west_lake overlay tint is
  present 2 px inside the art's left edge (pixel `(26,140,170)`, Δ101 vs the
  boundary-off screenshot) and the west-lake interior is water-blue; the
  boundary-off screenshot 10 matches the source art stretched to the same
  1038×692 rectangle with mean abs diff 7.98/255 (art recognisable and
  unobstructed); the same edge reach and contour tint hold at 390px in
  screenshot 11 (board aspect 1.4977 ≈ 3:2).


- 254-R5 receipt: esbuild bundle of the real worktree components
  (react-native-web alias, `.web.js` resolution, `f03bc3525c6e395d…`) served
  with the unmodified Lost Temple art (`0e446eef900ac64f…`, proven loaded at
  its natural 1536×1024 in-page) on one loopback origin; Chromium 151
  (desktop 1500×1050 + 390×844 touch, reduced motion). 17 checks: 24
  authored-contour glyphs over art; tap detail card (label, in² area,
  tolerance); six legend chips with exact per-class hide/restore; ambiguity
  card; master toggle off→0 glyphs / on→24; default layout passing preview;
  same-seed regeneration hash-stable and different-seed hash-different;
  select/rotate/nudge via keyboard-operable buttons; real mouse drag moves a
  piece; induced south-lake water placement flips the preview to FAILING with
  typed `semantic_impassable:standable_high_s3-1`; restore returns
  `passing_preview` with an empty failure list; all five theme switches leave
  the layout hash invariant; Enter on a nudge button edits the piece; narrow
  board stays in the first viewport with no horizontal overflow, region tap
  detail and editor touch edit + full validation panel; zero unexpected
  browser errors. `reportHash
  1680c3de432510361b35d70fffd1c8d7d08f8190219f2f12a249d3a8ea147420`, 0
  Provider calls. Runs 1–4 failed inside the gate harness itself (art-img
  selector vs react-native-web's background-image rendering, a leading-slash
  static-path bug, the load-aware art wait, and a stale hash baseline in the
  theme-invariance check); the shipped components needed no repair after SS3.
  Run 5 passed with exit 0.

- 254-R4 receipt: derivation proof deep-equals the snapshot against the live
  adapter catalogue (`b6594ba5…`) and the three reference compilations;
  seeded generation deterministic (same seed → same hash twice; different seed
  → different layout); generated Standard layout on the Lost Temple semantic
  binding passes the editor preview with zero pieces inside authored water;
  all nine editor op kinds work and bad input fails closed; induced spacing
  and semantic-water violations flip the preview to failing and removing the
  offender restores `passing_preview`; the pure preview agrees with the
  official `map_topology_preview` reachability audit per target per side.
  `libraryHash 39e94703ce9c784fb5f20f2fb3341d4f9155ce90a8e3bb284126f0945e671b7f`,
  demo `layoutHash 1e2c557b08863119f999c9976e80af2c14f8ca2becc2128c153d4a33ad424796`,
  0 Provider calls.

- 254-R3 run 1 failed on the gate's own hand-computed anchor expectation
  (pixel y `450.816` vs the transform's exact `449.536`); the code under test
  was correct. Repair: corrected the gate's expected anchor; run 2 passed with
  exit 0. Receipt summary: catalogue 20 maps (1 authored / 19 pending),
  Lost Temple 24 regions (water 5, high ground 3, cliffs 4, ramps 4,
  grass/sight 6, cover 2), 576 alignment samples, max normalized roundtrip
  error 0, art pairing verified against the real 1536×1024 PNG header,
  `bindingHash 6237521f4f748351394f2ea967df6fc75773460e6b91d0a60029f1cb372c2b6d`,
  `receiptHash 990b018c2c7056a962beb9d4368317cf62c9d5b64b55c936312f15e2f7cf4a25`,
  0 Provider calls.

## 5. Claim-to-pixel evidence

- **Alignment receipt (SS1, geometry gate)** — 576 alignment samples (every
  contour vertex + edge midpoint) each carry the normalized → art-pixel →
  inch triple through the binding's single shared transform; max normalized
  roundtrip error 0; the declared 1536×1024 art size was verified against the
  real PNG header. `receiptHash
  990b018c2c7056a962beb9d4368317cf62c9d5b64b55c936312f15e2f7cf4a25`.
- **Claim-to-pixel in the browser (254-R5)** — the served art img reaches
  `naturalWidth 1536 / naturalHeight 1024` (the binding's declared pixel
  size), and the same normalized space renders as SVG polygons whose first
  `north_lake` vertex (229,1000) maps to art-pixel column ~352.
  **Correction (2026-09-23):** the original sentence "visually the lake's
  north-west edge in screenshot 01" was wrong — screenshot 01 was rendered
  with the letterboxed projection (see §4.1), so the visual alignment claim
  did not hold there. After the repair, screenshot 09 shows the contour on
  the art contour; screenshot 02/10 (boundaries off) prove the art underneath
  is untouched display-only pixels, with 10 pixel-matched against the source
  asset (mean abs diff 7.98/255).
- **Screenshot manifest** (`build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/browser-evidence/`,
  sha256 per file in `browser-report.json`):
  1. `01-desktop-lost-temple-semantic-overlay.png` — 24 authored-contour
     regions over the paired art, legend + per-class chips.
  2. `02-desktop-boundary-off-comparison.png` — master toggle off, zero
     glyphs, art unobstructed.
  3. `03-desktop-random-generated-layout.png` — deterministic seed
     `lost-temple-tabletop-b`, nine pieces, passing preview badge.
  4. `04-desktop-manual-edit.png` — selected piece rotated +15°, nudged and
     dragged; live audit re-evaluated.
  5. `05-desktop-validation-failure.png` — piece moved into south-lake water:
     FAILING badge + typed `semantic_impassable` failure.
  6. `06-desktop-restored-certified.png` — restored `passing_preview`, empty
     failure list.
  7. `07-narrow-semantic-overlay.png` — 390px touch: board in first viewport,
     tap detail card.
  8. `08-narrow-editor-validation.png` — 390px touch: editor piece list,
     nudge buttons and the full validation panel reachable.

## 6. Honest unresolved ambiguity (authored, not invented)

- The Lost Temple art is generated painterly art: water/foliage/dirt
  boundaries are soft gradients. Authored contours follow the dominant class
  boundary with a declared tolerance of ±16 normalized units
  (≈24.6 px ≈ 0.86 in).
- No unambiguous void region exists; near-black pixels are jungle shadow and
  remain inside `grass_sight` jungle regions. If review wants a distinct void
  class, it can be carved in a follow-up without changing the interface.
- The central temple plateau is rendered in the art as a bare-dirt mound
  inside the central jungle ring, not as stone architecture; the standable
  high-ground polygon follows the dirt edge. Its exact summit extent is the
  least certain contour (noted in the region review note).
- The northern water is one connected system (authored as `north_lake`) with
  a narrow waist; it is divided from `west_lake` at the channel neck near
  normalized (157, 805).
- The southwest water channel's west bank is overhung by jungle foliage; the
  contested strip is authored as water (impassable wins over sight).
- 19 of 20 maps are honestly `pending_semantic_authoring`; no contour was
  invented for them.

## 7. Sub-slice commits

| Sub-slice | Commit | Files |
| --- | --- | --- |
| SS1 (254-R3) | `4c7e147` `feat(ticket24-slice254r3): semantic map geometry contract + Lost Temple authored contours` | `content/competitive-map-semantic-geometry/{index-v1,lost-temple-semantic-geometry-v1}.mjs`, `packages/product-composition/official-competitive-map-semantic-geometry-v1.{mjs,d.mts}`, `scripts/verify-ticket-24-slice-254r3-semantic-map-geometry-v1.mjs`, this doc |
| SS2 (254-R4) | `f40f824` `feat(ticket24-slice254r4): derived terrain library contract + deterministic editor engine` | `content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs`, `packages/product-composition/official-competitive-map-terrain-library-v1.{mjs,d.mts}`, `scripts/verify-ticket-24-slice-254r4-terrain-library-v1.mjs`, this doc |
| SS3 (254-R5a) | `2145fd0` `feat(ticket24-slice254r5): semantic terrain layer + tabletop terrain editor components` | `apps/starcraft-tmg-expo/lib/level3/semantic-map-terrain-v1.ts`, `apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-{layer,editor}.tsx` |
| SS4 (254-R5b) | (this commit) real-browser gate + receipts | `scripts/verify-ticket-24-slice-254r5-semantic-map-browser-v1.mjs`, this doc |
| 254-R5 projection repair (2026-09-23 follow-up) | (this commit) projection-only fail-first repair | `apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx` (one-line `preserveAspectRatio="none"`), `scripts/verify-ticket-24-slice-254r5-semantic-map-browser-v1.mjs` (`--projection-only` mode), this doc |

## 8. Unresolved Critical/High concerns

None. The 2026-09-23 Codex High (letterboxed normalized-to-screen projection)
is closed by the §4.1 fail-first repair with DOM-measured and pixel-inspected
evidence. The honest authoring ambiguities in §6 are recorded in the binding
and surfaced in the UI; they are presentation-review notes, not Critical/High
findings. Integration into the Rules compiler remains with Codex (§3); until
then every binding carries `rulesAuthorityBeforeIntegration:false` and every
editor certification is `editor_preview_only`.
