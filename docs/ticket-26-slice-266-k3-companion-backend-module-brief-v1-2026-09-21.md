# Ticket 26 / Slice 266 — K3 companion backend module brief v1

Date: 2026-09-21. Owner: K3. Integration owner: Codex.

## Outcome

Build the Tavern-equivalent companion backend as a completely additive,
self-contained module. Do not modify any file that existed at task start.
Codex must later be able to integrate the whole module by changing exactly one
existing composition/entry file and importing one public entry point.

## Hard path boundary

Create files only under:

- `packages/companion-backend-module-v1/`
- `docs/ticket-26-slice-266-*`

No other path may change. In particular, do not edit current Character Agent,
Room, memory-store, Provider, Rules, Authority, Web/App or content files. Do not
modify package manifests, lockfiles, scripts outside the new module, generated
build output or existing tests. Do not push.

The single future integration seam must be:

`packages/companion-backend-module-v1/index.mjs`

No consumer may need to import a second file from this module.

## Required module capabilities

Implement real, typed, versioned contracts and pure runtime behavior for:

1. companion package registration and exact version/provenance binding;
2. user persona and companion identity/era selection;
3. scoped world-book entries with always, keyword and regex triggers, priority,
   token budget and source receipts;
4. layered memory: immutable canon, session transcript, rolling summary,
   episodic facts, relationship state and user-approved durable memory;
5. long-session resume, import/export and checkpoint/branch restoration;
6. multiple companions in one conversation with explicit speaker order,
   mentions, permissions and no duplicate turn ownership;
7. relationship state updates that require typed observed events and never
   infer opponent-private information;
8. summary and context assembly with deterministic budget policy, provenance,
   omission disclosure and unknown-never-zero semantics;
9. swipe/regenerate/edit branches without overwriting the accepted history;
10. player-seat, observer and review permissions; a human-seat companion may
    read only player-visible Room state and same-seat public plan/memory;
11. Provider request/response ports, but no Provider implementation, network
    call, credential handling or paid inference;
12. presentation-state output for idle/speaking/listening/alert_combat/
    damaged_concerned/reflective, consuming externally supplied, receipt-bound
    assets and failing closed when an asset is missing;
13. public rationale, source/tool receipts and uncertainty only; never request,
    store or expose hidden chain-of-thought;
14. an integration descriptor listing every dependency the future one-file
    composition change must inject, with startup failure for missing required
    dependencies;
15. deterministic replay/audit records suitable for later WikiSkill/EvoTest
    candidates, but never automatic Skill or memory promotion.

Do not implement fake persistence. Define a strict injected persistence port
and provide only an in-memory conformance adapter inside the new module for
focused verification. Persistent adapters remain a later Codex integration.

## Development slices

- CB-1: public contracts, errors and the single `index.mjs` export surface.
- CB-2: world-book/context/memory/relationship engine.
- CB-3: multi-speaker session, branch/checkpoint/resume and permission runtime.
- CB-4: Provider/persistence ports, deterministic audit/replay and presentation
  state output.
- CB-5: focused verifier inside the new module and closure document.

Create one scoped commit per completed CB slice. Never edit an existing file to
make a check pass. Run only this focused command, at most once after the final
relevant code change:

`node packages/companion-backend-module-v1/verify-v1.mjs`

If it fails, repair only the implicated new-module path and rerun at most two
more times. Only Critical/High findings block closure. Report exact changed
paths, commits, checks, limitations and the one-file future integration recipe.
No screenshots are required because this is a headless backend module. Model
and Provider cost for product execution must remain zero.
