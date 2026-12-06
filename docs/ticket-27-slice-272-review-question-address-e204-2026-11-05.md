# E204 审核问题归属与定点纠错

T27/S272，P2/P5。C/DS r26请求16339ff1、回复0f1a90b1：q9将原可选实验的方法问题标为authored_choice并引用作者保留/延期记录2225与审核2228。原件未证明所称“已选择两份工作单”；不自动放行。旧错误只带question且公开输出question=null，局部checkPatches无法定位，退回整份审核。

合同：Host沿确切assignedQuestion绑定恢复所属checkId；不凭文本相似判断，不更改分类/证据/结论。首次校验、保存纠错、编辑补片共用已有编号映射；单一匹配才进入局部修复。来源提示区分当前Plan声明、历史方法决定、可选延期；判定与公开理由仍归模型。旧原答保留，不伪造“修复成功”。

源码：review-repair共享精确定位；read-role首次带checkId、恢复保留/映射地址及一次新反馈；review-data-questions当前来源反馈。一次恢复使用已有产品机制，保存旧3次失败和费用，不清计数。原已过E201/E202/E203不重跑。

唯一验收：debug-slice272-review-question-e204.mjs，用原C paid请求复现RED后，注入局部分类修订并走正式Product恢复/同Run消费/冷读；零真实模型和Native。验收前不恢复C。工程通过不证明真实审核语义通过。

## 实际结果

AQXzqY 4/4、exit0：局部check选择与其它检查保留、正式Journey一次恢复、同Run消费、冷恢复及原件不变。1离线注入、0真实模型/Native。工程消费先发现真实组合缺口：局部patch仅还原被改q9的Host null身份，未改检查仍携带null而被底层拒绝；已在assigned-question共同投影器补齐准确保存基线身份还原，其它判断/理由/引用不动。之后复用同一保存注入回复完成余项，未重新注入或重跑已过检查。

本测试注入将q9如实列为optional_probe，只证明控制与保存路径；原C真实模型仍须自己修订来源解释，不把注入内容写入生产。新一次恢复由既有feedbackRecoveries记账，同源新反馈最多一次，不重置旧三次。
