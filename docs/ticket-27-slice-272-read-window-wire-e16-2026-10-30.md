# E16：保存命令与查询窗口使用同一解释器

T27/S272 P2/P3，修复一个真实计数接缝，不增加实验额度、不改策略或规则。

## 已复现的来源

D 原 r23/e4764，方法工作 `product:after-teach:r23:subject-v1:investigation:method:fc7ca14315b2288f` 已返回三次 `command.kind=read`。第二、三次真实请求仍显示 `usedReadBatches=0`。执行器用原请求映射紧凑命令，但窗口统计仅查看旧的 `output.action`，因此新格式未被计入。此前菜单路径误读也确有 `path_missing` 返回，不是工具伪造成功；作者没有及时选择现成 inspect 操作。

## 数据流与边界

不可变历史 request/reply → **已有原请求命令映射器** → 标准 action → 同一查询窗口计数 → 既有 synthesize 合同（提交可执行批次或明确回交）。旧请求按自己的合同解释，不能拿新 schema 追溯；无效命令不冒充成功读取。原费用、调用、读取和失败全部保留，不迁移或清零。

下一责任角色仍是原方法角色；窗口结束不是事实通过，也不是停止整个任务。可执行 inspect/native 请求仍可提交，缺能力或需更改目标仍应明确回交。此修复不承诺模型会作出正确语义选择。

## 验证计划

只使用上述三个真实保存回复，在隔离内存存储中经同一个 Product Run 构造下一请求；先证明实际显示0的 RED，再修唯一计数接缝，执行一次 GREEN：必须为3/synthesize、不得继续给 read/catalogue 命令、原稿和旧回复不变、冷打开保持计数。Provider 前停止，不执行模型、Native、Builder 或原生产写入。旧 E13–E15 已过门不重跑。

真实 D 后续请求已停止，待这条工程门通过后，才用新计数走原下一决策，不另开 workId 规避三轮边界。

## 工程结果

- `build/slice272-read-window-e16-ZJ21JJ/result.json`：真实 RED，实际下一产品请求为0/read_evidence而非3。
- 修复仅 `roster-workflow-read-role-v1.mjs` 的计数读取，复用已导入的 `projectRosterStrategyRepairOutputV1`，按每次原始 request/reply 解码，不另造命令判断表。
- `build/slice272-read-window-e16-YGS37O/result.json`：一次 GREEN。下一产品请求和冷打开均为3/synthesize；仅可 submit_work_orders/conclude，原读记录、调用、稿及生产字节保持。0 Provider/Native/Builder/生产写。

证明范围：这是计数/下一请求合同修复，不是整个实验或策略通过。D 已读材料仍在，下一正常决策复用原方法ID；不重跑已有工具，不清调用或费用。

## 一次真实恢复

原方法的第四次调用是修复后的决策，不是新资料轮：请求 `5a29813c483dc7e1701e9268d90e9341bb14bd6eecbcaee0367e3e23f5524e7d` 实际带3/synthesize及 submit_work_orders/conclude；回复 `a062935fe2a35d73ec4de7debea7c030e3249988193d5d2d7a91482c2f0487a2` 主动选择 inspect 保存的准备状态，未再读取不存在的菜单路径。92207 units，Provider14976ms，费用仍入原账。

e4774原产品编译入队；e4780只读执行成功，回执 `047406d3e4e9a4dd24e467afcc3a9a95107afaa03dbc814d5618421189299083`。返回同一 e5699158 状态：第1回合 start_of_round、一个真实有限行动、当前无部署参数域。没有重建准备场景、选择行动、修改军表/Plan、真实开局或声明未来控点。这个具体读取循环已打断，不等于原未来联合问题已收敛。

后继事实汇总PID57214已返回（33370 units/6849ms），原输出引用1411准备回执，系统识别该角色尚未读正文并自动补读一次，未接受结论。PID59109正常确认（41299 units/5814ms）后结果 `e92383b992ef8f336057cdf90000c6f52aaef125ac7ffbb433a33057c0aa4f54`，D r23/e4791，未扩大证据范围；不是纠错失败或Native重演。末日志 `runtime-e16-menu-summary-confirm-1793302513824.log`。

当前唯一ready方法后继为 `product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44`。没有运行中客户端或新对局。下一从该实际菜单与原后继继续；原未来联合问题和卡牌取舍未完成，不增加正式方案数。

## 后继真实单步：现有参数修复闭环

以上e4791是历史停点。本轮直接继续该方法，不改产品代码、不重复工程门、不清理文件。

1. 方法读到真实唯一有限行动正文（读取结果71831907，status=read），随后回复25de947c选择 `resolve_mission_start_of_round`。原意明确，但把kind/actionKey放在封装根层。
2. 工具结果5dd8feed明确 `ROSTER_WORKFLOW_NATIVE_ACTION_INPUT_INVALID`、`not_dispatched`、`nativeExecuted=false`；缺action并有多余字段。这不是规则不允许或已经执行后失败。
3. 既有 input-repair 角色收到真实反馈，自行回复5665c263：`selection:{sourceEvidenceNumber:1420,kind:'finite',match:{actionType:'resolve_mission_start_of_round'}}`。保留原意/父状态、没有另选位置或修改军表，不是Host手补参数。
4. 原产品执行结果ff814270成功：Native作用于同一私有父状态e5699158，后态f35b92d6；`mutatesSourceState=false`，`native_action_on_hypothetical_parent_not_live_or_arrival_history`。修复子任务自动满足原父任务，后继恢复为原inspect步骤，而不是另起替代计划。
5. 原后态inspect回执f67b1c52成功，D r23/e4839。真实状态：第1回合movement，双方Supply capacity=6/committed=0/available=6，两项choose_first_actor，暂无部署域。没有部署、控点、未来VP或正式对局。

完整模型原件、工具结果与费用仍在原D工作流。首方法两次调用69525/93124 units，参数修复一次235885 units；只证明该次自动恢复成功，不声称所有错误都可恢复。参数修复输入232453 units偏大，记为Medium效率观察；本轮不为此阻塞有效主线或未经对照删上下文。

调试客户端保留同一 Product Module/Run 实例，仅接收显式单步命令，单飞、按原workId/event/draft守卫、每次回复即停；不增加自动循环、不换产品链路或源文件。历史句柄PID64977已正常关闭，日志 `runtime-e16-warm-single-step-1793302890818.log`；后继已到e4886，随后E17修复并实际推进到e4929，最新状态以CURRENT及E17为准，勿重启旧句柄。

### Harness 边界

`harnessLoopUsed=true`；targetGames=StarCraft TMG。promptPackRoutes为原实验方法→参数修复→事实汇总；工具为保存证据读取、inspect、native_action。agentDecisionEvidence为上述原回复，UITraceEvidence=未执行（同产品调试客户端，不冒充Web验收）。私有分支不写真实本局记忆，trainingTraceCandidates=0/trainingTruth=false。若后续把该前缀当未来联合到达或确定得分，仍不准出；本次未据条件场景提升Skill或正式方案数量。
