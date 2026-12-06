# Ticket 23 / Slice 248 — Assault-choice Skill live validation v1

Date: 2026-09-23

## Outcome

The earlier post-projection A/B did not validate the new Assault-choice Skill:
its fork omitted `--assault-choice-skill=v1` and therefore froze the old
general/faction/matchup Skill snapshot. That run remains useful only as evidence
for the removed `actionWindow` prompt leak.

The corrected lane now persists the requested Skill mode per match, refuses a
late opt-in on an old frozen room, exposes the derivation receipt and routed
Skill hashes, and fails before a paid decision if those hashes do not agree.

## Zero-call preflight

Evidence directory:

`build/ticket-23-slice-248-standard-2000-aa-live-v1/20260923062001151`

- Forked the authoritative source run `20260923032119399` through revision 28.
- Provider calls: 0; paid cost: 0.
- Assault-choice derived manifest:
  `d552745a379d1cd3f8053419cf35ecee17581d75ff363a9633bb08b4820c58a1`.
- Derived general Skill:
  `7382146e81b8d675f99ac5c214bdce33986a00079a423773e2a01fce885541dd`.
- Both seats route that exact general hash. Their faction and directed-matchup
  Skills also carry `+assault-choice-teach-v1` derived versions.
- The durable result is `fork-preflight-result.json` in that directory.

## Prompt/evidence repairs before the paid call

1. Model-facing relationship rows now expose explicit `outgoing` and
   `incoming` projections with attacker and defender IDs. Raw `fromTo`/`toFrom`
   orientation is not sent to the model.
2. The semantic checker distinguishes an explicit own-to-enemy outgoing claim
   from an incoming threat claim. A saved false-positive shape reproduced red;
   after the repair, the outgoing statement is accepted while a false incoming
   denial remains blocked.
3. Objective relationships are labelled current-state-only. For every Run
   candidate, the action index now supplies an optimistic post-Run distance
   bound, the official three-inch control band and an explicit requirement for
   Host-solved path, complete formation, elevation, LOS and mission eligibility.
   `canGeometricallyContestNow` may no longer be used as a post-Run conclusion.

The captured 4.983-inch Swarmling-to-marker / 5-inch Run case now projects
`couldReachMarkerFootprintIgnoringPathAndFinalFormation=true` and
`couldReachThreeInchControlBandIgnoringPathAndFinalFormation=true`.

## Live result

Evidence directory:

`build/ticket-23-slice-248-standard-2000-aa-live-v1/20260923062640613`

- New fork and new Provider stores; source board/history retained through r28.
- Actual player2 Provider snapshot uses general Skill hash `7382146e…`, faction
  hash `c168dde5…`, and directed matchup hash `d84c2d6c…`.
- The frozen general Skill contains the revised activation-tempo procedure and
  all four equal-evidence profiles: Run, Hold, Charge and Ranged Attack.
- The Planner selected the 18-model Raptor Run rather than Pass.
- The Action stage selected an exact Host-solved formation, Preview/Apply
  advanced the room to r29, and Replay matched current state.
- The public calculation correctly treated 5.893 inches versus a 6-inch Run as
  potentially reachable before solving, then reported the chosen exact
  formation as 3.745 inches from marker 4 rather than falsely claiming control.
- It compared current exposure, next-round move-then-fire pressure, charge
  infeasibility, resource costs, Hold and Pass opportunity cost.
- Two semantic correction rounds were spent repairing legacy directional
  wording retained in same-match continuity; the third round was not needed.
  No Critical/High finding remained and the action applied.

User-visible evidence:

- `screenshots/0026-r029-player2-run-applied.png`
- `screenshots/0027-r029-player2-run-complete-board-applied.png`
- `screenshots/0028-r029-player2-run-agent-control-applied.png`

Usage for this corrected live call: 8 Flash calls, 928,573 units, estimated
¥2.514958. Including the earlier three diagnosis A/B runs, this batch totals
2,286,207 units and estimated ¥4.348662, below the ¥100 notification threshold.

## Remaining findings

- Medium: full fork/server startup took roughly 12 minutes while zero-call
  preflight took roughly 3.5 minutes. This is startup/performance work, not a
  strategy or model-cost blocker.
- Medium: continuity seeded from the historical room still contains legacy
  `toFrom` wording. The new prompt/checker converged in two corrections, but a
  later memory-normalization pass can reduce calls without changing strategy.
- Medium: the selected Raptor endpoint advanced toward marker 4 but did not
  control it. This is a legitimate strategy outcome for review, not proof that
  the move was optimal. Keep the trace non-training until Slice 249 compares
  the result against alternatives and later scoring.

No source refresh was performed. No Skill was promoted. Training truth remains
false.

## Harness-loop evidence

- `harnessLoopUsed`: yes
- `targetGames`: `starcraft-tmg`
- `promptPackRoutes`: `selfplay_agent_prompt` for both seats
- `harnessToolsCalled`: LegalSpace, strategy snapshot, relationship graph,
  formation solve, fire-zone exchange, exact parameter instantiation,
  Preview/Apply/Replay
- `uiTraceEvidence`: r29 action, board and control screenshots above
- `agentDecisionEvidence`: old-Skill Pass failure versus derived-Skill Raptor
  Run with exact formation and accepted replay
- `memoryTraceEvidence`: r28 continuity seeded for reassessment; legacy wording
  corrected; no promotion
- `trainingTraceCandidates`: none
- `rollbackOrDemotionRules`: keep parent manifest frozen; do not promote the
  derived manifest until complete-game and Slice 249 review pass
- `userVisibleChecks`: r29 board and agent-control screenshots inspected
