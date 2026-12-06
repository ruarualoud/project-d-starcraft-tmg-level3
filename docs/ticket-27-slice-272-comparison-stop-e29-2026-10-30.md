# C 比较审核停止状态交接（E29）

归属 T27/S272 P2/P5；不增加完成率。C 原 r15/e4573 不修改，不发真实请求，不重开 A/B。

## 具体缺口及施工合同

只读证据：当前作者已保存比较设计提案。`assessRosterComparisonValueReviewV1` 返回 stopped，下一次4/最多3；外层 cycle 却为 awaiting_owner，产品最终留下 NO_READY_WORK。不是网络失败，不是需要清计数。

| Producer | Consumer | 本次合同 |
|---|---|---|
| 当前来源绑定的作者提案＋既有比较审核窗口 | 共享 cycle assessment | 只有实际停止才投影停止；保留作者、来源、已用次数、上限及原审核标识。无批准、无新增恢复额度。 |
| 同一个 cycle | 产品状态页及执行停止记录 | 明确为比较未收敛；旧 NO_READY 作为历史保留，不伪造当前已有审核结果。 |
| 当前停止状态 | 后续调度／冷读取 | 不入队第四次审核，不改军表／Plan；重启读取不能把停止变成等待作者。 |

下一责任仍是策略作者，但本次不代其选择比较方案、不自动续费重审。真实提案只观察治疗保留，却要比较治疗与额外输出投资；缺少对另一收益的覆盖，不能把工程状态修复当成策略通过。

## 定点验证

`scripts/debug-slice272-comparison-stop-e29.mjs` 以原C为只读来源，隔离内存store走实际 Product Journey/Run，捕获停止状态、无派发和冷读取。为避免重演Native历史，仅隔离夹具不带事件回放；原work/引用/草案保留。Provider、Native、Builder新执行及原生产写入均禁止。增加错Plan来源负例，只复现这一个具体缺口，不运行已过门禁。

实际结果：

- [aAYnJb RED](../build/slice272-comparison-stop-e29-aAYnJb/result.json)：实际Product读取中，内层 stopped、外层 comparisonStopped=false，复现原缺口。
- [bh26h7 GREEN](../build/slice272-comparison-stop-e29-bh26h7/result.json)：修复后同一条门一次通过。实际Product读取为 comparison_stopped，给出3次审核和当前作者来源；旧NO_READY保留在previousFailure。调度不新增第四次审核／不改草案，冷读取保持，错Plan来源不冒充当前停点。0Provider/Native/原生产写。

只改两处产品文件：`roster-hypothesis-cycle-v1.mjs`复用当前提案解析器和审核窗口，投影实际停止；`roster-decision-product-journey-v1.mjs`消费该停止细节，读取时保留原失败、后续执行记录不再误报结果审核阶段。未修改原C的workflow/journey文件，原字节核对一致。

本门证明停止状态与调度一致；不证明C比较设计合理、下一真实模型会收敛或正式Plan可用。未自动续审核，A/B及D停点保持。

Harness记录：harnessLoopUsed=true，targetGames=starcraft-tmg；本门无prompt/模型/原生工具执行，agentDecisionEvidence为原C已保存比较设计；trainingTraceCandidates=0。准出回退条件：实际停止被再次报告为等待、或冷读取派发额外审核；不得以状态通过替代比较内容审核。

## 受控续审的来源交接（追加施工）

用户已允许一次作者修订和一次复审。进一步读取原件发现，第三轮r13审核的总标签虽supported，`decision_opportunity_cost.requiredDecisions`仍要求作者选出具体合法替代单位，因此并未准出；之后r14/r15修改公开摘要/部署，当前提案已收到历史进展，但尚未解该选择。

具体接口缺口：显式恢复仅接受当前rejected，或`history_delivery_required`的旧审核；当前`stopped`＋最后审核`superseded`＋反馈已交付的组合被误拒绝。补同一恢复入口，不新增自动重试。只允许当前来源绑定提案、同周期最后审核、事实域未变化、窗口确已耗尽、有明确未过义务以及用户独立授权；其它旧审核/错稿不得恢复。保存当前稿绑定、最后审核引用和3次旧计数；只入一个作者，第4次为唯一额外审核，重复授权幂等。

追加门仅运行`--continuation-only`：实际Product恢复→作者请求实际收到r15全文与旧未答选择→Provider前停→冷读取；旧状态门不重跑。真实请求等待这段通过。尚未验收。

追加门实际RED [4w9dF4](../build/slice272-comparison-stop-e29-4w9dF4/result.json)先命中更早的`ALREADY_AUTHORIZED`：存在r14、已superseded的旧授权及其调查子作者，旧授权没有覆盖当前r15，也没有第四次审核实际完成。不是把旧授权偷偷重置；新用户已明确授权当前稿一次，所以只允许所有旧授权已失效、当前无授权时以新ID入当前作者。同一当前稿授权不能叠加，旧授权原件保留并列于previousAuthorizationIds。

共享源修复仍限`roster-hypothesis-cycle-v1.mjs`：识别最新superseded审核＋当前stopped提案，保留原3次并构造第4次上限；复用既有historyRecoveryVersion1和comparisonProgress合同，不另造恢复流程。

[iQwlAz](../build/slice272-comparison-stop-e29-iQwlAz/result.json)已通过实际Product授权、旧记录不变、窗口3→4及重复授权幂等。作者输入尾失败是夹具只给空labDescriptor，缺原生能力描述，并非生产又缺工具。已用当前C保存的实际工具合同／参与方原件补夹具，只从保存的continuation-checkpoint续作者请求与冷读取，前段不重跑。

尾项4a3pvx进一步暴露夹具把规范化对象hash当成产品原JSON字节地址，重复保存参与方时触发身份冲突。修正仅限隔离store，按产品JSON字节寻址并保留原引用，不改生产hash或任何原件。按用户已有“明确修复后允许追加一次”的授权，最后[6xkrYR](../build/slice272-comparison-stop-e29-6xkrYR/result.json)尾项一次通过：实际作者请求包含当前完整r15和未答替代选择，Provider前停，冷读取无重派发／改稿；0Provider、0Native、0原生产写。已通过前段不重跑。

真实C随后通过现有Product Journey恢复接口，以独立授权`user-authorized-C-r15-author-and-review-20261030`绑定最后审核5f26cd76，仅入当前作者修订和一次复审。启动控制器PID19033，日志`build/slice272-product-generation-v645-4NftZx/runtime-e29-author-review-1793334915907.log`；不会自动启动对局。最终修订／复审结果以保存原件为准，工程门通过不等于策略通过。

## 本次真实修订与复审结果：未收敛，已停止

原C从r15/e4573推进到r15/e4628，军表和Plan的draftRef仍为`0384f27b4767aef4e5f14f2e929935f366f0f4b25328454f216d669a44386be3`。PID19033和复审单步控制器PID24636均正常关闭，无pending。共享状态读取为`comparison_stopped`、4/4、nextAttempt5、automaticRetry=false。没有第五次审核、Native候选审计、改表或对局。

| 步骤 | 实际输入／行为 | 保存结果及结论 |
|---|---|---|
| 产品恢复 | 当前r15、最后同事实审核5f26cd76、用户独立授权 | e4574，只排一个当前作者；保留原三审和历史授权。 |
| 作者首次回复 | 读当前组件用途、旧替代非法回执、部署描述；提出移除第三Medic、增加小型Goliath及三升级 | reply `7c1c69e`。选择具体，但用optional_probe编号直接授权事实调查，合同拒绝；补读4项保存证据。未实际审计Goliath。 |
| 作者确认 | request `3494a8c9`已带补读正文和明确错误：需为新候选合法性新增独立事实问题 | reply `a9427f47` / result `e83cb84d`。作者没有新增该事实问题，改成redesign，把具体选择退给“设计者”；正式设计仍未指明合法替代。 |
| 唯一追加复审 | `decision-value:d22ec8d752449552823c`；补读4项原件后确认 | result `5cb34719`，三个检查均requires_revision：缺具体合法替代；只量化治疗保留却要比较治疗／输出；反驳分支不能从单侧指标推出输出更优。 |
| 停止 | 只读共享cycle assessment | 当前来源绑定4/4明确停止；没有把evidence_ready误当策略通过。六个普通最终审核虽被现有Run排队，本轮没有执行。 |

本次C共4个真实Provider请求：同一个作者步骤2次、同一个复审步骤2次，含证据补读后的确认；合计609,627 provider units，Provider延时65,384ms。费用沿原账累计，不清零。所有原始请求／公开回复／工具证据保存在原C目录，报告不导出隐藏思维链或凭据。

### 对失败原因的准确判断与下一工作

1. **来源交接修复有效，但策略提交没有完成。** 当前完整Plan、旧审核、未答选择都已到作者，工程产品门和真实请求均有证据；不能继续把本次失败说成丢Plan或网络。
2. **分类转换使有用候选没有进入查询。** 首次回复把“可选比较”的问题编号当成可执行事实调查；纠错要求新增“该具体候选是否合法”的独立事实问题。作者没有完成转换，改为把责任转交另一个角色。此处需要在现有比较控制合同中明确作者选择、选择所需事实、实验设计三个动作及其可执行交接；不能人工补合法性或把可选比较整体升级成发布必答事实。
3. **redesign被当成结构化设计提交，但文字仍在要求别人设计。** 本轮设计字段继续沿用单侧保留指标及旧宽泛取舍。下一工程应对这个已保存正常结构／语义未完成实例做定点注入，确认到底是操作职责描述、草案继承还是结果验收缺口；不得先开第五次模型纠错试运气。
4. **审核没有证实新策略更优。** 第四审重新指出前几审已讨论过的测量范围问题，不能称新增真实规则缺口，也不应每轮扩大要求。需保留前后检查差异，先约定比较能回答的选择及未定结论边界，再恢复模型。禁止强制改表或凭“合法满分”冒称策略提升。

本轮代码diff范围：共享`roster-hypothesis-cycle-v1.mjs`中的当前提案受控恢复；此前停止状态投影在`roster-decision-product-journey-v1.mjs`；定点脚本增加可恢复的隔离尾项。没有修改Rules、Builder数值、原Plan或任一模型原回复。工程验收通过与真实策略未通过分别记录。
