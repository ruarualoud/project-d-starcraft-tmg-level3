# E279 库存 Supply 与任务 Supply 分域

T27/S272，P5。原 Daelaam r3 因独立 HTTP503 停止；不恢复旧 B，不改变军表/Plan。对局不使用库存 Plan 审核模块，本项不修改对局执行代码。

## 验收卡

- 原件：518bedd04210818a5b7475766c9c4be3d15e02b97e45772e861e726a99a8fb39 / 4270a34a8e1e09251d45288186e6ac7129d9fa1dd430f108af35c507c6e38226；错误结果 412dd7b3a568ae15d3fcec36b3b3dd8e30fa2055e2469fd2a3e3e6cdd8d869a4。原句“第1轮起始Supply 6”被库存抽取错误归到 roster.startingSupply=11。
- 当前 Native 任务工具 receipt.missionScoringProfile：Hold Position startingSupply=6，extraSupplyPerRound=2；Builder summary.startingSupply=11 是全军满编合计。原部署审核 f01aab5cc8a06d8d16e3952717005d5c939ee867e1b0452ff2669bffb754c239 已支持相应规则事实。
- Producer：prepareRosterInventoryClaimsV1；Consumer：projectRosterInventoryClaimsV1。首次/纠错同一请求合同；已保存答的 Product Journey revalidateRepairedSchemaReplies → projectRosterInventoryInterpretationRecoveryV1 → reinterpret_inventory_claims → read-role 正常消费。Web/CLI 共用 Journey。
- 修改：明确 Supply 字段语义；对精确、无歧义的任务/回合额度句按职责分流并留原句及来源，不据此判真；单位/整军合计仍与 Native 比较。未识别或混合表述不能按此规则静默跳过。
- 恢复：仅当前绑定、旧比较版本、尚未父级汇总的原答自动本地消费，原答/旧结果/费用/计数保留。部署审核及其他域保持，不替作者选择，不重新 Native 查询。
- 唯一验证：真实错误 RED；对应口径正反例、真实原答 GREEN；隔离 HTTP 产品自动重验 → 父级保持等待独立失败 → 冷恢复。剩余 HTTP503 恢复后再观察真实父级汇总，不注入假的通过审核。
- 证据目录：build/slice272-supply-domain-e279-vij7Jn。实现、工程门、真实产物分开登记；当前未完成。

## 工程结果

2026-11-07T08:18:18.566Z：真实 RED 已复现；GREEN 一次通过，任务/回合额度不与整军相比较（包括99这种错误额度也不据此批准）；整军/单位错误值与混合表达仍保持原比较。原答其余比较逐项相等。

product.json passed：实际 HTTP Run 自动重验原答，库存支持、原部署审核引用不变、原军表/Plan r3 不变；父级等待独立 HTTP503 子项；冷读相同、原 workflow 字节未改，0模型/0Native。没有注入虚假兄弟审核来凑父级通过。实际恢复后仍须观察父级汇合/正式准出。只改 roster-inventory-claims-v1.mjs；首次/纠错共用新语义，保存回复经既有 Journey 版本化重验，未改规则器或对局调度。

## 原生产结果

08:20Z原库存审核已正常重算为supported且blocking=false，原付费调用数不变，军表/Plan/部署审核不变（live-inventory-result.json）。原HTTP503单项恢复成功，最终父级汇合见live-parent-result.json。恢复后3回复428,926 units，Provider合计29.702秒，0新错误；08:22:16Z正式accepted r3，原槽位/2000矿/120气不变。整流程历史错误仍保留，不宣称无人干预或策略更优。

正式中文报告导出141配对回复/156请求，15无完整回复仍保留。浏览器目视待：iab不可用，Chrome访问file协议遭URL策略拒绝，未绕过。只核对输出来源、完整记录与中文页面源，不作视觉已验声明。
