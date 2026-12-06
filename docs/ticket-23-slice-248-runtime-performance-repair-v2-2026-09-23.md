# Ticket 23 / Slice 248 — runtime performance repair v2

Date: 2026-09-23

## Scope

This batch repairs measured latency without reducing Planner evidence, formation
objectives, model output capacity, or Rules validation:

1. preserve frozen Product runtime 1.0.1 rooms while new rooms use 1.0.2;
2. reject terrain-invalid formations before exact Rules instantiation;
3. recompute terrain support only for the unit whose hypothetical geometry
   changed;
4. retain meaningful free-formation diversity metrics;
5. run independent bounded read-only Planner queries concurrently and avoid
   copying the same full receipts into the Action prompt;
6. expose Assault Hold only in Product runtime 1.0.2.

## Root causes

- The cheap formation filter inferred placement from terrain labels. The final
  Rules kernel instead treats every terrain item as blocking unless it carries
  an explicit `blocksPlacement: false`. The mismatch sent dozens of candidates
  into expensive exact instantiation only to fail with overlap.
- Every hypothetical formation re-derived surface placement for every model on
  the board. Only the moving/deploying unit had changed geometry.
- Formation diversity was diagnosed using only the minimum pairwise gap. Every
  coherent formation can contain one adjacent pair, so this statistic cannot
  distinguish compact, staggered, or dispersed envelopes.
- Planner receipts were retained in full by the Host and then copied again into
  the Action prompt even though the accepted Planner output already carried
  their conclusions.
- Adding Assault Hold changed the frozen executor manifest from 1.0.1 to 1.0.2.
  A historical room must instantiate the version recorded in MatchBinding; it
  must not be silently rebound to the latest executor.

## Result

The captured revision-28 18-model Swarmling formation search now returns four
Rules-instantiated options in **16.452 seconds**, down from approximately
**181 seconds** in the affected live run (about 11x faster). It performs four
exact instantiations with zero failed instantiations. No strategy objective or
token budget is reduced.

The four layouts retain real spatial diversity:

- mean pairwise base separation: 1.936, 2.185, 2.079, 2.164 inches;
- envelope area: 38,080,512; 43,087,010; 52,735,260; 51,885,375 square
  milli-inches;
- all four remain exactly Rules-legal and preserve typed unknown terrain/LOS
  evidence.

The Action-stage prompt projection keeps full receipts in Host memory for
validation but substitutes Planner-stage receipt references. The focused
fixture measured 438,636 bytes of full receipts versus 230,727 bytes in the
Action projection, a reduction of 207,909 bytes. The Planner still receives
the full public evidence. Independent read-only queries retained input order
while completing concurrently.

Runtime compatibility is explicit:

- existing MatchBinding 1.0.1 rooms recreate the 339-atom frozen executor;
- new rooms default to 1.0.2 and receive Assault Hold;
- unsupported versions fail closed;
- an old room is never upgraded in place.

## Focused verification

- `node --check` for the Product runtime and Ticket 20/23 fixture: passed.
- `verify-ticket-23-slice-248-runtime-performance-contract-v1.mjs`: passed;
  four Hold candidates, Hold apply, receipt reference projection, concurrent
  query ordering, zero Provider calls and zero Room mutations.
- `diagnose-ticket-23-slice-248-swarmling-formation-v1.mjs` against captured
  revision 28: passed in 16.452 seconds; four options, four instantiations,
  diversity true, zero Provider calls and zero Room mutations.

The first post-change historical restore correctly failed before compatibility
was added, proving the MatchBinding guard was active. A later diagnostic exposed
the minimum-gap diversity metric defect; it was replaced with mean separation
plus envelope diversity before the final single affected verification passed.

## Remaining performance work

- Keep the formal match in one long-lived room/server process; do not rebuild
  both seats per action.
- Counterfactual A/B experiments should use a read-only shadow decision snapshot
  rather than a new authoritative room and replay. This shadow path must be
  marked non-authoritative/non-training and may not merge actions into the live
  Room. It is not implemented in this batch.
- The next live model action must confirm that Action-prompt receipt compaction
  did not degrade strategy. Until then this is an engineering performance pass,
  not a strategy-quality acceptance result.

## Post-batch A/B addendum

Three fresh comparisons consumed 1,357,634 units / estimated CNY 1.833704.
The non-Run control preserved Ventral Sacs and improved exact placement
comparison. The r28 Run comparison exposed one model-input regression: the
internal `actionWindow.movementCurrentRoundAvailable` telemetry was copied into
the Planner prompt and interpreted as authority over an Assault-phase Run. The
model-visible projection now omits `actionWindow`; the Rules graph keeps it and
LegalSpace remains the sole current-action authority. Prompt policy is v25.

The post-fix Planner no longer called Run illegal, but still proposed Pass on
tactical-value grounds and then failed after three corrections because an
incoming Goliath threat was worded on an own-to-enemy relationship row and the
semantic checker interpreted its direction incorrectly. The action was not
applied. This fork also omitted the opt-in `--assault-choice-skill=v1` route,
so it did not load the new symmetric Assault teach patch; its “no current-round
value” conclusion reused pre-action objective geometry and is not an accepted
Skill comparison. Strategy non-regression therefore remains unaccepted. See
`docs/handoff-gpt-6-astra-ticket-23-slice-248-2026-09-23.md`.

Provider calls: 0. Paid tokens/units: 0. Estimated cost: CNY 0.
