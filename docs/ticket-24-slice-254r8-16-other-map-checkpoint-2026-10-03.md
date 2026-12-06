# T24 / S254-R8-16：其余地图现行路线与任务阻塞检查点

## 本轮实际交付

仅改两个现有验收入口，不改生产 Rules、官方数据、Prompt、Skill 或旧 Room：

- `audit-ticket-24-semantic-ramp-clearance-v1.mjs` 增加注册地图排除参数及共享诊断实现指纹，允许跳过已绿 Fighting Spirit；指纹是报告元数据，不增加生产启动拦截。
- `verify-ticket-24-slice-254r8-14-semantic-task-coverage-v1.mjs` 不再硬编码仅 Fighting Spirit/4 坡口。显式接收本工作树的路线报告与独立输出，核对报告完整性、地图绑定、所有坡口候选，再让原工厂/官方 Rules 重算。保留旧 Fighting Spirit 默认输入；未重复其已绿命令。
- 编译成功且零坡口的报告也可进入任务诊断；**生产 admission 的零坡口拒绝尚未修改或完成实际复现**。不能把脚本支持空分母说成生产无坡道准入已修复。

入口具体故障先复现：Ohana 请求报 `the first V3 admission matrix is scoped to Fighting Spirit`。修改后同请求已进入真实五部署审核，不再被试点名称挡住；实际地图审核仍红，不能称红→绿地图准出。

## 当前注册源：只扫描其余 19 图一次

[现行扫描](../build/ticket-24-current-other19-shortest-clearance-20261003-v1/ramp-clearance-report.json)，hash `420fdb3019911b83810c523ccbb6aeb9f0df930758679df70997fc9868af1b6c`，共享诊断实现 `81e3b466fb7506ad8092c4875e3742152760f2b6404fa5a68c338f3410bd35d5`。使用每图**当前注册源**、V3.1 覆盖层、32mm 完整底盘与现行最短局部过坡候选策略；排除 Fighting Spirit。不是旧 Daybreak V7/接触修订候选混合队列。

19 图来源可读，17 图覆盖层编译，2 图在编译层拒绝；120 个进入检查的坡口中 57 有候选。其余互斥首失败分类：地面种子缺失 2、入口格缺失 0、地面→入口受阻 19、高地无完整落点 14、入口→落点断开 28。编译拒绝图的坡口未进入这 120 个分母；无坡口图不算路线失败或路线通过。有限网格无候选不是连续空间不可能证明。

| 地图 | 当前已编译坡口候选 / 检查数 | 当前主要边界 |
| --- | ---: | --- |
| Abyssal Reef | 不适用 / 0 | Grand，同规模冻结任务缺失 |
| Andromeda | 7/10 | 3 口地面→入口受阻 |
| Antiga Shipyard | 5/14 | 6 口入口→落点断开，3 口无高地落点 |
| Blue Storm | 3/4 | 东北西口断开；既有细网格反例不重跑 |
| Circuit Breakers | 8/10 | 西甲板无地面种子，东甲板入口不可达 |
| Cloud Kingdom | 不适用 / 0 | 五部署任务点冲突，详见下文 |
| Daybreak | 6/12 | 当前注册源，非隔离 V7；6 口有结构问题 |
| Destination | 2/7 | 入口/落点/连接失败 |
| Frost | 不适用 / 0 | Grand，同规模冻结任务缺失 |
| Heartbreak Ridge | 0/4 | 4 口入口→落点断开 |
| Lost Temple | 未编译 | `north_plateau_ramp` mouth missing；保留旧候选，不盲调顶点 |
| Match Point | 5/6 | 东中甲板西南口断开 |
| Metalopolis | 1/12 | 多个入口不可达；另有 Grand 来源缺口 |
| Ohana | 9/9 | 新路径已验证 Rules，任务仍 0/5 |
| Python | 4/6 | 北平台断开，南平台无完整落点 |
| Shakuras Plateau | 5/16 | 多层入口/落点问题；另有 Grand 来源缺口 |
| Tau Cross | 2/5 | 2 口无完整落点，1 口断开 |
| Whirlwind | 未编译 | `ramp_pbr_northwest` mouth missing；Grand 来源缺口 |
| Xel'Naga Caverns | 0/5 | 2 口无完整落点，3 口断开 |

这些是修复队列，不是 19 图晋级或正式 Room 结论。旧混合队列的 141 坡口、80/141、68/68 等分母不得与本表相加。

## Ohana：真实新路径可执行，任务不合格

[打印速度地形报告](../build/ticket-24-ohana-current-shortest-printed-rules-20261003-v1/rules-witness-report.json)，hash `2595016645786b63a62e28e4338fb6fc48dc137061a6d196a998e409bda72683`：9/9 官方 Special Terrain kernel→executor Apply；路径长度 2.000–3.475in，冻结 Marine 多模型印刷 Move 4in。它仅验证一个底盘的地形路线，不是完整多模型编队、双向签名 Room 或地图美术准出。当前冻结单位底盘表最小为 32mm；25/28mm 探针不能替代本分母。

[五部署实际报告](../build/ticket-24-ohana-v3-task-admission-20261003-v1/report.json)，hash `dd96c4191b32ff9ade9d3fd90f9b5ae47e908fd91edcac07d45de37668891f42`：0/5。

- CHAR PLAINS：精确 v2 审计判双方无法到达 marker 1 `(6,6)in` / southwest quarter；32mm 所有坡口均被任务图标为 usable，仍不能推出任务可达。需区分真实西南地面/岛屿断路与任务图的保守采样；不要改 marker 坐标或注入假连接。
- FRONTIER / AGRIA VALLEY / ABANDONED CAMP / DIRT SIDE：marker 5 `(18,18)in` 与 `grove_centre` 封闭石苑冲突。该区域源注释是“有墙无门的密林石苑”，不是水域。原图已查看；此前口头“水域”描述已更正。需要图像与语义源同步的桌面适配方案，不能单独把障碍降级成草地拿绿。
- 工厂在这些前置任务门就拒绝，故本报告未生成坡道 admission / 正式 Room freeze；9/9 独立地形执行不能替代它。

## Cloud Kingdom：没有到达零坡道准入层

[任务诊断](../build/ticket-24-cloud-kingdom-v3-zero-ramp-repro-20261003-v1/report.json)，hash `743e8a637917b819f00f84ed331f9b05a579d2ba4355243559c58785b1c45c11`，5/5 均先因 marker 与不可通行地形相交拒绝：GAUNTLET marker4，PROVING GROUNDS marker3，ACROPOLIS marker2，BREACH marker1，TYPHOON marker2。现行源没有高地/坡道，但**这不是生产零坡道 guard 的失败复现**；不要据文件名或静态 guard 推断实际命令触达该层。没有改生产 admission，也没有进行无依据第二轮重跑。

## 下一交付物与停止边界

1. Ohana 同版的固定任务点 / 原图 / 完整底盘可达叠图，精确定位 CHAR PLAINS 西南目标的断路；冻结官方坐标不动。交付具体物理证据，而不是再跑五部署矩阵。
2. 根据证据形成版本化桌面适配源与同版美术（中心石苑任务空间、西南通路及双边公平性）；只在实际相关几何改变后跑 Ohana 对应门一次。原始源/旧 Room 保留。
3. 其余图沿本表按共性失败分类修源/编译；图库只接收逐图任务、Rules、Room/Replay 与真实 Web 都通过的绑定。无坡道生产准入留待一个真实已通过任务前置门的空分母案例复现，不先改 guard。
4. 五张 Grand 的冻结同规模任务缺口单列；不得用 Standard 卡或虚构资料填补。对局/写表在最终准出地图上的完整验收仍待完成。

本轮不新建测试文件、不新建子代理、不联网或刷新官方数据；所有新命令各执行一次（Ohana 入口复现和修后命令分别一次），不重复 Fighting Spirit 已绿门。没有活服务/对局进程，0 Provider / ¥0，未提交混合历史改动。

## Harness 与进度

`harnessLoopUsed=true`; `targetGames=[starcraft-tmg]`; `promptPackRoutes=[]`; `harnessToolsCalled=[current semantic compiler, full-base route diagnostic, frozen task/deployment factory, official Special Terrain kernel/executor]`; `uiTraceEvidence=[original Ohana bitmap inspected; no new Web screenshot]`; `agentDecisionEvidence=null`; `memoryTraceEvidence=null`; `trainingTraceCandidates=[]`; `rollbackOrDemotionRules=[source/overlay drift, full-base collision, official fixed-marker conflict, unreachable required target, missing Room/Replay/art proof]`; `userVisibleChecks=[per-map queue and concrete task rejection reports]`。

T24/S254-R8-16 开放，当前 V3.1 任务几何仍仅 Fighting Spirit 5/75，历史 53/75 单列；T23 33/36（余 S248–250），T27 5/6（余 S272）；完整三链 0/3。没有因为诊断脚本可用而增加产品完成数。
