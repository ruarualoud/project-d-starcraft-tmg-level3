# P2 / E285：权威事实单次送达

T27/S272；不是新增 Slice。P0–P6整体仍3/7。

## 约定与范围

同一事实内容不重复注入，但保留完整事实、来源、权限和当前完整军表/Plan。模型仍选择策略，Host仅装配输入。已接受的原P6 r19不重启、不改原件。

## 实际复现

原P6作者请求 f9e5dcbf… 共995929字符；authoritative_decision_facts 与 workflow_role_assignment.inputs.authoritativeDecisionFacts.value 逐字相同，62535字符。红灯证据 /Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-single-fact-delivery-e285-ZsAmpL/red-saved-request.json。

本轮149条保存输入中，54作者/34Teach存在重复、61审核无该重复；可移除4570141字符。是字符统计，不是已证明Token/耗时降低或策略改善。详 saved-prompt-volume.json。

## 生产者与消费者

- 唯一生成端：roster-workflow-read-role-v1.mjs 的 createRosterWorkflowReadRoleExecutorV1。首次、读取后续、作者编辑和新纠错请求由同处装配；HTTP/Web/CLI共用该入口。
- 保存答重验仍读取原请求，不追溯修改旧 prompt。
- 保留嵌套完整包：roster-comparison-redesign-v1.mjs仍从assignment.inputs读取factSlots。
- roster-role-responsibility-v1、roster-source-review-presentation-v1、roster-workflow-correction-context-v1已有职责裁剪同时处理两种位置；其原政策不变。
- 只有实际presentedInputs已携带完全相同包才省略顶层副本；投影未带包或内容不同仍保留原顶层包。

## 实现

仅改上述read-role文件一处组装，使用既有isDeepStrictEqual判断。无策略摘要、截断、审核/重试政策或Native变更。

## 产品单步验收

真实保存请求已复现重复。隔离重建r16作者发送边界，注入原作者决定经Host编译的普通作者格式，验证同产品提交→Teach后继→冷恢复，原accepted r19及原付费答不变。

两项夹具错误保留：1 把待发送写成needs_model_choice，产品不调度；2 把原纠错接口与当前普通作者接口的动态Schema hash当作完全相同。事实全文、wholeDraft相等已实际观察；未修改生产语义来迎合夹具。第三轮仅补余项，结果见 attempt3-result.json。未通过前不发依赖新代码的模型请求。

## 状态

实现已完成；产品门进行中；真实模型分块对照未执行。输入字节减少不代表端到端策略无损。

## 最后状态（以本节覆盖前述进行中）

原P6 r19已正式接受并完整导出；本项去重改动尚未整体准出。attempt4-result.json通过实际输入完整性，未通过提交：夹具把内部dataQuestions.classification带到要求questionState的普通作者发送接口。此前第三次还存在夹具导入路径未展开，记录在attempt3.log；依用户常驻许可补一次后仍失败，因此停止循环。已发独立余项补验问题，未追加请求。

尚未完成：原决定消费、正式Teach后继和冷恢复。已过输入检查保留，不重新跑；字段映射必须采用当前发送合同/原作者明确状态，不能改生产代码迎合夹具。原accepted r19不动，真实分块效果调用未开始。当前重建请求包含后来的历史目录，与原r16不是同样体积上下文；不能用两者总字符差值作优化效果。可用减量证据仅saved-prompt-volume.json的同请求精确去重统计。

## 余项夹具已修正、未运行

remaining-product.mjs直接从attempt4保存的prepared纠错请求续行，采用原作者241b3fff…命令及原questionState，不再反向拼普通作者dataQuestions。不重建、清历史或重跑已过输入检查；原accepted r19只读。等待已发的定点补验答复。

浏览器另尝试使用现有空白页，goto同样报timeoutMs接口错误；不是报告页面已打开或已验收。

## 2026-11-07T12:04:42.927Z 未准出候选隔离，正式调用回到已通过基线

候选全文保存在 source-candidate-pending.mjs；当前read-role恢复d5036899基线，不带E285去重。余项仍待确认，未追加验证，也不计P2完成。这样独立P4/P6可使用原r19通过版本继续；恢复候选补验前必须核对并重新应用候选，不能拿基线冒充候选通过。具体hash和路径见 build/slice272-single-fact-delivery-e285-ZsAmpL/release-disposition.json。
