# E73：菜单准备与完整工作单的交接

T27/S272 P3/P5。当前为设计，尚未通过。

D 原回复94be9232已提出 inspect→依菜单 deploy→inspect，前置检查却只允许producer-only，重复纠错不会解决合同矛盾。

生产者：当前方法作者提交完整工作单；编译器生成真实依赖和 modelChoiceSources。消费者：调度器只执行可运行依赖，工具执行器遇未来菜单选择返回 awaiting_model_choice，尚未选择的动作及依赖尾部不执行。

修改：以编译后的依赖验证，允许菜单生产者、真正带观察交接的选择节点、依赖这些节点的尾部。拒绝绕过观察的独立动作/测量和将生产者冒充完整完成点。保留所有原生规则/来源验证，不改变原Plan/付费回复/失败或计数。

工程：原保存回复通过同Product重解释复现RED；修后检查工作单完整保留、正式编译、保存和冷恢复；具体旁路异常仍拒绝。随后零模型真实inspect与未观察选择暂停验证，通过后才调用模型。旧八条路径及已过门不重跑。

## 工程结果

- RED：build/slice272-menu-preparation-e73-oOl8XZ，原94be9232确实被producer-only误拦，重复原诊断被无进展门正确停止。0模型/Native/原生产写。
- 修后67K66Z：同Product原付费回复重解释接受完整三步，原完成点、草案、旧账、保存和冷恢复通过。最后测试把自动summary任务算成工具，4≠3；这是真实夹具错误，未当作产品失败。
- wpwc3k：从67K66Z已保存断点仅续验余项，工具限定role后3步准确；菜单选择边和尾部绑定均在正式编译任务中。去掉观察门、添加独立动作、提前声明完成的负例均拒绝；producer-only仍可用。已通过的原回复和冷恢复不重跑。
- 下一零模型实际inspect→等待模型选择边界，再允许付费选择；这些工程证据尚不证明Native动作合法或D最终策略通过。

## 原D零模型实际交接

控制器43465使用--no-model，已经exit0。原付费94be9232通过同产品重解释，结果5f61c607；完整三步及自动summary保留。真正inspect结果ff215ab9716dd525080106de02fe018dca4b45e7ace326b88d9133bddc783e7a，状态0100d6e0与预定后态一致。下一部署任务返回bc7ad34919e30c513ddf7204f35680687f5f88af46c457c1c5141648f8dab448：awaiting_model_choice、executed=false，尾部inspect和summary仍waiting_dependency，模型选择子任务ready。0新Provider、无部署执行、原军表/Plan r24不变；原错误/费用保留。

## 同版真实单步与自修复结果

工程通过后才运行Flash。原D仍r24/534b13ba，真实房间/旧账不变。

1. 已观察0100d6e0菜单后，模型选择deploy index13；最初手写路径从y36000到32000，但Native真正入场起点为36630。原生明确拒绝4630超过4000，未执行非法动作。
2. 正常input-repair自己选择space.solve_formation；9ad866f370cf93f65b35a925f30029a4e246f86c41c7e2c3fa279ef41478ff62返回同状态6个候选。没有人工改坐标或放松规则。
3. 事实摘要d612977d与repair-choice读取原结果后，05db22a95854d4979222fd4b999bed0310815e420f8e9df6616ad33df1be4a92选择实际候选。
4. 原生结果c4719d41c4370281100bdfb532bdb367e298e4dbb95db224b48bc974fdf8b745：resultStatus=ok、nativeTransitionsApplied=1，0100d6e0→9e58da7e52f0b631f33852add25b84886ee0684ba37368086e72bafbd5daf282；4寸合法部署、6模型。mutatesSourceState=false、provenArrivalHistory=false，仅为私有条件场景。
5. 原三步单保留的inspect-post-deploy自动ready，并实际返回79fa7d925d7ea0e65fae7a74a9f86f0340e906f98b180851460e31f075a37eba。没有重算先前inspect/求解。
6. 父工作单汇总3a07ae19a235a3caee196b2039448703aed7c606e59102797cd9457b2084cf1b明确：该部署消耗Movement；当前菜单无普通move；有Go!Go!Go!等能力及finish_activation。它没有把一次合法部署冒充整军R2联合占点、实得分或未来历史。正常下一method:7ecee55db6041226仅应收尾原“部署后的菜单”问题，不允许自动扩到整场模拟。

这证明了一个真实拒绝→工具求解→选择→Native接受→保留尾部继续的闭环，不证明任意模型错误都能恢复，也不意味着D整份Plan准出。当前combat_and_losses、plan_continuity等全局义务仍需各自处理；旧八条单单位路线不重算、不升级为联合控制证明。

本批D真实调用含最后未接受的菜单抄写回复共8次、858,673 units；与C 1,160,327合计2,019,000 units，保留原账，不把工程注入算模型调用。最后工程停点见E75报告。
