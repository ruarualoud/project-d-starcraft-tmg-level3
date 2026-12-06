# T24 / S254-R8-16：有界合法整队坡道链

承接[上一轮三模型定点修复](ticket-24-slice-254r8-16-medic-topology-formation-repair-2026-10-03.md)。本轮没有改生产规则、Prompt、Skill 或官方数据；只调整确定性验收驱动器与耗时诊断。Provider 0 / ¥0，所有证据 `trainingTruth=false`。

## 已完成的诊断与边界

- 旧 72-revision SQLite 用只读连接量出：初始 envelope 密文约 11.15MB，最后 aggregate 约 12.74MB；287 条 private journal 共约 0.80MB；16/32/48/64 revision 的 checkpoint 密文约 11.21/11.27/11.31/11.36MB。没有看到体积指数失控，但密文长度不能替代逐操作序列化/解密剖面。
- 新增 `--profile-settlement` 探针三轮分别卡在预置连续性状态、错用第 4 回合而未同步台账、以及把 Room 有限动作误读成扁平字段。它们是**本轮探针错误，不是已证实的产品规则错误**。第三轮实际 LegalSpace 997ms，CPU 样本主要为 hash/规范 JSON 和克隆；未完成这个探针的 Preview/Apply/Replay，不能报结算签名通过。三轮规则触发后停止该验证；动作读取已修正但没有第四次重跑。
- 三份诊断目录保留：`build/ticket-24-settlement-stage-profile-v1/`、`build/ticket-24-settlement-coherency-profile-v1/`、`build/ticket-24-settlement-current-ledger-profile-v1/`。这项诊断不足以解释旧八小时耗时；不凭局部剖面改生产缓存或删规则检查。

## 短链与旧循环的差异

`--short-topology-ramp-prefix` 是独立 opt-in 模式，旧默认/西北坡口命令保留。根据**官方部署域**的进场边、完整底盘半径和 Move 预算，排序坡口的乐观入口距离，再用实际 Rules 求合法部署及完整编队。Fighting Spirit 本次选择东北 `semantic:ramp_ne_west`，入口至坡口及上坡的乐观距离 8.255in；它不是连续空间/拓扑最优保证，实际每步均需 Rules 批准。

新模式不复用旧西北部署见证，允许查询当前 LegalSpace 的 Move 或 Assault Run 接近坡口，保留真实折线路径与整队高地支撑。最多 32 步，前缀墙钟超过 10 分钟时保存停止状态；每步记录 LegalSpace、搜索、Preview、Confirm、Claim、Apply，尾段 Replay 单列。每个已提交动作保存 `short-prefix-checkpoint.json`，没有把工程停止上限加入产品或模型策略。

第一次短链在尚未完成部署前因发现新增日志调用的未导入写文件函数而主动终止；仅修成已有异步 `writeFile`，原试验 Room/目录不删除、不覆盖。第二次独立输出 `build/ticket-24-fighting-spirit-v3-short-topology-prefix-v2/`，不覆盖旧八小时或已绿报告。过程是真实 Standard 2000 Room/SQLite，完整 3 模型 Medic，无预置伤亡、无 Agent、无 Provider；最终结果以下方续记为准。

## Harness 与剩余工作

`harnessLoopUsed=true`；`targetGames=[starcraft-tmg]`；`promptPackRoutes=[]`；`harnessToolsCalled=[official deployment domain, space.solve_formation, Room LegalSpace, Preview, Confirm, Apply, Replay, Web room projection]`；`agentDecisionEvidence=null`、`memoryTraceEvidence=null`、`trainingTraceCandidates=[]`。`uiTraceEvidence` 待本次真实截图；`rollbackOrDemotionRules=[Rules rejection, incomplete formation, surface mismatch, Replay mismatch, source drift]`；`userVisibleChecks` 为合法部署至完整编队过坡与 Web 同源显示，不是 Agent 策略质量。

T24 Slice 仍开放，历史 53/75 与当前 V3.1 Fighting Spirit 5/75 不相加；T23 33/36（剩 S248–250）、T27 5/6（剩 S272）、完整三链 0/3。其余 19 图、全轮廓美术审核/图库晋级、同表有无计划终局、稳定写表/地图计划与复盘仍须按交接顺序推进。

## 最终结果：合法完整编队过坡通过

第二次短链 **PASS 1/1**，未重复已绿门；[权威报告](../build/ticket-24-fighting-spirit-v3-short-topology-prefix-v2/acceptance-report.json) hash `624978357bcc1d26175269eca3d3d865b08367bed40aff513624a6f852c41bde`。同源 binding `d0e3368d…`、overlay `bf1150a4…`、freeze `9b80425c…`。

真实顺序：官方回合开始→先手→三模型 Medic 部署（r3）→结束移动激活/交替 pass→突击先手→**Run 接近**东北坡口→结束激活/突击/战斗→任务控制/计分/终局检查/回合结束效果/刷新/先手→第二回合开始与移动先手→完整队形 **Move 上坡**（r23）。后续 20 步加开局 3 步，共 **23 条签名回执**。

SQLite 当前 r23；r16 检查点 hash `6f7e1d53…6c95`，最终回放按现有 Room 合同从签名检查点重放其后 7 条，匹配当前状态。不是逐条从创世重新执行全部 23 条，也没有跨进程密钥恢复测试。

终点三模型均为 high：

| 模型 | x（in） | y（in） |
| --- | ---: | ---: |
| Medic 1 | 42.375 | 31.125 |
| Medic 2 | 42.865 | 29.942 |
| Medic 3 | 43.644 | 30.958 |

完整单图命令约 **389.8 秒 / 6.5 分钟**；报告地图阶段 388.753 秒，合法前缀 298.170 秒，尾段 Replay 30.311 秒。20 步的已计时工程阶段（不含最终 Replay）中位 **11.774 秒**、最高 **26.213 秒**；Run 接近搜索 3.036 秒，上坡整队搜索 3.950 秒。数值不含 Provider/Planner/Action，不是完整 AI 每动作一分钟验收，也不是与旧 72 步西北路径做同条件性能 A/B；旧八小时原因仍未完整归因。

[真实 Web 地形关闭截图](../build/ticket-24-fighting-spirit-v3-short-topology-prefix-v2/browser-evidence/fighting-spirit-real-battle-web.png)及[开启截图](../build/ticket-24-fighting-spirit-v3-short-topology-prefix-v2/browser-evidence/fighting-spirit-real-battle-terrain-on.png)已目视检查：背景、东北台地上的三模型底盘/头像、任务点、规则地形切换可见；页面异常 0。5 个可选副官/Bot/status 404 来自最小验收服务，记录 Medium，不作为完整副官验收。截图仍只覆盖上方视口；750 格边界较密，未认证整张图的艺术轮廓，不能上架所有地图。

旧报告模板的 `generatedAt=2026-10-01` 和“西北/未证明整队”固定说明在本次输出仍存在，作为 **Medium 元数据缺口**记录；实际运行日期是 2026-10-03，以本节、源绑定、轨迹、三模型终点和签名/截图证据界定本次范围，不修改旧报告 hash、不重跑主链来纠正文案。

`uiTraceEvidence` 更新为上述两张真实截图；`userVisibleChecks` 已完成的是合法进场→完整整队过东北坡与 Web 同源投影。生产规则/策略未修改，0 Provider/¥0，不得标成策略训练真值。原结算预置探针不再是主线阻塞：本次合法链已实际完成相同任务控制/计分/结算，保留其三次失败诊断，不另跑第四轮。

下一交付物是将已验证的精确编译/坡口准入/官方任务/整队 Room/Web 方法用于其余地图的**当前同源**拒绝队列，并补足美术与图库准出；不得再次从头重验 Fighting Spirit 已绿短链。当前 T24 开放，正式分母不变；T23 33/36、T27 5/6、三链 0/3。
