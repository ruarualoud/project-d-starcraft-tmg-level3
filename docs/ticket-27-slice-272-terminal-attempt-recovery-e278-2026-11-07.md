# E278：P5最新失败请求的明确单次恢复

实际失败：Daelaam原r3的HTTP500重试叶已落盘；07:35Z相同Flash最小诊断成功（478 units/2927ms），但新Journey/Core一律拒绝retryOfRequestId，且旧retryProviderDispatch阻塞分类。安全适配器和共享reconcile已有explicitSingleRetry末次请求能力，不能用旧工作流证明新入口覆盖。

## 本项验收卡

- 交付：已有recover-provider端口可显式选择workIds，并用最新expectedRequestId及新的authorizationId批准该末次失败一次；默认恢复政策不扩大，自动网络恢复不改变。旧请求/费用/语义计数/军表/Plan保留。
- Host负责：从持久dispatch定位最新失败，绑定当前pending/context/body；授权消费记录。模型不填写这些身份，不改变决策请求正文。
- 消费端：Journey.recoverProvider→workflow.retry_provider_dispatch→read-role保存请求→SecureFactory explicitSingleRetry→后继角色/冷恢复。Web/CLI使用同一HTTP端口。共享资格判断源在provider-dispatch-recovery-v1。
- 拒绝：旧祖先请求、已消费授权、相同授权复用、身份冲突、非服务错误、未选工作、已有活跃发送；普通启动不能变成无限重试。
- 唯一工程路径：当前r3隔离副本，真实HTTP复现拒绝；修后HTTP只恢复指定叶→注入只读回复→正式外层后继→冷读。Provider可注入，Native/正式调度/存储不替代。0真实模型、0Native，原源字节不变。已过E275/E276证据不重跑。
- 证据目录：build/slice272-terminal-recovery-e278-BWiriQ；真实恢复须工程通过后。当前暂停与8条服务失败均保留，不能称Plan准出。

## 2026-11-07T07:47:53.373Z 定点工程验证进行中

首次 green 脚本缺一个闭合括号，未进入产品，也未调用模型；属于验收夹具错误，不算产品修复。只修该脚本后启动 PID97516；已过无新增恢复授权拒绝、旧祖先拒绝、重复授权拒绝、非服务错误/身份冲突拒绝、仅指定末次请求入队和重复恢复拒绝。当前等待真实产品消费与后继、冷读，尚未声明全过；原 Daelaam 和三场对局保持服务暂停，0新模型/Native。证据 green-result.json、green-v2.log。

## 2026-11-07T07:48:42.460Z E278余项未通过，原流程保持暂停

隔离产品已成功消费指定失败请求的注入只读回复：目标变为 needs_model_choice，calls=1、pending=null、旧重试字段已清。最后断言因未捕获下一轮请求失败；不能据此声明外层后继或冷恢复已过。已通过前缀保留，未重跑，0真实模型/Native。下一步定位单项恢复后与其它失败工作并存时的外层调度停止原因。原Daelaam r3、原房及旧账未改。T27/S272仍5/6、P0–P6 3/7，余272/248/249/250，终局0/5。


### 后继余验的确定原因与一次补验

正式循环因七项其它失败停止是预期行为；首次冷读已过。余验夹具在另一个并行角色到达时就暂停全流程，导致目标在 assignment_prepared 被正确暂停。只将暂停限制到目标角色，复用已存消费/首次冷读，不重跑恢复/负例。依用户“明确修复后可增加一次”的既有授权，仅补后继派发与第二次冷读；0真实模型/Native。

## 2026-11-07T07:54:35.292Z E278全部受影响工程边界已通过

final-result.json汇合已通过前缀、首次冷读及continuation-result.json余项：同一指定旧请求只消费一次，正式产品再次启动到达下一轮请求（roundIndex2、无旧retryDispatch），第二次冷读和原workflow原字节不变。0真实模型、0Native。其它七项失败继续阻塞是预期，不更改全局失败规则；夹具语法/预期/过早暂停三处失误保留。四文件差异仅末次恢复资格与选择透传，详source-manifest.json。

按既有服务恢复授权，下一步仅对原Daelaam map_and_arrival发出一次真实请求；共享暂停保留，其它生成/对局不发送。原费用、失败、军表和Plan不清。

## 2026-11-07T07:59:56.006Z E278产品恢复已证，原生成与三场原房续行

覆盖下方服务暂停/余验状态。E278精确末次请求恢复、原答消费、正式产品下一轮派发和冷恢复均已通过（build/slice272-terminal-recovery-e278-BWiriQ/final-result.json）。其它失败仍阻塞的原政策不改；夹具三处失误与协调器初始化错误单列保留，未改规则或Plan。

原Daelaam r3地图审核真实请求已成功：4.950秒、86,395 units、action=read，已持久消费，尚非Plan accepted。共享服务暂停已保留原件并解除，其余7项原请求已入队，production-e278 PID5117；三场原房同版续行，wrapper5120/5121/5122，未重建房。network5123、pdf5124、Daybreak有效r13队列5125、Daelaam准出观察5126；进程07:59Z实际存活，后续不能仅凭PID认定活跃。matrix/e278-restart.json为恢复记录。

已记账约293.8064元、271,125,957 units，K3订阅未定价/旧未知费保留，下次300元通知。当前恢复新增调用尚须继续汇总。T27/S2725/6、P0–P6 3/7、T23/S24833/36；余272/248/249/250，完整终局0/5。

