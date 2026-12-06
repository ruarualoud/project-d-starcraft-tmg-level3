# E102：紧凑事实引用与原件选值统一

T27/S272，P1/P3/P5。正式产物2/7，本次不增加分母。

## 已复现
原D plan_continuity实际dc755eb5选择1721/1722的8个原件字段，9039d4f3误将紧凑事实视图全部拒作非Native。udiV3D红灯复现同8错误；来源是旧的read端已识别source_facts，选值端只认tool_receipt，非本次E101缓存修复引入。原D r24未改，控制器48735安全closed。

## 修复合同
生产者：已保存的Native原件及确定性紧凑索引；消费者：所有事实调查角色的共享nativeFacts校验。索引只按精确sourceEvidenceId+sourceArtifactRef关联当前已注册原件，不按名字猜，不修改模型原文。Host读取原值；索引读取不算原件读证明，缺字段送达则进入既有只读补读→原角色确认。失败/未知/改绑定/错引用仍拒绝，blocked结论不变成事实已证明或Plan准出。

## 验收
只跑当前缺口：正常引用和错源/过期/未读/虚构值/unknown边界；同Product读取确切原件字段；冷恢复确认原结论并保留未解义务。0真实Provider/Native/原D写；不重跑旧门。

## 工程进行中
udiV3D RED复现8条引用误拦。源修仅roster-native-fact-claims-v1.mjs：按紧凑索引的精确原件关系选值；未读按原件编号自动补读。首门registered-source-reference-and-boundaries通过，不重跑；同Product补读及冷恢复余门由72408继续。原D controller48735已closed/exit0，原断点保持。

## 工程已通过
udiV3D RED → EOV5iy 一次GREEN三门全部通过：原件引用/错误边界、同Product自动补读8个精确字段且不增加纠错次数、冷恢复确认原blocked结论并保留未解义务。2次明确离线旧回复注入，0真实Provider/Native/原D写；原workflow字节不变，已过不重跑。

## 真实产品验证
75907继续原D plan_continuity。修复版首请求c1bd27c9、原回复ccaaaab9，147240units、Provider9119ms；057f2704沿同Product自动补读10个精确原件字段，状态evidence_reads_pending_recheck，无新格式/来源误拦。已具名发下一确认，不重放Native、不改Plan或原件。

真实确认d4b864a7已evidence_ready（原问题结论仍blocked、联合到达未证），无原件引用错误。修复版2Flash425667units，0Native，r24/event8024。模型自主使用实际原件1585/1588及已读事实；不把流程状态当整体通过。下一推进已有combat嵌套作者回交，连续性来源/覆盖另在队列，原D未改表Plan。
