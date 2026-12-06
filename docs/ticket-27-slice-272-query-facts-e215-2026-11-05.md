# T27/S272 E215：查询回执的统计正文交付

归属P2/P3/P5，正式P0–P6仍3/7。当前真实问题：D/DS来源复审claim:1两次未过；第一次是场景条件超出引用证明，作者已收窄。第二次是原件有统计值、审核摘要没有正文；不能把两次都说成同一错误或重算火力。

## 本项合同与实现边界

原件56c6da2c、706b6aac的queryReceipt.result含约670KB samples与约350字节estimates。共享投影仅保留完整小顶层section，因此整个queryReceipt被省略。查询目录仍可读取，但把短数值藏在大样本父对象后导致额外查证和错误回交。

明确区分责任：复审模型拥有精确读取能力，却没有读取该数值正文便返回needs_evidence，这是一次模型取证遗漏；工程把短统计值随大样本省略是可直接消除的诱因，不能把“模型本来能查”当作不改进交付的理由。此次不批准该旧needs_evidence、不篡改其理由，不自动把未读事实判为正确。原第一次场景条件超证据与此次统计正文缺失不同。

| Producer → Consumer | 本项改动/验证责任 |
|---|---|
| 原Native queryReceipt/result → source-facts | 同一查询响应封装内，逐字段保留完整小正文和精确指针；大样本保留索引，不复制全文；值/分母/范围/策略/失败状态一起交付，不重算或生成结论 |
| 新投影/旧索引 → read-context → 实际角色请求 | 共享投影版本升级；已有旧索引从已注册原件补充；不修改旧付费请求和旧原件，不把局部正文当全源读取 |
| 实际请求 → citation-delivery | 只认可真的交付且与对应原件逐值相同的片段；不同原件或错误数值不授予引用；补充节点与直接索引同规则 |
| 正式Product → 后继请求 → 冷恢复 | 原D停止边界的隔离副本，捕获实际后继请求；0真实Provider/Native，无新审核结论或Plan修改；保存后的冷恢复不丢该输入 |

模型仍决定结论与取舍；Host只搬运已存在的确定性事实。没有增加实验或审核角色。此项不保证原场景满足6–8英寸、对手反应或整场策略；这些仍按各自原证据判断。

## 验证计划

先以原两份Native回执复现统计正文缺失；修共享投影和引用消费后一次定点验证实际请求与冷恢复。已通过旧门不重跑。原D/DS15777已安全停止，原回复与费用保留；其他现有计算不因观察超时重启。真实恢复须等待本项受影响产品路径通过。

## 实际源修与初步结果

- `roster-experiment-source-facts-v1.mjs`：共享projection v10/structure v6，为标准queryReceipt/result封装生成带精确指针的完整小字段；不按单位、武器或胜负写特例，不展开大样本数组。旧索引由既有read-context版本检测补充，不修改不可变原件。
- `roster-source-citation-delivery-v1.mjs`：直接投影、旧索引补充与先前读取摘要共用逐字段原件比对；仅授予实际展示字段引用，不授予整个大源或伪造值。
- `roster-workflow-read-role-v1.mjs`：准确说明显示片段就是字段正文、大样本仍需读取，不改变策略要求或增加角色。
- `build/slice272-query-facts-e215-qnmaBY/red.json`明确复现0.55859375被摘要遗漏；一次`green.json`保留两原件全部统计/分布/范围/策略，null与缺字段不变0。摘要32495/36062字符，原件700458/712310字符。0Provider/Native，不证明模型接受或最终Plan。
- 同产品脚本`debug-slice272-query-facts-product-e215.mjs`当前进程46374，验证尚未完成；须由实际请求和冷恢复结果判定，不能据存活或局部通过恢复D/DS。

## 正式产品验收结果

上述46374已生成`product.json`，三项一次通过；没有追加夹具修订或重跑已过检查。

1. 正式Journey从原D暂停状态自动到达原失败项后继`...source-revision:source-revision:source-review:v2:claim:1`；`actual-request.json`实际送达0.55859375和0.09765625所在完整estimates、distribution、scope、policy，均与各自不可变原件逐值一致。
2. `actual-delivery.json`只承认精确字段；伪造999均值与替换来源身份均拒绝，未授予整份大原件读取或批准结论。
3. 关闭后重新打开同Product，任务输入与草案引用保持，原D workflow哈希不变；0真实Provider、0Native、0注入判决。当前作者仍需自己得出结论，原review和费用不改。

`validated-source-hashes.json`登记本次三处运行修改及依赖的read-context版本。E214/E213等既有通过证据没有重跑；本门只证明当前新增事实投影及实际交付，不冒充全工具/最终Plan验收。

## 同期真实推进

- C/K3 Plan24→25的完整差异保存于`C-kimi-plan24-25-diff.json`。军表未变，修正一台/两台Goliath损失、Roach治疗/加速归属、Ares适用武器；这是事实纠错，不计策略升级。
- D/K3真实after-study返回`2b8df07c…`明确保留原军表/Plan，引用0.9609375对0.09765625的条件性反甲比较及原授权判据，继续收口审查。该两值属于K3自身实际场景，不冒作与DS同一实测。
- C/DS联合搜索`1774da49…`完成173状态/172动作，throughRound2、maximumStates256、maximumActionsPerPath12；返回bounded_search_no_witness、negativeReachabilityProven=false，进入既有输入修订。不是进程中断或已证明不可达；原结果保留，不重算成功前缀。

E215验证通过后，对原三个仍运行进程发送操作后停止请求，见`safe-drain.json`；须确认句柄退出再用相同原目录续行。不新增房间/清计数/重置费用；原B r23/event12227、A2/B2、对局均不动。

原15774–15777已全部exit0；新C/DS57422、C/K357423、D/K357424、D/DS57425使用原目录/e215-live.log，见build/e215-live-current.json与本目录live-start-observation.json。实际启动观察已见C后继活动，D尚在打开原工作流；启动不证明模型通过。

C/DS后续真实`2c8936d8…`指出联合时序在scheduleIndex3的第一回合移动阶段又要求刚部署的Marine移动，Native在64个相关分支均返回no_legal_action_for_declared_schedule。模型将其作为方法/安排问题回交原父级，未称全局不可达，未擅自改动作顺序；原实验已转returned_to_owner，当前returned-summary。这个动作安排错误与E215统计投影无关。后续性能优化应评估如何提前给出已失去动作资格的确定性反馈，避免大量分支重复验证同一非法安排；不能靠跳过规则或把失败当0到达率提速。本项只记录，不另跑性能实验或扩大本次代码变更。
