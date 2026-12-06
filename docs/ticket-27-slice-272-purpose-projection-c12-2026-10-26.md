# T27 / S272：单一实验定义与真实 r13 结果

## 结论

单一结构修复已通过定点回归，真实作者也用了新结构；但真实设计仍带错误动作前提，审核误放行。**实验未执行，不宣称有效策略比较或 Plan 收敛。** 本项尚未整体验收。

用户要求是：实验从能够指导实际策略选择的假设出发，结果必须能对该选择产生支持、反驳或有效无差别的结论。结构通过和模型审核赞同不能替代这一要求。

## 本轮改动文件与功能

- `packages/roster-strategist/roster-comparison-purpose-v1.mjs`：comparisonPurpose v2 去掉十项可重复填写的派生说明；从单一 decisionTest 生成展示，保留历史原文只读。作者仍决定目标、取舍、条件和机会成本。
- `packages/roster-strategist/roster-comparison-decision-test-v1.mjs`：当前执行禁止旧多重表示直接准入，不静默重写历史。
- `packages/roster-strategist/roster-comparison-intervention-v1.mjs`：从现有官方解析数据投影实际单位模型数、Supply、Speed 分档及来源；不另造规则公式或动作合法性结论。
- `packages/roster-strategist/roster-tool-proof-scope-v1.mjs`：实际能力目录携带 purposeContractVersion 2。
- `scripts/verify-slice272-purpose-presentation-c12.mjs`：针对真实 r12 误准入建立定点红绿验证。
- `scripts/run-slice272-native-design-owner-c12.mjs`：同隔离产品流程增加一次 r13 设计/前审验证入口；不自动执行 Native 或恢复旧生产。

## 一次对应验证

`build/slice272-purpose-presentation-c12-5eAscE` 复现旧设计误准入；修后 `build/slice272-purpose-presentation-c12-7O6uKe` 四组通过：旧设计禁止当前执行、冻结单位事实原样投影、拒绝重复派生字段、保留旧历史并验证新定义与来源相符。0 Provider / Native；原 workflow 字节不变。既有已过验证未重跑。

## 真实链路

`build/slice272-native-design-owner-c12-FgFdWQ` 同一进程请求 41–44，23:48 正常退出；42 作者返回与 44 审核均保留。设计为 `3319cca8b5c7c5e00ad816dca64e36087071fbb45fbba57ae9fbee51006e6e6c`，审核为 `43bef1d229efe1190af0eb57840f586d99338053aa4b496bc325ede5538a6fff`。

已核对 request-42 的实际输入包含 Native unitFacts 和当前合同诊断。因此此次 Speed 错误不能归因为后端资料未传入。作者仍沿用旧机制文字，并把只有反应开关变化的实验联系到未测的 Goliath 作用；审核也接受了它。更具体的因果归因（历史锚定或模型读取失败）尚未由对照实验证明。

`result-44.json` 的 preflight_accepted 是需要修正的误准入，不能作为执行许可。详同目录 `PURPOSE-R13-HOLD.zh-CN.md`；没有新增实验、Native 动作、对局，原 A/B 与 B r23/event12227 保持暂停。

## 后续最小交付物

1. 机制前提与比较范围共用准入：用本次真实错答作回归，不再让模型自由叙述替代 Native 可执行前提；单一反应开关结论不能排名未改变单位。
2. 同一设计标准用于作者与审核：实际选择→条件假设→指标/成本→结果分支→具体 Plan 决定；缺少决定映射的实验不执行，事后不扩张标准。
3. 合格设计实际执行→作者据结果取舍→Plan 修改/保留→受影响复审。允许有效反驳及无差别，但未测不得冒充成功，也不得无新增证据重复设计。

本轮268987 units / 已知估算USD0.028296150；累计2825363 units / 已知USD0.280578900加既有未知费用。T27 5/6、T23 33/36、余4片、工程11/12、正式Plan0/6、新局0/12不变。
