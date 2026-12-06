# E224：静态地图调查的不适用空间参数

T27/S272：CD已经ready；A2固定表已Plan2，B2从空表生成1720矿/6单位Plan1，稳定性尚未通过。B2构造阶段4次回复后因investigation_spatial_scope_invalid停止；A2已安全停止，均原断点。

## 根因和责任

B2明确选择map_geometry/source_fact，附带spatialScope的单位、标记与independent_legs。该字段按当前协议只用于current_action_arrival/arrival_round/earliest_arrival/marker_control，静态源读不使用它。旧Host把不适用参数当事实错误反复让模型写；重复提示只给通用条款，未处理确定性参数。这是工程入参投影缺口。到达目标仍为作者假设，不能通过地图几何证明。

## 合同

生产者保留模型选择的观测类型、原问题、条件、后果及完整军表/Plan修订。共享事实入口只把已知非空间观测的不适用spatialScope置null，原值写outputProjection；不修改observation/proofRequirement/roundScope、任何结论或决策。空间观测缺范围仍拒绝，真实joint范围原样保留。历史已有联合范围仍受独立连续性守卫校验。

消费者（首次/局部纠错/保存答重验）共用read-role投影。原付费答资格严格绑定work/role/scope，且仅旧错误全为investigation_spatial_scope_invalid才复用；不增加纠错额度、不重发模型、不清记录。所有语义/合法性/来源检查仍运行。后继只可拿map_geometry/source_fact，不得把原文期望的route witness当已证明。

## 证据

/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-inactive-spatial-e224-hl2cYX/red.json实际复现，local.json一次GREEN五项；只新增此Bug的复现/边界验证，不重跑E223。Product84665隔离验证原B2自动重验→实际Builder分支1800矿与Plan修订→调查实际请求→冷恢复，0真实模型/战斗，待结果。通过后才能恢复A2/B2同版。

## 已观察的自动恢复

B2首版构造曾拒绝把阵营卡当普通卡、Elite超限、对未提交候选使用移除动作；原流程自动纠正后形成合法1720矿草案。它们是已纠正的候选/操作错误，不伪记零失败。A2军表始终固定；C/D最终准出保持，未知条件经验不升级为成功。

## 产品两项已过；原AB同版恢复

隔离产品实际消费原5f332b70…付费答并落实所选Builder分支，1720→1800矿、Plan1→2，生成真实experiment_planner请求。授权保持map_geometry/source_fact，原路线期望和parentObligations仍保留resolvedByLocalAnswer=false，不冒称到达证明。冷恢复/原生产hash已过；首次末尾统计把只读builder_branches当新Native实验的夹具错误已保留。仅按原完成回执核对该统计余项，2/2通过，0真实Provider/0战斗实验，三个只读查询。已过收口/改表/冷读未重跑。

原A2/B2 plain resume同版启动，PID87761/87762；不加recover计数或重买保存答，实际生产推进仍需观察。manifest已更新代码指纹、日志和工程证据。
