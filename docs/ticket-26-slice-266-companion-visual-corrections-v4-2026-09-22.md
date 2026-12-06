# Ticket 26 / Slice 266 — Companion visual corrections v4

Date: 2026-09-22. This isolated visual task only adds proposed assets and this audit. It does not change business code, portrait manifests, TASKS, CURRENT_WORK, Git history, or runtime bindings. Goliath is explicitly out of scope and remains on the SC1-style dynamic portrait default.

## Six-companion verdict

| Companion | Current finding | This task |
| --- | --- | --- |
| Kerrigan | Existing approved dynamic-contract frames remain accepted. | Unchanged. |
| Zagara | Existing v3 fails user acceptance: the face/crest read as a generic or foolish insect rather than the official SC2 commander/model. | Replaced only as a **proposed v4 candidate set**; not wired. |
| Raynor | Existing v1 keeps the same face, hair, beard and armor across all six states. No state introduces a wound, blood, or a new permanent scar. | Retained unchanged. |
| Nova | Existing v1 already passed the prior identity/equipment audit. | Unchanged. |
| Artanis | Existing v3 helmet silhouette diverges from the official SC2 head: crown apertures, center structure and cheek framing are not faithful enough. | Replaced only as a **proposed v4 candidate set**; not wired. |
| Zeratul | Existing v3 already passed the prior identity/equipment audit. | Unchanged. |

The v4 sets are static semantic-state keyframes. They are distinct enough to serve as state anchors and later animation targets, but they are not falsely described as finished continuous animation. Each state would still need its own aligned 3–5-frame micro-motion sequence and playback inspection.

## Official reference basis

- Zagara identity and commander context: Blizzard's [Co-op Missions: Additional Commanders Revealed](https://news.blizzard.com/en-gb/article/19905105/co-op-missions-additional-commanders-revealed), including the official CDN commander strip `J43PSKP4TE1R1443057457780.png`.
- Artanis identity and equipment context: Blizzard's [Unlock Artanis in Heroes with Legacy of the Void](https://news.blizzard.com/en-us/article/19913944/unlock-artanis-in-heroes-with-legacy-of-the-void) and official CDN header `76C44LPHDGSB1444094476470.jpg`.
- Existing local high-resolution SC2 Artanis portrait and Zagara story-mode model references were also used for anatomy inspection. Their exact historical download URLs are not asserted where provenance was not already recorded.

Generated images are AI-derived project candidates, not original Blizzard assets and not Blizzard-approved content.

## 96px acceptance inspection

State order is idle / speaking / listening / alert-combat / damaged-concerned / reflective.

- [Zagara v4 96px contact sheet](../assets/characters/zagara-adjutant/contact-sheet-96-v4.png)
- [Artanis v4 96px contact sheet](../assets/characters/artanis-adjutant/contact-sheet-96-v4.png)
- Existing [Raynor v1 96px contact sheet](../assets/characters/raynor-adjutant/contact-sheet-96-v1.png) and [384px detail sheet](../assets/characters/raynor-adjutant/contact-sheet-detail-v1.png)

Zagara v4 preserves one long central horn, the official swept side crest, narrow intelligent eyes, facial carapace and paired dark tendrils in every state. The face occupies the communications crop rather than being lost in a full-body composition. At 96px the state cues are physical: mandibular/neck extension, head turn, forward combat compression, recoil/tilt, and lowered planning posture.

Artanis v4 preserves one symmetric official helmet topology across every state: bifurcated crown, continuous gold center spine, blue crystals, paired brow/cheek guards, mouthless face, official chin apparatus and nerve cords. At 96px the state cues are head lift, side rotation, forward combat compression, recoil/tilt, and lowered planning posture. No state adds a wound or changes equipment.

Raynor v1 was re-inspected specifically for the reported wound problem. Differences across the six images are wrinkles, beard texture and red/blue scene lighting; there is no unambiguous open wound, blood, or permanent scar that appears in only one state. Therefore regenerating Raynor would create identity drift without fixing a reproduced defect.

## Proposed files and verdicts

All paths are relative to `starcraft-tmg-level3/`. `accepted candidate` means visually admitted for product-owner/K3 review; it does not mean runtime integration.

| Path | SHA-256 | Verdict |
| --- | --- | --- |
| `assets/characters/zagara-adjutant/idle-v4.png` | `d6e588e65255f65d79d873362f640b97c005120ee6da35e95d63c9f2584fd2e8` | Accepted candidate: official-leaning identity baseline and tight communications crop. |
| `assets/characters/zagara-adjutant/speaking-v4.png` | `2041b96408eb87a6136cb893d233494fc47c0c4dba0c74af7c81f41269c415e6` | Accepted candidate: existing mandibular structure parts slightly; no human mouth or added anatomy. |
| `assets/characters/zagara-adjutant/listening-v4.png` | `aac645472e9066624e7dd378e13ed5e9fac45d5ab7f7dfee72e3e42f154c726f` | Accepted candidate: clear side rotation and crest perspective. |
| `assets/characters/zagara-adjutant/alert-combat-v4.png` | `876fc83a8f8bc60cace0eda49edfbd773c6b84e421e3dcc5cc560ad6185f44c2` | Accepted candidate: forward head/crest compression and lifted shoulder carapace. |
| `assets/characters/zagara-adjutant/damaged-concerned-v4.png` | `505f00166139e6a2ab304881ce559bb1ab5777e04fdbd6ee0590159ac0cdf9e8` | Accepted candidate: recoil/tilt without wound, crack, missing plate or gore. |
| `assets/characters/zagara-adjutant/reflective-v4.png` | `917927d6b80e54a501fcdd4a2fc0fd6ad06805e12bb43bc31fc95a8f64fa4f6d` | Accepted candidate: lowered head/gaze and relaxed planning posture. |
| `assets/characters/zagara-adjutant/contact-sheet-96-v4.png` | `aa0a6ad7e2f2cc2f16ab90cbe6c0d43bbe2b5aed2c2d646c484190480584956b` | Audit-only derivative, 576×96. |
| `assets/characters/artanis-adjutant/idle-v4.png` | `b6996f468ae1f35f4048bd8162c50c12847bc05696e78faffe73ce68ce2be38a` | Accepted candidate: official helmet topology restored. |
| `assets/characters/artanis-adjutant/speaking-v4.png` | `769e61f070826cd68ac36131aa0e956324e573c8c24772d9655dd64aa5ac2570` | Accepted candidate: head/neck command motion with no fabricated mouth. |
| `assets/characters/artanis-adjutant/listening-v4.png` | `a8df7234583d6e6d697c0de124f896b6051770da60666509c4bc522014f77b05` | Accepted candidate: clear side rotation with consistent helmet perspective. |
| `assets/characters/artanis-adjutant/alert-combat-v4.png` | `83fefbde5932dc76a7df7620bf9001aae3e7073b54a0410447f33d646a7cae87` | Accepted candidate: lowered/forward combat posture with unchanged armor. |
| `assets/characters/artanis-adjutant/damaged-concerned-v4.png` | `1a5aa6e34d3309496e640fc29a0dec2e2795fae7591cc51326d8e10cffcf9a6e` | Accepted candidate: recoil/tilt without wound or broken equipment. |
| `assets/characters/artanis-adjutant/reflective-v4.png` | `54d62ede55aa9d3d076fd70ad17875326bc67f6ec5efc38538335e2b3ef510ab` | Accepted candidate: lowered gaze and relaxed shoulders. |
| `assets/characters/artanis-adjutant/contact-sheet-96-v4.png` | `7b071cf143b3e5838e90b4b5db7d8d307910b28b136acc32cfa1a5fa04f24788` | Audit-only derivative, 576×96. |

Prompt sets are preserved at:

- `assets/characters/zagara-adjutant/keyframe-prompts-v4.json`
- `assets/characters/artanis-adjutant/keyframe-prompts-v4.json`

## Rejected and unchanged material

- Reject for future promotion: Zagara `idle-v2` plus five `*-v3.png` frames, because product-owner visual acceptance overrules the earlier audit and the set does not track the official SC2 identity closely enough.
- Reject for future promotion: Artanis `idle-v2` plus five `*-v3.png` frames, because the helmet construction is materially wrong against the official portrait.
- Retain unchanged: all Raynor v1 and Nova v1 frames, all accepted Zeratul v3 frames, and existing Kerrigan receipted frames.
- No Goliath images were generated, edited or integrated.

## Execution and limits

The two identity baselines and ten derived state frames were generated with the built-in imagegen tool. The 96px sheets were composed deterministically from those files using the existing local `sharp` dependency. No Provider/DeepSeek call, paid API key, dependency installation, app build, browser run, runtime wiring or Git operation was performed. Imagegen does not expose token or monetary telemetry here, so no cost estimate is invented.
