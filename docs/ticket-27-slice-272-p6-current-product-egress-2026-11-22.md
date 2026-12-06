# Ticket 27 / Slice 272 / P6 当前产品首轮交接

四组在同一旧冻结发布下均通过正式产品首轮作者的外发前检查。草稿仍为 r0，空军表、Plan 为空。原暂停工作流、旅程、两项已有工具结果和冻结快照完整保留。四次开局探针均返回 `ROSTER_DECISION_ACCEPTANCE_REQUIRED`，房间宿主调用为零。

| 分组 | 对手与地图 | 写表时已知信息 | 首轮正文的实际敌方单位实例 | 编码正文大小 | 完整脱敏 Prompt |
| --- | --- | --- | ---: | ---: | --- |
| R1-DS | 凯瑞甘虫群 · Standard D6-1 | 只知道子势力 | 0/8 | 270,609 → 264,389 B（−2.30%） | [首轮请求](../build/slice272-p6-current-egress-kIdyzT/R1-DS/current-first-author.request.json) |
| R1-known-enemy | 凯瑞甘虫群 · Standard D6-1 | 公开敌表 | 8/8 | 375,338 → 310,986 B（−17.15%） | [首轮请求](../build/slice272-p6-current-egress-YAWLrd/R1-known-enemy/current-first-author.request.json) |
| R1-other-opponent | 达拉姆 · Standard D6-1 | 只知道子势力 | 0/10 | 270,154 → 263,808 B（−2.35%） | [首轮请求](../build/slice272-p6-current-egress-YAWLrd/R1-other-opponent/current-first-author.request.json) |
| R1-other-map | 凯瑞甘虫群 · Daybreak | 只知道子势力 | 0/8 | 270,779 → 264,421 B（−2.35%） | [首轮请求](../build/slice272-p6-current-egress-YAWLrd/R1-other-map/current-first-author.request.json) |

## 每组检查经过

1. 在隔离目录打开原 r0 副本。原始工作流、产品旅程、已有首轮 Prompt 和实验快照在验收前后逐一核对 SHA-256。敌方真实军表用组内保存的军表哈希限定到唯一原生快照，单位实例和冻结单位记录在公开组逐一匹配。
2. 调用正式产品入口，并在编码完成、向模型发送前暂停。任务仍为 Hold Position，作者收到第二回合开始计据点分的任务规则与当前地图绑定，也能看到原生发分检查点及比较合同。
3. 三个盲写组的实际敌表仍为空；只传已知子势力及公开假设实验用的单一靶件。达拉姆的靶件为 Sentry，虫群为 Hydralisk。已知敌表组输入包含该军表的 8 个实例，指定地图组使用 Daybreak 的独立地图哈希。
4. 对照上一份实际预备请求，逐组核对系统指令、响应合同和响应 Schema 一致，正文缩小 2.30%～17.15%。当前比较只覆盖编码字节，策略质量、实际用量和全程分块效果需真实生成后核验。

## 停点与剩余

第一次验收把仅用于重开环境的文件误作真实对手配方来源，第二次把同一组实例的排列先后当作差异。验收脚本现按冻结配方哈希和实例集合比较，保留已通过的 R1-DS，余三组实际补验通过。无产品规则、模型提示模板或原实验改动。零外发、零模型、零新原生工具执行、零建房。

P6 还须从 r0 用当前产品一次走到正式军表与 Plan，核对 Teach、证据驱动的策略取舍、自动恢复和独立复审，再产出全程逐步报告并按原分组开局。R1-K3 仍以未来同一份 R1-DS 正式军表和 Plan 为比较基准，处于暂停。整体验收维持 3/7。

- [产品入口验收证据](../build/slice272-p6-current-egress-YAWLrd/verification.json)
- [脱敏请求、来源范围和字节对照](../build/slice272-p6-current-egress-YAWLrd/public-packet-verification.json)
- [保留的两处验收脚本停点](../build/slice272-p6-current-egress-Jz3Giw/verification.json) · [保留的 R1-DS 已通过前缀](../build/slice272-p6-current-egress-kIdyzT/verification.json)
