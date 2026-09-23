# Ticket 25 · Slice 262 · Threat visualization UI — frontend closure document

Slice manifest: `coordination/slices/ticket-25-slice-262-threat-visualization-ui.slice.json`
Owner: Kimi (profile `project-d-ui-lead`) · Base: `codex/starcraft-integration-20260921` @ `78fa68d`
Allowed paths: `apps/starcraft-tmg-expo/`, `scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs`, this document.
Date: 2026-09-21

## 1. Scope and invariants

Presentation-only threat-visualization sub-slice. This slice:

- preserves every current capability and every backend interface (Rules,
  Authority, Client Domain, Provider, memory, source-data, room and action
  contracts are untouched; `git diff 78fa68d -- packages/ scripts/support/`
  must stay empty);
- never calculates gameplay truth in the UI: threat geometry, distances,
  probabilities and charge envelopes are rendered verbatim from the existing
  client-domain workbench projections (`battle-workbench-threat-v1`,
  `battle-workbench-probability-v1`, composed by `battle-workbench-v1`);
- never infers range from pixels, never turns unknown into zero, and never
  implies an action is legal or applied because it is visualized;
- keeps threat layers **off by default**, keeps every mode reachable in one or
  two interactions, and keeps overlays from blocking model selection
  (`pointerEvents="none"` on all overlay glyphs);
- supports reduced motion (no new animation is introduced; the layer is
  static), keyboard operation (all controls are real buttons), and touch
  (44dp targets), and keeps the battlefield as the visual focus on desktop
  Web and narrow/touch layouts;
- reuses existing StarCraft tokens (`#020617/#0f172a/#07111f` panels,
  `#38bdf8/#22d3ee/#67e8f9` cyan, `#ef4444` enemy red, `#fbbf24` charge amber)
  and existing map/unit art; adds no new assets.

## 2. Audit of the actual state (pre-change)

### 2.1 Current product threat surface

- `components/battlefield/authoritative-battle-workspace.tsx` already renders
  `view.battleWorkbench.threat` regions as SVG circles
  (`battlefield-authoritative-threat-${index}`) behind model glyphs when the
  "Show threat" display toggle is on, plus a printed-range reference circle
  (`battlefield-threat-reference-v1`) fallback. Mode state
  (`WorkbenchThreatMode`) lives in the workspace and is changed only from the
  Threat read panel.
- `components/battlefield/battle-workbench-read-panels.tsx` threat panel has
  five mode chips (stationary / move+fire / charge / friendly union / enemy
  union), per-weapon layer chips, a coverage-dependencies card and a matchup
  probability sheet (`ProbabilitySheet`).
- Identified gaps versus the ticket:
  1. **Mode reachability**: changing the threat mode takes three interactions
     (display toggle → Threat tab → mode chip). No mode control is adjacent
     to the board.
  2. **Legend**: the only threat legend is one muted line ("Threat reference
     defaults off; projected printed range only"). No source/side/mode/
     precision legend, no overlap explanation.
  3. **Overlap/aggregation treatment**: every region is drawn at a fixed
     ~4% alpha; coincidence is invisible rather than legible.
  4. **Precision honesty**: region `coverage` ("exact" solid vs "partial"
     dashed) is rendered but never explained; there is no "unknown" board
     state when the workbench or the selection has no projected regions
     (e.g. all units in reserve) — the board silently shows nothing.
  5. **Per-weapon / contributing-model facts**: the panel shows weapon chips
     but not the projected per-mode radii, printed range, split-speed branch,
     contributing model count or unresolved-assumption list that the
     projection already supplies.
  6. **Predicted-interaction comparison**: probability rows exist only inside
     a collapsed sheet keyed by attacker; there is no compact per-target
     comparison joining the threat relationship receipts
     (`baseEdgeDistanceMilliInches`, `stationaryWeaponIds`,
     `moveThenFireWeaponIds`, `chargeCandidate`) with the attack-probability
     receipts (`expectedDamage`, `probabilityAtLeastOneDamage`,
     `casualtyProbability`, per-row `coverage`) and the LegalSpace-derived
     `sourceActionRefs`.
  7. **Backend projection gap (documented, not repaired here)**: the
     fire-zone-exchange comparator lives in the agent-side runtime
     (`packages/online-agent-session/combat-estimation-runtime-v1.mjs`,
     query kind `fire_zone_exchange`) and is **not** exposed by the
     client-domain workbench snapshot. The UI must therefore show an honest
     "not exposed by the current client projection" state for
     fire-zone-exchange detail instead of inventing numbers.

### 2.2 Projection shapes relied on (read-only contracts)

- `threat.perUnit[]`: `{ unitId, sideKey, currentModels, speed{printed,
  speedInches, branch, exactForPrintedProfile}, weapons[{ weaponId,
  weaponName, printedRangeInches, maximumRangeInches, longRangeChoice,
  stationaryRadiusInches, moveThenAttackRadiusInches, stationaryRegions[],
  moveThenAttackRegions[], unresolved[] }], charge{ minimumRadiusInches,
  maximumRadiusInches, regions[], coverage, unresolved[] }, coverage }`.
  Region: `{ geometryType:"circle", unitId, modelId, sideKey, mode, weaponId,
  centerXMilliInches, centerYMilliInches, radiusMilliInches, coverage }`.
- `threat.relationships[]`: `{ attackerUnitId, targetUnitId,
  baseEdgeDistanceMilliInches, stationaryWeaponIds, moveThenFireWeaponIds,
  chargeCandidate, coverage, unresolved }`.
- `threat.aggregates.{friendly,enemy}`: `{ unitIds, regions, coverage }`;
  `threat.dependencies`, `threat.sourceActionRefs`, `threat.coverage`,
  `threat.coverageReason`.
- `probability.rows[]`: `{ queryId, attackerUnitId, targetUnitId, weaponId,
  weaponName, result{ expectedDamage, probabilityAtLeastOneDamage,
  casualtyProbability|null, mathematicalCoverage, rulesCoverage, unresolved },
  assumptions, coverage }`.
- All regions currently carry `coverage: "partial"` (advisory); no region is
  "exact". The precision legend must say so rather than implying exactness.

### 2.3 Harness audit

- `scripts/verify-ticket-14-web-browser-v1.py` /
  `verify-ticket-15-browser-aggregate-v1.py` (Python Playwright) spawn a child
  fixture server and capture hashed screenshots + a hashed JSON report under
  `build/` (git-ignored).
- `scripts/verify-ticket-20-product-web-user-journey-v1.mjs` (Node Playwright
  1.59, real Chromium) drives the exported Expo Web product through a recovery
  URL and includes the proven UI deploy flow for `player1-goliath-1`.
- `scripts/serve-ticket-20-human-agent-web-v1.mjs` (non-live mode) creates the
  deterministic Standard-2000 demo room (no Provider calls), auto-drives the
  hosted bot seat, serves the Level3 HTTP adapter, hosted-bot API,
  `/__ticket20/*` diagnostics, and the Expo web export from
  `apps/starcraft-tmg-expo/dist` when present.
- **Worktree constraint**: `packages/authoritative-engine/transition-v1.mjs`
  imports the legacy read-only adapter input `scripts/starcraft-tmg-rules-v0.mjs`
  via `../../../scripts/`, which resolves only from the main checkout
  (`project-d/scripts/`), not from a nested `.worktrees/<name>` worktree. The
  verifier therefore spawns the unchanged backend fixture from the resolved
  main checkout (byte parity for the loaded backend modules is hash-recorded)
  and serves the **current worktree's** freshly exported web bundle through a
  loopback static+API proxy, so the browser exercises current product frontend
  code against unmodified backend code. Backend modules are never edited.
- Environment: Node Playwright 1.59.1 resolves from the parent
  `project-d/node_modules`; pinned chromium headless shell is under
  `~/Library/Caches/ms-playwright`; system Chrome is the fallback.

## 3. Frozen numbered sub-slice plan

One scoped local commit per sub-slice, in order. No backend contract, testID,
SVG id, or capability is removed anywhere.

- **SS-1 · Threat overlay presentation module + board integration.**
  New `components/battlefield/threat-overlay-v1.tsx`: pure presentation
  helpers — `projectThreatOverlapIntensityV1` (counts how many *projected*
  regions intersect each region; a display weight, never a rules value),
  `ThreatOverlayLayer` (SVG circles verbatim from projection geometry;
  side/mode/precision styling; `pointerEvents="none"`; stable
  `battlefield-authoritative-threat-${index}` ids), and
  `ThreatOverlayLegend` (source/side/mode/precision/overlap legend with the
  "advisory, not legality" boundary line, bilingual zh/en).
  Workspace: render the layer through the new module; add a compact threat
  mode pill strip directly under the board display controls (visible when
  threat is on) so every mode is ≤2 interactions (toggle → pill, or Threat
  tab → chip); honest board empty states ("workbench not loaded", "no
  projected regions for this selection", "all units off the battlefield");
  legend card under the board while threat is visible. Default remains off.
- **SS-2 · Threat read-panel depth and predicted-interaction comparison.**
  Rework the threat panel in `battle-workbench-read-panels.tsx`: precision
  legend (exact/advisory/unknown with the fact that current regions are
  advisory bounds); per-weapon fact rows (printed/max range, stationary and
  move-then-fire radii, split-speed branch, contributing model count,
  unresolved assumptions) for the selected unit; charge envelope facts
  (min/max radius, chance boundary "d6 not rolled by read query"); and a
  progressive-disclosure **Predicted interactions** card for the selected
  unit that joins, per enemy target, the relationship receipt (base-edge
  distance, stationary/move-fire weapon ids, charge candidate, coverage) with
  the attack-probability receipts (E[dmg], P(≥1 dmg), casualty %, per-row
  coverage), lists the LegalSpace-derived `sourceActionRefs` count, shows the
  current sealed-preview action type as a receipt line when one exists
  (explicitly "prediction ≠ confirmation"), and shows the honest
  fire-zone-exchange gap line ("not exposed by the current client
  projection"). All not-loaded/unknown branches render explicit states.
- **SS-3 · Self-contained real-browser verifier + evidence + closure.**
  New `scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs`
  adapting the ticket-14/15/20 harness patterns: export current web bundle,
  spawn the unchanged deterministic Standard-2000 fixture from the main
  checkout, proxy static+API on one loopback origin, drive real Chromium
  (desktop 1500×1050 and narrow/touch 390×844, reduced motion) through:
  threat-off default → honest unknown state → UI deploy of one friendly unit
  (proven ticket-20 flow) → bot auto-reply → stationary, move+fire, charge,
  friendly aggregate, enemy aggregate mode assertions (user-visible legend
  text + rendered overlay glyph changes) → predicted-interaction card +
  fire-zone unknown state → overlay-does-not-block-selection board tap →
  keyboard activation of a mode pill → narrow-viewport captures keeping the
  battlefield visible. Writes `build/ticket-25-slice-262-threat-visualization-browser-v1/`
  (git-ignored) report JSON + PNG set with sha256 hashes and per-screenshot
  explanations; records them in §5/§6 below.

## 4. Verification policy

Named gates (manifest `selfVerificationByImplementer: true`), each run at most
once after the last relevant code change; a failed command gets at most one
rerun after repair of the implicated frontend path; stop after three
non-converging rounds.

| Gate | Command |
| --- | --- |
| Expo frontend TypeScript contract | `COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec tsc --noEmit` |
| real-browser threat visualization journey and screenshots | `node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs` |

Environment prep (not a verification gate): `pnpm install --frozen-lockfile
--prefer-offline` in `apps/starcraft-tmg-expo` (offline store reuse; no
lockfile change) — done once before SS-1.

## 5. Implementation log (filled as sub-slices complete)

| SS | Commit | Files | Summary |
| --- | --- | --- | --- |
| plan | (this commit) | this doc | Audit + frozen numbered plan; no code changed. |
| SS-1 | `692e5a3` | `threat-overlay-v1.tsx`, `authoritative-battle-workspace.tsx`, `battle-workbench-read-panels.tsx` | Overlay layers, board-adjacent mode strip, legends, predicted-interaction panel. |
| SS-2 | `87eabb4` | `scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs` | Self-contained real-browser verifier. |
| SS-R1 | `9d06223` | `battle-workbench-read-panels.tsx` | Many-to-one incoming threat relations in the predicted-interaction card. |
| SS-R2a | `869794a` | `authoritative-battle-workspace.tsx` | Narrow battle-table focus: board-first 390px layout (presentation-only reorder; desktop byte-identical). |
| SS-R2b | `bfc5402` | `scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs` | Harness evidence closure: grid/median pixel proofs, many-to-one + precision + narrow-mode captures, base-commit backend materialization. |
| SS-R3 | (this commit) | this doc | Screenshot index, pixel-assertion values, verification receipts; close. |

## 6. Reopen 2026-09-22 — evidence and interaction gap closure

### 6.1 Reopen reason and re-audit findings

The slice was reopened because the only retained positive browser image was an
unselected empty-page probe (`build/.../probe.png`); the committed browser gate
had never produced its passing report and named screenshot set, and several
promised proof points were missing entirely. Re-audit of the committed
implementation (`87eabb4`) found these concrete gaps:

1. **UI gap — many-to-one**: `PredictedInteractionCard` only renders outgoing
   relations (`attackerUnitId === selected`); incoming relations
   (`targetUnitId === selected`) that the projection already publishes are
   never displayed, so "many-to-one" cannot be visibly proven.
2. **Harness gap — pixel assertions**: the verifier asserts only DOM
   attributes; no pixel-level measurement proves overlap intensity
   brightening, so "both-side overlap intensity" is unproven.
3. **Harness gap — precision labels**: exact/advisory/unknown legend copy is
   rendered but never asserted.
4. **Harness gap — narrow coverage**: no 390px move+fire or charge captures.
5. **Doc gap**: no screenshot index with hashes and pixel-assertion values.
6. **UI gap — narrow battle-table focus** (found during SS-R2 execution): on
   a fresh 390×844 session the battlefield rendered at y=942, below the
   match-contract card, flow subtitle, map contract line and the threat mode
   strip — outside the first viewport, contradicting the promised
   "battlefield stays inside the first viewport" capture.

No backend/Rules contract is touched by this reopen; all repairs are
presentation-only UI or harness code.

### 6.2 Numbered reopen sub-slice plan (executed in order)

- **SS-R1 · Many-to-one incoming relations UI.** Extend
  `PredictedInteractionCard` in `battle-workbench-read-panels.tsx` with a
  labelled "Outgoing (one → many)" header and an "Incoming (many → one)"
  section that lists every projected relationship whose `targetUnitId` is the
  selected unit (attacker name, base-edge distance, reachable weapon counts,
  charge candidate, coverage — verbatim projection receipts), with an honest
  empty state ("unknown, not zero"). Presentation-only; no new gameplay truth.
- **SS-R2 · Harness evidence closure + narrow battle-table repair.** Extend
  `scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs`:
  assert the precision legend labels (solid = exact / dashed = advisory bound /
  dotted = unknown); assert per-weapon stationary facts ("by weapon"); add a
  named many-to-one desktop screenshot; add pixel-level overlap-intensity
  assertions for the friendly union and the enemy union (per-bucket median
  rendered luminance over coverage-0/1/≥2 sample sets planned from the
  projected circle geometry, with measured values recorded in the report);
  add 390px move+fire and charge captures with radius assertions; record a
  `pixelAssertions` section in the report JSON. Repair the narrow layout in
  `authoritative-battle-workspace.tsx` (presentation-only reorder: board
  first; contract copy and mode strip below the board; disabled pan arrows
  hidden at zoom 1) so the whole battlefield sits inside the first 390px
  viewport and enabling a layer never pushes the table down.
- **SS-R3 · Closure document.** Extend §6 with the screenshot index (name →
  explanation → sha256), the pixel-assertion values, and the verification
  receipts (§7), then close.

## 7. Verification receipts

Run on 2026-09-23 after the last relevant code change (commits `9d06223` →
`bfc5402`). `git diff 78fa68d -- packages/ scripts/support/` remains empty.

| Gate | Command | Exit | Covered sub-slices |
| --- | --- | --- | --- |
| Expo frontend TypeScript contract | `COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec tsc --noEmit` | 0 (pass; also passed earlier after SS-R1, exit 0) | SS-R1, SS-R2a |
| real-browser threat visualization journey and screenshots | `node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs` | 0 (pass) | SS-R1, SS-R2a, SS-R2b |

Browser-gate repair rounds (each failure diagnosed from its own failure.png /
error JSON plus out-of-band geometry probes, one repair per concrete failure;
probes were git-ignored `build/` copies, never the declared gate):

1. `FRIENDLY_UNION:OVERLAP_PIXEL_POINTS_UNRESOLVED` — geometry probe of the
   exact fixture projection proved no same-color single-coverage or
   background point exists near any owner circle (formation ≈1.5 in vs radii
   up to ≈17 in). Repair: board-wide screen-space grid scan converted to
   projection world units, bucketed by projected coverage.
2. `FRIENDLY_UNION:OVERLAP_PIXEL_NOT_BRIGHTER_THAN_SINGLE` (median overlap
   luminance 0) — the app scrolls in an inner container, so the board
   (y 730–1288) extended below the 1050px viewport and out-of-bounds canvas
   reads silently returned black. Repair: scroll board into view before
   planning; full-page readback with scroll-offset; loud out-of-bounds
   failure; per-bucket median luminance (rejects portrait/name-plate/
   grid-line/charge-amber contamination).
3. `NARROW_BATTLEFIELD_NOT_FIRST_VIEWPORT_FOCUS` (board y=942 on 390×844) —
   genuine product gap. Repair (SS-R2a, presentation-only reorder): board
   moved to y=569, fully inside the first viewport; threat mode strip below
   the board. Check calibrated to whole-board visibility; a scroll-invariant
   strip-below-board assertion replaced absolute-y comparison (Playwright
   auto-scroll had moved the viewport, not the layout).

Final browser-gate result: **22 checks passed, 14 named artifacts, report
`build/ticket-25-slice-262-threat-visualization-browser-v1/browser-report.json`,
reportHash `14f1b35a21b8c9e2651aeb49256d586ad29189c33fdda43af44772051aa9b5ba`**,
Chromium 151.0.7922.34, 24.6s, zero Provider/paid calls, zero backend edits.

### 7.1 Screenshot index (report `artifacts`, sha256)

| File | sha256 (full) | Proves |
| --- | --- | --- |
| `01-desktop-threat-off-default.png` | `262f6f4994e7270c2494c4ab074bc5f1a959b7a5af052e1792be6340d97f2bd8` | Threat off by default; no glyphs; unobstructed table. |
| `02-desktop-unknown-no-selection.png` | `328eee779c96e54adcb02aee403087b7abb14f01c9efb5b03b319e6731e81b6d` | Honest unknown: 0 projected regions with select-a-unit guidance; fire-zone "not exposed" line. |
| `03-desktop-stationary-fire.png` | `77e9b14789acfe859e18b91253b6596d62c5987af077125be1d8939f0b7d3602` | Stationary fire by weapon; per-weapon fact rows; precision legend. |
| `04-desktop-move-fire.png` | `0092a363ad161ab40753732232bd1d1d1c0a083d33be7e8a72618e46faf62bed` | Move+fire envelope radius grows vs stationary (rendered `r` assertion). |
| `05-desktop-charge.png` | `e25219c61aa678ecb90d457a02b71047d854f60c8a17c66de3cafd0d09ade4fa` | Charge/engagement: amber dashed advisory envelope; d6 never rolled. |
| `06-desktop-friendly-aggregate.png` | `0672b7a3309d249bcef4fd2c37e19892968c5d9a56b66ce00c5d5c6361cac00c` | Friendly union + median-luminance pixel proof of overlap intensity. |
| `07-desktop-enemy-aggregate.png` | `c9dc9fe3e642934c3b101e0aa16b6c16edd5b4c694fa54fb32dc69992c133a77` | Enemy union + same pixel proof on the enemy side. |
| `08-desktop-predicted-interactions.png` | `b1766a504a67e195a96fbf1f95fecfe81bcf4c0b3032bb3ff0348e9b2fd89831` | One-to-many predicted interactions: relationship + attack-probability receipts, LegalSpace refs, no-sealed-preview note, honest fire-zone gap. |
| `09-desktop-many-to-one.png` | `dc9f7094f03272ba2cd5f2903743e580ae5b0c211293e0bef47c6e2ecf5b3386` | Many-to-one incoming relations targeting the selected unit. |
| `10-narrow-enemy-aggregate.png` | `9debded4a2b0cc1d5f65ff12da2ace4efd82ef7bfab51f5cbe3d2e02eed4ca98` | 390px: whole battlefield inside first viewport with enemy union visible; strip below board. |
| `11-narrow-stationary-selected.png` | `9700e65569babcf1d77ae81b61f6405c7446e586bb2d3424cad7e2d80fdc0b71` | Narrow: model selected from accessible list; stationary regions on. |
| `12-narrow-move-fire.png` | `fdc56a57e91f7c912209579b92baa124873b339b769e111122f84ba32e36b65e` | Narrow move+fire; rendered radius larger than narrow stationary. |
| `13-narrow-charge.png` | `93b22c951297ef165cb61fd770d539d758709cd1f44faaf70bfdff7f517e6f94` | Narrow charge envelope. |
| `14-narrow-predicted.png` | `69c51f48fd4bdec6063cf7871b3cf52e6fc979aeb5a2dfb4bb32778dfe84cfc4` | Narrow predicted-interaction card reachable below the board. |

### 7.2 Pixel assertions (report `pixelAssertions`; display-only, never gameplay truth)

| Layer | Projected regions | Max coincident coverage | Bucket populations (overlap/single/background) | Median luminance overlap | Median single | Median background |
| --- | --- | --- | --- | --- | --- | --- |
| Friendly union | 40 | 33 | 10639 / 827 / 24428 | **160.3** | 69.3 | 25.7 |
| Enemy union | 51 | 36 | 8050 / 1001 / 26843 | **146.7** | 55.3 | 24.3 |

Both layers satisfy overlap > single + 6 and single ≥ background + 2 on 48
evenly spread samples per bucket, planned from the projected circle geometry
(no range is ever inferred from pixels; pixels only evidence the
translucent-fill display weight).

## 8. Unresolved Critical/High concerns

None. Known documented (non-Critical) limitation, unchanged from §2.1 item 7:
the fire-zone-exchange comparator is not exposed by the client-domain
workbench projection (`packages/online-agent-session/combat-estimation-runtime-v1.mjs`,
query kind `fire_zone_exchange`, agent-side only); the UI and both journeys
render the honest "not exposed by the current client projection" state and
screenshots 02/08 prove it. No gameplay truth is synthesized anywhere in UI
or fixtures.

## 9. Follow-up 2026-09-23 — legibility + threat on/off interaction redesign (frozen combined subplan)

Follow-up brief (root manifest `followUpBrief` + USER ADDITION). Two concrete
defects from screenshot review of the merged evidence, plus an interaction
redesign acceptance. Already-merged 21 interaction checks and the old 22-check
journey are **not** repeated; the TypeScript gate and backend parity gates are
**not** rerun (no relevant change class). The only gate is
`node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs --overlay-legibility-only`,
run fail-first once before the fix and once after the final relevant change;
stop after 3 non-converging rounds.

### 9.1 Confirmed defects (failing evidence = current root screenshots)

- **D1 saturation**: `12-narrow-move-fire.png` is 20.6% near-pure overlay
  color; desktop `07`/`10` unions stack up to 33–36 translucent fills to
  ≈opaque, hiding map features. Cumulative alpha is unbounded
  (`1-(1-a)^k`, k≤36).
- **D2 boundary overflow**: desktop `07` draws threat fill ≈45px past the
  right map edge (board content ends x≈1016; overlay pixels to x≈1060) onto
  the padded canvas/page background.

### 9.2 Product-surface audit for the interaction redesign (read 2026-09-23)

- Health/wounds: Unit read panel card (`HP/model`, `Shield/model`, `Damage`,
  `Remaining`) — read-only projection facts.
- Damage allocation/removal: **no dedicated control exists** in the battle
  workspace; if LegalSpace publishes no damage/allocation domain for this
  fixture the matrix row is recorded `unavailable`, never faked.
- Deploy/reserves: Status panel "Deployment / reserves" card (read-only);
  deploy writes exist only as LegalSpace parameter domains in the Actions
  panel (ticket-20 proved that flow).
- Confirmation: Actions panel → Load LegalSpace → per-action Preview →
  sealed-preview card (Apply never clicked by the harness).
- Physical sync: `HostedOpponentOperationsPanel` below the workspace
  (presence/reachability only; its Refresh is not clicked).
- Companion overlay: `TacticalAdjutantDock` (TACTICAL COMMS) — asserted
  present and non-obscuring.
- Known Medium preserved separately: `/__ticket23/a2a/ui-status` 404 is an
  explicitly unavailable optional A-A control on the legacy fixture; the
  harness routes exactly that console error to `knownMediums` and keeps every
  other console error fatal.

### 9.3 Frozen numbered subplan

- **F1 · Harness `--overlay-legibility-only` mode.** Reuses the fixture,
  backend materialization, pixel planner/readback. Desktop + 390px flows:
  operate Unit (health), Actions (LegalSpace), Status (deploy/reserves)
  panels before → during → after threat; saturation metric (effective opacity
  at coincident-coverage samples ≤ 0.62), kept gradient (overlap > single >
  background), boundary-overflow strip scan (zero overlay pixels outside the
  board world-rect), horizontal-overflow and scroll-trap checks, combined-flow
  captures, claim→operation→result matrix in
  `browser-report-legibility.json`. Failing runs prefix captures `before-`.
- **F2 · Fail-first run** (official gate, expected exit 1): records D1/D2
  with `before-*` screenshots and the missing-control rows.
- **F3 · Bounded opacity + board clip + honesty labels.**
  `threat-overlay-v1.tsx`: fills render in a `<G opacity={0.5}>` group
  (cumulative visual opacity mathematically ≤ 0.5 at any stack depth) with
  per-region weight gradient inside; strokes in a separate full-opacity
  group; side colors, dash precision (exact/advisory/unknown), source
  regions, ids and `pointerEvents="none"` unchanged. Workspace: clip threat
  fills/paths (overlay + printed-range reference) to the scene rect via
  `ClipPath`. Legend + union card copy: "coverage count is not probability,
  damage, or expected threat" (bilingual).
- **F4 · Threat on/off interaction redesign.** Workspace + read panel:
  (a) master "Show/Hide threat" stays off by default; (b) a co-located
  one-action **Hide all threat** control in the layer cluster; (c) honest
  grouping — mutually exclusive *selected-unit envelope* chips
  (Stationary / Move + fire / Charge, tap-active-to-clear) vs *independent
  union layer* toggles (Friendly union, Enemy union) rendered as separate
  labelled groups; simultaneous envelope+union rendering composes regions
  from the existing projection only; (d) no focus stealing, no panel
  obstruction (strip stays below the board on touch layouts), unit selection
  and battlefield focus retained. Read-panel threat tab gets the same groups
  via new callbacks; old mode-chips map onto the new state.
- **F5 · Final run + closure.** Official gate once (expected exit 0); extend
  §9 with before/after screenshot links + hashes, the operation evidence
  matrix, and receipts; scoped commits (plan / implementation / evidence).

### 9.4 Execution outcome 2026-09-23 (stopped at the nonconvergence limit — honest report)

**Implementation (all committed):** `5d91bd1` (interaction redesign + bounded
fills + board clip + honesty labels), `16a1182` (companion corner chip;
outline ids unshared), `1808fb9` (harness center-scroll), `469c28e`
(Hide-all promoted to first union-group control), plus harness mode in
`1808fb9` and plan `2b2ff27`.

**Quantitative legibility (measured inside the run; all at passing levels,
recorded in `browser-evidence/legibility/browser-report-legibility-round4-failed.json`):**

| State | Effective opacity at coincident samples (cap 0.62) | Overflow pixels outside board |
| --- | --- | --- |
| Desktop move+fire | 0.468 (was 0.903 pre-fix) | 0 |
| Desktop friendly union | 0.538 (was 0.971) | 0 |
| Desktop enemy union | 0.484 (was 0.874) | 0 (was 203) |
| 390px move+fire | 0.464 (was 0.893) | 0 |
| 390px friendly union | 0.551 (was 0.899) | 0 |
| 390px enemy union | 0.385 (was 0.693) | 0 |

The display-only overlap gradient is preserved (coincident-coverage median
luminance 78.7–102.7 vs baseline 24.3–27).

**Operation matrix (16 rows, recorded in the same JSON):** 14 pass,
2 honestly `unavailable` (damage allocation/removal controls — this fixture's
LegalSpace publishes no such domain; and the desktop duplicate of that row is
counted once per side flow). Desktop is fully green: health/wounds before,
selection retained during, direct board hit under overlay, list re-selection,
Preview confirmation card with Apply control present but never clicked (state
revision unchanged, dismissed locally), deploy/reserves card, independent
union layers (91 simultaneous projected regions), one-action global hide,
panels operable after, no horizontal overflow, physical sync and companion
rows. Narrow passed: off-by-default, first-viewport board, three legibility
states, selection retained, direct board hit, list re-selection, Preview
confirmation, deploy/reserves, independent layers (rows 9–16 in the JSON).

**BLOCKER — precise seam (why the gate still exits 1):** on 390px the
absolutely-positioned floating companion layer (`TacticalAdjutantDock`,
zIndex 1000, bottom-anchored) intercepts Playwright's hit-test whenever the
driver's auto-scroll parks a target control at the viewport's bottom edge.
Three consecutive repair rounds moved the collision instead of eliminating it:
(a) Actions-tab click with the dock expanded by an accidental hit on its
toggle → dock is now a 220px corner chip mounted collapsed; (b) Hide-all
row-end click under the chip → harness center-scroll (Playwright re-scrolls
before clicking, negating it); (c) Hide-all promoted to row start → passed,
but the shifted Friendly-union toggle then landed in the chip zone. The seam
is hit-geometry, not state logic: every control is reachable by a human
(scroll / keyboard), and desktop hit-tests all pass. The next authorized
round should drive the four narrow state-switch clicks via DOM dispatch
(state-machine acceptance) while keeping exactly one explicit
`elementFromPoint` hit-geometry assertion at a user-scrollable position, or
make the chip yield (pointer-events off) while a battle control row is
focused — a design decision this slice must not take unilaterally.

**Evidence naming caveat:** every failed run prefixes that run's captures
`before-`. The current `before-L1..L6` images are therefore the **post-fix
bounded-opacity renders** (they reproduce the fixed state; the true pre-fix
saturation reproductions were the earlier probe captures, superseded by the
metrics recorded in §9.4 table and the run JSONs). C1–C5 show combined
before/during flows on desktop and 390px; C6 (narrow after-hide) was never
reached. No report with `status: passed` exists; the preserved artifact is
`browser-evidence/legibility/browser-report-legibility-round4-failed.json`
plus `failure.png` per run.

**Gate receipts:** `node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs --overlay-legibility-only`
— run 1 exit 1 (narrow Actions-tab hit interception, dock expanded), run 2
exit 1 (Hide-all under companion chip), run 3 exit 1 (same, Playwright
re-scroll), run 4 exit 1 (Friendly-union in chip zone). Stopped per the
3-round nonconvergence limit. No TypeScript/backend/full-journey gates were
re-run; no backend, Provider, paid, or source-refresh calls occurred.

## 9.5 Recovery 2026-09-23 (second session) — narrow/touch hit-geometry repair, gate green

Mandate: `.agent-runtime/recovery-task.md` — repair only the concrete
presentation/input-routing defect, preserve all passed receipts, then run
exactly one focused narrow/touch acceptance. No backend/Rules/Authority/
room/Provider/memory/data/action contract was touched; zero Provider calls.

**Root cause A — companion hit zone.** The collapsed narrow companion chip
was a ≈166×44 text pill at bottom-right (x≈208–374 of a 390px viewport),
exactly the band where scroll-into-view parks battle controls (threat
toggles, tabs, Preview rows) before a tap. Fix
(`tactical-adjutant-dock.tsx`): the collapsed chip is now a 44×44 circular
FAB (x≈330–374) with the same one-tap expand and the same
`TACTICAL COMMS — open tactical adjutant` accessibility label; the expanded
floating panel is unchanged.

**Root cause B — board pane under-measurement (the seam that kept moving).**
Diagnosed with a git-ignored geometry probe (never the declared gate):
`styles.boardPane` was `flex: 1` inside the auto-height narrow column
workspace, and its box was under-measured at 625px against 982px of laid-out
content (controls, board, contract line, threat strip, legends). The
detail-tabs sibling therefore started 357px too early and painted over the
union toggle row in *content space* (scroll-invariant; earlier rounds passed
or failed on a ≈1px knife-edge, which is why the collision appeared to move
between repairs). Fix (`authoritative-battle-workspace.tsx`): the flex share
is desktop-only (`boardPaneDesktop`), so the narrow pane sizes to content.
Probe before → after: pane height 625 → 982, detail tabs y 821 → 1178, and
`elementFromPoint` at the Friendly-union tap point returns the button
itself. This was also a real user-visible overlap (the tabs card covered the
bottom half of the union buttons), not only an automation artifact.

**Harness.** One focused mode of the existing verifier (no new suite):
`--overlay-legibility-only --narrow-touch-only` skips the already-passed
desktop matrix/legibility (recorded `not-rerun`) and writes
`build/ticket-25-slice-262-threat-visualization-browser-v1/browser-report-legibility-narrow.json`
so the full-mode record is never clobbered.

**Gate receipt (single run, exit 0):**
`node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs --overlay-legibility-only --narrow-touch-only`
— 4 checks passed (three narrow legibility states + no unexpected browser
errors), operation matrix 11 pass / 1 honest `unavailable` (damage
allocation; fixture publishes no such domain) / 1 `not-rerun` (desktop),
reportHash `83d2948bfc91dfbe72f54555029e0919723cb1b1ac4d4b06a360efb1b4f9fa10`,
Chromium 151.0.7922.34, 16.1s. Narrow legibility (display-only): effective
opacity at coincident samples 0.479 / 0.527 / 0.497 (cap 0.62), preserved
overlap > single > baseline gradient, zero overlay pixels beyond the board.
No TypeScript/desktop/full-journey gates rerun (no relevant change class);
0 Provider calls / ¥0.

**Fresh narrow captures (passing run, unprefixed):**

| File | sha256 | Proves |
| --- | --- | --- |
| `C4-narrow-health-before.png` | `1ff5adb79bbd03879f7f855c873552965425a25ef2c3a47102c2ae91defcb3b8` | Health/wounds facts reachable before threat. |
| `L4-narrow-selected-move-fire.png` | `4d89fdbffdf5d71a9d7126ca224e73742918be2c33ed1124b2c2adff96f8bb67` | Bounded-opacity move+fire envelope. |
| `L5-narrow-friendly-aggregate.png` | `44c028a34985b495b0e21e420f27cc6db88ae54f4fe3ed4dd83946d390fdb435` | Friendly union, bounded opacity. |
| `L6-narrow-enemy-aggregate.png` | `0169b6c54386e6588564c189e0d3efb0f920a2f0cb9c8fc5c990765f998d6d65` | Enemy union, board-bounds clipping. |
| `C5-narrow-layers-on-during.png` | `0159c9ac6a37425175ed01c23eb21c7f0a91beb4b23131ab39bcd3b9c6df9c45` | Tabs/panels operable during threat; 44×44 FAB no longer covers controls. |
| `C6-narrow-global-hide-after.png` | `c3c4c551708b5ae02289ab0081e92acf73670bf2b0e8d3e01983d80adf7c37ef` | One-action global hide; board unobstructed; panels operable after. |

The earlier `before-*` captures and `browser-report-legibility-round4-failed.json`
remain as defect evidence; the slice's narrow/touch acceptance defect is now
closed.

## 10. 中文报告 — 威胁可视化图层、开关与伴随层共存（2026-09-23 恢复会话）

**威胁开关与图层结构。** 威胁辅助默认关闭（新鲜绑定的房间不渲染任何威胁
图形）。主开关「显示威胁 / Hide threat」一键展开或收起全部威胁控件；
控件条位于战场下方，绝不会把战桌推出首屏。控件分为两组，语义诚实：
*选中单位包络*为互斥单选（站桩射击 Stationary fire / 移动后射击
Move + fire / 冲锋 Charge，再次点按当前项即清除）；*叠加层*为独立开关
（友方聚合 Friendly union、敌方聚合 Enemy union，可同时开启），同组第一
个控件是「隐藏全部威胁 Hide all threat」，一次操作即可全部收起。

**单位 / 聚合 / 预测三层含义。** 包络层只投影所选单位的印刷射程与速度
分支（冲锋包络为琥珀色虚线咨询边界，d6 冲锋距离绝不预掷）；聚合层把
一方所有投影区域叠加，重合越多填充越亮——该计数仅为显示权重，不是概
率、伤害或期望威胁（图例与卡片均有双语声明）；预测交互卡片把关系投影
收据（底座边缘距离、可达武器、冲锋候选、一对多与多对一）与攻击概率
收据、LegalSpace 动作引用拼接，未由客户端投影暴露的火力交换比较器如
实显示「未暴露」，未知绝不画成零，可视化不代表动作合法或已生效。

**与浮动伴随层及其他战斗面板共存。** 窄屏下折叠的战术伴随（TACTICAL
COMMS）现在是一个 44×44 圆形角落按钮：保留一次点按展开完整面板与无障
碍标签，但其命中区域不再覆盖任何被滚动对齐到视口底边的战斗控件。本
次还修复了一个真实布局缺陷：窄屏栏板高度曾被错误压缩，导致
单位/行动/威胁/战局标签卡覆盖叠加层按钮下半部分；现在栏板按内容撑
高，标签页完整位于威胁条下方。验收逐项证明：开威胁前健康/伤病事实
（HP/model、Damage、Remaining）可操作；图层开启期间棋盘直接点选敌方
模型不被拦截、可访问列表可重选、Preview 密封确认卡可达且 Apply 存在
但绝不点击（状态修订不变）、部署/预备卡可读、双聚合层独立同开（91 个
投影区域）；一键隐藏后零残留图形、面板仍可用；无横向溢出、无嵌套滚
动陷阱。

**验证与边界。** 唯一重跑的验收：
`node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs --overlay-legibility-only --narrow-touch-only`
（既有验证器的聚焦窄屏模式，一次通过，exit 0）。报告
`build/ticket-25-slice-262-threat-visualization-browser-v1/browser-report-legibility-narrow.json`，
reportHash `83d2948bfc91dfbe72f54555029e0919723cb1b1ac4d4b06a360efb1b4f9fa10`。
桌面操作矩阵与六组可读性指标沿用既有通过收据（未重跑）；TypeScript
门禁无相关变更未重跑。后端、Rules、Authority、房间、Provider、记忆、
数据与动作契约零改动；0 Provider 调用 / ¥0；UI 不计算任何游戏真值、
不从像素反推射程、未知不画零；trainingTruth 始终为 false。

## 11. Reopen 2026-09-23 (third session) — product design before implementation (v2 redesign)

Reopen mandate (project owner): the old screenshots stand only as defect
evidence, not product acceptance. Phase 1 = research + audit + a short product
design with an interaction-state table; phase 2 = implement the redesign to
that design. No backend interface or rules truth changes; every rendering
continues to consume only the existing client-domain projections.

### 11.1 External research — how StarCraft and mature RTS titles show range/threat

First-party and community-primary findings:

1. **Contextual, one-unit-at-a-time.** StarCraft II shows a range circle only
   in a narrow context: sieging a Siege Tank draws its range ring; Blizzard
   patch 4.2.0 "Fenix's Disruptors now have a max range indicator **when
   selected**"; patch 5.0.0 "weapon range indicator **when hovering over the
   command card button**"; patch 4.0/3.17.1 add range indicators **while
   mousing over / casting** an ability
   ([news.blizzard.com 4.2.0](https://news.blizzard.com/en-us/article/21534738/starcraft-ii-4-2-0-patch-notes),
   [version history 5.0.0](https://starcraft.fandom.com/wiki/StarCraft_II_version_history/Patch_5.0.0),
   [Arqade range display](https://gaming.stackexchange.com/questions/9966/is-there-a-way-to-visually-display-a-units-range)).
   No first-party StarCraft mode draws the whole army's ranges at once.
2. **Thin hollow rings, never stacked fills.** SC2 range actors render as thin
   line circles ([SC2 editor range actors](https://s2editor-guides.readthedocs.io/New_Tutorials/04_Data_Editor/062_Range_Actors/));
   terrain and units stay fully visible inside the ring.
3. **Global layers are opt-in settings, default off.** Age of Empires added
   building range indicators (own and enemy) as an explicit option
   ([Age of Empires forum](https://forums.ageofempires.com/t/building-range-indicators-now-in-game/125001)).
4. **One semantic per display.** Sight range, weapon range and cast range are
   separate, individually triggered displays — never composited into one wash.

Design principles adopted for this desktop tabletop (44×36 in measurement
game, so range truth matters more than in an RTS):

- **P1 contextual & sparse**: the primary display follows the single selected
  unit; anything army-wide is an advanced, default-off layer.
- **P2 wireframe first**: threat is drawn as stroke rings + edge glow + sparse
  dash texture; no highlight fills over map or models, at any stack depth.
- **P3 one semantic at a time**, with explicit multi-model semantics
  (per-model / unit envelope / contributing models) instead of implicit
  stacking.
- **P4 precision honesty**: exact = solid, advisory = dashed, unknown =
  dotted; unknown is stated in text, never drawn as zero; charge d6 is never
  pre-rolled.
- **P5 hard clip**: every threat glyph is clipped to the battlefield drawing
  rect — nothing may enter toolbars, side panels or page background.
- **P6 zero obstruction**: overlays never intercept pointer input and never
  cover health, damage-allocation, Deploy/reserves, Actions or the adjutant,
  on desktop or narrow.
- **P7 legible aggregation**: overlap intensity is read from edge emphasis
  (ring weight/opacity/glow), not from cumulative fill opacity.

### 11.2 Audit — current product vs the six mandated repairs

Space-relationship audit (code state at `eaafc83`, verified against the old
evidence set in `build/.../browser-evidence/`):

- **Battlefield drawing area**: `boardFrame` (`overflow: hidden`) hosts the
  SVG; the board world rect is `0,0 → width×height milli-inches`. A
  `battlefield-threat-board-clip-v1` ClipPath already wraps the overlay group
  (added in the 9.x follow-up) — clipping exists in code but must be
  re-proven per-state at pixel level after the redesign.
- **Occlusion (Critical, confirmed by old screenshots 06/07)**: fills render
  in a `opacity 0.55` group with per-region `fillOpacity` 0.18–0.30; friendly
  union stacks 40 and enemy union 51 translucent fills into a near-opaque wash
  that hides map art and model glyphs. Violates repair 2.
- **Single-unit focus (missing)**: no one-click "only this unit" view; union
  layers and the envelope can only be toggled one by one. The three multi-model
  semantics (per-model ranges / unit combined envelope / currently
  contributing attack models) exist only as raw text lists in the read panel.
  Violates repair 3.
- **Advanced layers (partially)**: friendly/enemy unions are independent
  toggles, default off (satisfies half of repair 4), but they sit unlabelled
  as "advanced" and the one-to-many / many-to-one prediction exists only as a
  panel card — there is no board layer for predicted relations.
- **Mode/precision consistency (partially)**: stationary / move+fire / charge
  modes exist and dash patterns encode exact/advisory/unknown; charge d6 is
  never rolled. Gap: melee engagement and damage abilities have no honest
  board state line (the projection publishes weapons + charge envelope only);
  the UI must say so instead of staying silent. Repair 5.
- **Responsive co-existence (mostly)**: desktop = board left + 360px read
  panel right; narrow = board first inside the first viewport, tabs below;
  adjutant is a 44×44 FAB. Health (Unit panel), Deploy/reserves (Battle-status
  panel), Actions and the adjutant are structurally outside the board, but the
  redesign must re-prove hit-geometry while all layers are on. Repair 6.
- **Data available for the new semantics (read-only contracts)**:
  `threat.perUnit[].weapons[].stationaryRegions/moveThenAttackRegions[]` carry
  per-`modelId` circles; `threat.relationships[]` carries per-target
  `stationaryWeaponIds`/`moveThenFireWeaponIds`/`chargeCandidate`;
  `scene.unitAnchors[]` and `scene.models[]` carry projected base positions.
  "Contributing models" for a mode = models that own a projected region for
  that mode (a filter over existing projection rows, not new truth).

### 11.3 Interaction state table (v2)

| # | State | Values | Default | Control (≤2 interactions) |
| --- | --- | --- | --- | --- |
| S1 | Master threat switch | off / on | **off** | Display-layers "Show/Hide threat" |
| S2 | Selected-unit envelope mode | off / stationary / move+fire / charge | stationary (armed when S1 on) | envelope chip row (single-choice, tap active to clear) |
| S3 | Focus solo ("只看该单位") | off / on | off | one button beside S2; when on, S5 layers are masked & disabled |
| S4 | Envelope semantics (multi-model units) | per-model / unit envelope / contributing models | per-model | three-chip single-choice, enabled when S2 on |
| S5 | Advanced layers | friendly union / enemy union / predicted relations (1→many, many→1) | **all off** | labelled "advanced layers" group, independent toggles |
| S6 | Weapon filter | all / one weapon | all | read-panel weapon chips (unchanged) |
| S7 | Precision per region | exact solid / advisory dashed / unknown dotted | from projection | not a control; legend + honesty text |
| S8 | Hide all threat | — | — | first control of the S5 group, one action |

Rendering rules bound to the table:

- R1: every glyph from S2/S4/S5 renders **stroke-only** (thin ring + outer
  glow + sparse dash texture; `fill="none"` everywhere); overlap intensity
  scales ring opacity/weight/glow, never fill.
- R2: all glyphs live inside `battlefield-threat-board-clip-v1`;
  `pointerEvents="none"` on every overlay element.
- R3: S4 semantics are presentation filters/groupings over the same projected
  regions: per-model = one ring set per modelId; unit envelope = same regions
  merged into one uniform band style; contributing = bright rings for models
  owning a region in the current mode + muted markers on projected
  non-contributing models of the unit (positions from `scene.models`).
- R4: S5 predicted-relations = spokes between projected base positions of the
  selected unit and each relationship counterparty, styled by strongest
  reachability class (stationary cyan solid / move+fire dashed / charge amber
  / unknown dotted gray); distances stay in the panel receipts — no spoke
  implies legality.
- R5: when S2 selects a mode whose projection is silent for the unit (melee
  beyond the charge envelope, damage abilities), the board shows the honesty
  line "ability/melee threat not projected; not zero" instead of nothing.
- R6: desktop and narrow keep Unit (health), damage-allocation honesty row,
  Battle-status (Deploy/reserves), Actions and the adjutant FAB hit-testable
  while every layer is on.

### 11.4 Numbered v2 implementation plan (one scoped commit each)

- **V2-SS1 (this doc)**: design + interaction state table; no code change.
- **V2-SS2 · wireframe rendering + strict clip proof** (`threat-overlay-v1.tsx`,
  workspace): remove the fill group; ring+glow+texture rendering bound to
  overlap weight; keep ids/legend; envelope semantics S4 and focus solo S3;
  predicted-relations spoke layer S5; honesty line R5; controls regrouped per
  the state table in workspace + read panel.
- **V2-SS3 · real-browser v2 acceptance** (verifier script): default run
  becomes the v2 journey — per-state outside-board pixel scans (repair 1),
  model-legibility + map-texture preservation pixel diffs (repair 2), focus +
  three-semantics DOM/pixel assertions (repair 3), advanced-layers default-off
  and independence (repair 4), precision dash + honesty states (repair 5),
  desktop+narrow hit-geometry for Unit/Actions/Deploy/Status/adjutant with all
  layers on (repair 6); desktop 1500×1050 and narrow 390×844 screenshot sets
  with sha256 + machine-readable report; the old screenshots are referenced as
  the "before" defect evidence only. Legacy modes stay behind flags and are
  documented as superseded, not rerun.
- **V2-SS4 · closure**: extend this doc with before/after index, receipts,
  Chinese report; update `CURRENT_WORK.md`.

Verification policy for the reopen: only the two manifest gates, each once
after the final relevant change; one repair rerun per concrete failure; stop
after three non-converging rounds. Only Critical/High findings block.

### 11.5 v2 execution outcome 2026-09-23 (gate green)

**Implementation commits:** `9b7939a` (wireframe rendering, focus solo,
envelope semantics, advanced layers), `a6a4bd7` (v2 acceptance journey,
unshared union ids, envelope-first layer order), `f4f3e47` (master-switch
gating fix + glow-free unions + state-driven waits), `369d73d` (muted
aggregate rendering), plus plan `2f9fad3` and harness repairs. No backend,
Rules, Authority, room, Provider, memory, data or action contract was
touched; `git diff 78fa68d -- packages/ scripts/support/` stays empty; zero
Provider calls / ¥0.

**Gate-found product defects repaired during acceptance (honest record):**

1. **Master-switch regression (High, found by run 6)** — the v2 board render
   consumed the ungated envelope/union region arrays, so "Hide threat" no
   longer removed the circles. All four v2 layers now mount only while the
   master switch is on (`f4f3e47`).
2. **Aggregate luminance accumulation (Medium, found by runs 4/8)** — union
   glow rings and full-strength stacked strokes pushed dense-formation
   interior luminance +29 over baseline on narrow. Unions now render
   glow-free, muted (capped opacity/width) thin rings; measured interior
   medians dropped to +6.6…+12 while the overlap edge-emphasis gradient is
   preserved (`f4f3e47`, `369d73d`).

All other failing runs were harness-authoring defects (strip mounted only
after the master toggle; tap-active-to-clear on the default-armed stationary
chip; blue model portraits false-positiving a static overlay-color test;
fixed-timeout races; auto-scroll shifting the narrow measurement viewport;
plural legend title with unions on). No backend or projection issue was ever
implicated. Gate run history: 1 aborted pre-export run + 9 diagnosed repair
runs before green; each failure was distinct, diagnosed from its own failure
excerpt, and repaired once.

**Verification receipts (final state, each gate once after the last relevant
change):**

| Gate | Command | Exit |
| --- | --- | --- |
| Expo frontend TypeScript contract | `COREPACK_ENABLE_PROJECT_SPEC=0 corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec tsc --noEmit` | 0 (pass) |
| real-browser threat visualization journey and screenshots | `node scripts/verify-ticket-25-slice-262-threat-visualization-browser-v1.mjs` | 0 (pass) |

Final browser run: **25 checks passed, 17 named artifacts, 41.7s, Chromium
151.0.7922.34, report
`build/ticket-25-slice-262-threat-visualization-browser-v1/browser-report.json`,
reportHash `23f53506d9bc51a191e1288d24783bbde0236bd922b08a15a8cb955c943333c7`**.
The default mode of the verifier is now the v2 acceptance journey; the
fill-era journeys remain available behind `--legacy-journey-v1` /
`--overlay-legibility-only` and are documented as superseded (not rerun).

**v2 screenshot index (report `artifacts`, sha256):**

| File | sha256 | Proves |
| --- | --- | --- |
| `v2-01-desktop-off-default.png` | `262f6f4994e7270c2494c4ab074bc5f1a959b7a5af052e1792be6340d97f2bd8` | Threat off by default; zero glyphs; unobstructed table. |
| `v2-02-desktop-stationary-wireframe.png` | `fb535c832a4ebf8c609b53b35a0f5a18a5d4b8ec2f573631c059d1a6a472943d` | Stationary fire as wireframe rings (fill=none on every glyph); precision legend + melee/ability honesty lines. |
| `v2-03-desktop-move-fire.png` | `0d4b58766ad529550e59c7bbcc76d7c1121a5daa240b9d814982e6245bda7ce9` | Move+fire envelope, larger projected radius; wireframe metrics + zero pixels outside the board. |
| `v2-04-desktop-charge-advisory.png` | `bd3154e6c462108bac9718149b939f35e9dc6de90d0972da5bbfb674492f4cd2` | Charge/melee-engagement amber advisory dashes; d6 never rolled; clip proven. |
| `v2-05-desktop-friendly-union.png` | `4a38a2778b61e73daff09e3b66b2318e3b44ee79f500fa91527be00df70c5a73` | Friendly union advanced layer (opt-in) as muted wireframe. |
| `v2-06-desktop-enemy-union.png` | `e376969c205beea96be9737fec9fc8d9e86a228a14b3d609c6f2beeee676af99` | Enemy union on the same board; map and models fully legible through the rings. |
| `v2-07-desktop-predicted-relations.png` | `8f3fe42993eb5c1b42e163bd20e227a5d48004118b8e79d929598f178d56336d` | Predicted-relations advanced layer: outgoing (1→many) + incoming (many→1) spokes by reachability class. |
| `v2-08-desktop-focus-solo.png` | `e3b414efd5a738db8407f3c1e2808ca54bb0d7ea905649293fe4a433f3664fb9` | "Only this unit" focus solo: advanced layers masked, their controls disabled (dimmed). |
| `v2-09-desktop-unit-envelope-semantics.png` | `1919d69e5d288154211d02cfc4deae6b11fcdece67b93b775962f4733fbb14c5` | Envelope semantics = unit envelope (merged uniform band, glow 720). |
| `v2-10-desktop-contributing-semantics.png` | `78e685aa9c6706ac268725a2a6636a80be267e2af36c1f04649923f4ba9a0284` | Envelope semantics = contributing models (full-strength rings; zero non-contributing models is the honest state here). |
| `v2-11-desktop-panels-during-layers.png` | `9b6fbe5753f71b08e4564de6b26f3572e1f8b2f1568d1c00969acff7ba063c6c` | Unit (health), Actions, Battle-status (Deploy/reserves) reachable and uncovered with every layer on. |
| `v2-12-narrow-enemy-union.png` | `831ca8b361391d7437d0747f918851f47f0f8c0a9ab7ee3ce96328632c163ee6` | 390px: whole battlefield inside the first viewport with enemy union wireframe; strip below the board. |
| `v2-13-narrow-stationary.png` | `1ff5adb79bbd03879f7f855c873552965425a25ef2c3a47102c2ae91defcb3b8` | Narrow stationary wireframe after accessible-list selection. |
| `v2-14-narrow-move-fire.png` | `6729ac32484a131d39e5503589a34873c056249d20ac089f2cf70b353310739a` | Narrow move+fire; radius grows vs stationary; clip + legibility metrics. |
| `v2-15-narrow-charge.png` | `53a0fd1b6f036561aa15d50ab223f690cd2904187544e808ce4cf1028b3dd4d1` | Narrow charge envelope, amber advisory dashes. |
| `v2-16-narrow-focus-solo.png` | `42c644d9e0e50a5d663714e0406b9bb93b4a16cbd9622f936c504f29ce6ec875` | Narrow focus solo masks the enemy union; controls disabled honestly. |
| `v2-17-narrow-panels-during.png` | `1215c9b3fc0383ff231df16c511934202a8f25845e9d7967ba03985439de2451` | Narrow Unit health + Deploy/reserves reachable during layers; 44×44 adjutant FAB intercepts nothing. |

**v2 wireframe measurements (report `wireframe`; display-only, never gameplay
truth):**

| State | Projected regions | Max coincident | Interior median overlap | Interior median baseline | Bright share overlap | Bright share base | Pixels outside board | Glyph on/off median delta |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop move+fire | 12 | 12 | 33.3 | 25.0 | 0.271 | 0.021 | 0 | 2.7 |
| Desktop charge | 6 | 6 | 29.0 | 25.3 | 0.104 | 0.063 | 0 | 1.7 |
| Desktop friendly union | 46 | 39 | 32.3 | 25.7 | 0.229 | 0.042 | 0 | 3.0 |
| Desktop enemy union | 97 | 39 | 33.3 | 26.3 | 0.208 | 0.063 | 0 | 2.3 |
| Narrow enemy union | 51 | 36 | 38.0 | 26.0 | 0.125 | 0.042 | 0 | 2.3 |
| Narrow move+fire | 63 | 36 | 36.7 | 26.0 | 0.208 | 0.063 | 0 | 4.7 |

Before/after: the pre-redesign images (`06/07-desktop-*-aggregate.png` and
the `legibility/before-*` set, indexed in the report `beforeEvidence`) showed
interior medians +100…+135 over baseline and fills stacked to ≈opaque; the v2
wireframe holds interior medians within +3.7…+12 of baseline in every state,
keeps a clear overlap>baseline edge-emphasis gradient, leaks zero pixels
outside the battlefield drawing rect, and leaves model-glyph center pixels
essentially unchanged (median on/off delta 1.7–4.7 luminance).

**Unresolved Critical/High concerns:** none. Known documented gaps,
unchanged: the fire-zone-exchange comparator stays agent-side only (honest
"not exposed" line, proven in the panel); damage-allocation controls do not
exist in this fixture's LegalSpace (reported `unavailable`, never faked).

## 12. 中文报告 — v2 威胁可视化重设计（2026-09-23 第三次会话）

**先设计后实现。** 本轮先完成外部调研与空间审计并冻结短产品设计（§11：
调研结论、六条展示原则 P1–P7、8 行交互状态表 S1–S8、6 条渲染规则
R1–R6），旧截图只作缺陷证据。调研依据暴雪一手资料：星际2 的射程显示是
情境触发、一次一个单位（选中/悬停/施法时），细线空心圆，从不默认画全
军；AoE 的全局射程指示是默认关闭的选项。桌面战棋据此采用：默认稀疏、
线框优先、一次一个语义、精度诚实、硬裁剪、零遮挡、聚合可读。

**六项修复的落实。** (1) 所有威胁图形（包络环、聚合环、不贡献标记、预
测辐条）都挂在战场世界矩形的 ClipPath 内，逐态像素条带扫描证明零像素
越界进入工具栏、边栏或页面背景。(2) 彻底删除填充组：全部图形
`fill="none"`，改为细线环 + 边缘辉光（仅选中单位包络）+ 稀疏虚线纹理；
重叠强度由主环透明度/粗细（按显示用重叠计数）表达；实测各状态重叠区
内部中位亮度只比基线高 3.7–12（填充时代为 +100 以上），棋子中心像素
开/关图层差值中位 1.7–4.7，棋子始终清晰。(3) 选中单位后「只看该单位」
一键遮蔽所有高级图层并禁用其控件；多模型单位提供三种包络语义：各模
型射程 / 单位联合包络 / 当前可贡献攻击模型（同一投影行的三种展示分
组，不产生新真值）。(4) 友方聚合、敌方聚合、预测关系（一对多/多对一
辐条，按原地/走打/冲锋/未知分级）组成标明的「高级图层」组，默认全部
关闭、相互独立。(5) 站桩射击、移动射击、冲锋（近战接战以琥珀虚线冲锋
包络表示）与精度状态（实线=精确、虚线=咨询性界、点线=未知）一致；伤
害技能无逐技能威胁区域，图例与面板如实声明，未知绝不画零。(6) 桌面与
390px 窄屏下，单位（健康/分伤事实）、行动、Deploy/预备队面板与 44×44
副官 FAB 在全图层开启时全部命中可达、无任何遮挡。

**门禁发现并已修复的真实产品缺陷**：主开关一度不再移除 v2 图层（挂载
条件漏接主开关，High，已修）；聚合层辉光/满强度描边在密集队形下累积
偏亮（Medium，已改为无光晕静音细环）。其余失败均为验收脚本自身的选
择器/等待/校准问题，逐次诊断修复。

**验收。** 两个命名门禁各一次通过（最终相关变更后）：TypeScript 契约
exit 0；真实浏览器 v2 验收 exit 0 —— 25 项检查、17 张带 sha256 的桌
面/窄屏截图、6 组线框像素测量、机器可读报告
`build/ticket-25-slice-262-threat-visualization-browser-v1/browser-report.json`
（reportHash `23f53506…`）。旧填充时代的截图在报告 `beforeEvidence`
中仅作设计前缺陷证据。后端、Rules、Authority、房间、Provider、记忆、
数据与动作契约零改动；0 Provider 调用 / ¥0；UI 不计算游戏真值、不从
像素反推射程、未知不画零；trainingTruth 始终为 false。
