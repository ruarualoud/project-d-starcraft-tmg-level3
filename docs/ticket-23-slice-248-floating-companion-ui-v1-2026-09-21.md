# Ticket 23 / Slice 248 floating companion UI v1

Date: 2026-09-21
Status: Kimi-owned Web presentation sub-slice implemented; focused acceptance
command intentionally not run here — the integrating Codex runs it exactly once.

## Scope

Presentation-only changes inside two Expo component files:

- `apps/starcraft-tmg-expo/components/character/tactical-adjutant-dock.tsx`
- `apps/starcraft-tmg-expo/components/character/tactical-adjutant-panel.tsx`

No Client Domain, Rules, Authority, Provider, memory, character-data, Prompt or
confirmation-policy contract changed. No Provider call was added. All panel
content continues to come from the existing typed projections
(`view.characterPresentation`, `view.characterOfflineSnapshot`,
`view.roleAgentSession`, `secureProvider`, `connection`); no gameplay state was
invented and no hidden information is inferred.

## What changed

### Floating dock (`tactical-adjutant-dock.tsx`)

- The dock now tracks the panel's expanded state via a new optional
  `onExpandedChange` callback. Collapsed, the dock no longer reserves a
  440px-wide empty bar: it shrink-wraps the compact chip (max 260px) with a
  reduced shadow, so the battle table stays primary.
- Expanded, the dock keeps the existing viewport-bounded geometry
  (`width = min(440, width - 24)`, `maxHeight = height - bottom - 86`) and the
  ScrollView, so the surface can never leave the viewport. The same ScrollView
  instance wraps both states (scroll disabled while collapsed), so expanding or
  collapsing never remounts the panel or loses local draft state.
- `testID="tactical-adjutant-floating-dock"` is preserved.

### Panel (`tactical-adjutant-panel.tsx`)

- Collapsed floating presence is now a compact recognizable chip: ◈ emblem in
  the existing floating cyan frame, "TACTICAL COMMS / 战术通讯" eyebrow, short
  identity label, and a status dot driven only by existing projections
  (gold = human confirmation pending or BYOK secret awaited, green = online,
  grey = offline). The portrait animation player stays stopped while
  collapsed, as before (`active` requires `expanded`).
- Expanded floating body is organized into four progressive-disclosure
  sections instead of one long page:
  1. **FIELD COMMS · portrait & chat** (default open): portrait frame, identity
     copy, session header/status chips, transcript, decision card,
     pending-confirmation card, message composer with Send/Cancel. Common chat
     and decision review stay one-step reachable.
  2. **SESSION CONTROLS** (auto-open while no session is active): mode and
     turn-intent choices, open/reconnect/end-session lifecycle buttons.
  3. **SECURE PROVIDER SETUP · BYOK** (default closed): the entire secure
     Provider card, with the BYOK disclosure text preserved verbatim, so setup
     no longer covers the battle table.
  4. **DIAGNOSTICS · harness trace** (default closed, rendered only when a
     trace projection exists): the safe harness-trace card.
- Section headers are Pressable buttons with
  `accessibilityState={{ expanded }}`, minimum 42px touch targets, and no
  animation — instant toggles keep reduced-motion behavior intact, and the
  existing portrait reduced-motion path is untouched.
- Section open state is per-section override over computed defaults, so a
  session becoming active automatically rebalances defaults (comms open,
  setup closed) without overriding explicit user choices.
- The agent `provider_not_configured` rejection copy now points to the
  "Secure Provider" section instead of "above"; the disclosure itself and all
  operations are unchanged.

### Preserved contracts

- Every existing operation and intent dispatch is unchanged:
  `open_agent_session`, `send_agent_message`, `cancel_agent_turn`,
  `reconnect_agent_session`, `end_agent_session`, `confirm_agent_preview`,
  `load_profiles`, `prepare_attachment`, `attach_secret`,
  `refresh_attachment`, `detach_attachment` — including the BYOK
  clear-before-await / zero-mutable-bytes handling.
- Portrait recovery latch (`markLoaded` / `markFailed`, single `refresh()`
  retry per binding/content hash) is preserved exactly.
- All existing testIDs remain on the same elements:
  `tactical-adjutant-panel`, `online-agent-console`, `secure-provider-console`,
  `secure-provider-status`, `secure-provider-profile-budget`,
  `secure-provider-consent`, `secure-provider-secret-input`,
  `agent-decision-card`, `agent-human-confirmation`, `agent-harness-trace`,
  `static-neutral-adjutant-portrait`.
- The inline variant renders the identical content tree as before (portrait,
  copy, single agent console with the same child order); only extraction into
  local render helpers changed, so the existing component gate's inline
  expectations are unaffected.
- All colors, chips, glyph and portrait treatments reuse the existing
  StarCraft visual tokens already present in these files; no new assets were
  added.

## Accessibility

- Header toggle keeps `accessibilityRole="button"` +
  `accessibilityState.expanded` and gains an expand/collapse
  `accessibilityHint`; the collapsed chip remains a single focusable control.
- Section headers are keyboard-activatable buttons with expanded state.
- Secure-text input, consent checkbox role and alert roles are unchanged.

## Verification

Not run in this worktree per slice instructions. The integrating Codex runs
the focused gate exactly once:

```sh
corepack pnpm@9.12.0 --dir apps/starcraft-tmg-expo exec vitest run \
  lib/level3/__tests__/character-presentation-mount-v2.test.tsx
```

No unrelated gate or full suite was rerun. 0 Provider calls, ¥0.
