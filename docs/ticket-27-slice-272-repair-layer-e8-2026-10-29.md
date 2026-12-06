# E8：修复分流必须尊重错误所属层

归属 T27/S272，P2/P5；不新增 Slice。工程设计先行，真实请求等待本门。

## 已观察的失败

C 原 r14/event4245 的执行前绑定错误已由 E7 自动恢复为 `needs_model_choice`，事件4246/4247保存了精确原件与未执行状态。随后产品 Run 的 `projectRepair` 先将这个工作流层无效参数送入 `inspectScenarioInput`；原生层只认 `{kind:source|branch}`，收到完整工作流 stateRef 后抛 `PREGAME_LAB_BASE_INVALID`。因此尚未创建修复任务便停止。不是网络/模型回复失败，也不是道路不可达。

## 数据交接合同

| 生产者 | 消费者 | 必须保持的行为 |
|---|---|---|
| 工作流状态绑定校验 | 共享工具修复分流 | 源头已给出 `roster_workflow_state_ref_v1`、`executed:false`、`dispatchOutcome:not_dispatched` 时，直接保留该层修复合同；不把无效参数再交下层解释 |
| 原生场景输入校验 | 同一分流 | 真正到过原生层的旧失败继续由原生校验器诊断；不通过 blanket catch 吞掉未知错误 |
| typed 修复合同＋原失败回执 | 同产品 Run → 参数修复角色 | 保留原任务、实际绑定、来源、权限及计数，只生成一个有界修复后继；不替模型删参数或选场景 |
| 持久化工作单 | 同产品冷打开 | 原失败/修复输入不丢、不重放、不另派重复后继；规则事实/Plan状态不变 |

本次不修改场景参数、Native规则、原生产工作单、军表或Plan。采用实际 C 失败及冻结场景构造同产品 Run；只隔离这一失败工作，明确不等同整份Plan验收。原生检查是真实实现；Provider禁用。正常和其他错误只用于检验本修复的层级边界，不扩跑已通过测试。

## 验收

已完成一次 RED→GREEN：

- [d960Ns 原失败](../build/slice272-repair-layer-e8-d960Ns/result.json)：实际 `Run.advance → projectRepair → inspectScenarioInput → resolveBaseState` 复现 `PREGAME_LAB_BASE_INVALID`。
- 仅修改 `roster-workflow-laboratory-v1.mjs`：精确识别源头的未执行状态引用错误，优先交原修复合同。没有 blanket catch、没有猜场景、没有删除无效参数；原生层自己的输入仍原路校验。
- [7fSeDU 修后结果](../build/slice272-repair-layer-e8-7fSeDU/result.json)：同产品 Run 自动创建一个修复后继；原任务的 attempt、失败历史、结果不变；冷打开不重复；真实原生输入检查仍工作；未分类错误仍抛出。最后捕获[实际修复角色请求](../build/slice272-repair-layer-e8-7fSeDU/request.json)，包含原错误、原参数、原出处及当前修复合同。
- Provider=0、Native新执行=0、原生产写入=0。请求捕获用具名工程停止，不冒充真实模型答复。原生产 C 字节不变。已有 E7 绑定/迁移、E6 初始化及其它通过门未重跑。

工程通过只证明这条交接，不证明路线已执行、模型策略正确或完整 Plan 已通过。

## 真实观察与下一设计边界

同版 E7 真实轮中 B 已完成战斗/损失域 conditional，剩余对手/连续性域尚未结束。C 在原 r14/e4247停止；B/D安全排空到 r8/e6970、r18/e3640。三个旧进程均退出、无 pending，完整原停点与8份实际回复用量（1,024,802 units，非人民币报价）保存在 `build/engineering-e8-safe-stop-2026-10-29.json`。

D 作者认为“换Tech Lab但保留四Marine及双Marauder”是新候选；实际新旧 candidateInput 逐值相同，hash 均为 `2304265bed6563ed943b5fef14107023eb0eace0ef3362a4e273369d44c58a1e`。旧原件 `795b3912…` 与新结果 `3fa0b849…` 都为相同 Core 超限。新拒绝已自动回战略作者，参数修复器没有擅自选卡，但“相同候选是新实验”的事实误认仍需处理，不能继续空转。

**下一项先设计再单步**：候选身份/已完成负面事实应由工程逐值比较，不让每个角色只读摘要重新数Core。核对现有查询复用及作者输入：精确同候选、同冻结Builder的合法性拒绝应保留原证据并明确“没有新观察”；分页/搜索策略改变不能改变该候选本身的合法性。真正候选变化/数据变化仍须新Native审计；预算搜索没有执行不能冒充搜索无解；战略作者仍决定具体修改，工程不选军表。随后用上述两份真实原件在同产品单步验证交接与循环停止，再恢复真实组。

本项尚未实现，不据 E8 的 GREEN 放行 D；本轮保持三组安全暂停，没有新正式军表/Plan发布或对局。T27 5/6，T23 33/36，关联余 S272/S248/S249/S250 四片。历史 accepted2/6（B质量修订待）、新局0/12。
