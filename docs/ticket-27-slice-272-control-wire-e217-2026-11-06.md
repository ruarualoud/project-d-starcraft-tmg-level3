# E217：比较作者回复归位及来源确认交接

归属 T27/S272 P2/P4/P5。交付是原付费回复经正式产品自动消费、必要来源读取、下一作者确认和冷恢复，不是最终 Plan 验收。

## 根因与修改

1. D/DS 的 `request_closure` 已明确不修改方案，但 `strategicChanges` 位于根层、空 `mutation` 未填写；owner criterion 在共享归位前验证，重复要求模型重写。控制命令先按明确的 `operation.kind` 选唯一 Schema 分支，再移动唯一归属字段、补显式不修改操作的空包装。非空冲突及缺失语义仍拒绝。
2. 保存作者基线还包含旧 `questionState`。新增更新合并前使用既有版本解码器转换基线，避免新旧字段同时留下；保存原答不改。
3. 同一原答在正式产品中被消费并读取两份来源后，正常进入 `source_confirmation`。旧请求压缩只留下 disposition/nextInvestigation，具体选择与理由虽存于内部状态，却未送给模型。普通作者和比较作者共用无依赖的 operation-context 投影，保留全部原操作语义，问题账本仍单列，明确未批准。

运行文件：`roster-comparison-control-command-v1.mjs`、`roster-comparison-intent-v1.mjs`、`roster-workflow-semantic-repair-v1.mjs`、`roster-workflow-read-role-v1.mjs`、`roster-workflow-author-command-v1.mjs`及新增 `roster-author-operation-context-v1.mjs`，均在 packages/roster-strategist。

## 实际证据与边界

证据目录：`build/slice272-control-wire-e217-ZeOLUv`。

- 原件 RED→GREEN 证明唯一包装归位、理由和引用不变，以及冲突/缺失决定仍拒绝。已过项未重跑。
- `handoff-red.json` 记录真实后继请求未交付选择及理由，内部状态却完整保留。
- `product.json` / `product-attempt4.log`：正式 Journey 复用原答并读源→准备实际作者确认→冷恢复 **3/3**；0 Provider、0 Native、0 注入答案，生产原件哈希未变。
- `actual-request.json` 保留实际后继输入；`consumed-result.json` 是 `evidence_reads_pending_recheck`，明确 `conclusionAccepted=false`。不能把这一结果称为闭合比较或最终策略通过。
- 真实原答 `b8887919…`、原请求 `ebd972a8…`、旧三次失败、用量和计数保留。最后验证从已消费的隔离断点继续，没有重放成功消费前缀。

开发失误单列：首次夹具误把旧 result 当新消费；第二次夹具误禁同角色后继请求；第三次新增跨模块导入引入循环初始化失败。已将共享纯投影移到无依赖模块，按用户明确修复后一次补验规则完成第四次。不是四次模型失败，未据这些夹具错误改写生产结果。

下一步：原 D/DS 同目录继续来源确认；C/DS 的旧收口审核仍缺事实政策接线，另行处理，不外推为已修。原 B 暂停点、A2/B2、对局不动。P0–P6 3/7，T27 5/6，T23 33/36；余 272/248/249/250，新局 0/12。

## 真实后继观察

原 D/DS 确认答 `18c3092c…` 已经实际返回：保留现有军表/Plan，请求结束这项可选比较。结果 `c32e16e8…`；独立审核 `494b3abb…` 三个总项、17个逐句项及取舍均通过，产品已记录比较收口并转入原 r31 Teach。军表/Plan未改变，不能称策略更优或最终发布完成。作者本次 306,797 units、67.515秒；费用沿原账记录，未清历史。详 build/e217-live-observation.json。

C/DS根因定点核实：最新审核请求 `34ad4cb0…` 的 workflow_role_assignment 确实收到旧1924的完整initial_retention_scope文字，非缺送正文。审核误读之外，comparison_closure 未接入已有事实/策略分流政策；该政策当前只用于 comparison_decision_value。尚未修改收口合同，旧审核/三轮计数保留。后续须统一编译、实际请求Schema、保存结果及收口消费，并先验证事实错误仍被拒绝、策略分歧不被当作事实；不能只改通过标签。
