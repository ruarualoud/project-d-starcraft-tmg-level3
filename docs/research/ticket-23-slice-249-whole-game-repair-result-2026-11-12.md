# 末回合工程修复与三路整局学习交付

Ticket 23 / Slice 248–249。T23仍33/36，剩余248、249、250。本轮范围内的共享规则口径和整局材料交接已完成工程验收；真实Wiki已形成候选，策略改善尚未证明。

## 1. 修复结果

| 项目 | 修改与实际证明 | 边界 |
|---|---|---|
| 最终回合无限Supply | 统一普通部署、特殊入场、Protoss非边缘部署和预游戏查询的Supply投影；无限不再回落0，有限0仍受限。保存R5状态红例复现后修复；实际Planner部署域已包含Marine4。 | 只纠正Supply资格，不能代替几何、时机、特殊单位上限或标记控制Supply。 |
| 不存在的下一回合 | 冻结任务回合数与Native终局标志成为共享时间窗口。关系图、静止/移动火力、队形查询、玩家空间观察及Planner/Action精简输入接入。 | 几何上够得着不等于来得及执行；未知任务长度保留unknown。当前回合尚可执行的威胁仍保留。 |
| 全局学习资料 | 两局完整前缀与续局按真实Native回执连续绑定，保留所有动作、任务、军表/卡牌、坐标、公开理由、Plan版本和结果。 | 不把预测当事实，不从结果编造意图，不输出隐藏思维链。工程污染范围明确标记。 |
| 跨回合Wiki修订 | 真模型第二回合同名条目related旧版本，被自引用检查误拦。Host去掉冗余related边并记录归位，版本历史仍保存，真实自矛盾/合并冲突继续拒绝。 | 原答、三次失败、turn和费用均保留。产品从原答恢复到第三回合，没有重买第二回合。 |

Supply与时限的产品证据是：隔离R5工程控制场景实际求解并Native部署；原产品Planner→Action→Native后继；冷恢复复用原结果。**原Daybreak有地形局面的有限搜索没有找到Marine4落点，不能据此宣称全域无位置，也没有声称本次已证明该原位置必然可部署。** 无地形控制只验证额度到执行的工程接线，明确排除在学习配置之外。

## 2. 整局输入和方法分工

- Daelaam：149前缀＋311续局＝460有效动作，五回合分别63/91/109/108/89，终局14:8。
- Daybreak：114前缀＋280续局＝394有效动作，五回合49/63/94/98/90，终局8:4。
- 每个动作均保留公开决策材料；原生事件为事实主轴。Plan全文按版本去重，动作引用对应版本。
- 两局原件不改；当前三路新配置共用完整Daybreak学习材料。已读Daybreak不再作为这轮独立评价集；预定独立窗口是known-enemy/r208，来源隔离包括旧前缀。

| 路线 | 实际消费入口与工程证明 | 本轮真实状态 |
|---|---|---|
| WikiSkill/RW | 先全局任务/军表/计划概览，逐回合阅读完整动作事实并增量保存Wiki；所有五回合读完才交作者改Skill。未读来源引用拒绝；冷恢复不重复买已读回合。 | 已完成5个Wiki版本、20次条目写入（含修订），作者读取后形成1个追加式策略候选。 |
| SkillOpt/RS | 完整394动作概览与五回合结果进入原Trainer分析器真正读取的conversation.json；保留原迭代编辑→执行→反馈。 | 新整局配置已登记，尚未运行这轮真实优化。 |
| Memento2＋VISTA/RMV | Meta实际收到整局索引和结果；Memento支持显式round_end/match_end并传给原Native执行器，旧action_window默认保持。新视觉素材按真实回合末截图绑定；记忆仍来自实验实际反馈。 | 交接/恢复和窗口配置已通过；本轮新的完整回合真实学习尚未执行。 |

通用反思合同要求模型自行挑选「目的与结果的差距→候选解释→条件假设→可区分的实验→修订或保留」。没有注入必须进攻、必须占空点等结论。有限搜索、工程异常和随机结果都不能冒充优劣证明。

~~~mermaid
flowchart TD
 A[两局原生动作与完整前缀] --> B[整局索引：任务/军表/计划/公开理由/实际结果]
 B --> C[Wiki逐回合累积知识]
 B --> D[SkillOpt原分析器与反馈]
 B --> E[Memento记忆反馈＋VISTA场景/视觉]
 C --> F[模型提出条件性策略候选]
 D --> F
 E --> F
 F --> G[核对事实及适用范围]
 G --> H[修复后规则器执行替代分支]
 H --> I[实际结果反馈与再总结]
 I --> F
 G --> J[独立场景评价与版本选择]
~~~

## 3. 真实Wiki首轮结果

原研究whole-game-RW-20261112-v1已完成五回合阅读及作者修订，驱动exit0，停在development_experiment边界。库的running表示研究可继续，**进程已退出**；不能据此报告它仍在执行。候选隔离、未发布。

模型自行提出：Hold Position后期应比较稳定守点的边际VP、摧毁敌方Supply的VP和最终预备队损失；当原点已稳定时，继续堆兵是否有额外收益，应与其他合法用途比较。它给出守点、火力、争夺对方标记、部署预备队等条件分支和对手反制。这个产物比仅有规则纠偏更接近可实验策略，但还不是胜率提升证据。

候选中的任务参数与冻结任务一致，终局预备队处理有Native实现；整篇文本尚须独立事实审核（包括概率描述、即时胜利/终局交互、Supply口径），且R5历史工程缺陷仍要求修复后反事实。不能因为候选生成成功就直接进入发布。

可读候选：[candidate.zh-CN.md](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-249-whole-game-20261111/live/RW/candidate.zh-CN.md)。完整语义原答：[candidate-public-choice.json](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-249-whole-game-20261111/live/RW/candidate-public-choice.json)。

本轮9次真实调用全部有回执，2,292,081输入＋19,557输出＝2,311,638 units；包括修复前两次额外自关联纠错。按仓库冻结非高峰费率、全部输入未命中缓存估计上界0.35555美元；以7.2仅作换算约2.56元，不是实际账单。恢复本身未增加作者调用，工程验证0真实模型费。

## 4. 对应工程验收证据

只执行本次改动相关门；没有重跑全量。

| 文件（均位于本轮build） | 结果 |
|---|---|
| green.json | Supply、R4/R5/终局/未知任务口径通过 |
| terminal-product-result.json | 实际Native部署控制、Planner/Action后继、冷恢复通过 |
| actual-planner-consumer-audit.json | 实际发送prompt中的无限Supply及最终回合字段可读核对 |
| whole-game-remaining-result.json | 外层五回合后继、来源隔离、SkillOpt消费、VISTA Meta保存与冷恢复通过 |
| whole-only-product-result.json | 无旧小片段依赖的整局起步→五回合→作者→评价边界；Memento窗口通过 |
| wiki-self-link-red-result.json / wiki-self-link-green-result.json | 真实误拦复现；原答重消费、历史保留、后继与冷恢复通过 |

验收过程问题保留：一个外部55秒执行包装超时，在已存第三回合断点继续，未重跑已过回合；控制场景夹具曾误写state.terrain而非state.board.terrain；另有缺失测试端口与余项夹具问题，均修正后只完成未过项。真实模型自关联误拦另有红绿证据。不得写成首次全绿或将工程夹具视作真实对局。

## 5. 主要代码范围

- 新共享投影：rule-atoms/official-deployment-supply-projection-v1.mjs、official-match-horizon-projection-v1.mjs。
- 普通/特殊/Protoss部署适配器；tactical-relationship-graph、legal-formation-search、player-spatial-observation、live-flash-decision-port的实际消费者。
- 新postgame-whole-game-evidence-v1及development-feedback、learning-assets、source-partition、scenario-review-runtime、wiki-navigation。
- postgame-skillopt-product-adapter、vista-evolution-runtime、slice249-memento-product-trainer。
- 直接相关复现/产品验证脚本、只读整局导出器和三路配置生成脚本。

## 6. 剩余交付

本轮修复与全局资料补充已交付。剩余学习效果工作：候选事实审核→修复后开发实验与反馈→三路新整局真实实验→混合及独立版本选择；沿用原S249，不另造已完成Slice。S248仍需产品验收收口，S250仍是最终交付。策略效果仍0/4，不能把工程通过折算成策略通过。

证据目录：[本轮build](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-249-whole-game-20261111)。配置：[三路汇总](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-249-whole-game-20261111/registered/summary.json)。无新代理/K3/安装/删除/提交，聊天提醒保持暂停。

## 追加：Memento真实消费边界完成

收尾时发现horizon helper已过，但原训练器漏赋值。已从外层RMV产品入口复现ReferenceError，改为唯一共用投影赋值，未靠新增prompt修补。最终[memento-horizon-green4/result.json](/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-249-whole-game-20261111/memento-horizon-green4/result.json)通过：18个外部模型答复注入、0真实模型、10个隔离Native动作、3次实际反馈，达到round_end/终局，冻结policy并进入父级VISTA后继；冷恢复复用原policy且不追加模型/Native。

余项中三次测试失败分别来自新来源未登记、Pass测试策略不能操作激活中途、换源后文件路径残留；按既有明确修复后一次补验授权完成，失败证据保留。最终采用先前已通过实际决策入口的真实地形R5 Movement Native-after-Pass状态；中途尝试还原的r273草稿hash不符，未写入有效来源、未用于验证或生产。当前工程控制来源和所有测试库均不在正式学习配置里。

Memento本轮只证明新窗口与已有真实反馈/父级/冷恢复的执行接线，不能把工程注入策略当成数值学习收益。新RMV真实学习尚未启动。当前全部本轮修复门已收口，实际效果仍待三路及独立实验。
