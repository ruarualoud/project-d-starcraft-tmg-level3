# GPT-6 Astra handoff — Ticket 23 / Slice 248

Date: 2026-09-23

## Resume target

- Workspace: `/Users/rualoud/Downloads/codex_project/project-d`
- Nested repository: `starcraft-tmg-level3`
- Branch: `codex/starcraft-integration-20260921`
- Observed HEAD before this uncommitted batch:
  `45fba00f5fa2bd68405ae99578ed056e91c59cf8`
- Recommended coding model: `gpt-6-astra`. Keep both in-game seats on the
  existing DeepSeek Flash profile; changing the Codex model does not authorize
  changing the game-agent model.
- Official model-family reference:
  <https://developers.openai.com/api/docs/guides/latest-model>

The root and nested worktrees are intentionally dirty. Existing files and
untracked evidence belong to prior accepted work. Do not reset, clean, discard,
or broadly reformat them. Do not create subagents. Kimi Code worktrees are
independent and must not be merged until their own evidence is reviewed.

## Current ticket and slice

Ticket 23 remains **33/36**:

1. Slice 248 — finish the complete 2,000-point match and preserve screenshots;
2. Slice 249 — multi-match review, WikiSkill/EvoTest comparison, counterfactual
   experiments and candidate Skill updates;
3. Slice 250 — final synthesis, evidence package and promotion decision.

This handoff stops inside Slice 248. The runtime performance batch and the
focused Assault-choice live repair are complete; the complete A-A match is not.

Latest focused closure:
`docs/ticket-23-slice-248-assault-choice-live-validation-v1-2026-09-23.md`.

## Pre-switch correction — 2026-09-23

Do not trust the older Kimi status text later in this document without applying
this correction first.

### Main match recovery point now has a High external failure

- Authoritative directory:
  `build/ticket-23-slice-248-standard-2000-aa-live-v1/20260923062640613`.
- State remains revision 29, round 1 Assault, player2; the last accepted action
  is the 18-model Raptor Run. No later action was applied.
- A same-room continuation made two successful Provider calls, then stopped on
  `provider_upstream_failed` at `2026-09-23T07:35:59.501Z`. The ledger now shows
  11 calls, 1,424,862 units and estimated ¥3.946446; the final failed call has
  unknown real usage and was conservatively reserved.
- A subsequent explicit resume correctly refused to pass the unresolved High
  and made no further Provider call. Do not silently retry. Resolve the external
  failure through the typed recovery lane, then continue the same room.

### Ticket 24 map acceptance is rejected, not complete

- The Kimi worktree is
  `.worktrees/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset`.
- Commits `777ed2d`, `f586e68`, `3286b1f`, and `047962f` prove that the old
  topology-anchor bindings render and that their adapter queries can execute;
  they do **not** prove the boundaries match the map art.
- The browser gallery gate was expanded locally from five representative maps
  to all twenty and passed 40/40 render/overflow checks. Visual inspection then
  found the product design itself wrong: nineteen maps draw generic circles or
  polygons around topology anchors instead of tracing water, cliffs, walls,
  high ground, ramps and narrow routes from the actual background art.
- Lost Temple is also not acceptable: only the 32mm round base connects the two
  sides. The 40/50/80mm rounds and 40x100mm rectangle fail. The old preview
  policy incorrectly accepted this because at least one base type connected.
- Therefore Ticket 24 must not be merged or described as 20/20 complete. The
  old nineteen topology-anchor bindings, their authoring script and the
  `semantic_map_preview_certification_v1` policy are superseded candidates and
  remain `trainingTruth=false`.
- Kimi completed the replacement design at:
  `.worktrees/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset/docs/ticket-24-slice-254r8-art-aligned-terrain-segmentation-plan-v1-2026-09-23.md`.
  Kimi session: `session_497b15c7-76b1-40fb-bf79-2f21aa19539c`.
- The accepted direction is deterministic CV candidate segmentation, human
  correction as the authority, and optional vision-model suggestions only at
  authoring time. Art partitions and Rules semantics are separate versioned
  layers. A three-map proof of concept (Lost Temple, Blue Storm, Abyssal Reef)
  precedes the remaining seventeen maps. Strict certification requires all five
  current base profiles; any tabletop widening must preserve art-true geometry
  and expose a separate, reviewed tabletop-adjusted diff.
- R8 is planned as six slices and is not implemented: tool/review surface; three
  map proof; strict Rules adapter; remaining seventeen maps; twenty-map full
  acceptance; supersession/integration. Current R8 progress is 0/6.

### Other Kimi workstreams

- Ticket 25 / Slice 262 threat UI is user-accepted at commit `2af0ea0`, with
  25/25 browser checks, but is not merged to the main worktree.
- Ticket 27 / Slice 272 uses worktree
  `.worktrees/ticket-27-slice-272-fresh-roster-plan-comparison`; Kimi exec
  session `37890` remains active. It identified why 940/2000 could pass: the old
  contract checked legality and a near-cap alternative but had no formal budget
  utilization floor. Kimi is implementing a versioned floor, draft status for
  severe underspend, UI evidence and a fresh real comparison. Review its diff
  and evidence before integration.

## Completed performance batch

- MatchBinding recreates historical runtime `1.0.1`/339 atoms; new rooms use
  `1.0.2` with Assault Hold.
- The formation prefilter now shares Rules terrain-blocking semantics and only
  recomputes changed-unit surface support.
- The captured 18-model formation search fell from about 181 seconds to
  16.452 seconds, with four Rules-instantiated options and zero failed exact
  instantiations.
- Independent Planner read-only queries execute concurrently while preserving
  request order.
- Action receives Planner conclusions plus typed receipt references; Host
  retains full evidence. The measured prompt projection fell from 438,636 to
  230,727 bytes.
- Relevant focused gates already passed once. Do not rerun them without a new
  code change that directly affects their contract.

Full report:
`docs/ticket-23-slice-248-runtime-performance-repair-v2-2026-09-23.md`.

## A/B result and the input regression

The internal tactical relationship graph contains an `actionWindow` object.
Its `movementCurrentRoundAvailable` field describes whether the ordinary
Movement-phase action is still available. It does **not** decide whether a
Rules-owned Assault-phase `run` candidate is legal. Copying this engine
telemetry into the Planner prompt caused Flash to treat legal Run candidates as
invalid or strategically unavailable.

The model-visible projection in
`packages/online-agent-session/live-flash-decision-port-v1.mjs` now omits the
whole internal `actionWindow` object. The Rules graph still retains it for Host
calculation. Current LegalSpace remains the sole legality authority. Prompt
policy is advanced from v24 to v25. Do not add a compensating prose warning or
another duplicate legality signal.

### Evidence

| Comparison | Run/output | Result | Usage/cost |
| --- | --- | --- | --- |
| Historical baseline at r28→r29 | source `20260923032119399` | player2 Raptor Run | existing evidence |
| Pre-fix fork | `20260923050955836` | Pass; Planner relied on `movementCurrentRoundAvailable=false` | 503,491 units; ¥0.654566 |
| Non-Run control r7→r8 | `20260923052120431` | Ventral Sacs remained selected; fresh Planner compared six exact positions and chose the one closest to marker 4 | 255,743 units; ¥0.341427 |
| Post-fix fork | `20260923053118681` | Planner no longer called Run illegal and evaluated each legal Run on tactical value, but still preferred Pass; no action was applied because Planner correction did not converge | 598,400 units; ¥0.837711 |

Total for these three fresh A/B runs: **1,357,634 units, estimated ¥1.833704**.

The post-fix run proves the misleading legality interpretation was removed. It
does **not** prove action-level strategy parity because the Planner still chose
Pass, this time claiming insufficient current-round objective value. That
claim is itself questionable: Swarmling was 4.983 inches from marker 4 and its
Run allowance was 5 inches, while control geometry has an additional radius.
Do not silently accept or reroll this as a stronger strategy result.

There was also an experiment-routing defect in this post-fix fork: the runner
was started without `--assault-choice-skill=v1`. The A/B therefore used the old
general Skill snapshot, not the new symmetric Run/Hold/Charge/Ranged Attack
teach patch in `packages/strategy-skills/assault-choice-teach-patch-v1.mjs`.
That patch explicitly requires the same six evidence dimensions for every
legal Assault option and requires Run to be evaluated for the concrete later
window it creates. The active old retrieval emphasized that round-1 marker VP
is zero and that Pass can preserve tempo, while no post-Run placement/control
query was issued. The model then reused `canGeometricallyContestNow=false`
(pre-action state) as if it described the post-Run board and incorrectly wrote
that a 5-inch Swarmling Run could not reach a marker whose current base-edge
gap was 4.983 inches. Thus “insufficient current-round value” is evidence of
asymmetric inputs and unsupported inference, not an accepted Skill judgment.

## Resolved High blocker

The old post-fix fork stopped after five paid Planner calls with:

`LIVE_DECISION_PLANNER_DID_NOT_CONVERGE`

All three semantic corrections concerned
`PLANNER_SELECTION_THREAT_CLAIM_CONTRADICTS_PROJECTION`. The model described the
incoming Goliath Scatter Missiles band on a Swarmling→Goliath relationship row,
while the checker interpreted the wording as an outgoing Swarmling attack. The
typed receipt stores both directions; the public prose made the direction
ambiguous. This is separate from the removed movement field.

This is now repaired. Model-facing rows use explicit incoming/outgoing objects
with attacker/defender IDs, and the checker does not apply an explicitly
outgoing denial to incoming facts. A true incoming denial still fails. The
corrected fresh fork `20260923062640613` converged after two corrections,
selected Raptor Run, applied at r29 and replayed successfully.

The runner/server now persist the Assault-choice mode, reject late opt-in on an
old frozen room, expose the derivation receipt and actual seat hashes, and fail
before paid use if they disagree. Zero-call preflight `20260923062001151`
proved both seats use derived general hash `7382146e…`. The paid fork used the
same snapshot. Current prompt policy is v26 and includes typed post-Run
objective reach bounds; current-state `canGeometricallyContestNow` cannot be
used as a post-action conclusion.

## Kimi Code workstreams

These are external Kimi Code sessions, not Codex subagents.

### Threat visualization UI — user-accepted, integration pending

- Worktree: `.worktrees/ticket-25-slice-262-threat-visualization-ui`
- Commit: `2af0ea0`.
- Browser acceptance: 25/25. The user explicitly accepted this UI version.
- Do not redo its visual design before reviewing the existing report and
  screenshots. It still requires a deliberate mainline integration step.

### Semantic map terrain — rejected; R8 redesign planned

- Worktree:
  `.worktrees/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset`
- Current topology-anchor output is explicitly rejected by the user. Do not
  continue polishing those blobs.
- Read the R8 design linked in “Pre-switch correction” and start with the
  three-map art-aligned proof of concept. Geometry recognition/correction comes
  before assigning Rules attributes.

### Roster + initial plan — implementation closure complete, review pending

- Exec session: `17326`
- Kimi session: `session_38ee8789-6473-431c-82ab-d1e20b1d4d01`
- Worktree: `.worktrees/ticket-27-slice-271-roster-planning-workspace`
- Commits:
  - `32ade79` — disconnected-state classification and shared candidate input;
  - `3928d29` — zero-call retained-session closure gate and report.
- Evidence:
  `build/ticket-27-slice-271-roster-workspace-closure-v1/roster-workspace-acceptance-report.json`.
- It closed the retained 19/20 run without another paid generation. Slice 272
  comparison remains open. Review evidence before integration.

## Verification rules to preserve

1. Do not create subagents.
2. Do not add a test unless reproducing a concrete bug first.
3. Do not rerun the same test/build without a relevant code change; after a
   change, run the relevant command at most once.
4. Never rerun a passed verification.
5. Only Critical/High findings block integration. Track Important/Medium.
6. Stop a review/audit loop after three non-convergent rounds and report it.
7. Keep Flash for both game seats. Strategy quality is more important than
   speed, but measure performance separately.
8. Do not expose hidden chain-of-thought. Preserve public plan, purpose,
   alternatives, predictions, evidence references and result calibration.

## Immediate execution order

1. Read the Ticket 24 R8 design and preserve the rejected topology-anchor output
   only as historical, non-training evidence. Start its three-map art-aligned
   proof before producing the remaining maps or assigning final Rules truth.
2. Review Kimi Ticket 27 / Slice 272 when it finishes; require a genuinely fresh
   legal near-budget roster and complete initial plan before acceptance.
3. Resolve the typed `provider_upstream_failed` record in the existing Slice-248
   room. Do not recreate the room and do not silently retry around the High.
4. Continue that same long-lived match, preserving before/after UI evidence and
   the derived Assault-choice Skill snapshot.
5. Integrate the already accepted threat UI only through its reviewed commit;
   do not mix its worktree with unrelated main-tree changes.
6. Complete Slice 248 before starting Slice 249.

## Paste-ready continuation command

> Continue Project D from `starcraft-tmg-level3/docs/handoff-gpt-6-astra-ticket-23-slice-248-2026-09-23.md`. Apply the “Pre-switch correction” before older sections. Keep both in-game agents on DeepSeek Flash, preserve every dirty worktree, create no subagents, and rerun no passed gate. Ticket 24 terrain is rejected and R8 is 0/6; start from its linked art-aligned segmentation design. Ticket 23 remains 33/36 at revision 29 with an unresolved typed Provider High. First report the active Ticket/Slice, concrete deliverable, remaining slices, and which High you are addressing.

## Harness-loop evidence fields

- `harnessLoopUsed`: yes
- `targetGames`: `starcraft-tmg`
- `promptPackRoutes`: `selfplay_agent_prompt` for both seats
- `harnessToolsCalled`: LegalSpace, spatial relationship queries, base-edge
  distance, strategy-skill retrieval, Planner submit, semantic validation
- `uiTraceEvidence`: A/B run screenshots and failure screenshot under the three
  run directories above
- `agentDecisionEvidence`: historical Run, pre-fix Pass, stable Ventral Sacs,
  old-Skill non-convergent Pass proposal, derived-Skill Raptor Run at r29
- `memoryTraceEvidence`: fork continuity seeds for both seats; no promotion
- `trainingTraceCandidates`: none; all A/B forks remain `trainingTruth=false`
- `rollbackOrDemotionRules`: retain the parent Skill manifest; v26 and the
  derived Skill remain non-training candidates until complete-game review
- `userVisibleChecks`: K3 UI redesign still active; roster closure evidence
  exists; map semantic acceptance remains open
