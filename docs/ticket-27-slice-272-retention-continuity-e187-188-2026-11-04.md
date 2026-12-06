# T27 / Slice 272：恢复 K3 与保留决策连续性（2026-11-04）

## 当前成果与边界

E187工程4/4通过，C/D已恢复真实Kimi调度。D已从r31到r32，保留Goliath并把两臂的条件性火力结论写入用途说明；军表未变。C/K3仍r22，独立审核后正在作者修订。C/DS仍r23，2000矿/195气；其新方法请求EPIPE，未知费用保留，不直接重发。

E188工程4/4通过，0真实Provider/Native：build/slice272-retention-continuity-e188-CJQN9V/result.json。真实恢复操作正在原C执行，随后沿原产品CLI续行。尚不能称C/D最终通过；A2/B2未启动，新局0/12。正式3/7，T27 5/6，T23 33/36，余272/248/249/250。

## 根因

r22作者已选择保留原案、暂不执行Goliath替换比较，三项独立初始保留审核supported。r23仅修订componentPurposes，却只承接了历史实验设计审核、没有承接“拒绝可选比较”的决定。初始作者提示又要求挑一个比较题目；返回文字说不重开，结构化控制却登记同一比较。工程把它当新授权，形成多余设计与查证。

## 交接合同

1. 生产者：同army/rules/map/source、较早Plan版本的真实作者retain结果、非修订回执和三个supported审核；必须逐一绑定原件。失败审核/外部事实范围不进入本投影。
2. 消费者：当前Plan作者，接收旧决定、旧审核、当前完整Plan和本次修订上下文。历史保留不批准新Plan，不证明未知实验、不重置计数。
3. 作者负责：判断变化是否触发重开；可保持或提出明确新理由；如果已建实验需关闭，走正常comparisonClosureRequest及独立复审。工程不决定保留或策略优劣。
4. 中断方法：仅显式停放身份匹配、已终止的传输失败；pending原件、失败及未知费用进入parkedProviderRequests和不可变报告。没有取消服务商请求、没有伪造成功、不自动重发。运行中、外来身份、未明确请求均拒绝。
5. 恢复：同产品入口重新入队作者，正常调度和冷恢复；原B和原D暂停点不动。

## 一次验证证据

- RED：build/e188-initial-retention-red.json，实际r23缺少initialRetentionProgress。
- E188 1：历史投影、事实范围/失败审核排除，无新事实批准。
- E188 2：Product交回作者，真实Plan/原审核/修订上下文齐全；请求、费用、calls、attempt不丢失；错误身份拒绝。
- E188 3：真实产品作者prompt已准备并保存prepared-request.json，在Provider前停下，0Native。
- E188 4：冷恢复与幂等返回，原C字节不变，未重复计费/执行。
- E187：build/slice272-kimi-network-e187-JCLncP/result.json，4/4；不重跑已通过门。

## 本次代码范围

provider-dispatch-recovery-v1：精确Kimi连接错误识别（E187）。
roster-initial-retention-v1 / roster-comparison-plan-continuity-v1：绑定并承接历史保留。
roster-hypothesis-cycle-v1：同上下文跨Plan初始作者收到旧保留，不再次无条件选题。
roster-decision-workspace-run-v1 / roster-decision-workflow-v1：显式责任回交、已终止请求停放、原账与失败保留。
两个定点debug脚本及E188恢复客户端；不修改规则、军表、官方缓存或模型原始回复。

## E189：真实产品循环补齐

实际C作者已读到历史并明确拒绝重开同题，首答只有缺少空catalogueQueries字段的结构错误，由正常纠错处理。随后Product外层发现旧study needs_repair而停；core可调度判定与产品失败判定对parkedProviderRequests不一致。已在共享图isBlockingFailure中只排除精确报告/责任人/失败相符、无新pending的历史停放；外国报告或新请求仍阻塞。

RED build/slice272-parked-failure-red-e189-8rHc4S；GREEN build/slice272-parked-failure-e189-MH77zT/result.json，3/3：实际共享判定、Product原作者继续边界、冷恢复，0真实Provider/Native，不重跑E188。原失败/未知账不变。DeepSeek PID53140沿e189-live.log继续原纠错，不重发旧实验。

用户在本轮明确暂停K3：C PID25583和D PID25584均已exit0，当前返回已保存，不再调K3，未经新指令不得恢复。
