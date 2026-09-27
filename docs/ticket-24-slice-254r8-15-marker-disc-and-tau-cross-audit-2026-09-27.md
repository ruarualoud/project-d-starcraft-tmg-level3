# Ticket 24 / Slice 254-R8-15 — official marker disc audit

Status: the physical acceptance rule is repaired; the 20-map corpus is **not**
accepted. No official source refresh was performed.

The existing mission-marker placement check used only the centre coordinate.
The frozen official marker profile already carries a 32 mm diameter, and the
combat/control geometry uses that same size. A centre on dry land may still
place part of the marker onto impassable terrain. Placement now checks exact
disc-versus-rectangle intersection against every impassable terrain cell;
geometric tangency remains legal. The centre continues to select the support
height tier. The map diagnostic lists cells intersecting the physical disc,
not merely cells containing its centre.

The single focused post-change audit was Tau Cross against all five frozen
Standard deployment cards. It returned 0/5 certified and 5/5 rejected:

| Deployment | First colliding marker |
| --- | ---: |
| Gauntlet | 3 |
| Proving Grounds | 2 |
| Acropolis | 5 |
| Breach | 3 |
| Typhoon | 1 |

Report: `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/tau-cross-candidate-retest.json`, hash
`1b47e747c0d9adcd435aacdf929e1d649f8a5198e1d58b46c2bc6d52da2fde7f`.
An exit code of 1 is the expected truthful rejection, not a tool crash.
The older 47/75 whole-corpus count (and 51/75 inferred Match Point count)
used centre-point placement and can no longer be a release certificate.

The Tau Cross art pixel at the earlier Breach marker (36,6 in) is dry ground.
Its old `river_south_arm` mask came from a low-saturation texture predicate:
the exact centre grid cell is not water, but adjacent dry-texture cells and
the simplified polygon reach the marker disc. A simple local hole would
conceal the broader segmentation defect. The next map step is to author an
art-aligned water/land contour that retains the recognizable X-river and
walkable bridges, then rerun this map's five frozen deployment checks once.
After that, apply the same disc check to all 15 official-scale maps and assess
their reachability, fairness, mission lifecycle and visual/rules agreement.
The five Grand-preview maps still lack matching frozen official task cards.

## Unregistered v4 contour candidate

An offline v4 candidate replaced the noisy v3 texture-band water predicate
with six reviewed high-saturation components from the **same** frozen art.
The candidate is quarantined under
`build/ticket-24-slice-254r8-15-tau-cross-candidate-v1/` and is passed to the
five-card gate only with `--candidate-binding`; automatic latest-binding
discovery cannot select it. The production registry still points to v3. The
new contour removes the dry-ground spur at
the earlier Breach (36,6) marker, but the five-card focused gate still returns
0/5. Four cards now fail because the north river component overlaps the
centre-pool component in the quarter-inch Rules cells; Proving Grounds first
fails marker 5 at its distinct official coordinate (27,24), which is visibly
in the original north river. Its bridge is a real map-adaptation requirement,
not a polygon label change. Candidate report hash:
`8555ee1b14f84f5f6c23efb36d07d6e14ff36b9c6304d703ec1687c9ae27a7ec`.

An image-generation edit attempted to add the bridge only near art pixel
(768,341). It preserved the broad composition but changed 1,556,189 of
1,559,943 pixels **outside** the requested edit rectangle (99.76%). The
generated image was rejected and not copied into the project. A mission-
specific visible bridge layer tied to its passable Rules geometry, or a
genuinely local pixel edit with explicit review, remains required. No map
acceptance count is promoted from this candidate.

## Strict full-corpus finding and isolated bridge geometry

The once-only full registered-binding audit under the corrected physical
marker-disc rule returned **46/75 certified, 29/75 rejected** across the 15
official-scale maps. Of the rejected deployments, 23 intersect an impassable
cell and 6 fail exact entry/target reachability. The five Grand-preview maps
still have no same-scale frozen official mission/deployment cards, so they
are not certified by this denominator. Report hash:
`9659d8ed94010d9dc221198b1e5d91042f6c522d55389751d5fd21ca182193c2`.
This supersedes the old 47/75 centre-only figure. The detailed per-map errors
are in `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/report.json`.

The quarantined Tau Cross v4 geometry now reserves a dry horizontal bridge
at normalized x435..565/y635..700, corresponding to the distinct Proving
Grounds marker at (27,24) inches. Its **five frozen Standard deployment
checks pass 5/5** (report hash
`596e0e979a38c70502a72220c12dbd59cf094ab2458cfd75af559d09d911a6c8`).
This is a Rules candidate only: the original image still visibly shows water
at that coordinate, so registering v4 would create an art/rules mismatch.
The candidate remains under `build/`, not auto-discovered in `content/`.

One independently verified UI mismatch was repaired: the Tau Cross battle
media map source had displayed v2 despite registered v3 semantic art. The
source now points at v3, and a focused source/art SHA check passed. This is
presentation-only and does not promote v4 or change Rules.

The same mismatch existed in the semantic Room factories: both Standard and
Skirmish selected the seed gallery's preview path for the room manifest even
when Rules certified a newer art-bound semantic geometry. For Tau Cross the
gallery path is v2 while the registered semantic binding names v3. Both
factories now set the manifest art path from the successfully certified
semantic binding; the non-semantic/default route keeps its gallery art.
One focused real Standard Room boot with the quarantined Tau v4 binding
returned `SEMANTIC_ROOM_ART_MATCH_OK`, with the manifest pointing to its
declared v3 art and the expected semantic room-freeze hash. Skirmish factory
syntax passed. This fixes the version-selection seam but does not supply the
still-missing visible bridge in the Tau v4 candidate or certify other maps.

## Second local-art edit rejected

A second image-generation edit targeted only the missing bridge rectangle
`x=650..885, y=285..395` in the existing 1536×1024 Tau v3 art. The resulting
bridge looked plausible, but a raw-pixel comparison found 1,568,471 changed
pixels overall and **1,542,655 changed pixels outside** that rectangle:
99.718% of the supposedly untouched area changed. The generated candidate
remains outside the project and is not referenced by the map registry or Room.
This repeats the same whole-image drift as the first edit, so unconstrained
image generation is not an acceptable release method for this localized
art/rules correction. The next candidate should be a versioned bridge visual
layer clipped to reviewed bridge geometry, with its own provenance/hash and
an on-board screenshot; v4 Rules geometry must remain quarantined until the
visible layer and frozen Room agree.

## 2026-09-28 bridge-layer candidate and fairness stop

The missing north bridge now has a separately versioned transparent overlay
`tau-cross-north-bridge-overlay-v1.png` (SHA-256
`3611f740398f59a08f5076392241b9636d9470aaff20bef6f70478920555ec48`).
The v3 base image remains byte-unchanged. The v4 candidate binds **both** the
base-image SHA and the overlay SHA, with a reviewed normalized rectangle
`x435..565, y635..700`. The Room map manifest retains that overlay, and the
shared web/app battlefield projection draws it only when the frozen Room
declares it. Other maps and existing Tau v3 rooms do not draw it. The bridge
was generated with the built-in image tool as a transparent standalone asset;
the final prompt asked for a horizontal top-down, Brood War-style timber
bridge without water, units, text, or other background.

Final built-in image prompt (asset generation, not a whole-map edit):

> Use case: stylized-concept. Asset type: transparent overlay sprite for an existing top-down 1536x1024 StarCraft Brood War-inspired tabletop battle map. Use the recently viewed Tau Cross map only as STYLE REFERENCE, not as an edit target. Generate ONE isolated wooden bridge deck viewed exactly from overhead, running horizontally left-to-right across a narrow vertical dark-blue river. Bridge proportions 3.1:1 wide to tall, sturdy passable flat span, weathered pale-gray timber planks with dark wood gaps and small stone/wood end supports, sharply legible pixel-art / late-1990s real-time-strategy terrain texture, subdued blue-gray night lighting matching the referenced map. No river, no terrain, no units, no labels, no map, no extra bridges. Fully transparent alpha everywhere outside the bridge silhouette. Center the bridge and fill most of the canvas. This will be placed as a small overlay; edges should be crisp, believable, and non-photorealistic.

Focused candidate evidence: all five frozen Standard deployment geometries
passed (`tau-cross-candidate-retest.json`, report hash
`d108f65fdccf59e69c92b72a7bbdb45133456b52acc99dad41ec5a7521745fca`);
a real Standard Room boot projected the same bridge and returned
`TAU_CROSS_OVERLAY_ROOM_OK`, binding hash
`4896f403700a4812f4d64f05f1d457d78f9c7adc636c7b8d187f447388f1ead0`.
The 1536×1024 composite preview is
`build/ticket-24-slice-254r8-15-tau-cross-candidate-v1/tau-cross-north-bridge-composite-preview-v1.png`.
The UI TypeScript files passed a syntax transpilation check; full Expo
typecheck did not execute because this worktree lacks its own installed
dependencies and Corepack rejected pnpm under the root npm packageManager.

**Do not promote v4 yet.** The regenerated base-aware topology fairness
signature found a new hard asymmetry:
`topology-zone-centre:ground_size3plus`. The north-side deployment can reach
the centre with a Size-3+ transit profile but the south-side deployment
cannot; for Size-2 both sides can reach but the path lengths differ 28 vs
46 inches. The 20-map preview status generator therefore marked candidate
Tau `isolated_hard_fail`. This is separate from the official five-card
marker/reachability pass. The temporary v4 content copy was moved back to
quarantined `build/`; the registered Tau binding and hash remain v3. The
generated acceptance status also picked up the pre-existing Match Point
change; it was preserved. Formal strict total remains **46/75**, not 51/75.
Next: identify the south-side Size-3+ bottleneck against the image and Rules
contours, make an art-visible symmetric route correction, then rerun only Tau
fairness, official five-card geometry, real Room projection, and visual QA.
No Provider calls or Room mutations occurred in this work.

Harness-loop record for this round:

- `harnessLoopUsed: true`; `targetGames: [starcraft-tmg]`.
- `promptPackRoutes: []` — no agent decision or prompt changed.
- `harnessToolsCalled: [semantic Room factory, frozen deployment audit,
  map-manifest projection, web/app overlay renderer, topology fairness]`.
- `uiTraceEvidence`: the composite screenshot path above; actual interactive
  Web/App tap trace remains pending, so the screenshot is not called E2E UI.
- `agentDecisionEvidence: []`, `memoryTraceEvidence: []`,
  `trainingTraceCandidates: []` — candidate not training truth.
- `rollbackOrDemotionRules`: the Size-3+ side asymmetry demoted v4 to
  quarantine, leaving registered v3 and old rooms untouched.
- `userVisibleChecks`: bridge appears at the declared coordinate in the
  composite; Room projection exposes the bridge only for the v4 candidate;
  full visual/interaction acceptance remains open.

## 2026-09-28 correction: exact diagonal clearance and registered v4

The preceding **Size-3+ hard-fail and quarantine conclusion is superseded**.
The fairness graph traversed only cardinal neighbours. At Tau Cross's
southeast crossing, two passable graph nodes have a diagonal straight-line
segment whose minimum blocker clearance is 3.182 inches, so the official
3-inch transit profile can use it. The adjacent apparent shortcut has only
2.907 inches of clearance and must remain blocked. Cardinal-only traversal
mistook the first path for disconnected space. This was an evaluator defect,
not evidence that the v4 Rules bridge or art was impassable.

The topology evaluator now admits diagonal edges only when an exact
segment-to-blocker-rectangle clearance test passes; it also checks cardinal
edges, so the graph cannot cut through a corner. The concrete Tau regression
first reproduced the false hard failure and then passed with the valid
3.182-inch edge open and the 2.907-inch edge closed. The registered Tau Cross
v4 binding is `4896f403700a4812f4d64f05f1d457d78f9c7adc636c7b8d187f447388f1ead0`.
The one directly affected 20-map topology-status regeneration returned
**0 hard-fail maps**: 5 preview-passed and 15 preview-passed-with-advisories,
report hash `5289f93c15cab3ea36761abbe36d621ee0785599ed1323d30013d95a0c9e09d3`.
Tau retains three advisory flags (entry-capacity ratio, path-cost ratio,
traversal-turn delta). The Size-3+ routes are both connected but unequal;
this is a real quality/fairness caveat, not a release-blocking false
disconnection. It is retained for gameplay and map-quality review.

After registering the same previously tested v4 bytes, the **one directly
affected full frozen geometry audit** returned **51/75 certified, 24/75
rejected** across the 15 official-scale maps, report hash
`34b28fad1ff7e4cb4ede91259942cc23ea1c1d9327b669405435cb58235624a2`.
Tau Cross is 5/5. The 24 rejections are 18 physical mission-marker disc
collisions and 6 reachability failures, distributed over Lost Temple 2,
Andromeda 2, Antiga Shipyard 3, Cloud Kingdom 5, Daybreak 2, Heartbreak
Ridge 2, Ohana 4, and Xel'Naga Caverns 4. The five Grand-preview maps still
have no same-scale frozen official task cards; the report's 75 denominator
does not certify them. Exit code 1 remains the truthful whole-corpus result
because 24 deployments are rejected. `build/.../report.json` is a generated
local evidence file, not a separately published release certificate.

The earlier focused five-card Tau geometry and real Standard Room projection
remain byte-identical evidence for v4; neither was re-run without a change to
its subject. The composite preview demonstrates bridge alignment, not an
interactive Web/App acceptance or a full mission lifecycle. DeepSeek Provider
calls and its four separate reporting cost windows did not change in this
map correction; built-in image generation supplies no billable usage figure.
The next map deliverables are the eight explicitly failing maps' art-aligned
physical marker/reachability repairs, then Room and user-visible acceptance.

Harness-loop correction: `harnessLoopUsed: true`; the tool-contract change is
the topology evaluator's exact diagonal-edge clearance, not a new Agent
prompt. `harnessToolsCalled` adds the concrete diagonal regression and the
frozen 75-deployment audit; `agentDecisionEvidence`, `memoryTraceEvidence`,
and `trainingTraceCandidates` remain empty. `rollbackOrDemotionRules` now
retain v4 unless its bound art, geometry, or Room evidence actually fails;
the old cardinal-graph false hard result is not a valid demotion trigger.
