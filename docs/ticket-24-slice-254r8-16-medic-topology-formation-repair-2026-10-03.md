# T24 / S254-R8-16：三模型路径与队形定点修复

本轮只处理第三次完整前缀暴露的工程问题。不重启八小时循环，不刷新官方数据，不改变碰撞、Move、连续性或 Special Terrain 规则。完整验收链仍为 **0/3**；T24 开放，历史 53/75 与当前 V3.1 Fighting Spirit 5/75 不相加；T23 33/36、T27 5/6。

## 1. 三次向东移动并不证明求解器走错

诊断使用第三轮实际首模型位置、同 binding `d0e3368d…`/overlay `bf1150a4…`、32mm 完整圆底盘、0.25in 网格和扫掠清障，禁止地面路线穿越高地。Dijkstra 得到到西北坡地面口的采样路线：

| 轨迹位置（in） | 有界网格路径（in） |
| --- | ---: |
| (16, 32.630) | 40.872 |
| (17, 32) | 39.629 |
| (19, 29) | 35.663 |
| (19, 25.375) | 31.910 |

四个位置均有绕行通路，直线均被挡，路径长度逐次减小。它是所采样图内的最短路，不是连续空间全局最优或 Rules 授权。不能只凭 x 增加宣称算法退化，也不能继续用固定四回合上限期待到达：旧验收驱动器没有按实际拓扑安排路线/预算。正式连续部署→过坡仍未完成。

## 2. 队形搜索的精确计算先做包围盒排除

原 `availablePackedFootprint` 对不可能相交的底盘也计算完整几何关系。现在仅对包围盒可能相交者做原精确判定；敌军最小间距独立检查仍执行，候选/策略权重不变。

- 具体故障复现：同冻结局面搜索 **24,696ms**，超过诊断的 15 秒工程目标；720 生成候选、157 考察、28 次 Rules 实例化、1 个合法选项。
- 修复后一次对应门：**9,425ms**，约降 61.8%；完整求解结果逐字段与旧输出 `deepEqual`，包括布局、动作 hash、失败码和搜索覆盖，不只是合法性相同。
- [修复前报告](../build/ticket-24-medic-ground-approach-baseline-v1/diagnostic-report.json)、[修复后报告](../build/ticket-24-medic-ground-approach-repair-v1/diagnostic-report.json)。新脚本仅为复现这个具体慢查询，不是全量测试。

这不是机器席每动作一分钟或八小时前缀已修好。另有工厂约 17 秒、局部真实 Rules 实例化等开销；Room 各阶段尚须拆分。

## 3. 路径、高度和完整编队一起求解

旧坡道驱动器先求平地编队，再把领队路径换成上坡路线，其余模型仍按平地摆放。共享求解器也不能保留调用方的折线路径。

新增可选 `leadingPath`、`elevationTransitions`、`formationElevation` 接线：调用方提供候选路线，求解器保留原路线及坡口声明，按实际完整底盘支撑求整队终点高度，最终仍由当前 selected-roster Rules 实例化授权。默认无指定路径的行为不改；非法指定路径不静默回退。

具体复现用冻结官方 **3 模型 Medic / Move 4in**，无伤亡，预置在西北坡地面口：

- 修复前：0 个编队、4 个 `SELECTED_SPATIAL_TERRAIN_PATH_BLOCKED`。
- 修复后一次门：2 个完整合法编队，逐一重新实例化并实际 Rules Apply，3/3 模型最终都为 high；没有坡口转换声明时仍是 0 个合法选项。搜索约 **5,205ms**。
- [红报告](../build/ticket-24-medic-path-formation-repro-v1/path-formation-report.json)、[绿报告](../build/ticket-24-medic-path-formation-repair-v1/path-formation-report.json)。这是无签名隔离局面，不是合法部署以来的连续 Room，也没有新增 Web 截图。

已有正式验收驱动器的上坡分支已改用上述整队方案，不再事后拼接路径。完整前缀分支尚未新跑；不能称产品验收完成或模型自动使用了新能力。没有 Prompt/Skill/Agent 策略改动。

## 4. 一个有界三模型签名 Room 动作与分段计时

旧单模型准入验收器新增隔离 `--signed-move --profile-medic` 模式，独立输出目录、不覆盖先前 8/8 报告。工厂重新证明同 binding/overlay/admission 后，使用上一节已保存的实际编队参数，在完整 3 模型、无伤亡的**预置坡口局面**执行一次内存 Room LegalSpace→Preview→Confirm→Apply→Replay；1 条 Ed25519 收据、Replay 匹配、3/3 模型 high。不是 SQLite 重开、合法部署历史、Web 或 Agent 决策。

[分段与签名报告](../build/ticket-24-medic-signed-room-stage-profile-v1/admission-report.json)：总 79,555ms，以下为逐阶段墙钟，不含未分配的少量装配/最终表面检查。

| 阶段 | ms |
| --- | ---: |
| 冻结源加载 | 523 |
| 语义 Room 冷工厂 | 32,932 |
| 组合 Rules runtime | 5,948 |
| Create Room | 1,898 |
| LegalSpace | 1,207 |
| Preview | 10,663 |
| Confirm | 1,230 |
| Claim control | 765 |
| Apply | 11,451 |
| Replay | 12,208 |

LegalSpace 至 Apply 约 25.3 秒，冷装配另约 40.8 秒，Replay 独立约 12.2 秒。这里复用保存的编队参数、没有本次搜索/Provider，**不能声称完整机器动作已达到 60 秒**，也不能据此把旧 8 小时全部归因给冷启动。旧 69 步含 24 pass、11 先手选择、4 组计分/结算、仅 3 次接近移动；仍须定位这些不同阶段的耗时和最终 Replay 尾段。新增计时模式每步保存 `stage-checkpoint.json`，后续不必等待整场才知最后完成的阶段。

## 改动归属和下一交付物

本轮改 `packages/online-agent-session/legal-formation-search-v1.mjs`、旧 Room 验收驱动器的上坡分支及准入脚本的隔离三模型计时模式，增加两个具体故障诊断脚本及这份记录。驱动器其他大量未提交变化来自历史，不归本轮；T23/T27 工作树没有移植本修复。

下一步在已完成单坡道阶段计时基础上，定位旧前缀的生命周期/结算或尾段 Replay 开销，并按拓扑选择可连续达到的目标坡口/预算。不得重跑已绿门或第四次原样八小时循环。之后才做合法部署到完整编队过坡的连续签名 Room/Web 准出，其余地图仍按统一同源流水线处理。

## Harness 证据

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；工具为完整底盘拓扑诊断、`space.solve_formation`、official Move instantiate/Apply、表面派生及隔离 Room 的 LegalSpace/Preview/Confirm/Apply/Replay；`uiTraceEvidence=null`、`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`、`trainingTruth=false`。回退条件：布局/失败码等价性破坏、指定路线被丢弃、同伴底盘无支撑、规则非法却放行或 Replay 不一致。用户可见检查为局部真实 Rules Apply 和预置三模型 Room 收据；Provider 0 / ¥0，仅新隔离试验 Room，无在途房间或旧绑定修改。
