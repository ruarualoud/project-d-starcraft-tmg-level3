# T23 / S249：WikiSkill局部补丁修复

## 结论与论文差异

WikiSkill论文§3.2.3及附录E.3的既有Skill更新采用append、replace、insert_after的局部补丁；仅创建新Skill需要全文。此前产品反而要求complete section contents，导致21,272字符的procedure被重写，真实第5次作者8192输出截断。这个接口偏差由本次修复，不归因于模型不愿服从格式。

来源：https://arxiv.org/html/2608.27454v1 。尚未核实作者发布的运行仓库，本实现依据论文，不能称原作者代码。论文Wiki维护者也使用增量更新；本项只修Skill提案接口，不冒称Wiki维护接口和完整实验证明已经等价。

## 实际流程

同产品Web/CLI Host → 当前Wiki/Skill索引 → 读取原文 → 作者局部补丁 → Host在副本上顺序合成 → 完整隔离候选 → 父任务后继 → 独立评价/版本选择。

- 新请求标识semantic_section_patches_v1，不要求模型复述完整章节。原始小补丁和公开理由保存在原请求/回复；Host合成的完整章节与来源同时保留。
- replace/insert_after只匹配所选章节字符串值中的唯一精确原文；不存在或多处匹配均报具体锚点问题，不猜位置。
- append选择Host公布的数组句柄，只提交新增项，顺序和有意重复保持。内部路径/原版本/来源仍由Host绑定。
- 全部操作在副本合成，任何一步失败都不会写半个候选；未改字段及其余Skill逐值保留。
- 旧保存请求没有新模式，仍按原完整章节合同消费；当前新请求拒绝value与patches混用，不静默丢弃内容。
- Provider明确返回output_truncated时不做JSON补尾；旧全文接口只迁移一次到新请求，旧原答/费用/失败计数不清零。新接口再次截断停止，不重新购买同一请求。只有已确认完成的截断可走此分支，未知网络结果不套用。

## 验收范围

| 证据 | 结果 |
|---|---|
| [真实RED](../../build/ticket-23-slice-249-warreport2-live-20261111/incremental-edit-gate/red.json) | 原实际请求强制完整章节，增量接口缺失；原实际输出截断 |
| [产品工程](../../build/ticket-23-slice-249-warreport2-live-20261111/incremental-edit-gate/product/result.json) | 4组一次通过：正常三类补丁、错误第二步无半写、父级后继和冷读、歧义/跨章节/混格式拒绝及旧回复兼容 |
| [原截断恢复](../../build/ticket-23-slice-249-warreport2-live-20261111/incremental-edit-gate/recovery/result.json) | 2组一次通过：实际旧失败→新请求→候选后继，原三次失败/费用原件保留；冷读不重发，原真实研究未改 |

工程共5个外部回复注入，0真实模型/0Native。只针对本次已发生bug，未重跑此前F6或已过6门。工程编辑样例从21,310字符完整章节变成524字符补丁，约减少97.5%；不能当成真实token/策略效果收益。

## 修改文件与消费者

- packages/strategy-skills/postgame-incremental-skill-edit-v1.mjs：唯一局部编辑编译与语义数组目录。
- packages/strategy-skills/postgame-wiki-navigation-v1.mjs：新请求说明、送达材料、补丁解析；RW/RH同路径。
- packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs：按原请求模式消费，保存补丁证据，已知旧截断的一次迁移、后继。
- packages/strategy-skills/postgame-learning-provider-v1.mjs：明确区分完整截断与未知传输，不对截断内容归位补造。
- scripts/verify-slice249-incremental-skill-edit-20261111.mjs、verify-slice249-incremental-recovery-20261111.mjs：具体失败的同产品工程证明。

规则器、对局Prompt、模型、价格、8192输出容量未改。非Wiki旧SkillOpt作者接口不在本项影响范围。

## 真实后继

六项工程通过后，同一warreport2-rw-live-v1实际一次advance成功，真实请求累计6次。作者选择append一条多批次远程激活序列策略；原5条procedure及其它Skill保持，当前procedure共6条。Host已保存quarantined_candidate并自动推进父级stageIndex=1；没有静默发布。

本次input 22,104/output 1,041，共23,145 units，Provider约10.96秒。旧截断输出8192→本次1041，输出约少87.3%；两次内容并非完全相同，不据此宣称严格性能A/B或策略改善。全试跑累计450,411 units；费用按冻结价快照范围见result.json，非账单。

[可读候选](../../build/ticket-23-slice-249-warreport2-live-20261111/incremental-candidate.zh-CN.md)、[原请求](../../build/ticket-23-slice-249-warreport2-live-20261111/public-trace/06-propose-request.json)、[原回复](../../build/ticket-23-slice-249-warreport2-live-20261111/public-trace/06-propose-response.json)、[真实后继](../../build/ticket-23-slice-249-warreport2-live-20261111/incremental-live-result.json)。旧结果保留为result-before-incremental.json。

仍需评价：目标为Terran→Zerg Swarm，来源对手为Kerrigan's Swarm；新文字里的Supply计分、提前结束激活价值及ruleRefs尚未独立核实。模型写入risk并不等于事实审核通过。后续首先核对这些适用域/事实，再执行预定独立Native评价与选择。没有本次新对局/Native动作或完整四路真实效果结论。

Ticket23 33/36，余Slice248对局、249复盘、250总验收。
