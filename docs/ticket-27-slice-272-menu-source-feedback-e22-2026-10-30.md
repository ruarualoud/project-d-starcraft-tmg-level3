# E22：选择失配的来源反馈

归属 T27/S272 的 P1/P2/P5。D r23/e5083 原稿和原错误不变；不是新调查、新验收标准或重开三轮。

## 具体失败

原作者回复 `eff68a4a…` 将证据1472称为0100d6e0后态的部署菜单，但1472实际指向09cd8aa初始setup的空菜单。共享选择器正确拒绝零匹配；其反馈只有match及空availableIdentities，没有所查来源和实际状态。旧纠错的刷新器还只处理未读/无菜单错误，不处理选择失配。

## 本次交接合同

| Producer | Consumer | 必须交付／权限边界 |
|---|---|---|
| 共享原生选择解析器读取的原件 | 新选择失配结果 | 原stateRef、phase/round/activeSide、菜单路径及实际数量；缺字段保持null，不猜另一场景，不批准动作 |
| 原模型明确选择＋旧错误 | 同产品纠错请求组装 | 精确定位唯一同一选择，使用当前共享解析器重算诊断；保留旧回复、旧错误与计数。多候选不猜 |
| 绑定原件的诊断 | 当前方法／参数修复角色 | 能区分“这份来源为空”和“目标场景无动作”；可按原授权读另一来源或回交，不能据反馈自动部署、改表或批准Plan |
| 保存断点 | 冷构造 | 同一原件和旧错误仍在，不重发已成功请求，不扩大读取窗口 |

诊断仅为实际执行检查的可观察信息，不当作模型已读完整菜单或Native结论引用资格。失配继续拒绝，不把正确菜单1454硬换进原选择。

## 定点验收

以e5083真实状态、1472原件、原公开回复构造同Product Run，捕获下一实际请求（禁止Provider/Native）；先复现缺失，修后一次验证：诊断逐值一致、错误与原输出保持、未替换来源、原稿/费用/冷恢复保持。另以原始选择器核对两种运输方式同结果。仅此受影响路径；旧已过门不重跑。

工程通过后最多一次原D真实请求验证，不据工程GREEN声称模型理解或策略收敛。不启动对局，不清理存储。

## 已完成工程证据

- RED：[HgNhnv/result.json](../build/slice272-menu-source-feedback-e22-HgNhnv/result.json)，同Product Run真实纠错请求丢失所选来源的state/menu观察。
- 一次GREEN：[snwNtD/result.json](../build/slice272-menu-source-feedback-e22-snwNtD/result.json)，[实际请求](../build/slice272-menu-source-feedback-e22-snwNtD/request.json)。原1472→原始tool回执映射及setup/round1/空domain逐值一致；工作来源与保存证据来源走同一选择器、同样拒绝；冷构造未重发，原稿和旧纠错/调用记录保持。
- 改动仅两产品文件：`roster-workflow-laboratory-v1.mjs`在失配结果携带实际来源观察；`roster-workflow-read-role-v1.mjs`保留view→原件身份，按唯一原选择刷新旧诊断。旧无编号错误仅在原命令唯一匹配时可恢复来源，不猜最新或标题。
- 0真实Provider、0Native执行、0原生产写；不重复E21及其它已过验证。原始失败与付费回复未修改，不增加事实引用资格或审批。
- 原D单步控制器PID1650已ready核原r23/e5083，无pending；已发送一次原order-repair0真实验证。日志`build/slice272-product-generation-v645-SHfF8N/runtime-e22-source-feedback-1793312030785.log`，无自动advance，待本次完成。

`harnessLoopUsed=true`；目标StarCraft；路由为`roster_workflow_experiment_planner`局部修复；UI未测，不声称UI验收。工程观察来自同产品实际prompt与原始Native来源，非隐藏思维链；本次未写本局/战略记忆，全部`trainingTruth=false`。若实际请求丢失来源或产生自动选动作，撤回本修复并保持原断点，不能以helper GREEN放行。

## 一次真实验证及当前边界

PID1650已正常closed/exit0，无pending。D原r23从e5083到**e5089**，draftRef仍`ad55d4b789cdc9422002405e679ed90b7253863b201875756407c45b567eeaf1`；无Native动作、新对局或军表/Plan修改。

- 真实请求确实交付1472→原始`cc75a22d…`的setup/round1/player1/空domain诊断；不只是测试构造成功。
- 回复`0baf8dabb65b7061920bf97e82c0c035229e9f4c63978fc8e369c65b0fdecdd8`公开理由承认1472的部署前提为假，改变了原选择，未再要求从该空菜单部署。费用保留原账：64759 input + 561 output = **65320 units**；Provider6414ms。这里只记录公开输出，不导出隐藏思维链。
- **仍未完成方法修复**：它删除三个旧步骤，插入新inspect，却把`beforeStepId`指向同批删除的`deploy-marine-1`。当前编辑器先删除再插入，返回`work_order_edit_invalid_before`；新proposal尚未编译/执行。模型还把原“部署后观察”缩成“部署前观察”，是否违反原授权须由现有范围检查判断，不能把这次纠错视为实验问题已回答。
- 当前order-repair0仍`needs_model_choice`，resultRef `9fac965279244781d7d7236c6e52e60b7a47d3b90b191e74bc43c0cfc525c851`。未追加第二次付费请求。下一先核增量编辑事务中“原有但同批删除的定位锚点”的合同/编译一致性；不能手修本回复或自动执行缩小后的实验。

结论：E22工程交付和模型对**该空来源**的纠正均已观察；完整D收敛、策略优越性仍未证明。T27 5/6、相关余4片、正式产物2/6、新局0/12不变。一次清理已完成，此后没有新删除/压缩、安装、数据更新或Git提交。
