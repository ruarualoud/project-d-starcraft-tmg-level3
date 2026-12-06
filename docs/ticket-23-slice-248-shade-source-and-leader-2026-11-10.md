# T23/S248 Shade 来源与领队修复

## 验收卡

- 原件：restart-20261110-daelaam-r1-v4 的 r149→152；三个 token 创建者为 Adept-6/7/8，r151/152 却移动 Adept-6。冻结 Psionic Transfer 限定 this Unit，并以 Shade 为 Leading Model。
- 来源正确：battlefield asset adapter 保存 sourcePieceId/createdByPieceId。错误消费：crossFamilyDomains 遍历全体 Adept；canonicalParameters 仅校验真实领队距 Shade 3寸。
- 修复：共享消费者按 token 原生绑定限定单位；Shade 虚拟领队使用原几何核的全底盘 wholly-within/连通性，特性距离同源。普通领队路径不变。Host 输出事实与绑定，模型只选合法队形。
- 消费边界：产品 LegalSpace→Scene solve_formation→instantiate→Room Preview/Confirm/Apply→后继/冷恢复/签名回放；Web/CLI 同 Room 服务；已保存旧非法域拒绝，不改原回执。
- 求解器只是候选生成，原生核最终裁决；加入同锚点约束避免生成明显无效候选。
- runtime descriptor 增加明确规则策略身份；旧原房保持暂停，禁止静默换绑。
- 定点验证：同源真实 r149 三个机会只生成三对，异主拒绝，真实 Scene 合法选项→Room 一步→冷恢复只消费一次→其余显式放弃→cleanup 后继。额外针对虚拟领队的越界反例，不跑全量。
- 复用：两局回合只读审计、过去普通移动/Run/Squadron 门不重跑。新测试只复现本次确定性缺陷。
- 状态：实现和产品验证进行中；0新增真实模型，原房不写。错误 r151 起不作为策略经验。

## 完成证据

- 原r144→149五步全状态hash一致，得到真实r149失败输入；旧菜单9个组合，6个异主错误。保存于build/systematic-repair-20261110/shade-source-and-leader/red.json。捕获夹具曾遗漏Authority归一化/官方阶段保留/运行绑定，失败单列保留；最后补齐上下文通过，没有修改Rules迎合夹具。
- product/result.json四项通过：实际Room只列3个正确单位，异主Preview拒绝，Scene合法队形→Native→冷恢复仅消费一次，其余明确放弃→cleanup→签名回放一致。新隔离房4个Native步骤，0模型、0原房写。
- geometry-result.json四项通过：普通领队保持原限制、4寸虚拟领队范围有效、3寸不误用4寸、任一模型全底盘越界拒绝。反例是明确注入的空地，不冒作历史实测；首次断言误读Error.code已记录并修为message。
- 改动文件：official-unit-lifecycle-family-adapter-v1.mjs、official-model-base-geometry-rules-kernel-v1.mjs、legal-formation-search-v1.mjs、official-current-product-match-runtime-v1.mjs。新增验证/捕获脚本只服务本次缺陷。
- 实现与产品单步已过；原真实对局尚未执行新版本。两局仍R3初始化暂停，达拉姆r151起隔离为invalid_engineering，不做第三回合行动。下一恢复必须建立明确新runtime边界，不修改旧签名/费用/记忆原件。
