# Ticket 24 / Slice 254-R8-13 — 20 图证据重算

2026-09-26。此文是现存证据的确定性重算，不是重新生成地图，也不是对全部任务和美术的最终签收。

## 运行与来源

命令：

```sh
node scripts/verify-ticket-24-slice-254r8-13-map-evidence-reconciliation-v1.mjs /Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset
```

一次聚焦运行退出 0，生成
`build/ticket-24-slice-254r8-13-map-evidence-reconciliation-v1/report.json`，
报告哈希 `2b372f3c3943617bb2fc0b482a8e2f55656dee8a9a0c4d7b4e263985915937f4`。
输入是 K3 工作树留存的 Standard 九图真实房间报告、两图坡道专项真实 Rules Apply、Skirmish 六图真实房间报告、Grand Offensive 五图预览/阻塞报告、Lost Temple 接缝专项报告。重算器核验五份报告的自哈希和通过检查、全部 20 张当前登记的 `bindingHash`、两图补证与原房间报告相同的 `bindingHash` 和 `overlayHash`、坡道指定接入点及高地 Apply、60 张截图的存在和内容哈希。已通过的房间、浏览器、Rules 门禁没有重复运行。0 Provider、0 网络、0 官方源刷新。

## 逐图结论

| 尺度 | 地图 | 现有可证明层级 | 整体准出 |
| --- | --- | --- | --- |
| Standard | Andromeda, Antiga Shipyard, Circuit Breakers, Cloud Kingdom, Daybreak, Fighting Spirit, Lost Temple, Python, Tau Cross | 9/9 冻结官方任务样例的真实房间、规则、Agent 查询通过；有坡道的 8 图真实 Apply，Cloud Kingdom 无坡道 | 未做所有适用任务及逐图视觉签收 |
| Skirmish | Blue Storm, Destination, Heartbreak Ridge, Match Point, Ohana, Xel'Naga Caverns | 6/6 冻结官方任务样例的真实房间、规则、Agent 查询与坡道 Apply 通过 | 未做所有适用任务及逐图视觉签收 |
| Grand Offensive | Abyssal Reef, Frost, Metalopolis, Shakuras Plateau, Whirlwind | 5/5 当前登记绑定、拓扑预览、公平性与截图；没有正式任务房间 | 受冻结卡束/规模房间路径阻塞 |

**计数：20 张当前地图绑定、15 张真实任务房间样例、5 张拓扑预览、60 张截图、0 张可宣称满足用户全部准出要求。** 这不是“15 图有规则缺陷”：正式样例的 15 图均有通过证据；最后的 0 是因为“所有适用任务＋美术/规则轮廓人工签收”未被证明。

Antiga Shipyard 与 Fighting Spirit 在首轮九图报告中的坡道 `failed` 是朴素探针路径失败；后续聚焦报告对**同一绑定、同一 overlay** 的目标坡道经规则核认证并真实 Apply 到高地，均为 `applied`。之前据首轮报告称“13/20、两图坡道待修”是错误的证据汇总，现由这份重算报告取代。集成分支的九图脚本仍使用朴素探针并加了 fail-closed 断言；它本身尚未改用已证明的合法起点/落点搜索，不能把脚本状态称为已收口。

K3 已提交 20 张地图的美术、规则绑定及 60 张验收截图；“素材做完”不等于“逐张视觉验收通过”。Lost Temple 当前规则轮廓按用户本轮裁定先接受，右下贴图观感仍需单列美术复核；最近一次 K3 美术返修会话因连接超时结束，未新增提交。

## 任务数据边界

冻结的官方数据包拥有 5 张 Standard、5 张 Skirmish 的任务卡，以及对应各 5 张部署卡。现有 Standard 真实房间样例固定为 Hold Position + GAUNTLET；Skirmish 固定为 Hold Position (Skirmish) + CHAR PLAINS。这证明真实接线，但**不是**所有任务/部署组合在每张地图上的公平性证明。

五张 72×36 Grand Offensive 图对应的冻结卡束为 0 张任务卡、0 张部署卡。预览门脚本调用的是 Skirmish-500 工厂，因此 `SKIRMISH_500_ROOM_COMPETITIVE_MAP_SCALE_MISMATCH` 只证明误用该工厂会被拒，**不能证明** Grand Offensive 正式房间接线只差卡片。不得把其他尺度任务硬套，也不能据冻结快照断言实时官网目前没有此数据；开发期间继续遵守用户“不主动刷新官方数据”的决定。

## 真正剩余的验收交付物

1. 对 15 张已有房间图，用现有官方任务/部署几何逐图核对适用组合；用同一底盘通行、任务标记和双方公平算法，不改任务坐标或规则。
2. 对 20 张图逐张人工对照美术和规则边界，记录通过/问题及具体截图，不以 `bindingHash` 或截图数量代替轮廓判断。
3. 将已证明的坡道合法路径搜索接入九图正式门禁，保证未来重跑不会因旧探针误报。
4. Grand Offensive 正式任务数据和房间路径分别核实；数据仍缺时保留五图预览状态，不伪造准出。

上述交付物未完成前，Ticket 24 不标记完成。
