# E169：候选与场景身份由工程装配

归属 Ticket 27 / Slice 272，P2 工具接口、P3 方法编排、P4 产品交接。正式产物仍为 3/7，T27 5/6；本项不等于完整方法或策略比较验收。

## 来源修复

| 实际缺口 | 原因 | 实施 |
|---|---|---|
| K3 turn39 给 candidate_context 绑定不支持的顶层 stateRef，并重填整份升级 | 单 Native 动作已有选择接口，候选创建仍走自由 argumentsJson/bindings；旧改动没有丢失，是覆盖遗漏 | 已读 comparisonPurpose + currentArmyConfiguration 产生具名候选选择；首次方法与纠错编辑共用同一投影。模型选比较臂，Host 复制配置，原 Native Builder 审计 |
| DS 宣称读实验场景，却可用 authored_arguments + {} 读初始场景 | 场景选择器的兼容出口允许空源，文字与真实操作并未绑定 | 新合同必须选 saved_scene / initial_state / prior_step；Host 装配来源。空参数不能选择场景，旧付费请求保留原义 |

Producer 是当前已读草案与作者比较配置；Consumer 是现有 candidate_context/inspect/spatial 工具。候选选择只构造私人候选，不写正式军表或 Plan；Native 非法回执仍交回有权作者。未改变的单位、卡牌、预算逐值保留。对手配置必须在两臂相同，无法从这些事实安全构造的候选不生成选择项。场景工具继续返回实际 Native 结果，不把根场景当作实验结果。

## 本次原文核对

使用 source-lock 中 SHA256 相符的 `StarCraft-TMG_EN.pdf`，印刷页 61–63：

- §8.7.3 每个 Batch 完整结算后再声明下一个目标。
- §8.7.4 未接战目标由防守方从可见模型中移除；不存在一般性的“远处先移除”。
- §8.7.5 接战伤亡不按通常可见性限制，先移除不在任何敌军接战范围内的模型，再移除接战但未底盘接触模型，最后是底盘接触模型；还须遵守维持与特定敌军接战的限制。
- 规则内核 `official-multi-model-casualty-resolution-kernel-v1` 生成合法选择；概率工具的 ordered_model_ids 仅在这些合法选择内表达防守方偏好。

复用 E166 的真实 f733 场景 Native inspect：Stalker 的 targetEngaged=false，射击菜单可见列表包含 model-1 与 model-2。E167 保存的第3批移除了 model-1，第4武器对剩余模型返回 NO_VISIBLE_TARGET_IN_RANGE。因此这次移除不因近战优先级而非法；仍须修“合法失去后续射击机会如何计入有条件实验”的方法合同，不能改规则以强行打完所有武器。

完整性注意：当前缓存 rules_sections.json 的实际 SHA 与 source-lock 的 byteHash 不同。本次引用依据是 hash 相符的冻结 PDF；没有下载或修改缓存，没有据这份不符 JSON 宣称冻结完整性通过。

## 工程验证

- 候选缺口 RED：`build/slice272-method-inputs-e169-EAR97q/result.json`。
- DS 空源 RED：`build/slice272-method-inputs-e169-kwNalQ/result.json`。首夹具误用了无场景目录的 K3 请求，未用该结果证明 DS 缺口；已换确切 DS 原件。
- 局部 3/3：`build/slice272-method-inputs-e169-FhIyjj/result.json`。包含原付费合同保持、精确改表字段、拒绝 stateRef 混入、明确初始/保存/前一步场景、编辑器同源装配。首次编辑夹具误认为 inputs.task 已存在，保留失败，只续该余项。
- 同产品：`scripts/debug-slice272-method-product-e169.mjs`；实际结果以各 lane 的 result.json 为准。K3 OOM 原记录没有 after.lastCall，夹具已改为精确保存的 request/reply 引用；不伪造完成状态。

没有新 Provider 调用，不重算 K3 256 样本，不改原 D/B 或当前实验断点。

### 产品实测完成

- K3 来源的隔离产品路径：`build/slice272-method-product-e169-kimi-5mXUJc/result.json`，3/3。两次明确标记的离线注入（提案/来源确认）、1次真实候选 Native 查询、0 Provider；编译→审表→父任务ready→冷恢复均过。实际替代候选1990分、余10分、110气；不是“已证等成本”，也没有写正式军表。
- DS 来源的隔离产品路径：`build/slice272-method-product-e169-deepseek-1VXl5f/result.json`，3/3。两次离线注入、1次真实只读inspect、0 Provider；准确读取f733 Assault场景，父任务与冷恢复保持。
- 两份原E158 workflow字节不变。已通过检查不重跑；真实模型理解与后续火力比较未验。

## 当前改造尚余

1. 射击序列的目标参数装配、初始武器/目标预检，以及伤亡后失去目标的显式条件政策。
2. 方法依赖计划覆盖候选审计、布景、实际菜单、测量、同条件比较；动态菜单可分段观察，但前置责任从开始就须完整。
3. 比较支持方向只由同一份作者判据派生，避免 current−alternative 与反向描述并存。
4. 受影响产品门通过后，才以同版续真实模型，分别验证方法完成及策略论证。
