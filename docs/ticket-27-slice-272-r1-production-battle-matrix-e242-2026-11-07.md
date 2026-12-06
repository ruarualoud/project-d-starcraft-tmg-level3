# E241–E242：r1生产准出与完整对局矩阵

Ticket27/Slice272 P5/P6 → Ticket23/Slice248。用户2026-11-07授权完成当前生产并执行固定敌人/换对手/换地图及DS/K3对照；DS额度耗尽暂停。矩阵为暂定5场，用户异步分组意见优先。

## 当前生产
同decision-6e3abef9-6a93-49e8-b314-47939f9851df，从r1续至正式准出；不重建旧工作流或战史。生产结果 build/slice272-restructure-release-e241-wiIcJs/result.json，PID92703。

## 已发现的具体开局缺口
workflows/:id已有accept但没有launch-room；现有Host仅消费旧preset/iterative会话。现有v694只证明新准出回执能转记忆，未证新产品开局。K3已用于规划，当前在线席仍只启用Flash；二者接线必须分别验收。

## 最小工程交付（同一产品链路）
1. Web/CLI只交workflowId与期望revision；Product读取readAccepted原件、Native军表和冻结地图，返回服务端开局描述，禁止调用者塞Plan。
2. Host持久保存decision_workflow身份、接受版本、实际双方军表/地图；server冷启动读取相同接受原件，用现有Standard工厂→createEnvelope/legalSpace/preview/apply/replay。已有旧入口不改义务。
3. 正式Room读本席投影，用现有roster-plan-turn-plan-bridge注入新Plan；核对当前源/军表/任务/部署/实际地图，不能把旧全军时序要求硬套新条件计划。
4. 单步复现缺失HTTP端点；工程GREEN经过同HTTP→Host→原生房间→Bot记忆→同房恢复，0模型费；只测本缺口，既有审核不重跑。
5. K3如需对局适配，复用现有Agent/工具状态机，只替换Provider端口；完整/无效/未知返回复用恢复协议，先零模型单步再真实。

## 分组与报告
详 build/r1-battle-matrix-e242-AcuVPu/manifest.json。固定敌军的实验改变规划信息边界；换对手用已审计Daelaam参考表；换地图用已有Daybreak6.0.9语义配置，任务/部署/2000分不变。DS/K3同表同Plan对照不声称写表能力差异。每局保留每动作截图、公开理由、工具结果/骰子/得分/Plan延续和费用，失败停点单独记录；不得虚构隐藏思维链。

所有运行保持计费分账，不清旧账；如果DS额度不足，不用K3暗中接替，整体模型调用暂停。不可把429限速/超时未经诊断说成额度耗尽。当前T27 5/6、P3/7、T23 33/36，余272/248/249/250不变。
