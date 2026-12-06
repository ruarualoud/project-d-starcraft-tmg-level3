# T27/S272：实验方法参数与场景交接（E207）

归属 P1/P3/P5。正式 P0–P6 仍3/7、T27 5/6、T23 33/36，余Slice272/248/249/250，新局0/12。原B r23/event12227不动。本项工程验证0真实Provider/Native；C后继输入余项通过后，原四支同版续行，见末节与build/e207-live-current.json。

## 用户质疑对应的实际责任

此前把局部转换/恢复通过外推为整条链路可续产，没有把首次、补丁与旧基线、来源返回、保存回复恢复、后继输入统一验收。验证脚本也曾猜测内部字段与状态，导致夹具错误拖慢修复。这是实现和验收范围选择失误，不是用户缺少提醒，也不能全部归为模型幻觉。

已有规范不重新建一套；在 implementation-standard 原文件补具体执行要求。规范、局部通过、产品交接、真实策略产物分开计。昨晚比较后的已核对窗口：K3 15次回复只Plan31→32的Goliath用途变动，DS17次回复仍Plan31，不是32轮战略优化。详E205原记录。

## 真实失败与源原因

D/DS r31，方法 `product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:b3b12a389cbdb69c`。
请求4f0a01da656580e31519622359d54f0ef603ea7c6344e0d9ca8971f85724c009，回复16bb1acbd8d031df11323e1e0c2113a9b4dcfab3aa0119bff1bda40cb925bad0。

- 继续方法的Host批次进度确实记录了已完成的Goliath场景f7334fce，但场景目录只遍历待修复链，遗漏同实验已完成来源，实际只提供根场景09cd8aa5。旧任务退役不意味着原生场景字节失效。
- 模型仍填旧argumentsJson，未明确选择实际sceneSource。原通用错误却要求内部step.kind，偏离真正缺失的语义参数/来源。不能由Host猜想它要哪个场景，也不应让它重写完整方法。

## 改动及消费端

| 责任 | 实现和实际消费者 |
|---|---|
| 同实验已完成场景身份 | roster-workflow-state-reference-v1/projectRosterWorkflowDelegatedScenesV1；被workflow、read-role、laboratory共同调用。只按Host记录sourceEvidenceId查准确原件，同goal/army/rules/map/source绑定相符、成功原生回执一致才提供选择；不因文本提到hash而猜场景。 |
| 真实语义参数诊断 | roster-host-step-kind-v1/projectRosterHostStepKindsV1；首次experiment-operation与编辑work-order-edit共同消费。kind由唯一参数形状导出，缺参/冲突保留，不凭格式放行。 |
| 只补错误步骤 | roster-operation-step-repair-v1；源Schema生成repair_steps，只补参数与明确来源，Host保留stepId、guards、方法条件、顺序和未解问题。首次及保存回复修复沿原operation编译器。 |
| 正式自动恢复 | read-role/projectRosterWorkflowFeedbackRecoveryV1 → product-journey → run.resumeRoleCorrection。保留原错误/调用/费用，仅本次新接口的一次语义修订，不能反复授额。 |

参数修复不是事实或策略批准。Native合法性及来源要求继续执行；Marine已完成测量不重算。

## 工程证据

目录：build/slice272-method-handoff-e207-KWaHM3。

1. red.json：真实旧请求复现两缺口。
2. green.json：场景可选择、真实参数诊断两项已通过；余项被新增验证Schema的空对象错误阻断。
3. remainder.json：将空对象改成裸null仍不符合本仓库注册器，属新增代码错误；之后改为复用原Schema的保留字段定义。
4. remainder-2.json：编译已完成，断言却把Native.steps当成wire.shots；属夹具错误。修正为明确验证参数转换，并在断言之前保存compiled-step.json。
5. remainder-final.json：仅未过两项通过：保留方法/准确场景/武器顺序/伤亡选择；拒绝冲突、缺来源、变化的事实绑定。此前通过两项不重跑；0Provider/Native。
6. product.json：同正式产品入口，原D隔离副本，3/3、exit0。正式外层自动授予精确修复→实际请求交付场景/参数→来源读取后明确确认→下一spatial工具与summary依赖入队→冷恢复一致。2次离线回复注入、0真实Provider/Native；原D workflow字节不变，旧调用/费用/草案保留。产品检查一次通过，没有重跑旧测量。

实际准备的新请求已含四个精确场景选择，且只有current-ranged-activation一个步骤需要补参数。首次消费后正确进入evidence_reads_pending_recheck，先交付来源再确认原提案；这不是重算火力或模型重写方法。

## 当前剩余

- E207本次受影响产品交接已通过；未执行Native火力测量或真实模型，不代表D比较完成或Plan准出。
- C/E206下一角色实际请求与冷恢复已补验，successor-input-proof.json证明授权/边界/当前军表完整交付；不代表联合实验结论或正式Plan。
- 受影响共享链路通过后才恢复真实生产；不能凭本文件、绿色数量或进程存活称C/D完成。

工程验证未提交、未清理、未修改原生产断点，0新模型费用。

## 原工作流同版续行

C/DS68408、C/K368409、D/DS68410、D/K368411，新Node加载同版本源码；命令/源码hash/证据见build/e207-live-current.json，各e207-live.log。原断点和旧账保留，优先消费已保存回复，不重算已完成测量、不重置计数。启动不是最终产物，后续须按实际返回判断。

## 同版真实续行观察

- C/DS原作者付费答已被产品自动消费，进入r26的有限联合到达调查；真实返回fb216229提出第一回合准备与真实菜单读取，随后准备工具实际返回并继续下一方法。尚未证明三队到点。
- D/DS真实回复59ffd6fad134682cb30bbbea3e9c36b961543e678926c50807e40f3c3b64409b使用repair_steps，主动选saved-scene-2/f7334fce，只补Haywire/Autocannon/Scatter及原256样本配置。合同通过、完成来源确认，随后Native工具实际dispatch（event13185/inputRef faa7035cc16c24f61f962ebbfc887d8b5a6b278dab040ab4869531c212f89843），状态running；尚未得到测量结果。原Marine估计未重算。
- C/K3新Plan23→24已保存，军表未改；e207-C-kimi-plan23-24-diff.json显示仅publicSummaryText纠正升级仅属于两支已购升级的Marine，裸装第三队不享有效果。不是路线/部署/反制战略优化。当前继续原审查。
- D/K3仍r32来源审查，真实进程在运行。所有最终readyForRelease仍false。build/e207-live-observation.json保存最近状态；状态变化以后者及实际进程为准，不能把本段当实时状态。
