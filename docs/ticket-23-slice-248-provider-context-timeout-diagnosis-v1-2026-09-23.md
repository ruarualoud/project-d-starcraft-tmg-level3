# Ticket 23 / Slice 248 — r38→r39 Provider timeout diagnosis

The authoritative run remains `build/ticket-23-slice-248-standard-2000-aa-live-v1/20260923115744080`, revision 38, round 1 Assault, player2. No r39 ActionIntent was applied. This run is a fixed-roster, abstract-terrain strategy experiment, not training truth.

## Three bounded live attempts

| Attempt | Completed calls before failure | Failed call | Prompt bytes | Wait | Outcome |
| --- | --- | --- | ---: | ---: | --- |
| First | Planner queries 1–2 | Planner 3 | 281,599 | 150 s | `timed_out`, no Apply |
| Second explicit resume | Planner queries 3–4 | Planner 6 | 349,830 | 150 s | `timed_out`, no Apply |
| Third, after duplicate-fact compaction | Planner terminal + Action query | Action 9 | 295,821 | 240 s diagnostic limit | `timed_out`, no Apply |

The third attempt proves the Planner can finish with the compacted continuation. The Host then completed a four-option exact formation search in 4.111 s. The Action model requested one additional `space.inspect_relationships` query; the subsequent Action request timed out. The exact upstream cause is not established: large cumulative context correlates with the stalls, but no Provider response exists for the timed-out requests. Do not describe the formation solver as the 240-second bottleneck.

The r39 Action prompt had about 85 KB of current query receipts (four formation options plus the additional spatial query), 63 KB current spatial observation, 56 KB room projection, 18 KB Planner output, and 18 KB policy. These are the next measured reduction targets. The two earlier Planner timeouts occurred after overlapping spatial queries: 12 relationship rows across three receipts held only six distinct edge IDs. The implemented transport-only compaction retains each distinct node/edge fact in its latest tool result and leaves all durable original receipts and hashes untouched. A read-only check of this real failure case retained all six edge IDs while omitting 30 duplicated facts; eight receipt hashes remained identical, Provider calls and room mutations zero. This reduced the next Planner prompt enough to reach Action, but did **not** close r39.

`performance-timings.ndjson` places authority read/LegalSpace/spatial projection near 1 second; the third attempt's formation search was 4.111 seconds. Earlier r38 without formation still used 97.110 seconds in the bot drive, about 37.9 seconds of reported Provider network settlement and about 59 seconds elsewhere. That non-Provider remainder needs its own post-decision Apply/Replay/Web breakdown after a successful Action; the r39 failure cannot measure it.

## Stop condition and next deliverable

Three live review cycles did not converge. No fourth paid retry of this same r39 request should be made without a code change and a local, read-only prompt contract check. The temporary 240-second supervisor limit was removed; the default 150-second limit remains.

Read-only decomposition after the stop showed that the formation receipt has four options of about 22.7 KB each. About 19.8 KB per option is `relationshipComparison`; its enemy/unit relationship rows and move-then-fire estimates vary with the option's actual position. This is not four duplicate blobs that can safely be dropped. The extra Action spatial query occupies about 27.9 KB of the native-tool continuation; it is not also copied into the `current-query-receipts` node. The observed Action prompt-size issue therefore requires a structured evidence design, not another textual length cutoff.

Next, build a typed two-level Action evidence contract: a tactically complete four-option comparison menu containing each legal option ID, solved position/formation, objective and enemy-fire tradeoffs, exact/advisory/unknown precision, and source hashes; plus a read-only detail query that returns the unchanged full receipt for any requested option. The model must be able to inspect multiple options before selection, and the Host must retain/revalidate all four exact canonical proposals. Prove the menu and detail route preserve every option, its position, exposure/uncertainty, score consequences and Rules binding on the persisted r39 choice before another paid continuation. Never turn an omitted detail into zero risk. If an informed later attempt still times out, report the external Provider blocker; do not silently retry or switch model.

Current branch ledger: 17 Flash calls, 2,255,848 total reported-or-conservatively-reserved units, estimated ¥3.162059. A timed-out call has unknown actual usage and is conservatively charged in this ledger. No ¥100 notification threshold was crossed.

## Harness-evolution evidence for this diagnosis

- `harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`; `promptPackRoutes: [selfplay_agent_prompt]`.
- `harnessToolsCalled`: persisted `space.inspect_relationships`, exact formation search, read-only decision/attempt/room-ledger inspection. No new Rules mutation or Provider invocation in the follow-up decomposition.
- `uiTraceEvidence`: the existing 59 screenshots remain attached to the run, but no r39 after-image exists because no action applied.
- `agentDecisionEvidence`: the r39 Planner completed in the third attempt; four exact options were generated; the Action query returned, then the next Action Provider request timed out. The selected option and final public intent are unknown.
- `memoryTraceEvidence`: same-match decision record and original receipt hashes were preserved. A completed Action memory entry cannot be claimed.
- `trainingTraceCandidates: false`; `rollbackOrDemotionRules`: keep the r39 failed suffix out of training/Skill promotion and remove a compression change if it loses any unique option or exact/advisory/unknown risk distinction.
- `userVisibleChecks`: the board remains at revision 38 and 31 applied actions; the failure is reported rather than shown as a completed move.
