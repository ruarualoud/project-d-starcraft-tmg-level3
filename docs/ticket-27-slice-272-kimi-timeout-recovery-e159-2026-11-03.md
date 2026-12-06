# E159 Kimi 超时恢复与共享传输合同

T27/S272 P5。E158原K3 `session_fdc30eed-a284-4fa0-b3a6-bf9fdaa7ea8a`没有完整新回复，不能拿上一轮lastCall冒充本轮结果。

## 事实与改动

- 真实失败为`KIMI_ACP_TIMEOUT:session/prompt`，dispatch为`shadow_failed`、costStatus为unknown。
- 既有产品`retryProviderDispatch`拒绝`ROSTER_WORKFLOW_TRANSPORT_RESUME_INVALID`，未发送第二次模型请求。RED在`build/slice272-kimi-timeout-e159-PcbqzW/red.json`。
- Producer是Kimi ACP Adapter：仅“未收到完整回复的session/prompt超时”输出共享`ambiguous`与`ROSTER_WORKSPACE_AMBIGUOUS_DISPATCH_STOP`，保留原错误和未知费用。格式、权限、完整异常回复不按网络错误重发。
- Consumer是共享Provider恢复器及现有产品命令：只读识别历史准确Kimi超时记录，不重写原件；相同请求身份、一次显式授权、费用保留及冷恢复守卫不变。恢复后仍由原方法角色处理原请求。

## 准入门

1. 原失败可分类；错误类型、Provider、费用状态不符时拒绝。
2. 真实Adapter接离线ACP超时注入，证明新producer返回共享状态；零真实模型。
3. 复制原K3产品断点，既有产品命令接受准确恢复、拒绝错误身份；冷恢复保留原pending、调用次数、旧失败和未知费，原K3与D不变。

工程通过前不再发K3。DeepSeek已到真实Native场景：模型沿用(0,0)/(7,0)，Native返回底盘出界，尚未形成可测火力场景。该结果不能当作军表或策略比较通过。

## 最终工程结果

`build/slice272-kimi-timeout-e159-0gKxzT/result.json`实际passed，4/4，首次GREEN即通过：

- 原K3超时的旧记录只读分类与四种非传输情形拒绝。
- 真正Kimi Adapter接离线ACP进程，注入一次prompt超时；实际产生标准ambiguous/unknown，未发真实模型请求。
- 同Product复制原K3停点，错误context拒绝，准确请求恢复成功；原pending、全部旧调用、旧失败和未知费用保持。
- 冷恢复后的工作项完全一致，原K3工作流字节未改。

0真实Provider、0Native，1次离线ACP超时。没有重跑E157已过检查；没有把网络恢复记作策略通过。E158恢复控制器在启动前同时要求E157/E159已通过，生产源码修订登记入manifest，旧hash及失败保留。

实际恢复命令已成功登记一次授权，随后控制器自己的`advance`误要求pending为null而停止，未调用模型。产品恢复本来就必须保留pending，E159冷恢复证据已明确证明；现把该控制器守卫改为核对同context的`explicitSingleRetry`和授权号，保留旧报告，不再次执行retry命令。后续只advance已授权请求；这不是第二次恢复授权。
