# Ticket 24 / Slice 254-R8-6 — Python 主线真实 Room/Agent 读图试点

2026-09-25。从 preview_passed 且 Standard 桌面尺度的完成图中选 **Python**
(sc1_python_1_3_v1,54×36)做主线真实 Room/Rules/Web/Agent 同一绑定试点。

## 选取与修正记录

- Python 在最终量具下 preview_passed(0 硬失败、0 advisory 越界),是最稳
  候选;Metalopolis 转 advisory,不选。
- 试点引出的两处修正(均有真实几何复核):
  1. `compileAccessPoint` 坡道接近线盲外延跨水体(Python SE 坡道)——改
     八向干地搜索(`b580ca5`);
  2. 中央任务点(markers #5,(27,18))落在卵石带与丛林交界处:丛林环按实测
     卵石带挖去任务格小孔(`python.mjs` carveHolesInto,裁片 orig
     (680-900,420-620) 证实该点为岩带非植被)——Python 绑定 hash 变为
     `372a19fb…`,R8-4 聚焦门 PASS 5/5(合并报告)。

## 试点门(verify-ticket-24-slice-254r8-6-python-room-pilot-v1.mjs)

**证据修正(2026-09-25 第二次运行)**:首版报告生成早于后续适配器/拓扑
代码修改(坡道八向干地搜索、portal 门宽校验、marker carve),且文档中
`mapRoomFreezeHash=ae2308aa…` 为首版手写陈旧值——与报告 JSON 实测值
`e8635a57…` 不一致。已在适配器/拓扑最终代码下重跑本门一次(5/5),
报告以本次实测为准:证书哈希随认证器代码变化(67e4207c… →
`f6ce8563…`),binding/comp/freeze 哈希不变。同时修正了门的一个可重跑
性缺陷:D 步的 sqlite 为一次性丢弃库,旧库残留导致复跑时 createRoom
对重复房间 fail-closed;现门启动时先删除自己的丢弃库(仅 build/ 内
pilot 自有文件)。

PASS **5/5**、4 截图、0 浏览器错误(reportHash `5db4a3b5…`,含强化接缝声明):

| 检查 | 结果 |
|---|---|
| A 真实 Standard-2000 Room 工厂(mapConfiguration python) | 启动成功;`battlefieldMapManifest.mapSeedId=sc1_python_1_3_v1`;`mapCompilationHash=eec3bc93…`;`mapRoomFreezeHash=e8635a57…`;`formalTaskRoomEligible=true` |
| B 语义地形认证(official_task_geometry) | 类间分离清洁、坡道接入拓扑通过、可达性矩阵通过;9.3 任务点不压不可通行(直接核验) |
| C Web 同绑定渲染(真实 SemanticMapTerrainLayer) | `window.__bindingHash=372a19fb…` 与认证侧一致;桌面 1500×1050 + 390×844 截图,390px 无横向溢出 |
| D Agent 房间背书空间查询 | 房间持久化(sqlite,一次性开发密钥)后 `STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND` 查询 ok |

证据:`build/ticket-24-slice-254r8-6-python-room-pilot-v1/`(报告 + harness +
browser-evidence 4 图)。

## 主线如何选用(供 T27)

- **地图 seed**:`sc1_python_1_3_v1`。
- Room 侧(现行工厂路径):`mapConfiguration: { seedId: "sc1_python_1_3_v1" }`
  → `mapCompilationHash=eec3bc932976cde22de5ad80f1f447934053b94452512b7289fb48e324999843`、
  `mapRoomFreezeHash=e8635a57854a8c3efebed3037a8534222c8a24eddf536d280297fd1c8e5db960`。
- 语义绑定侧(Web/Rules-preview):bindingHash `372a19fb521d433cb6d45e5fea23b9fb5c2cf295b947c39e1577448c17c86f3b`,
  认证 certificateHash `f6ce8563b31ace8ea656301df3a2ead60e240969828ee2523d7ce6559a2c5702`(随认证器代码版本变化)。
- **接缝(如实,不得夸大)**:Room 工厂当前冻结的仍是同 seed 的**旧两层
  矩形编译**(comp/freeze 哈希),**不是**语义美术地形。art-true 语义绑定
  只在 B(认证)与 C(Web 渲染)两侧同绑定使用;**真实 Room/Rules/Agent
  运行时此刻并未按语义美术地形结算**——D 的 Agent 查询走的是旧两层几何
  的 Room 状态。让 Room freeze 改吃语义几何是 Codex 集成决策;在完成该
  接线前,任何"语义地形已被真实 Room/Rules/Agent 同绑定使用"的说法都不
  成立。本试点不改主线共同文件,全部在独立工作树可 cherry-pick 的提交内。

## 未解决项

- Room freeze 切换到语义几何:主线共同文件改动,Codex 决策,本片不碰。
- 规则核(rule-atoms)按 cell 计任务点支撑:中心 marker 在 cell 缝上会误报
  双支撑(DEPLOYMENT_GEOMETRY_MISSION_MARKER_SUPPORT_AMBIGUOUS)——主线
  共同文件,Codex 决策;9.3 语义(不压不可通行)已由本片直接核验通过。
- 六张 isolated_hard_fail 图:四份存活提案待用户裁决(destination/
  fighting-spirit/cloud-kingdom/ohana v2,均已最终量具复验硬失败清零);
  whirlwind 提案失去对象(art-true 已清零,建议驳回);LT 调整提案不覆盖
  当前 size3plus 硬失败,判真实几何、不出局部提案(裁决选项见验收登记);
  frost 需象限级重做,不出局部提案。
