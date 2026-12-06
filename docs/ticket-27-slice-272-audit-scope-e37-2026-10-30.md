# E37：只读候选审计不能自动变成补预算搜索

T27/S272，P1/P2/P3/P5。来自新产品C的真实失败，不恢复旧流程。正式完成数字不增加。

## 已确认原因

作者 `85244c38…` 明确选定 builder_audit：从当前正式表删除第三支Medic，不增加单位或卡，得到一次合法性/成本结果即停。方法 `029e3347…` 只排入这一条审计，`builderCandidateAuthority.query.operation=builder_audit`，formalMutation=false；工具合同也明确替换和补预算须由作者另行选择。

Native `4d27d7a0…` 返回合法1780矿/145气、剩220矿，已回答所问事实。下一次具名advance摘要时，Product Run却先调用private-builder-recovery，因私有候选有矿物余额，抢先排入 `builder_branches`。它执行最多24次评估、深度5的邻居搜索，结果 `d1cb9d6e…`，约五分钟后仍未进入摘要。

这是工程调度扩权：**比较候选未花满预算，不等于正式军表待修复，更不等于作者授权搜索新候选。** 没有正式改表或付费模型请求，但产生了额外Native工作并可能把无关备选注入下一作者输入。原执行原件保留，不当成作者提出的实验。

## 修改及合同

仅修改 `packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs`：

- 移除advance里的隐式私有预算发现与优先派发。
- 移除作者prompt里自动附带的该类预算恢复菜单。
- 原作者显式选择builder_branches的正常编译、授权、Native执行通路不变；本修改没有删工具或禁止模型主动查询备选。
- 旧查询原件继续可按证据读取，不重写旧结果。正式军表达到目标预算的准出约束不变；满预算目标由作者通过明确操作推进。

生产者是作者的具名candidateQuery，消费者是原生执行器与正常后继摘要。审计返回即进入原问题的事实解释；下一次搜索必须重新具名选择，不由调度器从余额推导意图。没有新增模型角色、prompt偏好、回合上限或恢复额度。

## 具体回归证据

`scripts/debug-slice272-audit-scope-e37.mjs` 使用原C当前记录，在隔离副本中只移除已确认未经授权的派生预算工作及其发布，重建审计后/自动发现前的界面；所有付费回复、授权、当前表、原生审计仍为原件。原生产文件保持不变。

- `build/slice272-audit-scope-e37-cJcyKT/result.json`：RED，同Product.advance在Provider/Native前即额外排入builder_branches。0模型/Native/生产写，明确复现源头调度问题。
- `build/slice272-audit-scope-e37-VKde9I/result.json`：修后单次GREEN，不再排入搜索，实际摘要请求接收1780/220事实，当前军表和原件保持，冷恢复不额外搜索。0Provider/Native/生产写。不是泛化全量测试，也未重跑E30/E35/E36。

本门不证明成本摘要/战略取舍的模型质量。实际同版恢复及C后续复审仍须继续；第六次价值复审尚未消费。

旧C PID94298已在持久边界关闭。PID22922同原产品、同授权和断点加载新代码；继续前先核日志`build/slice272-product-generation-v645-4NftZx/runtime-e37-audit-summary-1793347647817.log`，不能重做已成功审计或清预算搜索原件。
