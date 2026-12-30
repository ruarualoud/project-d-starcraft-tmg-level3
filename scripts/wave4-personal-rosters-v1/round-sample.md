# 2000 分人机首回合实测

2026-12-30，在本机隔离环境中通过邀请入口、产品网关和房间服务模拟玩家。模型请求使用项目既有凭据入口，房间未勾选保存 API Key。没有使用真实玩家数据或公网房间。

## 测试条件

两局都选标准地图 2、Gauntlet 部署和 Hold Position 任务。玩家使用[雷诺中线火力网](terran-2000.txt)，2000 矿、180 气。电脑使用 Luna 原先编制的达拉姆「棱镜均衡」，2000 矿、195 气，见[军表与核算](../wave4-luna-rosters-v1/report.json)。本次按房间选择 Gauntlet，导入文本里原有的 One Bridge Too Close 部署不覆盖房间选项。

两个模型分别生成本局的赛前 Plan，分配了达拉姆全部 8 支部队的任务。两份计划都把第二回合起的目标点控制列为重点。赛前给模型的玩家信息仅为势力。开局后按本席可见状态和裁判的合法菜单决策。玩家端脚本先完成一次部署，然后在没有合适部署或其他预设选择时选择合法的跳过，继续执行各阶段结算。

| 电脑模型 | 军表来源 | 电脑动作 | 总动作 | 回合结束 |
| --- | --- | ---: | ---: | --- |
| Luna | 选择已有 Luna 预设 | 19 | 34 | [第二回合开始](../../build/personal-server-d3hNEK/build/wave4-web/duel-uJwBA5/move-34.json) |
| DeepSeek Flash | 指定同一份 Luna 军表 | 16 | 31 | [第二回合开始](../../build/personal-server-1Jlpa3/build/wave4-web/duel-vyDDFl/move-31.json) |

Luna 完成 4 次部署、4 次奔跑。DeepSeek 完成 3 次部署、3 次奔跑，并执行了一次位移能力。两局都进入战斗阶段，双方跳过，然后实际执行任务计分、游戏结束检查、回合末效果、刷新和下一回合先手。未测试交火命中、完整五回合或模型胜率。

## 用量

下表仅列本轮验证收到的用量。两局均使用已有军表，不重复计入此前生成 30 份基础表的费用。表内有两次断流未计入已确认数，最终费用以供应商账单为准。

| 工作 | 输入 | 输出 | 已确认 tokens | 用量未知 |
| --- | ---: | ---: | ---: | ---: |
| [Luna 按地图、部署和种族选表](../wave4-luna-rosters-v1/coverage-report.json) | 45,616 | 15,205 | 60,821 | 1 次 |
| Luna Plan | 2,159 | 1,830 | 3,989 | 0 |
| Luna 实际对战 | 590,852 | 9,100 | 599,952 | 1 次 |
| DeepSeek 首次验证 Plan | 2,100 | 459 | 2,559 | 0 |
| DeepSeek 正式试局 Plan | 2,118 | 404 | 2,522 | 0 |
| DeepSeek 实际对战 | 133,221 | 691 | 133,912 | 0 |
| 合计 | 776,066 | 27,689 | 803,755 | 2 次 |

首次 DeepSeek 回复给出了有效的单通道计划，缺少外层 channels 包装。首次测试停止后，用原回执经恢复入口重新校验成功，同一任务只有一次调用。临时游客会话已结束，另开一场完整试局，单独记录这次 Plan 的消耗。

Luna 最初四次有完整回执的决策，每次输入约 11 万 tokens。排查发现地图轮廓被拆成 1,775 个矩形发送。将它们按相同地块归为 30 个带近似范围的摘要后，恢复了原房间。后续 15 次决策每次输入 4,985 至 18,472 tokens。原始地图和裁判校验均保持不变。两个模型使用摘要的时点不同，不能据此对比模型成本或强弱。

## 核验方法

试局通过正常的席位恢复、合法空间、预览、提交和回放接口推进。服务重启后，测试宿主为原模拟玩家重新签发临时恢复票，核对原回合状态与逐步凭据后继续。脚本首次生成摘要时发生变量作用域错误，修复后以只回放模式重新读取落盘记录，不再调用模型。

- Luna 的[动作与回放](../../build/personal-server-d3hNEK/build/wave4-web/duel-uJwBA5/verification.json)、[逐次用量](../../build/personal-server-d3hNEK/build/wave4-web/duel-uJwBA5/usage.json)与[冷恢复证明](../../build/personal-server-d3hNEK/build/wave4-web/duel-uJwBA5/checkpoint/boundary.json)。
- DeepSeek 的[动作与回放](../../build/personal-server-1Jlpa3/build/wave4-web/duel-vyDDFl/verification.json)、[逐次用量](../../build/personal-server-1Jlpa3/build/wave4-web/duel-vyDDFl/usage.json)与[冷恢复证明](../../build/personal-server-1Jlpa3/build/wave4-web/duel-vyDDFl/checkpoint/boundary.json)。

上述证据位于本机 build 目录。测试调用正式产品 HTTP 接口模拟交互，网页控件使用组件测试，未运行真实浏览器的完整对局。
