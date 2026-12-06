# T27/S272 P1/P3/P5：原件缺失地址与未读资格分离

## 实际问题

原D r24/534b13ba，方法 d9cb9dc7f0128c02 请求原件1968的 /receipt/actionSpace/actionAvailability/actions。该路径不存在；067d115a读取回执已明确path_missing并列出真实同级键。共享事实校验先检查送达资格，仍返回evidence_not_read；模型第二、三次回复重复相同地址，产品正确停止为ROSTER_WORKFLOW_ROLE_NO_PROGRESS。没有原生结果错误、没有放行未知值，也没有重打对局。

## 最小合同修改

1. roster-native-fact-claims-v1：当前已注册原件/视图先判地址是否存在。缺失返回native_fact_missing_path导航（父地址/真实键，只是导航）；存在但未送达仍要求读取。保留原件、值一致性、来源新旧及独立覆盖门。
2. 同模块对旧evidence_not_read反馈只在确证该地址不存在时更新本次请求的诊断，不改旧回执。旧停点仅能领取一次同缺口恢复；已送新诊断不能再领取。
3. roster-decision-product-journey-v1：既有恢复流程说明上述确切错误，不新建角色/规则执行器。

## 验证

具体bug脚本：scripts/debug-slice272-missing-fact-path-e105.mjs。cQKNrD RED复现：期望缺失地址诊断，实际evidence_not_read。0模型/Native/原D写。一次GREEN kfeG6M三项全部passed，0真实Provider/Native/生产写，2次离线地址纠错注入；不重跑已通过门。修复版原C/D控制器正在加载。

门：缺失/未读/错误值边界；同Product恢复后的真实请求及精确读取；冷恢复确认且不批准Plan。仅注入已保存模型回复的测试用地址修订，不伪造Native值。原paid与生产断点字节保持，已过E90/E102/E103/E104不重跑。

## 同轮其他进展与限制

C的格式错误经现有纠错自行改正；04374bff收口审核接受延期比较，但这只是局部调度结论，没有两臂火力数值，没有优越性证明，也不是完整C发布。该方法把工作单拆分误当成设计变更，仍需作为角色权限/策略质量问题保留。

D40e666ba原生初始化、ef17689a后态读取及e27b1fae汇总已完成：round1 movement，单位仍在预备队，两个choose_first_actor选项。不等于联合到达、第二回合控点或未来得分。

正式产物2/7；T27 5/6、T23 33/36；余Slice272/248/249/250，新局0/12。原C军表Plan r21与D r24均未变化。

## 实际采用与C准出（03:26 UTC后补记）

D同原停点具名恢复一次，实际新回复8cfe77b7请求精确补读，1f7b577b结论正常保存；05dc2c15两条来源审核supported。未再次执行原Native、没有人工替写模型结论。剩余来源/父覆盖及Plan域仍未完成。

C正式assessment已无阻塞；既有Product decisionJourney.accept({expectedRevision:21})成功。acceptance文件位于build/slice272-product-generation-v645-4NftZx/workspace/decision-product-journeys/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/acceptance.json，接受Plan hash为2f0a94addd87a0a38fd36d9b3db46dba83e1695e35c2ba425a657915ee9500fe。log build/e105-c-accept.log。原r21军表Plan未改，正式产物由2/7增至3/7；C已关闭控制器并只读。

接受不等于策略提升证据：两臂火力比较未测成，作者选择有依据地保留原案并延期该可选比较，收口审通过。模型把工作单拆分误解为战略重设，以及审核解释中把升级既有Marine说成增加争点body，保留为角色/措辞质量项；不把其评论当规则事实、不改写已接受原件。无新对局。
