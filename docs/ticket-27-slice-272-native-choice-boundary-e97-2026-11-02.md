# E97：未知菜单与明确选择的边界

T27/S272，P1/P3/P5。真实D r24：来源6438b8a7四项supported；覆盖cacc8596只要求原已授权分伤结算。方法两次原件0e23d2b6、3e56a52f均将未来inspect后的native_selection留空selector；Provider Schema认为合法，执行校验拒绝，结果78698c17、94060f53。两次后停止真实请求，不继续盲试。

## 原因与最小接口

- Producer：现有experiment_operation_command的native_selection步骤。Consumer：现有projector→工作单编译→Native选择校验。原nullable index/matchJson允许同时null，与执行端exactly-one不一致。来源sourceEvidenceNumber/fromStepId也是同类互斥字段。
- 新wire将source与selector各自编码为判别联合：saved_menu/evidenceNumber 或 batch_step/stepId；index/index 或 match/matchJson。Host仅翻译为原selection，绝不默认第0项、补参数或移除操作。原执行、读资格、Native合法性不变。
- 如果未来菜单尚未观察，模型只能先提交必要inspect前缀，completionStepId=""；其成功不关闭问题，再由现有方法角色读取/选择。现有未知/回交分支保留，不扩任务、不新增角色。禁止自动截断已拒绝工作单。
- 输出合同升1.3.0/nativeActionStepVersion2；已保存1.2.0请求按原schema及映射保留，两个失败原件继续失败，不改写或重买。

## 单次定点验收

1. 真实失败原请求/回复复现：Provider schema接受空selector，执行拒绝；新schema必须排除这种状态。
2. 新typed source/selector合法映射、缺失/混合拒绝、旧paid原判定保留。
3. 同Product在隔离原D副本注入只inspect前缀：完整原目标/范围/未知保留，编译入队不调用Native/模型，不产生事实完成或Plan变更。
4. 保存/冷恢复仍有同一待inspect步骤、原失败计数/费用不变、原D逐字节不变。已过旧门不重跑。通过才重新装载控制器恢复原D；C E90余门仍未授权追加，保持。

当前未修改生产源码，先运行上述具体RED。

RED za3M9a 已准确复现：真实paid回复符合Provider schema但缺selector。2个生产模块已修改；旧请求1.2.0依旧原判，不设置默认index；新1.3.0采用typed source/selector并明确前置inspect边界。下一仅运行同一目标GREEN。

首次GREEN的exclusive-native-choice-wire通过。产品注入前校验发现新增说明/夹具误用null，而现有真实合同要求空字符串completionStepId。这是本次接口说明错误，未进入真实Provider/Native；已改为源合同已有空字符串。WerB5D保留该失败断点，只从原D只读副本重建未过产品步骤，跳过已过wire门；原D/计数/费用未改。

工程最终通过：WerB5D exclusive-native-choice-wire / same-product-preliminary-dispatch / cold-recovery-no-production-write 三项全部passed，12372 exit0。两个离线注入中首个因本次null说明错误在Provider前被夹具拒绝，第二个实际同Product入队只inspect，保留原问题/2个旧付费调用/军表Plan；0真实Provider/Native/原D写。互斥wire门未重复。只证明未知菜单准备可正确交接，尚不证明真实模型必选该路径或分伤已完成。

## 原D真实恢复

15671加载同一工作流，不prepare、不清计数、不重放攻击。新1.3.0请求第一次真实返回0c7a2d5f（143005输入+1187输出=144192units，10013ms），明确把旧空selector修订为仅inspect前缀，completionStepId为空字符串，保留原未知、禁止此步选分伤。failedWorkOrders=[]。原生inspect ca830945实际completed，在后态e123b85e返回resolve_ranged_casualties domain与4个真实casualtySelectionHash，原场景未重建。原D r24/event7639，下一原summary已启动；分伤尚未执行，不把菜单可读等同模型移除/损耗结果。

真实汇总f8fd24ef完成（前次补读1原件84e31e7a后确认）：4种真实分伤值、未移除模型、尚需后态查询均明确；未将菜单/当前满编状态当损耗证明。原Product按已存在的有限批次窗口交回总体战略节点 review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision:strategy-frontier（ready），而非重新开旧调查或自动追加实验。原D r24/event7651，军表/Plan未改。下一由该作者决定继续这一个明确分伤步骤或修订原主张；Host不能代选。15671空闲，无在途请求。

本goal续轮累计11次Flash/1350337units；其中E97载新码后3次/303162units。旧账保留，金额沿账本。没有新对局/清理/安装/提交/子代理。最终产物仍2/7，E97只完成此输入/交接修复及真实前缀证明。

## 下一续轮观察器恢复

Node观察会话因长期保留大状态快照达到4GiB堆上限退出；原15671控制器于22:01:43Z正常closed，ps确认已不存在。检查持久状态仍r24/event7651，frontier为ready/0calls/no pending，确认没有派发后才启动27471原D控制器。log build/e97-d-owner-continue.log；只提交一次具名战略节点，不prepare、不改计数/断点/原件。后续状态读取只在短生命周期函数中解析并返回小摘要，避免继续积累整份workflow变量。此项是观察环境恢复，不算产品功能或模型纠错结果。
