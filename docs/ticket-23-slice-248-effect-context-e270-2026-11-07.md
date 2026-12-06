# E270：效果断言不得绑定历史原因从句

T23/S248；共享 Planner/Action 审核，复用 T27 P2/P5 输入与恢复规范，不新增 Slice。

实际 known r154 选择 Kerrigan Ventral Sacs，正确写放置 Faction Indicator；后文“since the Omega Worm is destroyed”说明已有虫道被毁。审核把更早的名词 use 当作产物生成动词，跨从句断言会生成 Omega Worm，导致三次无效模型纠错。四份付费回复、计数、费用保持。

字段职责：Native candidateId/effectContract 决定动作身份；模型保留策略理由；Host 只识别明确矛盾断言，不能把位置、已存资产、历史原因视为新的产物。

消费入口：live-flash-decision-port-v1.mjs 的 inspectStarcraftTmgSelectedActionIdentityClaimsV1 被 Planner 和 Action 校验共用；Web/CLI 均经同 Live port。新请求与保存答重验共用函数；分别更新 Planner/Action normalization 标记，保留原答与旧计数。无新角色、工具、Rules 或策略 prompt。

本次准出：原付费全文 red；去除 use/activate 等不蕴涵生成的词，按从句绑定结果谓词；同一故障的肯定产物/属性/被动语态反例保持拒绝。随后从隔离房间实际 HTTP drive 复用已付费 Planner 到 Action 发送暂停，再 SQLite 冷读。原房、旧账不改，0 模型费用。已过 E267/E268 边界不重跑。

证据 build/slice248-effect-context-e270-AQLxz5；实现、同产品恢复、真实续行分别记录。当前共享工程暂停，非 DS 额度耗尽。

## 04:26Z 产品证据与04:28Z恢复

原付费全文 red→green；Planner/Action各8个本bug正反例通过。HTTP drive实际从provider_output_invalid消费旧Planner，保留4旧答/三次纠错/用量，获得6个合法资产摆放选项并推进Action，再被发送暂停拦住；原房r154不变，0物理模型调用。独立SQLite冷读取得相同Planner，原件逐字节未改。详result.json、observed.json、cases.json；产品门已过，不重跑。

共享暂停解除，三个原房使用同版代码恢复；matrix/e270-restart.json。真实r154后继待观察。E268属于另一条离线工具执行路径，仍待Native结果与后继，不借本门宣称它通过。

## 原房真实后继

r154保存Planner已复用，仅新增一次Action（19.920秒），Native实际创建 reserve_deploy_beacon 至r155；不是Omega Worm。replay一致，1029-r155完整桌面截图已目视。原付费回复与三次纠错保留；不证明预测/资产风险叙述全部正确或策略最优。证据 live-original-result.json。
