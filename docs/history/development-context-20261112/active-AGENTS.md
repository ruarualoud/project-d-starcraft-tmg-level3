# StarCraft TMG Level-3 workspace

## Scope

- Put all new StarCraft TMG Level-3 product code, contracts, docs, scripts, and evidence under this directory.
- Treat the repository-root StarCraft scripts, `starcraft-tmg-local`, imported Expo artifacts, and external repositories as read-only adapter inputs until an explicit integration task authorizes edits.
- Do not make another runtime implementation authoritative. The only mutation sequence is `createEnvelope -> legalSpace -> preview -> apply -> replay`.

## Before editing

- Read `CURRENT_WORK.md`; follow its active phase and linked roadmap.
- Diagnose the environment only when a current failure requires it; preserve already-passed checks and follow the focused validation scope below.
- Read the relevant local package contract. Read the historical parent
  `PROJECT_MEMORY.md` or `TASKS.md` only when `CURRENT_WORK.md` points to a
  specific entry that the task needs.
- Preserve unrelated dirty-worktree changes.

## Work isolation

### Active roster/Plan/Teach mainline (user decision 2026-10-19)

- Execute the seven P0–P6 deliverables in
  `docs/ticket-27-slice-272-decision-workflow-subprojects-v1-2026-10-19.md`.
  This is a long-running replacement workflow, not continuation of the old inquiry.
- Use historical inputs/replies as read-only fixtures and comparison evidence.
  Keep old production/A–F/games held until the new release gates pass.
- Before each change, name the P item and failing acceptance criterion it serves.
  Finish its implementation and usability proof, report it, then advance.
- Completion requires real roster/Plan production, six capability proofs, the
  Chinese step-by-step report, and starting the agreed battle experiments in that
  order. Shape tests, mock transitions and reports alone do not complete a P item.
- Only failures of this new workflow justify corrective work. Keep unrelated
  historical defects in the backlog instead of resuming their old repair loops.

### Engineering before live model calls (user decision 2026-10-29)

- For a new stage or a material change to role inputs, data flow, tool authority,
  scheduling, review or recovery, follow
  `docs/ticket-27-slice-272-engineering-first-role-dataflow-v1-2026-10-29.md`.
- First document the producer/consumer Interface and next responsible role.
  Then use saved/injected replies at the same product Interface to step through
  the affected path, including parent fan-in, draft/retention and cold recovery.
- Live requests wait for that engineering gate. A helper-level GREEN does not
  prove the parent path, model semantics or strategy. Keep these claims separate.
- Test only changed paths and concrete defects; preserve prior passed evidence,
  original replies, unknown fees and counters. Do not create a parallel debug runtime.

- One GitHub Issue owns one branch, one worktree, one agent and one focused
  verification command. The slice manifest records all four.
- Codex owns integration. Kimi Code works only in its assigned worktree and
  returns a commit plus verification receipt; it never edits the integration
  worktree directly.

### Agreement implementation and acceptance (user decision 2026-11-04)

For agent/tool changes or completion claims, apply
`docs/ticket-27-slice-272-implementation-standard-2026-11-04.md`.
Use its acceptance card before editing. Map first-call/edit/repair/recovery consumers,
keep model semantic choices separate from Host transport/state fields, and report
implementation, same-product proof, and real output as separate states.
For scheduler changes, validate the outer product entry reaching its successor;
calling an internal completion helper does not prove automatic progress.
Reuse passed evidence and report the exact uncovered boundary before further calls.

## Product invariants

- Rules and Referee results fail closed. Character/worldbook text, translations, memories, Providers, and Skills never override rule truth.
- Tutor, Commentator, and Companion are read-only. Opponent may submit only an enabled LegalSpace candidate and still requires the configured confirmation policy.
- New traces and exports remain `trainingTruth: false` until player-view, leakage, lineage, replay, and promotion gates pass independently.
- DSH is an offline Skill-generation Adapter only. It is never an online game or character runtime.

## Verification and bookkeeping

- Do not run tests, lint, typecheck, installs, migrations, or network commands without the approval required by the repository-root instructions.
- Run only the focused verification named by the active slice. A passed command
  is not repeated without a relevant code change.
- Write generated evidence below this directory.
- After code changes, update the repository-root `TASKS.md`; update `PROJECT_MEMORY.md` only for durable knowledge. Do not commit unless asked.
- The project owner authorized slice-level local Git management on 2026-09-14. After a Slice's scoped gate and closure bookkeeping finish, commit that Slice immediately; stage only files attributable to that Slice and preserve unrelated worktree changes.
- If older mixed work prevents truthful Slice attribution, use an explicitly labelled historical integration commit instead of pretending it is an atomic Slice commit.
- Local Slice commits do not authorize pushing, opening a PR, rewriting history, or modifying remote state.
