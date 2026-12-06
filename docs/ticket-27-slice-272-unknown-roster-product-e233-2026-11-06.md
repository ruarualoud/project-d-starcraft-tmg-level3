# E233 正式产品未知军表创建

P1/P3/P6；用户要求从正式入口空表生成，只知道对手子势力。当前具体失败：Web已提供unknown选项，createRunLaboratory仍绑定完整参考对手表，首次和工具输入均可泄露。

交付：HTTP /workflows未知模式→初始/后续角色→目录与条件实验→保存/冷恢复→真实军表和Plan。不启动对局、不改旧A2/B2/C/D。

工程合同：setup决定信息权限；Host不读取实际敌军表构建未知模式场景；公开目录可见，独立公开实验载体仅为假想而非已知实际选择。模型可显式选择假想对手配置，Native审计；Host不替模型判断敌人实际带什么。场景/回执/后续作者保留假设身份。open模式现有行为不变。

受影响入口：Web setup、产品prepareSeed/createRunLaboratory/openDecisionWorkflow、candidate_context源Schema/创建/恢复、工具参与者投影、初始发现与后续作者、HTTP创建和读取。禁止以只改prompt作为通过。

唯一产品门：scripts/debug-slice272-unknown-roster-product-e233.mjs。用隐藏敌人专属ID注入真实产品参考表，先复现泄露，再验证未知请求/工具原件/冷恢复无泄露；条件敌军创建与恢复只补本次缺口。已通过旧门不重跑。真实模型等待受影响工程门通过。

证据目录：build/slice272-unknown-roster-product-CfjOqr。状态：待RED；0模型调用。

已复现正式入口错误：unknown_roster被Plan provenance拒绝，实际HTTP400；build/slice272-unknown-roster-product-pFEVYT/gate.json。首夹具误用了unknown枚举，单列为夹具错误，不是产品证据。修复已采用网页真实unknown_roster，不再混用名称。

未知场景工厂只从公开目录产生最小合法实验载体（明确非推荐/非实际敌军），与后台实际参考表完全无关；模型可通过candidate_context.opponentCandidateInput自行指定要研究的合法假想组合。Host校验子势力/席位/规模/预算并交Native，不代模型选择战略。首次/候选/读参考表/参数Schema/保存/恢复均按同一工厂。公开模式保持原来源。

本次绿门：build/slice272-unknown-roster-product-QpKRMo，待结果。

第一绿门在模型前发现原生组包依赖缺口：不含Marine的合法场景启用legacy预备队bundle时，校验引用Marine来源但combat bundle只装入场景单位，导致official_gameplay_reserve_deploy_bundle_mismatch。已在数据包生产端从reserveDeployDataBundle.unitMovementProfile.recordKey补引用依赖；不增加场上Marine、不更改规则或军表。已有包含依赖的原来源字节保持。
同时查全实验设计前置检查：unknown源不能再要求frozen_reference_recipe；仅按公开目录验证声明的假想对象地址，必须随后Native构建/审计场景才能测量，不能把准入视为已知敌军/合法实验结果。对应假设保存在原件及冷恢复。
第二绿门：build/slice272-unknown-roster-product-ceTm9Y，0真实模型。

## 工程结果与真实启动

build/slice272-unknown-roster-product-ceTm9Y/gate.json：Product 5/5；preflight-gate.json：新增准入判断2/2。均0模型；不重跑旧门。实际首请求367837字节包含unknown权限/明确假想标识，持久化原件无隐藏敌人canary。原生假想候选保存并冷读恢复，正式己方草案不变。

真实启动：PID 82154；scripts/run-slice272-product-generation-v645.mjs --mode editable --opponent-information unknown_roster。该驱动仅调用Web/App共用产品HTTP适配器，不另造写表/Teach流程。Terran Armed Forces vs已知Kerrigan’s Swarm子势力，2000矿/200气上限，空表无旧Plan，原冻数据与地图。日志build/slice272-unknown-product-e233-live.log；结果未出，不计准出或策略改善。

真实工作流已HTTP201创建：decision-95de3c52-7ce9-4e6d-9d9e-831546234b07，目录build/slice272-product-generation-v645-X8V3LP；产品记录opponentInformationBoundary=unknown_roster、oldPlanCopied=false，初始0单位。当前尚未准出。

## 首次真实推进与合同容量修复

初始作者两次Flash共193215 units，已保存决策：先审计2小Marine＋1小Marauder＋1小Medic和Barracks(Tech Lab)/Academy/Armory候选；只证明成本/合法性，然后写初步Plan并补至2000矿。模型明确引用actualRosterKnown=false，将反制条件化，没有把公开实验载体当实际敌军。尚无正式草案/Plan。

调查角色首次请求构造在本地128KiB输出Schema门失败，calls为空，未向Provider发出调查请求；原根级付费回复保留。源修复合并candidate input/delta的共有假想对手与场景Schema，旧回复编译继续兼容；只为确切首轮无pending/无calls的该失败开放一次有证据恢复，保留失败历史与计数。

本次定点门：build/slice272-unknown-schema-e233-rH9h5F；仅验证这一失败边界和产品续接，不重跑前述5/5与2/2。

合同修复门4/4通过，真实调查Schema128208字节，0模型；原流程plain resume PID89456，日志build/slice272-unknown-product-e233-resume.log，不新建根任务。

## 同流程后续 E234：已选分支的重复描述

真实进展：r1=580矿/110气，r2=1110矿/110气、6单位，均军表与Plan联合提交。r2作者选择已读compound:2a31f1a9dd464c06de1a（1410矿、7单位），同时又逐项重述4条同样的单位变更，连续3次被旧互斥字段校验拦截。最后原答c5650caffa23c5eaa3e6acd368153477a44df22285ddd7962ae4827a66f021bc。

实际数据核对：所有重述单位与所选Native分支逐项相同，非两套战略冲突。源修复：共享projectRosterWorkflowSelectionEchoV1在来源已读/身份验证后，仅折叠精确相同的重复修改并记录字段/原编辑hash；保存回复消费和正式提交共用。真实不一致、未读、固定表仍拒绝。旧失败及费用保留。

证据build/slice272-selected-echo-e234-LJmEVe：原答RED已复现；local.json 4/4通过；product.json待结果。原真实流程已停止，本产品门通过前不调用模型，不人为改草案或计数。

E234产品2/2通过：HTTP自动重读保存答→Native重审/提交r3→后继Teach请求→冷恢复，0新Provider；原真实工作流不动。原流程plain resume PID98595，日志build/slice272-unknown-product-e234-resume.log。
