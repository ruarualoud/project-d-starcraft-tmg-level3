# Ticket 24 / Slice 254-R8: terrain topology and fairness revision (2026-09-24)

This document supersedes the **universal five-base pass condition** in
`ticket-24-slice-254r8-art-aligned-terrain-segmentation-plan-v1-2026-09-23.md`
sections 5.2, 5.3, 6 and 7. Preserve all completed R8-1 work and uncommitted
R8-2 art-contour work. Do not silently widen corridors to pass a self-imposed
test. The old 4/5 and 3/5 values remain diagnostic matrix entries, not map
acceptance verdicts.

## Authority and source

- Use the current official [Core Rules Book](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf), especially 4.6 (Gap Clearance), 7 (Battlefield), and 9.3 (Battlefield Setup). Record download date, PDF digest, page references, and distinguish **rules** from **terrain density guidance**.
- The official book supplies ready-made Standard (D6) and Skirmish (D3)
  layouts; download/extract those layouts into a source inventory, along with
  relevant official [terrain downloads](https://starcraft-tmg.com/de/downloads).
  Do not assume the book layouts are the same as this project's twenty classic
  RTS-inspired art seeds. Preserve source/license status and don't overwrite
  existing art or current official dataset snapshot.
- Official 4.6 allows Size 2 or lower through a gap of at least 1 inch, Size 3+
  through at least 3 inches, and separately requires the ending base to fit.
  Flying transit and landing are distinct. This is intentionally **not**
  universal access for all base types.
- Official 9.3 suggests terrain density appropriate to the table size, material
  in all four quarters, a significant central feature, at least two broad fire
  lanes, and reachable access to standable elevated terrain. Treat these as
  design guidance and flag deviations; do not convert the suggested piece
  counts into invented game legality. Mission markers may not overlap
  impassable terrain; setup must resolve any overlap as the rule directs.

## Topology contract

For each map variant, deployment card, mission card and selected roster:

1. Keep **Layer A** (art-true partition), **Layer B** (rule semantics), and any
   tabletop-adjusted variant separately inspectable. An adjustment is a
   measured, localized edit with before/after overlay and reason. The rules
   geometry that the user sees, the Room applies, and the agent queries must
   have the same variant/version. Showing art-true while silently applying a
   widened invisible rules corridor is a High defect.
2. Build actual free-space per movement profile using base footprint, terrain
   collision, the rule's Size-based gap clearance, and permitted ramp/access
   edges. Compute physical ending-fit separately. Rectangular base rotation,
   flying transit/landing, and rules-defined placement shortcuts need distinct
   profiles. Do not substitute model-centre point connectivity for base-edge
   geometry.
3. Extract a graph whose nodes include both deployment/entry regions, every
   required scoring zone, passage junctions, high-ground surfaces and access
   points. Edges carry path cost, minimum clearance, permitted profiles, cover,
   LoS/fire-lane exposure, and bottleneck width. Record at least two independent
   route alternatives where the geometry genuinely supports them; do not invent
   extra routes or remove tactical chokepoints to satisfy an arbitrary count.
4. Classify a region as wholly useless only after checking *all* current legal
   ways of entering or interacting with it (ground, flying, placement, ramp,
   ranged LoS/cover, relevant mission effects). Remove/retag only truly
   unreachable and noninteractive dead space; keep purposeful restrictive
   terrain and retain the art identity.
5. Deployment-to-objective fairness is evaluated under actual mission scoring
   and both player assignments. Compare the player-perspective signatures:
   legal deployment capacity, shortest and alternate paths, traversal turns,
   minimum cut / chokepoint capacity, route exposure/cover, and feasible
   contest/score timing. Neutral objectives should have comparable access;
   affinity objectives should be compared after swapping seats/affinities.
   Preserve deliberate asymmetry only with an explicit compensating advantage
   and reviewer approval. Do **not** demand exact graph isomorphism or every
   unit type's access to every point.
6. Hard failures: illegal/impossible mandatory deployment; mission marker on
   impassable terrain after the prescribed setup adjustment; a mandatory
   scoring route unavailable to a player when the other has one; user-visible
   and Rules geometry mismatch; a route advertised as legal but invalid for the
   actual selected unit. Size-specific detours and strategically limiting
   bottlenecks are not failures by themselves. Report all five known base
   profiles, including `not reachable`, without silently fixing them.
7. Calibrate advisory fairness ranges against the official layout corpus and
   freeze the metric configuration *before* scoring the twenty classic seeds.
   A corpus baseline is not proof of fairness. Any failed or ambiguous fairness
   comparison must show the player-swap counterexample and human review, not a
   tuned pass threshold. Report both the map-only and roster-specific result.

## Algorithm and deliverables for K3

1. **Source inventory / plan first:** official PDF layouts and terrain guidance,
   original twenty seeds, deployment/mission pairing matrix, source hashes and
   precise page references. Produce a short design record and acceptance matrix
   before changing the compiler or expanding to 20 maps.
2. **Three-map proof:** finish Lost Temple, Blue Storm, and Abyssal Reef R8-2
   art partition and semantics; run base-aware topology and fairness on at least
   two distinct deployment/mission pairs per scale where cards exist. Lost
   Temple's adjusted geometry is a proposal, not accepted until the user sees
   art/rules/diff plus path overlays. Correct or drop edits whose rules edge is
   not discoverable on the displayed map. Current evidence defect to repair:
   `overlay-layer-a-art-partition.png` is rendered from `binding.regions`, the
   same input as Layer B, rather than `map.layerA.partitions`; it is a no-fill
   semantic outline, **not independent proof of Layer A segmentation**. Render
   the real art partitions (with visual-class legend and source mask) for the
   user review before claiming the two layers align.
3. **Official layouts:** extract a batch from the rulebook, map their terrain
   footprints and sizes into the same semantic schema, and show at least one
   end-to-end Room/rules query and rendered board. Keep official layout IDs and
   classic RTS art-map IDs separate.
4. **Twenty classic seeds:** only after the three-map proof, complete the
   remaining seventeen with individual segmentation and human-reviewed
   outlines. No shared blob template. Each map has a desktop/mobile gallery:
   original, Layer A, Layer B, adjusted difference if any, both players' routes
   and objective access, and fire-lane/cover overlays with a clear legend.
5. **Focused validation:** one directly affected gate after each code change,
   no repeat of already-passed gates without relevant changes. Verify pixel ↔
   inch registration; representative legal/illegal movement and LoS; physical
   base ending-fit; deployment and scoring legality; player-swap topology;
   official terrain-guidance diagnostics; and Room/agent query parity on the
   same map variant. A screenshot alone is not a rules acceptance.
6. **Report/commit:** per-map machine-readable evidence, failure list with
   Critical/High blockers and Medium advisories, saved screenshots and URLs,
   source/config version, scoped commits. Preserve unrelated dirty worktree
   changes. Do not assert 20/20 or production integration before these gates
   actually pass. No paid model calls or credential reads are required for
   deterministic segmentation/topology; report any proposed paid use first.

The minimum first checkpoint is the official-source inventory, corrected
acceptance matrix, three-map evidence and route/fairness overlays. Continue to
the official layouts and other seventeen maps after that checkpoint without
waiting for a routine prompt, but stop and surface any genuine High conflict
in the map semantics or official rule interpretation.
