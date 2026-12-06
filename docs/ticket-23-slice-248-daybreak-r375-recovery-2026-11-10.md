# T23 / S248：Daybreak 第五回合 r375 恢复

## 结论与边界

原房为 `build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-daybreak-a1`。Queen 在 (20,23) 英寸，底盘直径 3.15 英寸，冲锋骰为 6，实际移动上限 12 英寸，目标为 Marine 3。没有新开房、改骰、强制 Pass 或清零历史费用。本项不证明整体规则已无缺口。

此前 v11 轮廓搜索修复没有解决本局。r375 最新已完成模型答明确看见了 27 份失败搜索，仍尝试换锚点/权重；16 次候选实例化实际仅对应两种几何。不是网络未返回。

## 原因 → 方案 → 影响面

1. 原生冲锋失败证明器只支持无高地入口的平面地图，遇本图入口即退出。有限路径搜索又未找到可执行动作，强制结算因此没有后继。
2. 新增保守的完整区域覆盖分支：忽略普通地形和全部高差/入口限制，只保留原执行器在任何高度都禁止穿越的 impassable 地形与底盘碰撞。允许更多假想路径仍无法到达，才能证明真实路径不可能。Raptor Strain 和飞行等不受该证明覆盖的对象退出；数值使用向宽松方向的容差。没有修改地图和物理规则。
3. 旧查询键包含锚点和权重，换参数就被当成新搜索，即使 Native 实际输入完全相同。求解器现记录真实实例化参数集合的摘要；同状态、同合法域、同求解器重复同一失败几何集合，正式 decide 保存新回执后停止，零额外模型请求。它仍是 unknown，不冒充冲锋失败证明。

生产者/消费者：

| 边界 | 实现 | 本项证据 |
|---|---|---|
| 确定性几何证明 | `official-charge-composite-cross-section-proof-v1.mjs` 的独立 unconditional geometry；`official-charge-bounded-region-proof-v1.mjs` 复用完整覆盖 | 原 r375 六个目标全覆盖；去硬障碍、授予 Raptor 不能错误判失败 |
| Native 域与执行 | `official-charge-occupied-cross-section-proof-v1.mjs` 只在已有证明未覆盖时追加；现有 melee runtime 在出域和 apply 时同源重算 | 实际 Room 自动生成唯一失败域，经 preview/confirm/apply 到 r376 |
| 模型/Host 决策 | 已有 live decision singleton，无新增策略注入 | 原保存会话+新版 LegalSpace → 自动决定，0 Provider、0空间查询；旧不明请求与费用不变 |
| 搜索观测 | `legal-formation-search-v1.mjs` 的 attemptedGeometrySetHash | 捕获原场景实际生成的参数，16 次/2种；改锚点和权重集合相同 |
| 调度与恢复 | `live-flash-decision-port-v1.mjs` 的分类/returnPlacementSearchToPlanner | 注入重复失败，外层 decide 停止；新几何/新状态不被误判；冷恢复不再调模型/工具 |

## 最少验证与实际证据

都在 `build/systematic-repair-20261110/daybreak-r375/`：

- `query-before.json`：原产品查询复现 unknown、16 次路径碰撞。
- `relaxed-geometry-diagnostic.json`：只用于定位的宽松几何诊断，不是产品回执。
- `product-after.json`：原生六目标证明与两种反例已通过，随后测试夹具缺必需 promptArtifactStore 接口失败；这是夹具错误，不计作产品修复。
- `product-remaining.json`：仅补剩余自动 decide → 冷恢复 → 真正 Room preview/confirm/apply → r376 与后继 LegalSpace。Queen 底盘未移动、原房/原费用未写，0模型。没有重跑已通过证明。
- `loop-after.json`：原场景生成参数与摘要一致；正式外层停止和冷恢复通过。失败的 Native/Provider 边界为明确的测试注入，其余产品调度不替代。
- `stop.json`：停止重复调用的宿主记录；可能在途请求费用未知，未丢弃。

通过后已于 2026-11-10T02:25:21Z 恢复原房，driver 98843；实际推进结果见本文件末尾与 live-resume.json。不能用 PID 存活替代推进证据。

## 当前工作量

T23 为 33/36；余 S248 对局与产品收口、S249 复盘进化、S250 报告。T27 为 5/6，P0–P6 为 3/7。没有新子代理、K3、安装、清理或提交；保留第一场完整对局及 Wiki 复盘数据。

## 原房恢复观察

2026-11-10T02:28:37.675Z：原房已实际到 r377。r376 resolve_charge 为 0 模型调用，Replay 与当前状态一致；保留旧原件和费用。`live-resume.json` 记录最近动作。
