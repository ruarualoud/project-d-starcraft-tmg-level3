# T27 / S272：C/D 输入与纠错职责修复（E68–E69）

## 范围

遵照用户“先修 C 和 D，工程单步通过后再调模型”。保留 C r21、D r24、所有原请求/回复/旧账及审核异议；A/B只读、旧B暂停。无新对局、安装、清理、子代理或提交。正式产物仍2/7，相关剩余4 Slice，不据工程门宣称策略优越。

## D：预算数量合同 E68

真实请求7b9628acbfcbd1c4de3765b9af9780207f7f9ab9f8f9745369bbb738798a78c0，回复b79684d43cc3347649f70f301bc7230d5a6ea9bf2a84365fa0cf6748cfa6a536。Plan原句“The 90 unspent vespene”正确；提取器误填vespeneSpent=90。NumericFacts仅拷summary，字段枚举缺剩余额/上限，造成伪作者矛盾。

修复：两种Builder展示共用原生预算字段选择，保留原始有理数；库存通道按实际numerator/denominator精确转换并保留来源/转换记录。已花、剩余、上限有独立字段与语义。仅对明确、单一资源和单一会计含义的词组检查字段错配，退回提取器，不改原句/数值/Plan；模糊句不由Host猜测。语义检查不是完整自然语言正确性证明。

工程记录：

- kDV0Ca：修前RED，真实90余额在NumericFacts丢失。
- 1S1nmP：第一修后验证发现原生余额是900/10，夹具原先误期望number；同时库存展示需明确转换，修正源转换和夹具保留原生类型要求。
- KNNURD：唯一最终GREEN，真实原件→新产品请求→明确工程注入→Host核对→保存/冷恢复。真实错字段回提取器、正确余额匹配、真数值矛盾仍拒绝、原断点/回复不变。真实Provider/Native/原生产写均0。

验证脚本：scripts/debug-slice272-budget-fields-e68.mjs。已过不重跑。

## C：声明完成状态与修改权限 E69

真实损耗审核66b6f347承认当前Plan已声明累计损耗3/6/9及fallback，却又列author_decision询问是否打算这样。原总指令已有authored_choice分类，因此这次有模型误分类；不能简单归因于缺规则或缺模型能力。具体输入缺陷：损耗辅助投影省略原生Plan的lossBudgetStatus=declared，仅给resolutionOwner=plan_author，混淆归属与待办。

修复：投影显式复制声明状态、口径是否已声明，使用choiceOwner表示修改权；明确声明不等于策略质量获批。保留真实缺口与未来条件。通过现有产品enqueue入口仅安排失败combat_and_losses域的下一轮检查，携旧异议和当前原稿，不重新让作者声明同样内容，不重复已过组件/连续性。旧审核不覆盖、不自动改成通过。

工程记录：DHyKoB修前RED；修后同产品限定重审/结果保存/冷恢复正在执行，未通过前不发真实C/D请求。

## 涉及文件

- packages/roster-strategist/roster-builder-candidate-facts-v1.mjs：原生预算投影。
- packages/roster-strategist/roster-inventory-claims-v1.mjs：字段语义、精确数量/来源、错提取回交。
- packages/roster-strategist/roster-loss-budget-basis-v1.mjs：声明状态投影及具名限定重审。
- scripts/run-slice272-cd-contract-recovery-e48.mjs：薄控制器接既有产品enqueue。
- 两个具体Bug脚本及本报告。

D仍有真实的战术卡机会成本理由不足；C/D整体未准出。该修复不能把这些真实异议清掉，也不能证明生成已经稳定。

## 工程门最终状态

E69 amSoHq GREEN：同Product真实C声明→只重审失败域→明确注入分类→正常来源核验/保存/冷恢复；0真实Provider/Native/原生产写，旧审核/原Plan保留。E68 KNNURD保持通过，不重跑。两组启动同版控制器，准备各一真实步骤。

## 修后真实同产品结果

两项工程门通过后才各发送一次真实请求。原C r21、D r24均保持，模型回复未经手工修改。

- C：combat_and_losses:round2，原异议在来源核对后改列authored_choice，requiredData/requiredDecisions均空，未来伤亡保留future_condition；没有改表/改Plan、没有要求重做实验。结果3f0fc75e6e583c0e5fc88ada56062df3d8092e9eefa03c60b5abb7d11d4d2ad9，原回复dea0b036d181beb472848200b73f71b5ca12425fa3600ae84d8c3208b21de9d3。该域conditional通过，不是整稿批准。
- D：原component_choices:check:1恢复成功，模型自己选择vespeneUnspent=90，Host对Native900/10精确核对；26/26提取断言匹配，0必要未解。结果02e6257bd09ad70e9f191185758d3d4674d85c16fc680095764d7c99f4dda26c。只证明本次库存检查成功，不独立证明提取完全性或策略质量。旧2次失败与费用保留。
- 新增真实用量：C输入79,900/输出990，D输入8,900/输出2,173，共91,963 units；Provider报告延迟分别10,819ms/9,012ms。账本按原实际记录累计，不清零，不把Provider延迟当全流程时间。

本批2项具体阻塞均解除。整体仍2/7：C新军表计分/地图/对手三个域尚未完成；D仍有实际“其它气卡只加槽位”的错误取舍前提及其它未完成审核/必要联合控制问题，不得因库存通过而忽略。原单单位八腿不重算，已过门不重跑。下一按当前工作项处理这些真实剩余问题。两控制器完成后关闭，原断点保存；开发目标未暂停。
