# Ticket 23 / Slice 248：四局记录审计、修复与错误点分支重跑（2026-11-09）

状态：工程修复与四局分支初始化完成，真实 DS 对局已启动；新终局和策略改善尚未形成结论。Ticket 23 33/36，余 Slice 248/249/250；Ticket 27 5/6，Slice 272 未整体收口；P0–P6 3/7。

## 核查范围与结论

逐条索引四局保存的 1,095 个决策、1,880 次模型尝试，检查查询绑定、unknown/纠错、原生事件、资源池和分数来源。不是重新验证全部原子规则。

|原局|停点或终局|记录中主要问题|本次处理|
|---|---|---|---|
|R1-DS／战报1|r426，R5终局，原15:6|Impact造成的Supply损失漏归因；Medic成本0未明确提供；部署起就引用solverScore|采用已通过的计分/Supply/事实投影修复；r2之后重新决策|
|已知敌表／战报2|r421，R5终局，原12:12|同类Impact与Medic问题；出现把最低solverScore解释为最优|同版修复，r2之后重新决策|
|Daelaam|r97，R2 Movement，0:0|最后请求provider_transport_failed；此前Warp In及资源句子误拦已修|保留旧失败和未知费用；新分支真实DS执行|
|Daybreak|r176，R3 Movement，1:3|有合法小幅移动，队形搜索却反复没有候选|修队长局部采样与已有跟随偏移候选；原停点同产品恢复获得4个exact方案并进入Action|

查询的房间、revision、stateHash、席位、legalSpace绑定不一致为0；已接受事件里的Native错误为0。未归因Supply损失只有已定位的三条Impact（战报1漏3分、战报2漏2分）。原战报的静态补记不是新局结果。

其余 unknown 分为：有界队形搜索未找到（不等于规则证明无法移动）；Daelaam旧Warp In参数错误（原局已纠正通过）；R1-DS r419伤亡选择顺序错误（原生legalNextModelIds指出错误，后来同局修正完成）。概率/关系工具的advisory_estimate是精度标记，不当成工程异常。上述分类保留原记录，不删除失败凑通过。

两个完整旧局还存在终局自动导出连接/内存失败；终局和已交付HTML战报仍在。本次没有声称自动导出已修好，也不将导出失败当成对局未完成。

## 为什么四局都回到r2

最早可能影响位置选择的输入在第一次部署（r2决策，r3应用）就含solverScore；R1-DS明确引用最高分。若只修最后停点，会继承受影响的开局。故保留原r1任务初始化、r2先手选择的真实回执，重新执行r3及之后。没有重写军表或Plan。

Daybreak和已知敌表本来是历史分支，其r2记忆在祖先房间。直接从子分支取会报FORK_SOURCE_MEMORY_PREFIX_UNAVAILABLE。沿fork-provenance的回执映射找到祖先；军表、Plan、地图配置、任务、规则版本逐项一致后，从真实祖先r2恢复，不读取r13/r16之后的未来记忆。首轮不完整导出保留，不伪造记忆。

## Daybreak工程修复与验证

受影响文件：packages/online-agent-session/legal-formation-search-v1.mjs（v8）。

1. 保留真实当前跟随模型相对队长的偏移作为额外候选；不再只由最大底盘尺寸决定网格。
2. 在当前队长附近增加0.1/0.25/0.5/1寸有限采样，避免粗网格漏掉狭窄区域的小移动。没有强制模型选择这些位置。
3. 每个候选仍按完整底盘、地形、连续性和同一Native执行器验证；没有放宽合法性。
4. 无结果时提供真实packing诊断；明确仍可能存在未搜到的方案。

原r176两Hydralisk整体平移0.1寸，Native允许；旧packing失败，新packing通过。完整外层decide复用原已付费Planner→真实scene query→4个exact方案→Action请求，冷SQLite读取保留所有付费请求/回复、费用、旧失败。仅本地语义重验版本按既有修复升级。工程验证没有新模型调用，没有写原房间。

完整验证曾暴露两项：粗锚点仍漏解（已在同文件补全）；冷读断言把允许升级的本地重验版本误当成付费载荷变化（修断言，只做剩余冷读，未重复已过查询）。证据保留在daybreak-product-recovery-result.json及前次结果。

## 新分支与比较边界

四局均使用同一代码和原DS Flash配置，K3保持用户暂停。各自旧账不清零，新费用另列。原房间不写入。

真实地形深比较通过：标准图三局1804个规则地形；Daybreak1398个规则地形。board.terrain、accessPoints、任务点、控制几何、部署绑定等与各自来源完全相同，不是只比较背景或配置名字。四局军表/Plan哈希保持各自原值。

首批动作对照写入first-deployment-comparison.json；实际运行状态为run-status.json。接下来观察零成本增援是否及时可见、是否还用求解分当战略排名、合法移动是否漏解、Impact计分是否正常，以及真实交战/争点变化。首步变化不能证明整局策略更好，也不能把多次随机调用视为严格控制变量因果实验。

## 恢复和证据入口

- build/systematic-repair-20261109/four-room-rewind/fork-manifest.json：四局来源、祖先路径、新目录。
- audit-summary.json、record-index.json、trace-consistency-audit.json、scan-counts.json：审计明细。
- daybreak-native-witness-red.json / daybreak-native-witness.json：实际合法移动与修复前后求解。
- daybreak-product-recovery-result.json / daybreak-recovered-action-prompt.json：产品入口恢复与实际Action prompt。
- full-board-terrain-boundary.json：真实地图规则一致性。
- 各组 *-boundary.json、*-preflight.json：开局和Native前缀证明。
- run-status.json、run-status-events.jsonl、各组 *-run.json：新局进度/停止事件。监控不自动改代码或无限重试。

恢复新局使用已有run-ticket-23-slice-248-agent-agent-web-v1.mjs的resume-directory；不要重开、清费用，先读取运行状态避免双驱动。使用原共享DS额度停止标记；K3不恢复。

## 首批真实重跑结果

四局r3均已应用、replayMatchesCurrent=true，formationSelection不再包含solverScore。

- 战报1 · R1-DS：仍部署 Marauder，队长坐标不变；理由从最高求解分转为具体边距、地形距离和目标距离。
- Daelaam：仍部署 Marauder，队长横坐标从14寸改到27寸，选择了更靠中央的入口。
- Daybreak：第一队从 Marauder 改为 Marine，队长仍在约34寸横坐标一带。
- 战报2 · 已知敌表：第一队从原 Marine 改为 Marauder，入口仍在左侧约12寸横坐标。

图文对照：build/systematic-repair-20261109/four-room-rewind/comparison.html。各局继续推进，尚不宣称策略提升或新终局。

运行补记：四局已真实应用重跑动作：R1-DS r5/R1 running；r1-daelaam r8/R1 running；r1-daybreak r7/R1 running；r1-known-enemy r7/R1 running。各局r3均Native/Replay通过、模型侧无solverScore，8张前后图见active build/systematic-repair-20261109/four-room-rewind/comparison.html。R1-DS新r4仅网络未收响应头，按既有授权原r4复用Planner补一次Action成功，旧失败/未知费保留。

本轮新分支暂记费用约¥18.54，与四个旧局分开累计，含网络失败估算预留，不当服务商最终账单。最新状态以run-status.json为准。
