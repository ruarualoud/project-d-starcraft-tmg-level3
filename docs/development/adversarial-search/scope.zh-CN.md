# 对抗搜索首期范围（2026-12-01）

此线路只在外接盘 `starcraft-search-route-20261201` 开发，分支为 `codex/starcraft-adversarial-search`。基线为 `ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2`。不恢复 LLM/F7、人机房或 PPO，不调用模型，不发布、不提交、不推送。

本期采用双人、公开信息、轮流窗口与有限时域。固定 Standard 54×36 英寸官方平衡地图、Gauntlet 部署和 Hold Position 任务。P1 为 Raynor's Raiders + Jim Raynor，花费 280 矿；P2 为 Khalai + 一台小编制 Immortal，购买 Shield Overcharge，花费 300 矿；采用正式 `rules_legal_unspent_lost`，其余预算丢失。初始全军预备队由正式工程开局工厂构造。部署、移动、阶段选择、支付、反应及攻击均由现有原生规则处理。

来源为 Wave4 v31：`wave4-u98-c88-r50-pvp-data-engineering-v5` / `scoped_native_abilities_v31`，候选 manifestHash 为 `0adde6a6f9123bc148cba76ad07808f5607fe0794b74a5a6d12286a6ef493aa2`。搜索使用该发布来源的显式 Immortal 原生能力子集和该双军表的标准武器；同版标准基础行动继续由原生运行时提供。另保留通用工程构造器使用的 Firebat Stimpack 生命周期提供者，但军表没有 Firebat，不能使用其行动。所有实际选入定义、派生 manifestHash、rulesRuntime、几何与地图摘要随 JSON 冻结，不能将其称为整版全部能力已验收。

选择一个可逐骰校准的局部终局：在当前 “Justice” Revolver 批次结算结束前，P1 对 P2 累计造成至少 2 点伤害，成功效用 1，否则 0。从合法预备队开局保留完整原生前缀，固定已发生的命中结果；本武器没有 Surge；未发生的护甲骰在其正式窗口才枚举。此前目标反应窗口已被双方放弃，Improved Barrier 不在本次根节点的可选动作内；固定前缀不声称最优。这是攻击窗口的目标概率，不是比赛胜率。另行探针验证原生比赛真实终态。整场胜利搜索仍是独立未覆盖项。

视角 P1，对手 P2；真实响应方从原生窗口读取。搜索深度 8 个动作/响应窗口，边预算 256，反推预算 64。参数未全枚举、概率余量、边预算与时域不足均保留 [0,1] 未知项。状态键包含完整无损 JSON 规则态及剩余深度，不按血量、位置或画面合并。没有开局分布，不汇总自然胜率。

Archon 的 15 个定义保持暂缓；Alarak/Firebat 工程几何和 Slayer 复杂地形路径边界维持原标注。本固定军表不含这些模型，不扩大生产准入。所有数据仍为 `trainingTruth:false`、`fullMatchAdmission:false`。

搜索分支只调用同步 Native；工程交付另走 createEnvelope → legalSpace → preview → 显式工程确认 → apply → replay，并在新进程中重放。工程确认不是用户在 UI 中点击的证据。上游 25 份原始设计保存在相邻 `portable-search-kit/reference`；它们是研究原件，不是功能完成清单。
