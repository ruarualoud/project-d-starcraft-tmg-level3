# E284：已选候选新增单位的用途绑定

T27/S272 P1/P2/P5。P6当前原r16暂停，1830矿/115气。原作者已选择合法2000分分支compound:0b375ecee333fbb68aef，但给新增Marine用途使用marine-3；Native候选唯一新增Marine为player1-branch-1a15f2f25a04。共同提交误把语义用途指向未选单位而退回策略作者。预算来源正确，公开理由的卡牌占矿说法仍是模型事实错误，不能由本修复视为正确。

生产者是实际已读取Builder候选及作者本次用途记录；消费者为resolveRosterWorkflowBudgetSelectionV1→applyRosterWorkflowDraftV1→同Product Journey下一角色/冷恢复。首次、编辑、修复及保存答均共用selection projection。仅显式新提交的unit用途、当前基线中不存在的别名、相同recordKey唯一新增且未被另一用途占用时绑定。候选原字节/购买/模型数/升级/战略文字不改；多个可选单位、不同recordKey或已有单位冲突不猜。现有Plan历史用途不自动改。映射作为工程回执保留。

唯一验收使用当前原答/原候选和实际Product入口：RED复现→GREEN原答消费并实际联合提交2000分→外层后继→冷恢复；同门补歧义/已有单位拒绝边界。不调用真实模型，不重跑E283。原生产r16字节保留，门通过后续原修复点。

已实现两个共享源码：roster-workflow-draft-v1.mjs 的选择投影编译本次用途及显式activationOrder；roster-workflow-budget-selection-v1.mjs 在实际选择回执保存planUnitBindings。原答真实Product RED已复现，修后对应门正在执行；没有新Provider/对局。

## 产品门通过

red-product-result.json复现原身份拒绝；green-product-result.json一次通过：原保存答→Native提交r17（2000矿/115气）→product:teach:r17:subject-v1真实后继请求→Product冷恢复。原r16字节不变，0模型/0新Native对局动作。候选逐字段完全等于原选分支，planUnitBindings回执保留别名到生成ID映射。报告末条沿用旧夹具文字“rejection”不准确，本次GREEN冷读实际保留r17提交；断言检查的是r17与相同draftRef，未重跑。歧义/旧已移除身份不猜，公开理由原文未修改。

## 原流程真实推进

原修复角色续产1次有效decide（208,273 units、18.696秒），r16→r17正式联合提交2000矿/115气，9单位/33模型/31升级；进入product:teach:r17:subject-v1及早期策略Teach。实际使用原已保存修复意图的显式新增marine-3，未人为重放分支结果。主链军表由模型选择，Host未代选。原错误卡牌占矿公开理由仍待事实纠正，不把满预算当最终准出或策略优越。证据live-r17-result.json。

## 原流程继续到r18

真实Teach指出补投判据笼统，作者将deploymentConcept.reinforcementPolicyText改为按第1轮控制标记/对手ZoI情况选择第2轮补投Marauder+Medic，或优先Medic并延后Marauder；军表保持2000/115。当前战略章节中已不再出现旧“卡牌挤占矿预算”措辞；这是确切旧说法检查，不替代独立事实审核。实际已派发final-review:r18分项审核，非已准出。live-r18-result.json保留变化和边界。

## 原流程自动事实纠错到r19

r18最终审核两项Medic用途事实被退回：Advanced Medic Facilities是Supply Pool计算减免；A-13扩展Optical Flare射程，主动能力需支付CP。作者沿同流程自动修订componentPurposes/publicSummaryText到r19，保留合法2000/115军表；没有新增工程改动或人工编辑。另补了保留气体的卡牌备选理由，该理由仍须审核，不能因更长就视为正确。11份旧审核因新当前声明/依赖被标失效，实际重新审核范围与耗时需继续观察；不是本轮重跑工程测试。完整准出仍待。
