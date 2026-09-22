# Ticket 24 / Slice 254-R2 — authoritative map boundaries UI

Date: 2026-09-22
Base: `67323e6` geometry (compiler v1.3), slice base commit `6c000e1`
Status: plan frozen; implementation in progress

## Scope and contracts read first

Read before planning: `CURRENT_WORK.md`, `AGENTS.md`, `.agent-runtime/slice.json`,
the 254-R1 report (`docs/ticket-24-slice-254r1-map-rules-geometry-parity-repair-v1-2026-09-22.md`),
the map configurator (`apps/starcraft-tmg-expo/components/battlefield/competitive-map-configurator.tsx`),
the authoritative battle workspace (`apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx`),
the battlefield presentation projection (`packages/client-domain/battlefield-presentation-v1.mjs`,
read-only), and the compiler/room-factory terrain shapes (read-only).

Authoritative data contracts this slice renders (never recomputes):

- Configurator preview (`POST /map-configurator/preview` → `preview.rulesTerrain`):
  compiler-v1.3 pieces with `terrainPieceId`, `sourceFeature`, `size`,
  `terrainKind` (`impassable` / `grass` / `ordinary`), `heightTier`,
  `standableHorizontalSurface`, `footprint`/`originalFootprint` (inches,
  3-decimal fixed), `openings[]` (inches footprint, lane, passability flags),
  `accessPoints[]` (inches footprint, `laneId`, `role:"ramp"`, `connects`,
  `groundApproachPath`, clearance), `rulesFootprintOrigin`
  (`map_topology_candidate_rules_footprint` vs `balanced_compensation_placement`),
  `passabilityResolution`, `geometryAdjustment`.
- Live room viewer state (`board.terrain` rows, certified room):
  milli-inch `footprint`/`originalFootprint`, `terrainKind`, `size`,
  `heightTier`/`elevation`, `standableHorizontalSurface`, `impassable`,
  `openings[]` and `accessPoints[]` cloned from the frozen plan (inches
  footprints + approach paths). `board.accessPoints` is the flat milli-inch
  special-terrain-agreement list.
- Honest projection gap recorded up front: certified room rows do **not**
  carry `rulesFootprintOrigin` explicitly (the plan clone keeps it, but
  `terrainBoardRows` does not copy it into the board row). Live-battle
  provenance is therefore disclosed as derived from the compiler's
  deterministic piece identity (`<seedId>:neutral-<category>-<ordinal>` is the
  only neutral-compensation naming the compiler emits; verified against the
  254-R1 gate), and labelled as such. The configurator preview uses the
  explicit compiler field. This is identity data, not pixel inference.

Boundary invariants: pixels/art are display-only; no collision, height,
passage or legality is inferred from pixels; backend, Rules, Authority, Room,
source-data, Provider and compiler files are untouched; scaling renders in
physical milli-inch (or exact inch) SVG coordinates, never CSS approximations.

## Numbered frontend sub-slice plan

1. **SS1 — Shared map-boundary presentation module.**
   New `apps/starcraft-tmg-expo/lib/level3/map-boundary-v1.ts` (pure) and
   `apps/starcraft-tmg-expo/components/battlefield/map-boundary-layer.tsx`
   (shared SVG layer). Normalizes both authoritative inputs (preview pieces in
   inches; room rows in milli-inches with inch openings/access) into one
   milli-inch render model: exact footprint rect, boundary, openings
   (cut-outs), ramp/access geometry (rect + ground approach path),
   classification (`impassable` / `grass` / Size-1 cover / standable high
   ground / ordinary), provenance (explicit vs compiler-identity, labelled),
   and EN/ZH detail text (name, type, Size, height, passability, relevant
   passage/lane). StarCraft-consistent semi-transparent fills + exact
   boundaries; zoom-compensated stroke widths so boundaries stay legible at
   every zoom while geometry stays physical.
2. **SS2 — 20-map configurator gallery overlay.**
   `competitive-map-configurator.tsx`: the art pane gains an overlaid
   authoritative boundary layer (milli-inch viewBox, art via `SvgImage`,
   semi-transparent fills so the art stays dominant) shown after the
   authoritative preview compiles; the topology/rules pane is upgraded to the
   same treatments including openings and ramps. One compact boundary
   legend + toggle (boundaries on by default, board never hidden), tap/click
   and keyboard-reachable terrain selection with a detail card, hover detail
   line on web, source-derived vs neutral-compensation disclosure counts and
   per-piece provenance, 390px-safe wrapping.
3. **SS3 — Live battle workspace boundaries.**
   `authoritative-battle-workspace.tsx`: terrain rendering switches to the
   shared layer fed by Viewer-projected `board.terrain` rows (footprint,
   openings, access points); background art stays dominant; boundary legend
   chips + the existing Rules-terrain toggle (on by default, including formal
   rooms); terrain tap-selection (model selection keeps priority), web hover
   detail line, accessible 44dp terrain list, terrain detail card
   (name/type/Size/height/passability/passage/provenance) via a new Terrain
   side tab; no regression to unit selection, threats, models, markers or
   action controls.
4. **SS4 — Real-browser verifier + evidence.**
   `scripts/verify-ticket-24-slice-254r2-authoritative-map-boundaries-browser-v1.mjs`:
   exports the current worktree web bundle, serves it with the unchanged
   backend (parity-hashed modules from the main checkout), creates a certified
   Lost Temple Standard-2000 room through the unchanged demo fixture
   (`mapConfiguration.seedId = sc1_lost_temple_v1`, no bot, no Provider), then
   in real Chromium (desktop 1500×1050 and 390×844 touch, reduced motion):
   iterates all 20 map seeds in the gallery, compiles the authoritative
   preview, and asserts every compiled Rules footprint is rendered with
   matching ids and dimensions; proves Lost Temple's 9.72×4.32-inch central
   plateau plus two `temple_axis` ramps in both gallery and live battle;
   proves impassable-with-opening, grass and high-ground treatments; proves
   background art remains visible; exercises the legend/toggle, hover,
   selection, keyboard and provenance disclosure; captures named desktop and
   390px screenshots from gallery and live battle; writes a hashed report with
   claim-to-pixel paths and honest projection gaps.

Gates (each at most once after the final relevant code change; one repair
rerun per changed gate if needed):

- Expo frontend TypeScript contract (covers SS1–SS3):
  `COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec tsc --noEmit`
- Real-browser twenty-map boundary rendering and screenshots (covers SS2–SS4):
  `node scripts/verify-ticket-24-slice-254r2-authoritative-map-boundaries-browser-v1.mjs`

## Implementation log

(filled in per sub-slice with commit hashes, changed files and verification
receipts)
