<div align="center">

# VISTA

### Active Exploration for Self-Improvement in Embodied Agents

[![Project Page](https://img.shields.io/badge/Project-Page-6950b7.svg)](https://agenticei.github.io/VISTA-page/)
[![Paper](https://img.shields.io/badge/Paper-PDF-b31b1b.svg)](https://arxiv.org/abs/2610.35051)
[![Video](https://img.shields.io/badge/Video-Demo-e87d42.svg)](https://agenticei.github.io/VISTA-page/#demo)
[![License](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

<!-- Add the arXiv badge and identifier when the preprint is available. -->

**Zhang Zhang<sup>1,*</sup>, Shengjun Zhang<sup>1,*†</sup>, Simin Huang<sup>1</sup>, Min Chen<sup>1</sup>, Chong Xia<sup>1</sup>, Xin Fei<sup>2</sup>, Yueqi Duan<sup>1,‡</sup>**<br>
<sup>1</sup> Tsinghua University · <sup>2</sup> National University of Singapore<br>
\* Equal contribution · † Project leader · ‡ Corresponding author


</div>

![VISTA: active exploration turns execution experience into improved robot Harnesses](docs/assets/teaser.png)

## Overview

**Can a robot improve its skills by running experiments and revising its own code?** VISTA gives a Coding Agent control over this development process. The Meta-agent inspects execution records, actively explores the simulator to test its ideas, and develops the robot's executable **Harness**, while the underlying model parameters remain fixed.

The Harness contains skills, instructions, persistent memory, and decision logic that organize learned policies, perception, motion planning, and feedback control. Each submitted version is frozen and evaluated through autonomous execution. Code, evidence, and version relationships are preserved in a **Harness DAG**, so later development can build on effective changes and revisit earlier attempts.

The paper studies **LIBERO-Pro, RoboCasa, and RoboTwin**. This code release provides the **LIBERO-Pro T/S** implementation: the development runtime, simulator adapter, initial Harness, experiment configurations, and offline tests. RoboCasa and RoboTwin integration will follow.

## Method

![VISTA development and autonomous evaluation pipeline](docs/assets/pipeline.png)

VISTA develops a Harness through four steps:

1. **Inspect:** retrieve an existing version and its execution records, then identify a behavior to improve.
2. **Explore and develop:** actively observe and interact with live scenes, test hypotheses, implement skills or decision logic, and run autonomous tests of intermediate versions.
3. **Evaluate:** freeze the submitted candidate and evaluate it without Meta-agent intervention.
4. **Select and retain:** compare the candidate with the incumbent and preserve its code, evidence, and lineage for subsequent development.

The executing Agent uses the Harness to perform tasks; the Meta-agent develops the Harness between evaluations.

## Repository structure

```text
VISTA/
├── meta_harness/                  # Meta development, exploration, evaluation, and selection
├── rpent/                         # Executing Agent, Harness runtime, tools, and traces
├── robots/libero/                 # LIBERO simulator adapter and public capabilities
├── harnesses/libero_pro_h0_min/    # Initial LIBERO-Pro Harness
├── configs/                       # Small example, T/S protocols, and local environment template
├── docs/                          # Installation, protocols, model settings, and figures
├── tools/                         # Configuration and launch utilities
└── tests/                         # Shared runtime and LIBERO tests
```

The package and command names `rpent` and `rpent-evolve` are retained for compatibility with the underlying implementation.

## Installation and experiments

Start with the [LIBERO-Pro guide](docs/libero.md), which covers Linux/Python setup, simulator assets, policy and perception checkpoints, service environments, and a small **Goal-t09** experiment.

| Resource | Description |
| --- | --- |
| [Installation and first experiment](docs/libero.md) | Dependencies, model services, launch commands, and run artifacts |
| [LIBERO-Pro protocols](docs/protocols.md) | Spatial, Object, Goal, and LIBERO-10 under T/S perturbations |
| [Recorded model settings](docs/experiment-models.json) | Model identifiers and experiment configuration details |
| [Initial Harness](harnesses/libero_pro_h0_min/README.md) | H₀ package, observation, and policy execution skills |

The full protocols use eight scenes and two repetitions per task, giving 160 evaluation episodes per suite. The small example uses one task, one scene, and one development round.

## Model services and local configuration

After installing the dependencies and preparing checkpoints, configure local paths and credentials from the repository root:

```bash
cp configs/env.example.sh configs/env.local.sh
# Edit configs/env.local.sh for your machine and model services.
source configs/env.sh
```

The [environment template](configs/env.example.sh) covers interpreter paths, the language-model endpoint, Pi0.5, and SAM3 resources. `configs/env.local.sh` is excluded from version control. Use `tools/configure_run.py` to select models available through your provider, as shown in the [launch guide](docs/libero.md#start-one-small-experiment).

This release includes H₀ and the development code. The paper's task-specific evolved Harnesses and experiment records are separate research artifacts; they are not bundled with this source release.

## Validation

Check a configured experiment before launching services:

```bash
python tools/check_config.py configs/local/libero.json
```

Run the offline tests after installing the dependencies listed in the guide:

```bash
PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 \
  python -B -m pytest -q -p no:cacheprovider tests
```

The initial release passed 142 tests, 22 subtests, and all six shipped configuration checks. These checks use controlled model and environment responses; see the [verification details](docs/libero.md#verification) for their scope.

## Citation

If you use VISTA in your research, please cite:

```
bibtex@misc{zhang2026vista,
  title         = {VISTA: Active Exploration for Self-Improvement in Embodied Agents},
  author        = {Zhang, Zhang and Zhang, Shengjun and Huang, Simin and Chen, Min and Xia, Chong and Fei, Xin and Duan, Yueqi},
  year          = {2026},
  eprint        = {2610.35051},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2610.35051}
}
```

## Acknowledgments

VISTA builds on [RPent](https://github.com/RLinf/RPent) and uses LIBERO-Pro, Pi0.5/OpenPI, and SAM3 in the released LIBERO implementation. We thank the authors and maintainers for making their code, benchmarks, and models available.

## License

The code is released under the [Apache License 2.0](LICENSE), retaining the original RPent copyright notices. Third-party simulators, datasets, assets, and model weights retain their respective licenses.
