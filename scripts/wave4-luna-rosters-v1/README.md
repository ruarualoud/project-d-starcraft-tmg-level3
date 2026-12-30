# Wave4 Luna 人机预设

只生产公开预设。模型只接收冻结公开目录、地图与任务、AI 势力、对手种族或势力和打法。没有玩家军表、用户、房间、历史对局或任意外部提示输入。主会话负责产品选表与接线。

仓内保留成品军表、选表结果、覆盖统计和用量汇总。`receipts/` 与 `checks/` 是原构建机的本地目录。依赖原始回执的重建和复核命令需要对应的本机记录。使用成品预设无需调用模型。

## 2026-12-30 全地图选表

[coverage.json](coverage.json) 保存 540 条真实 Luna 推荐，使用原 30 份候选中的 28 份不同军表。每条精确匹配 setupId、seedId、deploymentRecordKey、army.faction 和 opponentRace，包含同族对战。敌方只需公开种族，没有额外势力限制。army.deploymentId 省略 `faction_cards:` 前缀。AI 位于测试服默认开局的 player2 蓝方，任务均为 Hold Position。

| 档位 | 地图 × 部署 | 种族配对 | 推荐条数 | 实际不同军表 |
| --- | --- | --- | --- | --- |
| 500 | 3 × 6 | 9 | 162 | 13 |
| 2000 | 6 × 7 | 9 | 378 | 15 |

三族各有 180 次 AI 推荐，同族对战合计 180 条。500 分实际选用人族 4 份、虫族 5 份、星灵 4 份，未选到两份 500 分达拉姆候选。2000 分实际选用人族 4 份、虫族 5 份、星灵 6 份。原始候选文件仍完整保留。

Luna 根据部署边、任务点位置、地图地形轮廓、候选表和敌方种族，逐格选定军表和打法。打法共 171 次均衡、166 次突击、203 次控场。各批只传公开的 AI 候选目录，候选不按原表特定对手筛选。保留军表组成和升级，按推荐的部署和唯一标识恢复 Expo 字段。去重使用矿档、势力、战术卡、单位规模和升级，忽略名称、编号、顺序、部署及时间戳。

- [选表账本](coverage-report.json) 按推荐 ID 记录原军表、批次、选择编码和模型用量。4 次完整回执共 45616 输入、15205 输出 token。另一次 HTTP 200 后响应中途断开，没有完整用量。费用金额未随回执返回。未重新购买原有 30 份候选表。
- [地图与部署检查](coverage-support.json) 的 statuses 只统计 flow17 默认地形约定，pve 另计主会话针对具体地图的已验证调整。检查使用官方草案、部署几何、地图编译与地形冻结工厂。能推荐合法军表与能够建立战桌是两项独立检查。未启动 540 个完整房间，也没有胜率结论。
- [选择回执](receipts/) 每个键给出部署、地图和 AI 种族，三个值依次对抗 Terran、Zerg、Protoss。首位数字为本档本族候选的序号，从 1 起算。B、A、C 分别表示 balanced、aggressive、control。修订或更换候选时必须保存原始映射和原始回执。
- 12 张部署使用 flow17 原版，新增 MEETING ENGAGMENT 使用主会话生成的 build/personal-server-JlLxcU/scripts/personal/meeting-manifest.json 和 reviewed-deployments.json，仅 L7 替换几何组件。覆盖文件的 SHA-256 为 `5be1a132692c906ead0cb171cb605b427a6f25c232a34c4d4cf205eb83ed66d4`。

### 地形检查结果

默认电子地形设置下有 54 组通过，6 组被官方可达性检查拒绝。下表的任务点对双方都不可达。主会话在对应人机地图上把指定墙体的电子约定尺寸从 2 调整为 1，保留轮廓和任务点。6 组均有同版本、同部署绑定的复核通过记录，人机配置共 60/60 组通过。Luna 选表使用调整前的地形摘要，这些调整没有触发新的付费选表。

| 部署 | 地图 | 原不可达任务点 |
| --- | --- | --- |
| Power Lines | skirmish-d3-3 | 5 |
| Abandoned Camp | skirmish-d3-2 | 1、2 |
| Dirt Side | skirmish-d3-2 | 1、2 |
| Proving Grounds | standard-d6-5 | 5 |
| One Bridge Too Close | standard-d6-4 | 3 |
| One Bridge Too Close | standard-d6-5 | 4 |

### 复核选表

| 命令 | 范围 |
| --- | --- |
| `node coverage.mjs --verify` | 只读核实原文件、30 份候选来源、4 批模型回执、540 条官方验表、唯一性及全覆盖 |
| `node expo-check.mjs --coverage` | Expo 分支 86cdeaa0 实测恢复 540 条，4861 项已选升级和矿气逐值比对通过 |
| `node coverage-certify.mjs` | 复核前 12 张部署的 54 组地形检查点，已记录的默认地形错误会返回非零 |
| `node coverage-certify.mjs L7` | 复核第 13 张部署的 6 组地形检查点 |
| `node coverage-support.mjs --final` | 检查 60 组完整性并汇总默认约定和已核实的人机调整 |
| `node coverage.mjs --export` | 只根据已存回执重新生成覆盖和选表账本，不改 presets.json |

批名为 coverage-small、coverage-large-a、coverage-large-b 和 coverage-meeting。新请求须有当次服务授权，显式传入 `--paid` 和批名。已成功的批次不重复发送。只有传输失败有明确证据时才使用 `--recover`，包括本次记录的 HTTP 200 响应流 ECONNRESET。

## 2026-12-30 交付

- [预设](presets.json) 30 份。12 势力各有 500 和 2000 分通用表，另有 6 份 1 号图专表。500 分全部满矿，标准局 14 份满矿，奈拉齐姆「幽影猎群」1990 矿、135 气，剩余 10 矿按规则丢失。
- [核验与用量](report.json) 记录 8 次成功回执，105617 输入、63755 输出 token。另有 2 次传输失败，未收到 HTTP 状态和用量，费用未知。首答被拒的 4 份虫族表和 1 份塔达林表均由 Luna 修订。无未解决条目。
- 从回执冷读重建，30 份全部通过 buildOfficialRoomArmyAuditV1。Expo 分支 8c1a7b09 的 repriceArmyCopy 和 computeArmyState 逐份核对，206 项已选升级还原，矿气一致。初次请求和修订均仅消费公开条件，修订可见该批先前被拒的模型选择和错误。
- [代表性战桌](checks/openings/) 共 6 次。人族首批 4 表各对公开样例，星灵和虫族的两档通用表各配对一次，共涉及 8 份 Luna 军表。检查到 createWave4PvpScopedTableV1 为止，不含联网开房、对战或策略效果。
- 本次 presets.json 的 SHA-256 为 `74940124dbdbd7d12ba8c365a0959e861565c741e716a2fdf120df46835399d9`。

## 验收范围

- 基准为 build/showcase-launch-20261227-Cr9RPs/flow17 中 serve-wave4-pvp-engineering-v1.mjs 的 compileArmy、withRoom 及 support/pd-rooms.mjs 的 newAi。Expo 对照 codex/wave4-expo-parity-1230 的 lib/types.ts 与 lib/army-calc.ts。
- 反例包括 500 分欠矿、已保存升级名失效、错误数据版本、指定对手混入玩家军表、缺少模型回执。它们均不得进入 presets.json。2000 分按未花资源丢失规则处理。
- Luna 决定单位、规模、升级和战术卡。脚本只从官方目录恢复 Expo 字段，按原序还原名称并调用官方验表、开局和战桌工厂。预检只使用基准自带的公开样例，不允许将它们导出成 Luna 预设。
- 生成中断后按回执恢复。每次派发只允许一个物理请求，未确认请求不自动重发。只记录公开选择、用量与校验依据。无实际胜率或整局效果声明。

## 使用方法

在本目录使用仓内现有 Node 24 环境。公开目录依赖 flow17 冻结包，模型登记和传输依赖仓内已存在的 Wave4 运行包。预设消费端读取 presets.json 和 coverage.json，后者优先精确匹配。

| 命令 | 行为 |
| --- | --- |
| `node preflight.mjs` | 用公开样例走人机选择、验表、开局、战桌与冷恢复，已通过步骤读取 checks/boundary.json |
| `node run.mjs --inspect` | 离线构建六批请求，展示发送参数、摘要和字节数 |
| `node run.mjs --paid Terran` | 仅在当前获准时执行。已有完整回执则直接复用 |
| `node run.mjs --recover Zerg` | 仅在当前获准时，对已有传输错误且无 HTTP 状态的同一请求补发一次，原始尝试保留 |
| `node run.mjs --paid Zerg-fix` | 仅在当前获准时，由 Luna 对原批未通过的表重选，原批合法表不会重做 |
| `node run.mjs --export` | 核实回执与内容指纹，重新验表并写入 presets.json 和 report.json，不发送请求 |
| `node run.mjs --verify` | 冷读回执重建整个数组、逐表官方验算并比对输出 |
| `node expo-check.mjs` | 从指定前端分支只读提取军表计算模块，检查重建的军表字段、升级及矿气 |
| `node run.mjs --openings Terran` | 用公开固定对手分别验证该批战桌，检查点保存在 checks/openings 下 |
| `node run.mjs --pairs` | 用真实星灵、虫族通用军表配对，两档各走一次内存开局与战桌工厂 |

首轮批名为 Terran、Zerg、Protoss。每批含两个规模的通用均衡表、500 分 1 号图对指定种族的突击表、2000 分 1 号图对指定势力的控场表。后续 Terran-factions、Zerg-factions、Protoss-factions 覆盖其余势力的两个规模。仅允许已定义的批名。公开预设的 style 为 balanced、aggressive、control。

## 交接给选表端

两档 setupId 分别为 `wave4-engineering-skirmish` 和 `wave4-engineering-standard`。AI 种族和势力取 army.faction 和 army.factionCardId。先匹配档位、AI 种族、指定势力与当前 officialDatasetHash，只有匹配公开地图和敌方条件的专表可入选。没有相符专表或相应信息未公开时，使用同势力的通用表。无需玩家的单位、升级、分数使用量或战术卡。

| AI 势力 | 500 分 skirmish-d3-1 的对手 | 2000 分 standard-d6-1 的对手 |
| --- | --- | --- |
| terran_armed_forces | Zerg | Zerg / kerrigan_s_swarm |
| zerg_swarm | Protoss | Protoss / tal_darim |
| daelaam | Terran | Terran / raynor_s_raiders |

原 30 份军表中，其他地图使用 `seedId="*"`。原专表面向基准人机的 Hold Position 与默认部署。上表描述原始写表请求范围，新增 540 条独立选表均有精确的地图与部署。

## 来源与限制

Luna 使用现有 Wave4 的 lunaProfile、Responses 安全工作进程和项目开发凭据通道。旧 forSeat 绑定旧实验房号并写该实验的回执，故本工具独立记录请求，禁止模型替代，不读取旧局。模型看不到任何玩家的实际军表。通用表用星号标记。地图专表只用官方预设地形概况和公开任务，不代表已推演每条路径。

以 report.json 的 accepted 为正式预设清单。missing 列出缺表，rejected 保留原始拒绝，correctedBy 标出通过的修订批次。totals 只累计有成功回执的请求，failures 单列传输失败，不推定费用。receipts 下的回复是安全通道返回的结构化军表与用量，不含凭据或隐藏推理。checks 下的公开样例和开局检查点仅供本地验证，不供产品选表。
