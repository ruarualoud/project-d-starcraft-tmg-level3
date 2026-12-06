# E274：已完成工具后的 Host 暂停恢复

T27/S272，P5。Daelaam r2 的时序查询已返回 f39a03a5；后继模型未发送，实验控制脚本却抛普通 DS_QUOTA_EXHAUSTED_PAUSED，产品保守记为 unknown。真实DS额度未耗尽。原调用/失败/计数/工具结果不改。

## 合同与改动

- 启动脚本在安全发送边界使用已有 RosterWorkflowDispatchPause；工程暂停与实际额度分别记录。
- read-role 在适配器明确未发送时保存 prepared；原Provider失败/已发重试不放行。正式与恢复角色共用。
- 旧普通异常只允许 Host 根据原控制器源码、原暂停记录、原结果、精确请求及发送账核对后，走既有 reconcileObservedUnissuedRequest；没有发送记录本身不作为证明。不造Provider回执，不改原失败字段。
- 仍由产品 Journey POST /run 自动推进；不重新执行 Native 时序搜索。

## 验证

真实 red：/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-host-pause-e274-p8ywhh/red.json。唯一工程门将验证原控制器观察→产品恢复→原后继发送边界→typed暂停→冷读，0真实Provider、0Native重算。拒绝错请求/已有发送/未知传输，保留旧调用与草案。工程门尚未完成，不发依赖该改动的模型请求。

06:42:38Z 唯一工程门通过：精确旧请求/原回执交给后继方法负责人，typed暂停与冷读自动恢复通过；错误身份、已有发送、未知传输、未退出拒绝。0真实Provider、0Native重算，原生产workflow字节未改；result.json。接下来恢复同一Daelaam原r2，不重新初始化。

## 实际恢复进展及诊断改正

原production-e274 PID55633已实际取到结论，经事实汇总与局部策略角色逐层回交，原Native未重算。一次completionStepId空旧字段纠错、一次Native引用漏search层纠错均保留，前者属于可优化的机械格式开销。作者曾提出首回合接近/布阵、第二回合起争点，但尚未正式提交，不能算Plan已改。

并行来源审核暴露实验启动器的诊断bug：两请求共享report.activeRequest，后返回者可能记录role为空；正式产品请求/回复/身份/费用账未丢。已把每个调用的诊断元数据封闭在本次callRecord，并增加activeRequests目录。仅影响后续启动的观察日志，不改当前运行/模型输入/产品状态，不为诊断日志改动重跑已过产品门。原日志保留。

## 实际 Plan r2→r3 联合提交（07:00Z 前已落盘）

workflow event1358、commit c2cfa203 已真实提交r3：军表不变，仍2000矿/120气；改componentPurposes、deploymentConcept、publicSummaryText。首回合由争标记改为staging/接近，第二回合起争点；侧翼10英寸外合法落点继续条件化。有限无见证没有被写成不可达。原生查询未重算。逐字段前后及作者公开理由见 build/slice272-host-pause-e274-p8ywhh/live-plan-r3-commit.json。它证明证据进入正式Plan修订，不证明策略优越或最终准出。

r3最终地图审核07:03:07Z出现一次Provider异常：HTTP200正文仅4字节，未取得可用审核输出，原始正文未在安全回执中保留，不能臆测具体内容。当前工作保持needs_repair、费用unknown，其余分项审核仍运行；按已有产品recover-provider一次原请求恢复，不修改Plan/工具结果/审核结论、不重跑Native。
