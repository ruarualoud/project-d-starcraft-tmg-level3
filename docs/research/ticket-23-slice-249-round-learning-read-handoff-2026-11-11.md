# 完整回合学习与读取交接修复

归属 Ticket 23 / Slice 249，第4步。旧四动作候选保留作诊断，不能证明回合级策略提升。新学习源为战报2完整R3：168–265共98条，含初始化、移动、突击、战斗、计分和进入R4；不是8动作评价窗口。

## 本项验收卡

真实故障：strategy-full-round-RW-v1 已生成11个Wiki主题，但作者一次都没读正文，以只有目录为理由retain，父级仍接受。before.json保存真实回复和本地复现；不重新调用模型复现。

改动：导航请求显式说明read可取得正文；有Wiki和Skill时，最终保留前至少实际读取这两类材料。读后可保留原案，不强制编辑、不新增战略审查；已有编辑依赖自动读取不变。新字段readingPolicy随保存请求确定，旧已保存请求仍按原合同消费，不篡改旧候选。

消费端：postgame-wiki-navigation-v1编译/解析；postgame-scenario-review-runtime-v2首次/纠错/保存答恢复统一读取原request.readingPolicy；Web/CLI经learning-product共用runtime。没有另一条作者实现。

单步：真实错误retain注入→读取要求→选择read→Host正文交回→有据retain→父级候选；保存子任务后中断、冷恢复父级不重买。已过增量编辑/锚点等门不重跑。旧版无新字段的原回复仍可读。

真实Wiki中还发现历史理由被写成事实和BM支付错误；待事实修订，当前不得发布或宣称策略提升。工程验证与真实产物分别补记。

## 完整回合真实后继暴露的第二处责任缺口

读取修复产品4项通过、4注入0模型/Native；真实作者已读9页（Wiki与Skill）。随后选择反向Skill-11并两次复用不存在的原文，已在重复处暂停。新请求缺学习方范围，长字符串定位也可由工程消除。

本次补齐：Host用原生episode.factionBySeat及assetScope.ownerSeat给出可编辑句柄，其余Skills可读；新semantic_value_patches_v2以文本条目句柄替换，重复章节按原顺序合并，旧请求按旧版本解码。已停止旧字符串错误仅迁移一次，旧回复、计数不变；具体错误再发生仍停止。

唯一余项验证：复制本次暂停产品记录，原入口resume→新作者请求→一条本席增量提案→子结果后中断→冷恢复父级；附错误势力/不存在句柄拒绝。原读取门复用，不重跑。策略有效性仍需真实候选与独立评价。

## 产品单步结果

读取门4项通过（4注入、0模型/Native）。文本句柄/学习范围门3项通过（1注入、0模型/Native）：错误侧目标拒绝、未知条目拒绝、同章节两补丁顺序编译、保存子任务后冷恢复父级、原件计数保留；其余10个Skill不变。前两次失败均为测试夹具，分别缺省查询未返回null、续验建表非幂等；原始失败保留，未作为产品错误。

真实事实修订Wiki已经返回13个主题，但topic-10仍保留0 BM错误，并新增topic-13写1 BM；仅标unresolved不足以消除冲突，仍不得发布。当前作者已停止两次缺锚点重复；完成工程门后只恢复这一作者，候选出来仍需上述事实审核，不能把编辑成功当策略效果。

## 真实后继

同原study追加一次作者，实际选择正确skill-10并追加一条activation_immunity条件策略；其它十技能不变，父级暂停于事实检查。详实验目录candidate.zh-CN.md与content-status.json。累计7调用/1465948 units；未调用独立评价，策略效果未证。已知Wiki0/1BM活跃冲突仍未解决，不发布、不冒称全流程完成。


## 2026-11-11 回合内实际决策对照

用户要求将完整回合学习所得的 activation_immunity 候选用于一个实际决策。先复用 Daybreak R4/r160 独立局面，以原版/候选版同状态、同规则、同模型、同随机种子对照；学习输入仍是战报2完整R3的98动作，评价的一步不冒充学习输入或整回合收益。此轮只检验正文送达、选择与公开理由的变化；两臂结果均保留，不自动发布。

已定位阻塞：slice249-product-branch-factory-v1 传入 digital_only，但 ticket20-human-agent-demo-fixture-v1 的 player1RuntimeOptions 漏传 physicalCustodyBySide；player2 已传。造成第一席伤亡/状态变动后等待实体同步，外层停 no_progress。修正唯一缺失的转发，同时保留原 human 默认和所有真实人工确认行为。验收从正式双席工厂→HostedOpponent→Native射击→下一动作→冷读；外部回复注入，不调用真实模型。脚本 verify-slice249-digital-custody-20261111.mjs；本轮红/绿分别保存，不重跑旧门。

候选消费边界：compilePostgameExperienceSnapshotV1 在 memoryCandidates=[] 时返回 null；branch factory只传 entries 与该经验快照，wikiRef是资产追溯而非正文提示。因而本轮只试已核对的Skill，旧topic-10/13矛盾仍阻止整份Wiki发布。没有删改原Wiki或原研究。

循环审查：postgame-learning-product-v1 已有方法→独立评价→版本选择→交替下一学习席位；request.configuration每轮仍来自固定definition.training，未把新实验轨迹交给下轮Wiki。须另补development回执转新学习episode，且不能把heldout结果反复喂回后仍称独立验证。RS原Trainer有反馈→编辑→再执行循环；RMV连续记忆有按决策区间回交，但实际策略效果尚未证明。

## 实际产品验收与对照启动

StarCraft T23/S249（2026-11-11T08:00:13.312Z）：完整R3 Wiki候选参与R4单决策A/B已启动。学习仍为战报2 R3 98动作；评价目录build/ticket-23-slice-249-strategy-round-live-20261111/activation-decision-ab，matrix=full-round-wiki-activation-decision-ab-v1，PID33863（以实际ps/结果为准）。两臂同真实Native射击前状态4418507ff5ca5177caaf5770b53c3e6030a867842d182404585e3a350e6d1ef5，同表/原Plan/模型/种子，仅Skill不同；每臂1自主决策，不证明整回合收益。来源由已保存Native两步精确匹配，未使用失败的直接apply恢复草稿；r160有伤亡分配待办，已排除。候选只读entries，memoryCandidates为空，整个Wiki topic10/13成本冲突仍隔离、不发布。

本次工程修复：双席工厂player1RuntimeOptions漏传physicalCustodyBySide，电子实验错误等待实体同步；已对称转发，human默认不变。执行器无进展时保存真实outcome/pause，避免finally关闭覆盖停因。digital-custody-product/red.json已复现3Native停止；green.json通过原3动作→第4后继→完成冷读，4注入/4Native/0真实模型，回放一致、原源不变、无实体待办。两次早期夹具失败与恢复草稿失败单列保留，未重跑已过门。

当前循环缺口：RW下一轮仍读固定definition.training，未自动把新开发实验Native轨迹交回Wiki；多轮调度不能等同“总结→实验→再总结”。RS原Trainer有反馈闭环、RMV有区间记忆回交，但尚无本轮真实有效策略产物；四路效果仍0/4。六步3/6限定工程交付，第4真实实验进行中，余第5混合/独立效果、第6报告；T23 33/36余S248/S249/S250。S248最近Daelaam R5Assault275动作、Daybreak R5Movement219动作，原进程活跃，不重启；聊天automation保持PAUSED。无代理/K3/安装/删除/提交。


## 本次真实决策发现并修复的输入缺口

第一对照4次真实请求均完成，零格式纠错，两边均Marine2 C-14→Kerrigan。但覆盖器正确判not_covered：默认只取procedure一条，新增第6条未送达。另原生Kerrigan剩9Wounds，空间模型投影和精简提示均漏生命，仅保留Supply伤亡阈值；旧模型因此混淆1casualty和1damage，Native实际4伤/无移除/无得分。不能把该对照算策略失败或成功。

修复边界：live-flash-decision-port-v1.compactStrategySkillSnapshot完整提供当前3份Skill的procedure，knowledge仍按需；player-spatial-observation-v1.modelObservation从viewer原值投condition，compactSpatialObservation同字段转发。缺值为null，不猜满血；不改规则/数值/策略偏好。首次、纠错、恢复重新请求经同makePromptArtifact；旧已付费回复不重解、不改历史。工厂额外压缩保存实际脱敏prompt供分析，不含凭据/隐藏思维。

red.json已通过共享实际prompt builder复现两缺口；green.json对同源证明新增正文和9Wounds均进入，当前product.json继续真实产品Planner→注入旧答→Action→Native→冷恢复，未通过前不付费。下一对照activation-decision-ab-v2将等待该门通过，同源/同seed/同模型/同两套Skill，仅改共用消费端。旧费用保留，不发布候选。

## 共同消费修复准出

StarCraft T23/S249（2026-11-11T08:16:44.086Z）：用户要求Wiki经验参与R4决策。首轮A/B已完成4真实/518566 units/预估¥1.31543，两边Marine2 C14→Kerrigan、4伤无模型移除；因新条目默认Top1未送达，结果inconclusive_strategy_not_covered，不计策略收益。并发现空间/提示都漏remainingWounds，旧理由把1casualty混成1damage，原生实际9生命。已统一修复：选中Skill的procedure全文进入；knowledge继续检索；viewer可见模型condition.remainingWounds/damage/shield/unitDamageMarker逐值转发，缺值null。

唯一红/绿门：decision-input-delivery-fix/red.json复现；green.json共享真实提示通过；product.json正式Planner→两次旧答注入→Action→1Native→完成冷恢复均过，0真实费用。已过physicalCustody门不重跑。真实v2两边均用新共用输入代码，仅候选Skill不同；目录build/ticket-23-slice-249-strategy-round-live-20261111/activation-decision-ab-v2，PID41092，启动08:14:59Z。通过门后才启动，待结果；勿重复启动或用旧首轮结论当有效对照。工厂现压缩保存脱敏prompt，原答/费用全保留。

旧Wiki topic10/13矛盾仍隔离，本试验只读Skill entries。RW尚缺新实验Native回流下轮总结；RS与RMV只有已验证工程能力，尚无本轮真实有效策略产物。六步3/6限定工程交付，第4进行中，余第5混合/独立效果、第6报告；四路效果0/4，T23 33/36余S248/S249/S250。无安装/删除/代理/K3/提交，聊天自动提醒保持PAUSED。


## 最终单步结果及剩余边界

StarCraft T23/S249（2026-11-11T08:26:28.397Z）：完整R3 Wiki条目参与R4真实决策A/B已完成。当前有效结果build/ticket-23-slice-249-strategy-round-live-20261111/activation-decision-ab-v2/{result,decision-comparison}.json，exit0，coverage=covered，retain_baseline，gain0；不要重启本试验。旧版Marine1 C14→Kerrigan10骰实际3伤；新版Marine2同目标12骰实际4伤，双方无移除/Supply/VP变化。新版确实读取新增procedure，实际查询attack_probability与占点，最终引用216分层样本预计5.31伤、2.78%击杀并讨论激活后反击；一动作不能证明整回合收益、因果或胜率。两臂同源且原房未改、回放一致。

已修3处消费工程：第一席physicalCustodyBySide漏传；procedure默认Top1漏新增正文；空间观察与精简提示漏逐模型生命。产品后继/冷恢复均过，已过验证不重跑。工厂压缩保存实际脱敏prompt。首轮4调用因正文未送达只作诊断；有效v2 6调用1079564 units预估¥2.652934，两轮总10调用1598130 units约¥3.968364。工程均0真实费用。可读报告wiki-decision-and-learning-routes.zh-CN.md，候选未发布。

未解决：新版Planner初稿仍有1damage=kill误述，Action概率查询后最终说法已纠正但未修订旧assessment（输入已有9生命，属于判断/证据反思交接）；整个Wiki topic10/13旧成本冲突仍隔离。RW未自动把新开发实验Native轨迹回流下轮学习；RS原Trainer反馈/编辑/再执行及RMV连续记忆/视觉仅有工程证明，尚无本轮真实有效策略产物。下一补经验回流与真实RS/RMV，再混合/独立效果/中文报告；不得把单步差异当策略升级。六步仍3/6限定工程交付，第4进行中；四路策略提升0/4，T23 33/36余S248/S249/S250。

最近S248 Daelaam R5Assault284动作、Daybreak R5Movement228动作，原进程持续，未重启；聊天automation保持PAUSED。无安装/删除/新代理/K3/提交。失败直接apply恢复草稿未用于任何结果。

