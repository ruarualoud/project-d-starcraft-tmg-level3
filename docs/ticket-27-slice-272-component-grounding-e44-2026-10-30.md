# E44：组件事实与战略取舍分别审核

T27/S272，P1/P2/P5。原C r16/e5487，当前军表和Plan真实提交；不是正式准出。

## 失败证据

作者三次请求经两批读取（16项、9项）提交r16，正式稿d629799e。军表未变，修改componentPurposes/publicSummaryText；当前第三队Marine升级数组为空，但摘要沿用了“全部拥有完整升级”的旧错误。组件复审954a5d7d仍给conditional，并再次将“额外战术卡必定替换原卡”作为战略取舍依据，没有独立核验这条限制。旧请求已经交付实际军表和Builder单位升级列表，不能声称缺数据就是唯一原因。

## 合同与改动范围

- 生产者：同产品当前军表、Native审计、冻结卡规则、当前Plan叙述。保留旧作者和审核原件。
- 消费者：现有component_choices审核角色，增加两个明确静态事实义务：当前所选单位/组成/装备与叙述一致；被采纳的购买限制与相应规则或具体候选审计一致。目录中存在的能力不等于已购买；总预算合法不等于某个追加候选非法。
- 静态事实检查不能用conditional代替supported。未来对手/收益的不确定性属于原有战略检查，不能豁免当前装备或购买限制的真假。没有宣布所有自然语言错误均可由代码识别；模型判断仍需实测。
- 新生成审核使用新合同。已经付费完成、缺这两条义务的当前组件审核，在下一产品resolve时追加同域新轮次；原轮次/回复/费用不改。已排队或在途的旧审核不篡改，达到三轮上限不自动扩额度。其它领域不因本补丁重排。
- 作者可补事实、修订Plan/军表、或有依据保留。不得由Host指定买卡、强迫花气或修改原模型文本。

## 工程准入

使用原C真实workflow的隔离内存store及只读原件，从Product Run复现旧“已通过”的组件域没有静态事实义务；修后仅排新组件复审，检查实际下一请求同时携带义务和当前无升级Marine事实、原四项审核问题仍在、冷恢复不重复排队、原调用/草案/原生产字节不变。0真实Provider/Native。不重跑E40–E43。

工程门通过后才用同产品真实请求检验评价器是否识别这两个反例；若仍误通过，保留失败并停止该评价循环，不靠修改标签批准C。

## 工程结果

具体RED `build/slice272-component-grounding-e44-cFXgQy/result.json`：同Product resolver把旧conditional审核当已完成，未产生两条静态事实义务。修两处产品文件（readiness与review-data-questions）后，唯一GREEN `build/slice272-component-grounding-e44-XstIcy/result.json`五项通过：同域追加第二轮且旧四项保留；旧在途/三轮止点不改写或清零；真实下一请求携当前第三Marine空升级列表和两事实检查；静态conditional不能通过、原战略conditional可正常通过；冷恢复不重复排队、原稿/调用/费用和生产文件原字节不变。0 Provider、0 Native、0生产写。

原C旧PID20840已closed/exit0，r16/e5487/pending0。PID52868从同一原工作流加载新代码，日志`build/slice272-product-generation-v645-4NftZx/runtime-e44-component-grounding-1793362289342.log`；初始化后先resolve，仅组件第二轮。其它五域尚未调用，不借工程绿灯宣称C准出。两个静态事实仍由真实审核判断，代码只保证它们不能被总体战略结论替代。

## 真实验证失败：不能将工程通过当作语义修复

原C第二轮实际读取11项后提交812cbcf5，共2调用184605units、21573ms Provider。新selected_inventory检查明确写出了第三Marine升级列表为空，却依然声称摘要一致并给supported；摘要实际保留“all with the full … set”。购买限制检查把“would displace”重新解释为纯战略判断，也给supported，没有独立证明这条前提。无新候选审计，因此不反向编造“追加一定合法”的结论。

确定性分项准入已生效，但同一大请求的语义评价仍误通过；E44未达到真实修复目标。原C r16/e5545/pending0，正式稿不变，其余五域未调用，未批准C。PID52868在边界关闭，不再用同一输入盲目第三审。真实反例及精确来源保存在`build/slice272-product-generation-v645-4NftZx/e44-live-grounding-counterexample.json`；旧原文/费用不改。前段作者+旧审核5调用747755units/90322ms，本新审核另2调用；本阶段合计7调用932360units/111895ms Provider，非墙钟时间，不重置旧账。

下一P2/P5拆分设计见[E45](ticket-27-slice-272-atomic-review-workflow-e45-2026-10-30.md)，尚未实施。应先独立小上下文事实检查，再由Host聚合实际结果；不能只增加更多提示语或将“作者写了理由”再次当作事实证明。
