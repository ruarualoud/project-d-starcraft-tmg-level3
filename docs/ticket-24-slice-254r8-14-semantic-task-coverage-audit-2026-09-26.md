# Ticket 24 / Slice 254-R8-14 — semantic map × official task audit

Status: **audit complete; product acceptance blocked**. This is a new, focused
audit of the current art-aligned semantic Rules geometry. It does not reuse the
older generic rectangular-terrain compatibility matrix as proof of these maps.

## Source boundary

- The development source lock was read, not refreshed. Its mission/deployment
  data bundles are `2f028e0e…254d9` and `3eeef52d…17c543`.
- The official [StarCraft TMG downloads page](https://archon-studio.com/downloads/starcraft-tabletop-miniatures-game)
  links Core Rules, FAQ and current P2P card sheets. The checked official
  [Protoss P2P card sheet](https://starcraft-tmg.com/files/downloads/StarCraft-Protoss-P2P-Card-Sheets-A4_EN.pdf)
  contains the Standard and Skirmish mission/deployment cards. The checked
  public card sheet did not yield a Grand Offensive card set. This is **not**
  a claim that no such card exists anywhere; the frozen local bundle has none.
- The official [Core Rules](https://starcraft-tmg.com/files/downloads/StarCraft-TMG_EN.pdf)
  define the game scales and terrain/deployment framework. No downloaded
  document or local bundle was updated by this audit.
- The 20 competitive video-game maps are authored tabletop adaptations, not
  official TMG terrain layouts. Seed provenance and adaptation choices remain
  in `ticket-24-slice-251-competitive-map-seed-study-v1-2026-09-16.md`.

## Executable result

Focused command (one complete run after correcting the worktree-local source
root):

```text
node scripts/verify-ticket-24-slice-254r8-14-semantic-task-coverage-v1.mjs <existing frozen-source root>
```

The full per-map/per-deployment ledger is
`build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/report.json`, report
hash `28e5558f98817311e19a22b615bd7b5fe806ea591395e0e1fe18c3b47eef5330`.
The command intentionally exits nonzero when a deployment fails.

| Scope | Result |
|---|---:|
| Adapted maps in registry | 20 |
| Standard/Skirmish maps with frozen cards | 15 |
| Grand maps without frozen cards | 5 |
| Current semantic map × official deployment geometries examined | 75 |
| Geometry certified | 47 |
| Geometry rejected | 28 |
| Marker overlaps with impassable terrain | 21 |
| Reachability rejected | 7 |
| Mission × deployment catalogue rows | 375 |

The 375 rows are a **coverage denominator**, not 375 executed games: the same
official deployment marker/entry geometry is cross-indexed to each of its five
mission cards. The current Room factories implement Hold Position only; other
missions require scoring/lifecycle implementation and real Room/Rules/Agent
samples before being called playable. The five Grand maps remain topology and
visual previews, not official task rooms.

Current geometry pass counts by map (out of five official deployments):

| Standard | Pass | Skirmish | Pass |
|---|---:|---|---:|
| Lost Temple | 3 | Blue Storm | 5 |
| Andromeda | 3 | Destination | 5 |
| Antiga Shipyard | 2 | Heartbreak Ridge | 3 |
| Circuit Breakers | 5 | Match Point | 1 |
| Cloud Kingdom | 1 | Ohana | 1 |
| Daybreak | 3 | Xel'Naga Caverns | 1 |
| Fighting Spirit | 5 | | |
| Python | 5 | | |
| Tau Cross | 4 | | |

For example, Lost Temple + GAUNTLET certifies, but + PROVING GROUNDS puts
marker 2 in impassable terrain and + TYPHOON puts marker 1 there. This is an
actual Rules refusal on the current binding, not a cosmetic warning. A map
must not be advertised for that deployment until its authored art/Rules
contour, task-marker placement or allowed map/deployment pairing has an
explicit reviewed resolution. Do not move official marker coordinates to
silence the gate.

## Next acceptance work

1. Reconcile each of 28 failures against the current art contour and official
   deployment geometry. If an adaptation is revised, update art and Rules
   binding together and rerun this focused audit once for the changed maps.
2. Add all five official mission lifecycles to the room/gameplay factory; then
   execute real Room/Rules/Agent samples for each supported mission/deployment
   family. The present geometry audit is necessary but insufficient.
3. Keep the 20-map human visual contour/signoff and the nine-map ramp probe
   merger separate; neither is discharged by this audit.
4. Grand formal acceptance needs an authoritative task/deployment contract for
   that scale. Do not stretch Standard cards onto a 72×36-in board silently.

No Provider call, paid units, source refresh, Room mutation or Skill promotion
was performed. `trainingTruth=false` throughout.

Harness loop: target StarCraft TMG; prompt pack routes none; tools were local
source-lock/Rules geometry functions; UI trace unchanged from the retained 60
screenshots; no Agent decisions or memory were generated; rejected rows are
not training candidates. Roll back by leaving unsupported map/deployment
pairs unselectable; only a new same-version Rules and visual receipt can promote
them. User-visible check remains the map/deployment selector and task marker
overlay against the certified binding.
