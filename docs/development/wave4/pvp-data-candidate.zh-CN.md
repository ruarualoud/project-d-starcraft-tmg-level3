# Wave4 人人对战统一工程数据

`wave4-u98-c88-r50-pvp-data-engineering-v1` 将分别核过的单位、底座、新卡和 Tal’darim 能力身份绑定到同一份候选清单。119 条来源记录中选入 115 条。Alarak、Archon、Infested Goliath 和 Infested Siege Tank 四条记录所涉及的 39 个来源阻断定义继续隔离。Stukov 军表中的 Goliath 使用已核准的普通 Goliath 来源记录。

| 建军上限 | 玩家一 | 玩家二 |
| --- | --- | --- |
| 500 | Tal’darim，双模型 Slayer 与 Zealot | Terran Armed Forces，Firebat 与 Marine |
| 2000 | Nerazim，Reaver 双变体升级、Zealot 与 Robotics Support Bay | Stukov’s Forces，Infested Marine、进口 Goliath 与合法战术卡组 |

四张军表经同一候选清单解析，再由原生 Builder 返回合法结果与军表哈希。三种 Scarab 与 Tal’darim Pylon 只可生成。Firebat Ø40 mm、Reaver Ø150 mm 有直接底座依据。Scarab Ø50 mm 和此前 Infested Missile Turret Ø80 mm 为工程估算。Slayer 与 Tal’darim Pylon 各按用户确认引用 Ø80 mm 卡莱底座。正式几何读取会拒绝含工程几何的候选。

本次新增原子 0，累计 10／18。实际消费者为发布解析器 `createOfficialReleaseResolverV2`、军表校验 `createOfficialArmyBuilderQueryPortV1` 和底座绑定 `getOfficialReleaseModelBaseGeometryBundleV2`。候选发布类型为 `candidate`，常规战斗解析会拒绝它。主 Builder 继续使用已有发布选择和 102 条记录。房间工厂与 500／2000 分真实 Web 双席是后续验收项。

仓库内运行 `node scripts/compile-wave4-pvp-data-candidate.mjs` 可复核。[公开证据](evidence/pvp-data-candidate.public.json)
