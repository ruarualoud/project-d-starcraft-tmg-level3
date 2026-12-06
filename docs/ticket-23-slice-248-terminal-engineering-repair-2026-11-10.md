# 终局工程纠错：验收卡

## 续修结果（2026-11-10，后续记录优先）

用户已明确继续修复并要求达拉姆按回合重试。原三轮失败证据保留；本次不是重新赌路径采样。

- **预备队停点解释闭合**：`reserve-blocked-point/result.json` 从原 known 回合末状态证明：指示物(27,18)要求的队长落点，与中心(27,16)、直径3.15寸的 Omega Worm 重叠，四支候选的实际底盘均不能落在该点。使用同一 Native 底盘关系函数；明确放弃后正常 cleanup/下一回合。没有伪造成功部署，亦不宣称完成可部署场景的额外证明。脚本 `debug-slice248-reserve-blocked-point-20261110.mjs`。
- **Daybreak r385 已闭合**：新增 `endpoint_complete_cover_v1`，只证明接敌落点，不限制 Raptor 穿越。保留其它模型底盘和不可站立的实际 impassable 矩形，忽略所有普通/高地路径限制；逐个完整覆盖六个敌模型的接敌域与11寸移动域交集。移除硬地形、增至18寸、放宽组合表面均不误报失败。见 `endpoint-cover/result.json`。
- **真实产品单步通过**：隔离 Room 的 LegalSpace 只有原生证明的冲锋失败；既有 Host 单选绑定→Preview→Confirm→Apply→持久冷读→签名回放全部通过。底盘不动、原骰不重投、原房不写、0模型。见 `endpoint-product/result.json`。证明共享入口同时用于声明前可达性与掷骰后结算，不让两端各算结论。脚本 `debug-slice248-charge-endpoint-product-20261110.mjs`。
- **无损边界**：已有充分证明先返回，新证明仅最后回退；未改求解器v11、军表、地图、骰子和移动规则。原子模块中更早的未提交变更不是本次新增。有限搜索未知仍不能当失败证明。

达拉姆重试目录 `build/ticket-23-slice-248-standard-2000-aa-live-v1/retry-20261110-daelaam-rounds`。保留原军表/Plan/地图及未受影响的r1任务初始化、r2先手回执；从r3重新决策，新runtime绑定，不重写原r448。第一检查点为R2初始化（包括R1末窗口）；完成后核对能力前后主动作、Shade、控制/分数、预测窗口和意图未达回交，再续下一回合。当前启动进度看 `build/systematic-repair-20261110/daelaam-round-retry/launch.json`，不能把已启动当已跑完一回合。

本轮生产新增仅两处共享冲锋证明模块；新增debug仅针对这个已复现bug。其余六项通过门全部复用。T23 33/36不变，余248/249/250；无安装/删除/新代理/K3/提交。

### 达拉姆重试启动缺陷与修复

首次新房启动在模型调用前停止：`ROSTER_DECISION_RUN_SCOPE_CHANGED`。原因是脚本已读取原房验收快照，却在 `prepareDecisionWorkflowPlanForRoom` 再打开旧 Teach 工作流；新规则运行范围与旧调度状态不同。这不是模型回答或军表失效。

修复：产品模块抽出 Host 专用 `prepareAcceptedDecisionWorkflowPlanForRoom`。正常新 Plan 启动仍从当前 `readAccepted` 准入；只有已核对原房metadata的归档分支使用原验收快照，执行相同房间地图核对、Plan/receipt验证、军表审计和TurnPlan绑定，不再重新打开作者/Teach。脚本分支入口使用该共享方法。`expectedRevision`省略时正常入口仍使用已验收修订，未改变原API语义。

实际零模型启动门 `daelaam-round-retry/fork-preflight.json` 通过：正式脚本→读取真实验收快照→新Room绑定→重放未污染r1/r2→保存双方记忆。`same-configuration-boundary.json` 逐值比较Plan快照、配表、地图/任务及1804地形一致，新旧matchBinding不同。原首次失败目录保留。

实际重试目录现为 `retry-20261110-daelaam-rounds-v2`；首轮driver PID23519、30秒monitor PID23520，仅为启动时身份，最新以 `daelaam-round-retry/launch.json`、`run-status.json`及原生房间为准。正式DS第一轮在同一产品房间执行，`--checkpoint-after-round-initialized=2`，未重新Teach。旧费用完整保留，新调用在该目录Provider账本累计。遇High或额度耗尽停止并记录；不用模糊策略评价自动强制改动作。

T23/S248，33/36不变。用户2026-11-10要求先工程单步、再重跑达拉姆，同时检查其他终局。原房/模型原件/费用/Wiki资料保留。

| 子项 | 根因与期望 | 影响面/生产者→消费者 | 最小证明 |
|---|---|---|---|
| E1预测窗口 | 回合/阶段预测被首个动作提前结案；应在窗口内寻找匹配，未到期不报miss | Native公开日志→TurnPlan observe→持久校准→Planner记忆；首次/冷恢复共用 | 原Goliath预测与日志红例；跨阶段等待、真实命中、窗口过期、冷读不重复；旧错误记录保留并失效 |
| E2回合末选择 | Shade/预备队指示物机会产生后，产品直接cleanup；应让所属席位执行或明确放弃 | asset lifecycle→unit lifecycle菜单→产品Room→Agent/Web→cleanup | 原Daelaam第一回合末单步，执行/放弃、双方机会、清理拒绝、持久恢复；不得另造规则执行器 |
| E3无效目标回交 | 有合法队形不代表实现目的；工具证据需进入Planner重选或有据保留 | 形成意图→formation/marker facts→Planner→Action→结果记录 | r217四个候选均不占点；r362距离近但资格false。不能把战略次优变成规则非法，不按数值打分强制进攻 |
| E4终局横查 | 找同类事实、时序、激活/组合断链，确定最早影响点 | 已完成原动作/工具/菜单→问题分类→修复及恢复清单 |逐局数量、真实例子、明确不能证明的范围；仅新发现具体bug补门 |
| E5激活/射击时序 | before_action 窗口只派发能力，漏正常主行动；射击序列又未隔离普通能力 | 产品枚举/instantiate/apply→原生空间/射击/近战→Room；不另算规则 | 原Marine状态：Stimpack→Move→after_action→finish；原Rocket批次后只允许继续/结束射击，禁止插入主动能力 |
| E6 Daybreak r385 | 可站立高地被排除在地面路径候选的障碍之外；Raptor跨地形/失败证明范围仍未打通 | 候选生成→Native地形/底盘→冲锋强制后继 | 原骰5、最大11寸、6模型不变；只能接收合法路径或原生证明，搜索失败不能冒充冲锋失败 |

先复现再改源；相关门每次改动只跑一次，已过不重跑。具体夹具错误单列；不以报告代替修复。模型请求与原房重启待其依赖门全部通过。战略取舍允许模型决定，不新增无限审核。

## 本轮实现与工程证据

证据根目录为 `build/systematic-repair-20261110/terminal-engineering/`。全部零模型调用、零原房写入；没有清理、安装、子代理、K3或提交。

| 修复 | 实际通过的门 | 证据（目录内 result.json） |
|---|---|---|
| 预测按声明窗口校准 | 对手先移动不提前判miss；同回合实际射击命中；冷恢复不重复；旧错误记录保留、从当前记忆失效；阶段/有限窗口边界 | prediction-green、prediction-legacy-edges |
| 回合末选择 | 原Shade机会进入所属席位；实际队形查询→Room Preview/Confirm/Apply；剩余机会明确放弃后才清理；冷恢复与签名回放一致 | round-end-green-remainder、round-end-product-v2 |
| 队形未实现意图的事实回交 | 原r217真实选项均不能争点；外层decide把原生资格事实交回Planner；模型仍可保留合法动作；同回执不反复审核 | formation-green、formation-retain |
| 队形意图变更缓存 | 改目标坐标后旧同动作域回执不能被复用，新意图实际到达一次新查询 | formation-intent-green |
| 行动前能力不再吞主行动 | 原Marine的7寸Move重新出现；同激活不能换另一单位；实际Room执行Stimpack→Move→finish，冷恢复及回放一致 | before-ability-green、activation-product |
| 射击序列隔离 | 原known r117 Rocket Launcher后仍有C-14；产品只提供射击序列后继，原r118普通主动能力提交被拒 | ranged-sequence |

冻结总规则 §10.2 要求主动能力在声明行动前或完整结算后触发，禁止行动中插入。修复没有禁止合法反应窗口，也没有强制使用技能或进攻。能力前后的主行动仍由原Native规则决定。

生产改动范围：`official-current-product-match-runtime-v1.mjs`（版本1.2.0，新增回合末选择及激活/射击派发）；`turn-plan-runtime-v1.mjs`、`match-decision-continuity-v1.mjs` 与新增 `opponent-prediction-window-v1.mjs`；`live-flash-decision-port-v1.mjs` 与新增 `formation-goal-review-v1.mjs`。这些文件中的其他历史未提交改动不属于本轮。新增debug脚本仅复现已发现缺口，没有全量测试。

## 四局横查结果

| 对局 | 原状态/比分 | 清理前未派发的回合末窗口/机会 | 按正确窗口重算后分类变化的历史记录 | 先用能力后未做主行动的待核对记录 | 射击中插入普通主动能力 |
|---|---|---:|---:|---:|---:|
| Daelaam | R5 r448，6:2，终局 | 4/12（Shade） | 137 | 9 | 0 |
| Known enemy | R5 r454，10:12，终局 | 2/2（预备队指示物） | 191 | 2 | 1 |
| R1 DS | R5 r465，8:11，已终局，导出另计 | 3/3（预备队指示物） | 229 | 7 | 0 |
| Daybreak | R5 r385，3:6，冲锋结算停点 | 2/2（预备队指示物） | 117 | 4 | 0 |

共1752条实际动作；来源为各原房Native日志、动作记录和席位记忆。见 `audit-v2/audit.json`、`combo-audit/audit.json`。统计不是1752步全量规则重新执行，也不宣称所有原子无错误。第一次审计脚本误以intentHash关联，已改为原生intentId；旧missing条目是审计夹具错误，不是产品丢记录。

674条分类变化源于同一预测时序缺陷，不是674个独立bug。19个未派发机会不等于19次必定合法/有利的位移；预备单位资格仍须Native检查。22条无主行动记录也不是22次强制应行动：部分能力或合法放弃可能本就如此，不能用它们强制模型进攻。已证实的产品菜单缺口有原Marine红例和Room绿例。原本9次Leg Enhancements、3次Force Field等已执行事实保留，不把未证明战术收益误写为未接线。

## Daybreak 尚未通过，三轮已停止

原状态：Raptor 6模型，原冲锋骰5、上限11000 milli-inch，目标Marine 3。原生拒绝的是 `native_pad_south_middle:gate-1:surface-8` 路径穿越，不是网络失败。

三次证据：`daybreak-charge-red`（复现）→`daybreak-charge-green`（加入高地侧面绕行候选仍失败）→`daybreak-charge-raptor`（候选考虑Raptor可穿Size≤4不可通行地形，仍失败）。每轮4个实例化候选均被Native拒绝；没有有效路径，也没有完整失败证明。

本轮两项未通过的求解器尝试已精确撤回，仅保留诊断脚本和原始失败证据；生产求解器仍为原v11，未动其历史修复。不得将这项标成完成或在原房反复调用模型。下一步需要针对Raptor跨高地分段、底盘可支持表面与地形/模型共同阻挡建立明确的候选或原生证明；先离线解释现有4条拒绝的几何，再做已明确修复后的单次余项验证。不得改骰、减模型、移除地形或强制Pass。

## 重跑边界

预备队指示物补验仍有一个未覆盖边界：`reserve-window-v2/result.json` 已证明原known第一回合末所属player2能读到4个 `reserve_indicator_deploy` 域和放弃选项，清理被禁止；但首个单位的有限队形查询返回0候选，未执行部署。该结果不证明其他三个单位也无位置，更不证明连续合法域为空。实际reserve部署→清理尚未通过，不能用已通过Shade替代这项结论。第一次reserve夹具错误使用cleanup快照初始化runtime，已改初始种子；第二次为真实未找到候选，不归为格式错误。

本轮未重启任何对局。Daelaam应在修复版本通过后，以同军表、原Plan、冻结地图和对手配置新建隔离重跑，保留旧r448/Wiki/费用，不能拿旧终局直接当新修复效果。三局从第一回合已有预测/能力/回合末污染，不能只回退终局一步作干净策略对照。

新版match runtime有显式版本/绑定；不能强行在旧签名房间中静默替换。当前完成的是6个修复点的对应工程证据；Daybreak阻塞仍在，原真实生产不续跑。T23依然33/36，余S248对局/产品收口、S249复盘进化、S250最终报告。

下一步具体交付：①预备队4个域的分别可摆放诊断，能放则完成原生部署/后继，不能放则明确保留有限搜索的边界并完成合法放弃；②Daybreak原r385的完整路径或原生失败证明与产品后继（已三轮停止，未经明确修复不再补跑）；③同配置修复版重跑清单和真实启动回执。旧三场终局保留作工程回归/Wiki来源，未剥离工程影响前不能据此宣称策略训练收益。

夹具问题单列保留：预测审计关联字段、Round-end重建旧preStateHash/初始种子、formation回调签名、Room有限动作actionKey、reserve初始化种子。这些属于测试脚本实现错误，不计入产品修复数；已通过的检查未再次执行。
