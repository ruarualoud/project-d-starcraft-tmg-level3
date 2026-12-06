# T27 / S272：来源绑定干预已接通，r11 仍不能作为有效策略实验执行

## 结论

本轮完成的是 P3/P4/P5 的干预来源、测量过程和产品转接修复，不是正式 Plan 或策略比较完成。原 A/B、旧 B r23/event12227 未恢复。隔离 FgFdWQ 进程均已终态；新增 7 次 Provider 请求，无 Native 实验动作、无对局。

用户要求：执行前必须有具体策略选择、有可证伪假设、有能够区分选择的测量和各结果对应的决策用途。支持、反驳、无实质差异都可以是有效结论；缺数据、设计失效、指标不覆盖问题不算成功 Teach。不得用未定归档替代实验准入。

**r11 的模型前审返回了 accepted，但人工对照真实计算器发现方向矛盾和结论越界。保留原始审核，不认证该结论，不执行 r11，也不追加 r12 盲目纠错。**

## 已实现与本轮发现的工程缺口

1. `roster-comparison-intervention-v1.mjs` 从冻结 Native 编译能力生成真实定义、所属单位、费用、作用类型和规则来源。能力使用比较选择 actor/definition/use/omit，不再由作者编造购买费用。已知 `charge_speed_debuff` 要求完整冲锋成功/失败观测域，不能仅测成功后的 IMPACT。未知作用类型不假称已验证因果。
2. v4 decisionTest 贯通执行问题、提交准入、参与者检查、前审和比较消费者；旧设计保留为历史，不自动升级。原生概率、单次冲锋、已结算 IMPACT 的证明范围仍分别保持。
3. 实验室已有来源目录，但真实产品 facade 漏转发 `describeComparisonInterventions`。这使请求 29–33 缺少不透明能力 ID，三次无效输出后停止。已补真实 facade；Native 能力缺来源时在模型请求前报工程错误，不再要求模型猜 ID。
4. 已付费原回复写的是精确可见能力名 `Concussive Shells`。仅当该名称在指定 actor 中唯一时解析到同一真实定义；保留原字段和解析记录，不模糊匹配、不换单位、不补费用。
5. 恢复输入拿到新目录而保存工作单仍带旧目录，会形成第二个来源分叉。当前 role assignment 的 capability context 现在保存在 operationState，提交和后续审核共用，验证绑定仍相同；不改原请求，不声称模型先前读过新目录。
6. 测试必须按原请求解码 `same_request_evidence_reference_v1`，不能将原始引用句柄当完整参与者数组。一次测试夹具漏解码，已修，非模型缺参与者。

以上只证明工程传递/类型/来源/过程覆盖，不证明能力已合法执行、1 CP 已支付、因果成立或策略更优。

## 定点验证，不重复已通过分支

| 证据目录（均位于 build） | 实际结论 |
|---|---|
| slice272-intervention-domain-c12-BExBvU | RED：真实 r10 无来源干预仍被旧准入接受。 |
| slice272-intervention-domain-c12-No8Ogq | 前两项修复通过；后续 schema 联合分支未唯一标记，停止并修正。 |
| slice272-intervention-domain-c12-C7VDKu | 仅余下分支 GREEN：来源/完整域/真实费用/参与者绑定/冷消费者/比较器；未重跑前两项。 |
| slice272-product-intervention-source-c12-90KF7m | RED：真实产品入口漏 Native 来源转发，不是浅层端口假设。 |
| slice272-product-intervention-source-c12-RbUga2 | 真实产品转发及请求前拒绝缺源两项 GREEN；后续夹具漏原请求解码，停止。 |
| slice272-product-intervention-source-c12-XirPmk | 仅付费回复和当前 context 分支 GREEN：原 reply-33 经既有原请求解码、同源精确名称解析后 matched；歧义拒绝；原输入未改。 |

没有重新运行无关门禁、安装、删除、提交或创建子代理。

## 实际角色运行

同一隔离目录：`build/slice272-native-design-owner-c12-FgFdWQ`。

| 请求 | 实际工作与结果 |
|---|---|
| 29–33 | r11 设计读取/提交/纠错。改用了完整冲锋成功率，不再先假定冲锋成功；但产品目录漏来源导致无效。三次后停止，原记录/费用保留。 |
| 无新设计调用 | 修后执行产品 `revalidateRoleReply`，原 reply-33 和原请求的引用解码不变。r11 进入 evidence_ready，保存当前来源 context，`providerSawThisCatalogue=false`。 |
| 34 | 独立前审请求读取依据。 |
| 35 | 前审返回 conditional/supported，被当前流程判为 preflight_accepted；随后的真实定义对照发现仍有重大语义错误，未执行实验。 |

关键原件：

- r11 工作：`product:strategy-hypothesis:v1:a8d913e6ec452ca2d6d6:purpose:v11`。
- 原付费回复：`bf642ae5bb8f42ee29adda835ec94eadeb6027eb4aa0dc3202a4dc9ea0dcd8bd`。
- 重验设计：`90cefb71bd0472356a77246d0e1956a67651fa4e4cfca2feb9e0941908a2e196`。
- 前审：`7939cee9be087112509fa225d60542b54852fe22eae18c13863bdc4eefb55fd6`。
- 原始摘要：`result-35.json`，其 accepted 是模型审核流程的实际输出，**不是已确认可执行结论**。
- 原 prompt/reply：同目录 `request-29.json` 至 `request-35.json`、对应 reply；公开理由可查看，不导出私密凭据或隐藏思维链。

## r11 为什么不能执行

### 1. 比较方向反了，审核却当成措辞问题

主观测是敌方 Raptor 的 `chargeSuccessProbability`，不是“成功率降低量”。当前判据为 `higher`；实际计算器以 alternative − current 判定，因此 B 的敌方冲锋成功率更高才是 supports。作者支持分支却声称“减速降低成功率，改用该反应”。前审 q4 明确注意到 reduction 与原指标混用，却将其判为非阻塞措辞问题。

这不是未知结果，也不是策略风格分歧，而是同一数值被解释成相反结论。必须修统一决策语义，不能执行后再解释、由工程偷偷反转作者选择，或通过另一轮自由文本审核碰运气。

### 2. 干预与允许结论不匹配

两臂都保留 Goliath 等相同单位，仅改变是否使用 Marauder 的 1 CP 反应。该设计能测这个反应在指定场景的边际效果，不能单凭结果排名未替换的单位投资，也不能证明 Goliath 与 Marauder 的全局反冲锋角色优劣。反应收益是否值得 1 CP 还需作者预先声明适用的局部决策标准，不能由“任何数值差别”自动推出通用采纳。

### 3. 前提文字仍不能替代 Native

设计正文将 Raptor 的 Speed 5/9 写成冲锋 D6+9、减速后+7；此前真实 Native 前态为冲锋 Speed 5。还出现未证明的预先射击/Medic 时序。若它们是已有前史，必须来自同一合法初态；若是实验步骤，必须明确执行并保持对照一致。不能让方法作者据自由文字填入成功或动作结果。

## 下一交付边界

将下列内容统一为一份可执行决策定义，设计者、计算器、前审和结果采纳共用；不是再加几条提醒或扩大审核范围：

1. **选择**：具体玩家在明确条件下选 A 还是 B；真实变项与费用来自同一来源。
2. **假设**：哪个对象的哪个原始指标，预期在 B 相对 A 上升或下降；不再混用原始量与“降低量”。
3. **方法**：合法起态/干预→Native 结果→同一测量；完整覆盖相关分支，不先固定中间结果。
4. **判据与后果**：同一结构生成支持/反驳/无差异的算式和允许的局部选择；阈值/费用取舍由作者承担并说明，工程不指定战术偏好。
5. **范围**：只改变反应使用就只证明该反应的条件增益，不自动变成军表替换优劣。完成实验仍须实际作者采纳/拒绝及受影响 Plan 更新，不能只改用途说明。

缺数据/Native 错误仍是工程失败；未能形成能影响选择的实验应在执行前退回，不计成功、也不无限重试。下一次真实请求前先用本次相反方向和越界结论的实际原件做有效失败复现及定点修后证明。

## 成本与完成度

请求 29–35：435059 units，按现有价格回执估算 USD 0.041000082。隔离目录累计 35 次：2195308 units / USD 0.222913116；不是整个项目总账，旧未知费用保留，非服务商账单替代品。

T27 5/6、T23 33/36；相关剩余 S272/S248/S249/S250 共 4 Slice；工程 11/12，正式 Plan 0/6，新对局 0/12。均未因本轮局部门禁增加。

`harnessLoopUsed=true`；游戏 StarCraft；路径 design author→source/tool references→deterministic admission→independent preflight。无 UI 操作、无战史/训练真值提升；新发现必须纠正后才可执行，不能消费本轮误放行作为策略证据。
