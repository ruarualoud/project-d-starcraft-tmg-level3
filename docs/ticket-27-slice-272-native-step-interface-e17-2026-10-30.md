# E17：普通实验与纠错共用来源选择接口

T27/S272 P2/P3/P5。不是新增策略或第二套规则执行器。

## 具体重复缺陷与假设

D的25de947c把kind/actionKey放错层，5dd8feed在Native前拒绝；5665c263通过已有selection成功恢复。随后b4c0f9ee普通方法再次提交根层actionKey/actionType/parameters并手写stateRef。当前停在r23/e4886，下一工具未执行，PID64977已正常关闭。

排序核对：①普通工作单只要求argumentsJson字符串，调用者仍须重造封装；②当前工具说明与执行器不一致；③菜单正文未交付。实际原1199工具合同已明确selection，菜单读取71831907状态read，既有修复成功证明执行器支持该接口；因此主缺陷是①，不靠继续增加提醒或纠错轮数。

## 设计及数据流

普通方法仍选择实验/步骤/动作，不改变其权限。仅将新请求中的native_action步骤改成明确的nativeSelection字段：一个已存证据或前序步骤来源、finite/domain/formation、一个index或精确match、显式参数/条件骰子。Host构造已有 `{selection:…}`，清除与该接口不相容的手写parent/seat/action封装；调用者仍能选任意受权限允许的当前菜单项。非native步骤不变。

现有结构化注册器只接受kind区分的封闭联合。因此步骤wire增加kind=native_selection/tool，映射后去掉；非native步骤的参数、绑定、guards、顺序和内部合同逐值保持。不放宽共享注册器。来源选择校验直接导出并复用原nativeSelectionContract，不另写第二套规则。

沿用同一编译器及resolveRosterWorkflowNativeSelectionV1：来源解析、菜单读取资格、未来菜单选择点、唯一匹配、父状态/席位/行动ID与Native合法性都保持。参数/骰子仍由模型显式选择，不填默认值或生成结果。多步骤顺序、guards、scope、完成步骤不丢弃。

版本隔离：新操作命令标明nativeActionStepVersion；旧付费请求仍按自身旧schema/映射解释，原件不改，不迁移原队列或清历史。新字段映射到原内部工作单后再走原工程门，不按文字猜含义。

## 定点工程门

以真实baeffc方法和保存回复构造隔离同Product Run请求，先RED证明普通native步骤未采用选择接口；再一次GREEN验证：新schema禁止旧根封装；显式注入选择经产品回交/编译入队；选择解析与已成功ff814270的父状态、席位、行动完全相同；冲突来源/未给domain参数仍拒绝；非native步骤、原稿、原回复和冷恢复保持。只复用该成功Native原件作逐值对照，不重新执行Native或调真实模型。通过后才继续原D，并如实区分工程与真实效果。

## 工程验收

- `build/slice272-native-step-e17-lVcI5M/result.json`：RED，实际产品请求缺少nativeActionStepVersion，仍为自由argumentsJson。
- `build/slice272-native-step-e17-RryUqw/result.json`：首次修改未通过，Provider前的注册器拒绝非kind区分的联合；没有模型调用。未放宽注册器，改用其现有kind形式。
- `build/slice272-native-step-e17-adx1I8/result.json`：修改后一次GREEN。真实Product Run请求→注入回复→既有编译器入队→冷打开；选择解析与ff814270真实成功父状态/席位/行动逐值相等。冲突来源与缺domain参数仍拒绝，原稿/生产文件原字节保持，旧付费请求仍可解释。0真实Provider/Native/生产写。

代码涉及普通操作命令wire、来源选择wire/helper、原校验器的导出；未改Native算法或策略决策。当前证明仅为工程合同，真实新请求效果尚待。原D r23/e4886队列保留，不手改旧坏工作单；通过原产品执行/修复接续。

## 真实产品接续结果

1. 原队列旧回复b4c0f9ee没有被重写；原inspect返回990a4666，旧行动参数被产品在Native前拒绝（6362d1a）。正常接入原input-repair，不增加轮数或清历史。
2. 新请求372756ed确为experiment_operation_command 1.1.0。真实回复087dae89直接提交nativeSelection：证据1445、finite、index0；没有stateRef/seat/actionKey手写封装。来源菜单项需要正文读取，产品自动读66a74268后由同一角色确认，回复a3eeef73；这不是再次执行场景。
3. 编译入队后961b3bf2实际执行成功：choose_first_actor，player1，父状态f35b92d6→0100d6e0，1次Native转换，原房不变。修复子任务自动满足原父任务，接回原inspect-post-first-actor。
4. 后态1fd02ba1成功：第1回合movement，1项pass，15个参数域（8个deploy、7个Armed and Ready）。不是部署已执行、到达、联合控制或未来VP证明。
5. 事实汇总4a0527be已保存，D停在原r23/e4929、稿ad55d4b7不变，下一原方法`...:strategy-frontier:investigation:method:d343f8964c2cf433`。PID92795单步客户端已正常close/exit0，无pending，不自动重启旧PID。

本段3次真实请求共552447 Provider units（240424/243503/68520）；Provider耗时10407/8345/9982ms，不是端到端耗时。费用入原账，未清零。修复输入仍约24万units列Medium效率项，不能把接口通过说成性能优化或策略收敛。

另记录一个未修的事实汇总偏差（Medium，不改变Native）：818cce1a文字称八个单位均有Armed and Ready，但权威菜单实际只有七个，player1-branch-a778b39cffc2没有该域。其余“未部署/未证控点”的边界明确。后续必须使用具体当前选项，而不能把能力实现引用或这个汇总的全称句当成规则事实；不手改原模型回复，不将本批汇总当整份Plan验收。来源枚举应由工程提供，模型负责条件解释，后续按具体缺陷处理。

### Harness 记录

harnessLoopUsed=true；targetGames=StarCraft TMG。改动路线为普通实验命令→原编译器→原Native→父级回交；agentDecisionEvidence为上述原请求/回复，UITraceEvidence=未执行。所有动作在私有条件分支，未写真实本局记忆，trainingTraceCandidates=0/trainingTruth=false。新接口真实有效，但C比较与D策略/最终准出仍未完成。

## 本项 diff 摘要

- `packages/roster-strategist/roster-experiment-operation-command-v1.mjs`：1.1.0普通工作单wire、步骤kind区分、新请求映射；旧保存请求保持。
- `packages/roster-strategist/roster-native-choice-command-v1.mjs`：普通步骤的显式来源选择schema和纯映射；原单行动纠错路径不变。
- `packages/roster-strategist/roster-workflow-laboratory-v1.mjs`：仅导出原选择校验器供wire复用；不改变算法。
- `scripts/debug-slice272-native-step-e17.mjs`：针对实际错封装的隔离同产品红绿门，不运行Native/付费Provider。
- 本报告、E16历史状态说明、`CURRENT_WORK.md`及根`TASKS.md`/`PROJECT_MEMORY.md`同步事实与恢复边界。无提交或无关源码修改。
