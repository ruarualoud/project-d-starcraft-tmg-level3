# T27 / S272：资源取舍的完整规则来源（C27）

## 范围与结论

本轮按用户要求修 B 并推进 C/D，不重新解释已回答的问题。修改属于 P2 来源投影、P4 作者判断、P5 审核；不是新规则、强制花气或 Host 代选卡。

已发现的具体反例：C r13 的作者和组件审核都把 Builder 菜单当成完整卡牌能力，声称可负担的卡只有扩槽作用，因此保留55气。这项结论不能认作有效机会成本论证。

- 原菜单：`0b46d7cb2bc8dec9e9bb66ddf4ccbe1af7d8ffbe4f6e2e75a54a506ae58a0b36`，只有费用和槽位。
- Dropship完整冻结来源：`8193a4e722eb180bac7d9025753e587256fce429274b4aa8906f40a10df1efd8`，实际包含返回预备队和回合末部署能力。
- Proxy完整来源：`04a64ac576175ca109126c8d7af2aa5daea1a81e43cecefbb6b1b88068843048`，还有移动及侧边部署能力。
- C错误放行审核：`2cb8423f1b87d33f2eaca4a2e3c1474547bec0fe86bfe73fb1de029ec8b9c576`。保留原件，不能把它列为策略质量通过证据。

## 工程改动与定点证明

`army-builder-query-port-v1.mjs`统一声明菜单包含和遗漏的维度；新菜单带同源coverage。`roster-workflow-read-role-v1.mjs`对旧冻结菜单也投影相同边界，并给出当前目录中完整卡牌原文的精确读取入口。原始菜单、源字节与旧付费请求不修改，导航不冒充已经读过或已经执行。

实际反例红绿：`build/slice272-menu-source-coverage-c27-6cXJ2U/result.json` → `build/slice272-menu-source-coverage-c27-CqWWYD/result.json`。只各跑一次，验证真实来源和真实角色的出站请求；0 Provider、0 Native、0生产写入。已通过不重跑。

证明边界：这证明事实边界与来源可达，不证明模型已正确采用，更不证明应购买某张卡。卡牌执行、支付、条件仍须原有规则工具判定；不凭卡牌介绍保证可执行收益。

## B真实复核

原accepted B保持不动。隔离目录 `build/slice272-resource-review-c26-Gvt0fO` 保留全部旧账。

诊断入口先前错误地直接用磁盘原始状态创建审核，漏掉由 `core.inspect()` 派生的当前材料资格，导致未交付组件/损耗区块。已改为与产品相同的inspect投影，并在模型发送前检查这些区块确实列入输入。`input-preflight-v2.json`记录完整列表。

新真实审核 `b81f7453739f041093fa17e180088396a99c081776b56b9ec97e4121f0ab79bd` 读到了所需Plan及卡牌来源，判定作者取舍仍缺失，需要修订，不是必要事实查询。该输出把预算比例误写成“150/2000”，所以不能把整份结果称为数值准确；此问题另作来源数值投影修复。累计7次已付费请求、163057 tokens，其中本次修正输入后新增2次；无未知费用，尚未重新接受B。

### C28数值与作者回交

`roster-workflow-readiness-v1.mjs`现在保留原生分数，并由工程统一投影`vespene.amounts`：limit200/spent150/unspent50。旧v2排队任务在生成新请求时也使用同一投影，原请求不重写。真实B反例`gsfybv` RED→`CJWUFt` GREEN，一次红绿，0Provider/Native/生产写。没有改掉旧模型文字冒充正确。

B修订入口`run-slice272-resource-author-c28.mjs --arm B`使用同产品`openDecisionWorkflow`、作者、工具及Native写入，把原accepted表/Plan仅作为明确标注的修订基线，输出到独立`slice272-resource-author-c28-g4Gtou`；不是空表新生成或新接受结果。首次启动因旧B没有新格式环境快照而退出，0模型调用；已改为使用与原产品客户端相同的冻结配置读取，错误日志保留。当前最新启动77457，到首个真实作者提交即停点观察。

C原Run已通过同一产品`requestDecision`保存`resource-source-c28:C:r13`。真实新回复`f3ab77ab2113524a7bb8a2a34896640609a6b82b36e7a5c5bcb761b8f13fb224`明确读到Academy、Armory、Tech Lab、Factory实际能力，并主动承认旧Plan只看槽位的前提错误，随后请求当前Plan和审表原件准备改写。这是材料被采用的证据，不是最终修改或策略更优证明。

## 实际推进与限制

最新实际修订：B首分支g4Gtou的initializeDraft(plan)未带原Native审表绑定，resourceAllocation为空，2次139567tokens后只给无效retain；保留且不续。入口已修为独立分支复制原checkpoint、硬链接不可变payload，保留所有任务计数和证据，不复制acceptance。FQEHDv真实请求726eea16…有完整资源合同和200/150/50，作者实际提交r6。原B未改，新版本尚未正式通过：理由把“当前已选集合没有更多气费项”扩张成需要替换且会破坏满矿，未评估真实可追加卡牌。现在只复核资源理由，并走产品resolveFinalReviews回作者，不以写入成功当策略正确。

C已提交r14，但新实验依然用Medpack use/omit解释第三Medic矿物投资。合同解析一致不等于两种选择相等；同cycle三次价值审核后第四次被停。NO_READY_WORK是外层未呈现具体停止原因，不是网络；保留停点，不盲重启/清计数。D已r18/1720矿65气，7单位，尚缺280矿并继续。

截至B资源复核启动，本轮B三个隔离过程累计12次付费/840873tokens/未知0：7次审核163057，错误修订2次139567，正确绑定修订3次538249；后续继续累积，不是全项目总账或零成本。

C到r13，2000矿/145气，卡牌理由需要上述纠正；D到r16，1550矿/65气、7单位，实际新增小Marauder和小Marine。D的错误单位ID被现有流程拒绝后，作者自行按分支候选的真实ID重提并成功提交，未手改军表。

截至记录：正式2/6，不将B/C质量缺口包装为通过；T27 5/6，T23 33/36，相关余S272/S248/S249/S250四片，新局0/12。E/F未启动。原C/D安全排空后同版原目录续行；最新句柄以CURRENT_WORK及实际探活为准。

## Harness记录

- 输入：原冻结预算/卡牌、实际Plan、原出站请求及审核反例。
- 动作：菜单范围同源投影、完整原文可查询入口；不修改策略Skill或规则裁定。
- 观察：真实请求包含同源coverage；实际作者采纳仍待后续证据。
- 裁定：局部门禁通过不等于语义收敛；错误放行保留为反例。
- 训练真值：false；没有对局、胜率或策略更优结论。
