# F2 WikiSkill 正向选择工程证明

2026-11-10。验证入口 `scripts/verify-slice249-wiki-positive-selection-v1.mjs`，结果 `build/ticket-23-slice-249-wiki-positive-selection-v1/result.json`。

复用已过矩阵测试保存的真实 Daybreak 分支状态，新增两个隔离分支：基线执行合法 Pass；候选通过产品空间工具求出 Marine 3 合法进场队形后，由真实 Native 执行。使用预先声明的一动作窗口与存活模型指标，随后外层矩阵评价、整包版本选择、下一代 Wiki/提案入口实际消费选中版本。两条真实 Native，零真实复盘模型请求，原对局无写入。

三项通过：最小 Wiki 来源复制；真实执行差异→候选选择；选中包与持续 Wiki→下一代。结果 decision=candidate_for_next_experiment，acceptedForLiveStrategy=false。

这只是正向交接证明：动作由工程注入，不证明模型学习有效；短窗口不等于整局胜率。此前保留分支、冷恢复与矩阵完整性验证不重复。F2局部产品能力具备，正式Web统一入口在F6、真实自主矩阵与策略效果在F7，四路整体准出仍0/4。
