# Wave4 三种 Scarab 的 Nimble

三条各自冻结的被动定义都复用 `evade_eligibility`。`createOfficialCharacteristicStatusFamilySourceBundleV2` 核对来源 ID、文本、时点与来源哈希。`projectOfficialCharacteristicStatusFamilyModifiersV1` 只为实际拥有该定义的在场单位提供资格，攻击仍采用该单位的 3+ Evade。

| 定义 | 实际验证的消费者 | 签名动作 |
| --- | --- | --- |
| `unit:scarab/nimble-any-phase@1` | `createOfficialSelectedRosterRangedActionRuntimeV1`，C-14 rifle 远程攻击 | 1 |
| `unit:solarite_scarab/nimble-any-phase@1` | `createOfficialSelectedRosterMeleeActionRuntimeV1`，原生 Fight 及防御骰池 | 3 |
| `unit:phasing_scarab/nimble-any-phase@1` | `createOfficialAutomaticHitsRuntimeV1`，付费 Shadow Strike 和 HITS 防御骰池 | 3 |

三房均使用冻结生成单位档案和工程底座，初始摆位用于检验各攻击链。三位防御者实际进入闪避结算并掷骰。七条签名动作均原地只读恢复，与已保存终态一致。新增原子 0，累计 10／18。Scarab 的 Proximity Detonation 和 Explosive Charge 是后续接线项。[公开回执](evidence/scarab-nimble.public.json)
