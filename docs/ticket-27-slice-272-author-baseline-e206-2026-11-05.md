# E206：修订基线与补丁使用同一内部格式

Ticket 27 / Slice 272；P0–P6 3/7，T27 5/6，T23 33/36；余 Slice272/248/249/250，新对局0/12。本项为明确工程边界修复，不计最终产物通过。

## 实际停点和原因

C/DS原r26的review-resolution:r26:decision已经明确选择authorize_inquiry，授权三支Marine至marker1/3/5、到第二回合为止的联合见证；它没有选择改表或改Plan。原回复2ea68cd7遗漏不使用的replacementDecision:null。已有按动作补空字段的代码位于两个包装校验后，外层提前拒绝，因此原先通过的局部转换不等于完整消费链通过。

补齐顺序后，第一次Product验证仍未入队：最终内部Schema检测到旧基线保留questionState，本次补丁却已转换成classification。根因在读取纠错基线时，仅对有strategyRepairNode的旧请求执行完整投影；仅有authorQuestionState/comparisonOwnerCriterion包装的旧完整回复被当成内部格式。该错误来自工程，不应让模型重写未修改的问题。

## 源修及边界

- roster-workflow-semantic-repair-v1.mjs：既有未使用字段归位移到所有包装校验前；合并局部补丁前规范化保存基线。
- roster-author-question-state-v1.mjs：仅在原Schema明确的问题路径，将作者已给出的knowledge＋decisionRole唯一映射至既有分类；不同分类冲突、未知组合仍拒绝，不猜事实或战略偏好。
- roster-workflow-read-role-v1.mjs：未来读取完整旧回复时也处理这两层包装；旧精确回复可沿现有自动重验入口消费。不增加模型纠错次数、不清费用/失败。

规则、单位、军表、Plan内容和最终事实准出要求未修改。未来格式与历史原始付费文件均保留原文。

## 有限工程证据

目录：build/slice272-inactive-command-e206-kL9stE。

1. red.json：真实缺字段在owner包装层失败。
2. green.json：2项局部检查通过，明确调查选择不变；冲突字段/缺主动授权仍拒绝。
3. product.json：3/3，exit0，0真实Provider/0Native：正式外层自动重验入队→同Run消费原答→冷恢复。第一次失败已保留在previousFailures，定位出真实基线混格式缺口；源修后只续尚未通过Product，不重跑已通过局部检查。
4. 冷恢复后只读确认：event14710保存draft_outcome，14711实际入队review-resolution:r26:decision:investigation（ready，experiment_planner），其decision输入引用刚保存的role:review-resolution:r26:decision。原稿r26及原C字节不变。这证明后继已排队，未调用模型执行该联合实验。

原r26请求里的能力表其实包含read_evidence/source_rule；作者说“不提供规则读取”是模型对已提供能力的遗漏，不能据此宣布工具不存在。必要事实仍待正常查询或作者明确界定依赖，未被本修复自动关闭。

## D新停点：下一项，尚未修复

D/DS r31本轮已成功完成Marine测量摘要（reply2acbfad2，预期Supply损失0.09765625），仍是原Goliath/第五队Marine比较。下一方法请求4f0a01da、回复16bb1acb拟复用Goliath场景并省略Native判不可用的Underbelly武器。返回旧argumentsJson形状且字符串过度转义；其实际请求的savedSceneChoices只有根场景09cd8aa5，没有其理由所指f7334fce场景。现有通用Schema报tagged_operation_required，掩盖了实际参数/来源选择缺口。

不得从理由猜场景、静默绑定根场景或把缺失参数补成合法。下一应沿同一操作参数接口提供具体失败字段和来源选择；必要时明确读取实际场景后再填当前源参数表，Host保留原方法、比较范围及成功Marine前缀。新增行为先走真实请求注入、Product后继、冷恢复，再恢复模型；不重算已有火力。

## 当前运行状态

E205启动的四进程均已结束/安全排空：C/DS98506、C/K398507、D/DS98508、D/K398509。本次尚未恢复原生产。E206只修C，D现有未解决输入缺口先处理，避免重启后同错重试。原B r23/event12227、A2/B2、新对局均不动。未提交Git，未清理文件。

用户本次轮次数与Plan变更完整答复见E205记录；取样窗口为11月4日18:26至11月5日约12:36（北京时间），不把调用数当策略迭代数。K3为15次返回/一次r31→r32用途理由修订；DS为17次返回/r31未变。

## 后继输入余项（E207同版续行前）

原kL9stE隔离副本只补下一角色请求与冷恢复，前三项未重跑。product.json新增C-successor-request-prepared-and-cold-restored；successor-input-proof.json核对实际请求授权与原作者nextInvestigation逐字段一致：只问题2、三支Marine/marker1/3/5、第二回合Native控制检查、对手合法pass；当前draft:r26和2000矿/195气已送达，其他父级义务不自动完成。0真实Provider/Native，原C不动。该边界通过不代表联合实验已成功或Plan已准出。
