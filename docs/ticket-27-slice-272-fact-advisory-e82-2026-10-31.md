# E82：策略解释不再套事实枚举；不同事实作用域不强行比较

T27/S272，接E80/E81。真实作者9d928ade已自行纠正Goliath2为2 Elite槽，并保留原反装甲取舍和0.5主观阈值。后续审核连续两次同输出6206ca59/0f9a7c16因一行verdict=conditional被枚举拒绝；这是无关事实真假的工程误拦，已停止同请求循环。

## 修改

- 新事实审核的逐句verdict只作自由解释标签，actual/数值核对仍由Host；conditional等不再硬拦。旧paid原样保留。
- 事实ID引用是引用，不是数值声明；Host从所选原件填actual，不要求模型抄值。明确fact路径缩写可按同前缀确定性解析，不猜新来源。
- 当前Builder整队总价不能证明一个假设备选的增量费用。110/160这项保留scope_unverified_not_fact，不能判作者事实错，也不能保存为已证明的备选费用；对应备选仍须实际Builder/候选原件。

## 验证

ALEXYE同Product真实旧输出注入RED：conditional枚举误拦。修后F6Rjp3同Product一次注入、值/引用消费者、不同场景口径隔离、结果落盘重开PASS。0Provider/Native/原C写。未重跑E80/E81已过门。

证据：build/slice272-fact-advisory-e82-F6Rjp3/result.json。此门不证明备选110费用或最终Plan准出。下一只续ef41279ce49397e3a36f当前审核；A/B只读、D不动、不启对局，正式2/7余4。
