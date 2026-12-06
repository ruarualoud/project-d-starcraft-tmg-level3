# T27/S272：事实由工程填入、战略由模型决定——本轮结果

## 已交付的行为

- 当前Builder原件及已读原生字段投影为只读事实槽（ID、值、单位、对象、条件、源地址）。成本、模型数、Supply、占用槽位分开；未知不补零。作者选ID，Host绑定原值，不允许模型编写actual或Native回执。
- 模型负责目标、假设、阈值、风险偏好和取舍。审核意见不要求证明全局最优，也不因不喜欢0.5阈值强迫改表。事实错误、引用错误、非法执行仍由对应工程检查处理。
- 事实纠错提供原句、原件、实际值与差异，先确认再交作者。明确来源摘要由Host直接核对，模型空factClaims/supported不得覆盖原件。数字必须完整，12不能截成1。
- 正确引用factId不需要再抄数值；conditional等逐句解释标签不作事实硬门槛。当前整队成本与假设备选增量费用不同口径，不能机械判作者错，也不能把该假设存成已证事实。
- 未调用的错误设计准入可在产品同步时退休并保留原历史；重新加载后不会执行旧队列，新作者仍能接管，设计版本递增。事实边界从当前原审核重算，实际后继请求能读到未证范围。

## 工程证据

| 范围 | 证据 | 结果 |
|---|---|---|
| Host事实、作者、审核、纠错回交、保存重开 | build/slice272-host-facts-e80-iz1SEg/result.json | PASS；6注入，0真实Provider/Native/原C写 |
| 完整数字token | 同目录token-boundary-result.json | 具体Bug RED→8例PASS |
| 实际空提取漏检、旧队列阻断和返修 | build/slice272-empty-fact-extraction-e81-gwJ40q/result.json | PASS；复用jkd65j/Z79RBI已过门，只续余项 |
| 非事实枚举、只读引用、不同成本口径 | build/slice272-fact-advisory-e82-F6Rjp3/result.json | 真实旧输出1注入PASS；保存重开 |
| 未证事实范围送达后继设计 | build/slice272-fact-boundary-handoff-e83-z9xxEN/result.json | wrAqBA RED→实际Product请求PASS，0Provider/Native/原C写 |

各失败保留：E80历史合同重算不兼容；E81空调度列表、未调用旧设计占位；E82conditional无意义枚举硬拦；E83下游漏传事实范围。未重跑无关门；未提交Git、清理、安装或创建子代理。

## 真实C结果

原C仍r21，draft=9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe。原件3234905a（e1452）Goliath2 occupiedArmySlots=2。

1. 新作者0f345397仍沿用1槽，审核2de3dbc5也误信，事实提取为空。没有当作最终Plan通过；旧purpose:v1未调用。
2. E81工程确认原句1与原件2后，产品自行回交作者。作者9d928ade改正所有实际选择字段为2槽，保留反装甲冗余策略、0.5阈值和合法原军表；这是事实纠正，不是Host选策略。
3. 审核两次同一conditional枚举误拦后立即停止循环，E82工程修复并验证后才续同一角色。最终实际审核2e5cb8592b8f791b61d15fbd58e0c025c19c5064837190e3a250b35ae4125a3c已保存。
4. 产品comparison-progress已自动登记purpose:v2（ready）；旧v1为superseded且原paid/费用/标签完整保留。v2未调用，后继事实边界已用E83实际请求门验证。

本轮8次Flash，inputUnits=1071087，outputUnits=25234，totalUnits=1096321；原Provider费用回执保留，未清账。不把工程注入算作模型费。

## 事实与验收边界

- 此结论是当前比较/Teach返修链的工程和真实单例闭环，不能外推所有自由文字绝无幻觉、所有最终审核域已改完或策略优于旧版。自由文字事实含义归类仍有模型误读风险，不能用supported当原件。
- 备选Marine升级110与当前Marine总价160尚不是同口径比较。该项在Host边界中保持unconfirmed，不是已证明的备选成本；设计/执行时须取得对应实际候选Builder依据。当前准入只允许设计，不批准该假设为事实或直接改军表。
- D原场景phase=start_of_round且preservePositions=false的queryRepair缺口仍待；本轮没有恢复D或原生模拟。A/B只读、旧B r23/event12227暂停，不启对局。
- 本轮各单步控制器均已关闭，无在途请求；下一任务为原C purpose:v2，仅按已保存准入设计本局部比较。
- 正式新工作流产物2/7；Ticket27为5/6，Ticket23为33/36；相关余4片272/248/249/250，新对局0/12。最终Plan、策略提升和后续对局尚未验收。

## 源码差异摘要

新增roster-decision-fact-slots-v1.mjs；修改comparison owner-choice/redesign/value-review/premises/quote-selection、participant-preflight、workflow-read-role和workspace-run：事实投影/只读引用、偏好分流、精确错误回交、历史兼容、排队准入重算、事实边界送达。控制器仅复用现有Product进度入口。新增四个针对真实缺陷的工程调试脚本及对应结果文档。Git整体diff含此前历史修改，本报告不将它们计为本轮工作。
