# E205：确定性格式归位与读取草稿分阶段交接

Ticket 27 / Slice 272。P0–P6 3/7、T27 5/6、T23 33/36；剩余 Slice 272/248/249/250，新对局 0/12。本项不等于 C/D 正式准出。

## 用户本次询问的真实进展

截至本次取样，D/K3 在 2026-11-04 18:26（北京时间）完成 Goliath 与第五队 Marine 的两臂比较后，返回了 15 次模型请求：2 事实汇总、4 实验规划/回交、7 审核、2 战略决策。其中昨晚 13 次、今天 2 次。调用数不是战略迭代数。

实际仅一次 Plan r31→r32；军表不变，Goliath 的 componentPurposes 增加定量保留理由，部署、争点路线、行动顺序未改变。在冻结的同条件未接战 Assault 6–8 寸反 Stalker 场景中，当前 Goliath 预期造成 Supply 损失 0.9609375，替代第五队 Marine 为 0.09765625；差 0.86328125，超过作者事先声明的 0.5 容差。这只支持该条件下保留反装甲专职，不证明整场优越、存活、VP或全局最优。

Plan r31 artifact：cb0dc518a9c03d395cc6173b9ba681243b3c589e65bbf7f57856220a43b86091。
Plan r32 artifact：8d02774015d241dffedffc12d7b1b0cec83810917c2271832485614ab5967819。
提交 receipt：52a5012fb227c8d8ff2b213aafa010fb1f322658dca212b299954d2534863f3c。

同一时间窗口内，D/DS 返回了 17 次模型请求（12 次实验规划/修复、5 次事实汇总），Plan 未更新。两支合计 32 次已返回调用，不等于 32 轮策略优化。

D/DS 今天完成自己分支的替代 Marine 火力测量（11:36，北京时间），仍是同一项比较而非新实验；Plan 仍 r31。后续 3 次事实汇总输出相同，被读取＋阶段性发现的互斥格式拦截，未形成新计划。原始测量 result：6e0422caa4773d0226017b403455e412be3b07b05f99f868c108a6d2e787ce83。

## 已查明的工程来源

1. E203：冻结物理实验的准入被当前 Plan 更新一并失效；调度器与 Journey 对“可运行”使用不同过滤，出现空转。已完成产品与冷恢复 3/3，非模型策略错误。
2. E204：来源纠错漏确切 checkId，退回整份重写；部分补丁合并时其它检查的 Host null 身份未还原。已完成产品与冷恢复 4/4。
3. 本次 C/DS：真实语义已改为 optional_probe，准确区分作者延期实验与当前 Plan 声明；但 action=finish 携带唯一 checkPatches，被 enum 拒绝。确定性动作标签不应让模型重新购买纠错。
4. 本次 D/DS：明确 action=read、一个实际来源地址，另带 6 条阶段性 notes，被 read_requires_reads_only 拒绝三次。不能把 notes 直接接受成事实，也不应因此拒绝读取。

近期确实先走工程门，但以单个典型回复通过代替组合边界覆盖，仍未完整落实统一转换要求。多套状态、补丁、读取与恢复投影是根因之一；不把这些问题归咎于模型战略能力。工程门通过仅代表列明的范围。

## E205 合同与实现

- Producer：保存的原模型回复；Consumer：共享局部审核 mapper 或事实汇总 read-role，再进入现有 Product/Journey。
- 审核：仅 finish＋非空 checkPatches＋空读取时，将重复动作标签归为 repair。补丁、事实、来源、判定完全不变；混合读取和补丁仍拒绝，不替模型选择。
- 汇总：仅合法 fact_summary 的明确 read/catalogue，将 findings 保存为未确认草稿并执行原读取。原回复不改，草稿不发布为证据。下一请求带原草稿及新读取，要求模型重新判断。
- 已付费恢复：匹配同工作与原事实绑定，只重验已保存回复，不增加纠错额度，不重买模型，不重跑火力。原失败、计数、费用和原件保留。
- Scope：首次消费和旧回复冷恢复使用同一 mapper。没有改变任何游戏规则、军表、Plan 内容或最终准出要求。

## 验收记录

证据目录：build/slice272-read-envelope-e205-cr8OGg。

- red-local.json：真实 C action 枚举失败，真实 D 读取被 6 条 findings 拦截；两项均先复现。
- green-local.json：2/2，原补丁保留、歧义拒绝、读取草稿原样保存、finish 不被改为读取；0 Provider/Native。
- product.json：7/7、exit0、0 Provider/Native。C/D均通过正式外层自动入队→已付费原答消费→冷恢复；D追加下一实际请求保留草稿且取得指定来源。第一轮完整消费发现 assigned-question 仍读原 wire 标签，已接同一规范 wire；第二轮夹具把 continuation 误断言为 ready，按状态机确认为 needs_model_choice。最终只续 D 已保存读取的余项，C 与已过入队没有重跑。两次失败原样保留，不把夹具修复计作产品改进。

源码仅修改 roster-workflow-review-repair-v1.mjs 与 roster-workflow-read-role-v1.mjs；复现脚本仅针对这两个已确认 bug。四支已安全排空；不修改原 B r23/event12227，不新开房或清空历史。

## 恢复记录

工程通过后原四支同版重启，清单 build/e205-live-current.json：C/DS 98506、C/K3 98507、D/DS 98508、D/K3 98509；各目录 e205-live.log。优先消费保存回复，不重新建立流程；生产最终收口仍待观察。源码变更仅两个模块；新增两个定点复现/产品验证脚本和本记录。未提交 Git、未删除历史。
