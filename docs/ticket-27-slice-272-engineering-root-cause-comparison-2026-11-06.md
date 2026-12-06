# 军表 / Plan 工程链路与 A2/B2/C/D 对比

2026-11-06 · Ticket27/Slice272。用户要求暂停后只读排查。长任务已 paused；B2 39347 与 E231 复现 53629 均已退出。排查期间：0 模型、0 测试、0 产品推进、0 运行源码修改、0 清理。

## 结论

当前不是 B2 专属规则比其他组严格，也不能归因为模型能力差。B2 触发了其他组最终轮未产生的回复形态，暴露共享阶段合同问题。A2/C/D 已收口，不等于相同起点、同版全链路稳定；C/D 也经历了长期修复，不能当作一次无错误成功的对照。

## 四组实际差异

四组均为 Terran、Standard 2000、Hold Position、同部署记录和 mapTopologyHash b14c3970…，走同一 Product 实现。

|组|起点与对手|产物|当前版本审核调用记录|特殊回复形态|
|---|---|---|---:|---|
|A2|固定9单位，无旧Plan；对Kerrigan’s Swarm|Plan3准出，0次改表|21|读夹带checks、顶层assessment、finish夹带reads均0|
|B2|空军表；对Kerrigan’s Swarm|Plan8未准出，历史4次改表，最近r5|22|读夹带checks=1，顶层assessment=3，finish夹带reads=2|
|C|当前运行从已保存r21草案继续；对Zerg Swarm|Plan27准出，历史8次改表，最近r22|22|上述三种均0|
|D|10月29日起的旧从空表流程，长期续审；对Daelaam|Plan31准出，历史16次改表，最近r20|34|上述三种均0|

这些数只计当前版本未退役审核项，包括该版本追加复审，不是全程调用数。A2/B2/C 当前审核使用 final_fact_review；D 多数保存请求仍是 domain_review_catalogue / review_preparation_return，最后连续性复审通过 assigned_question_review 处理新政策。因此不能宣称四组从头到尾使用同一不可变代码快照，也不能把旧通过当成新协议全部通过。

## B2 当前停止

work：final-review:r8:component_choices:check:5。回复明确 action=read，选择51/78/57/49/52/54六份卡牌规则，checks=[]；额外顶层 assessment={kind:consistent,claimQuote:''} 被 additional_property_forbidden 拒绝。request af08e1e2…，reply e2500954…。三次格式纠错没有完成读取。

它确实需要读取卡牌实际能力，不能仅比较提供槽位。合理处理是执行指定读取、保留未批准附注，读后再判断；不能把附注当批准，也不该付费重写整份读取请求。

## 已证根因

### 1. Prompt、Schema、消费者阶段不一致（High，直接阻塞）

[read-role](../packages/roster-strategist/roster-workflow-read-role-v1.mjs)约2385行原本说明 read 时 checks 空、finish 时 reads 空；约2400行调用 [final-fact-policy](../packages/roster-strategist/roster-final-fact-policy-v1.mjs)。后者第57行整体覆盖 userMessage，改成“读取/检索或完成；每个已分配checkId恰好回答一次”，丢掉阶段限定。说明使用 assessment.kind，实际路径却是 checks[].assessment。

Schema 是一个平面对象，action 同时允许 read/catalogue/finish；动作与字段互斥主要由后置语义检查执行。输入没有明确区分阶段，消费者却用另一套规则拒绝。不能说每次模型错误都唯一由 prompt 导致，但输入冲突和对应错误形态已有直接证据。

### 2. 确定性处理只迁移了部分角色和形态（High）

E205 读取草稿投影只覆盖 fact_summary；reviewer 的同类 read+checks 直到 E230 才接上。E228另处理finish附已读清单；E231顶层审核附注仍未覆盖。共同职责“读取与未确认草稿分离”没有成为统一协议，而是逐个角色、逐种形态补丁。E230通过不能证明E231通过。

### 3. 正常消费、补读确认、保存答恢复存在不同解码入口（High）

E229首次工程解码成功后，来源确认仍读取原 reply.output=null，实际作者修订因此丢失；此路径已修，但说明消费者没有共用完整解码结果。当前 read-role 3369行、83条import语句、47种字面repairKind；这些数字不等于47个bug，但显示恢复依赖大量特例。

外层 Journey 另有恢复选择链；正常消费又依次经过引用、身份、来源并集、字段所有权、空包、读取准备等投影，执行顺序成为隐含合同。只改一个helper，不能保证其他入口一致。

### 4. 验证覆盖选择和夹具维护不足（High，放行依据不足）

工程先行的规范已有，执行没有稳定落实为共用验证驱动。最近 E230 我写的夹具有三处错误：用不存在的draftRevision测试绑定；在无关Teach请求处停；断言原始来源数组，却没采用产品现有来源并集。这些不是模型或规则器错误，却消耗定位时间。

此前单条路径的绿灯没有覆盖同角色不同动作、不同角色同动作、首次与保存答恢复的交汇。需要改验证组织，不是继续加测试次数或再写一份规范。

### 5. 工具参数统一仍有已知覆盖缺口

[覆盖清单](../build/e194-parameter-coverage.json)与当前 semantic-parameters 源码一致：22个source-schema接口，spatial仅部分，7类仍not_migrated：probability、threat_exchange、bounded_arrival_control、bounded_unit_temporal、native_action、formation_scene、summarize_native_outcomes。

这不等于7个已证计算错误；它们也不是当前卡牌读取停止的原因。但后续仍可能进入旧参数/引用链路，不能承诺所有工具已统一且无未知风险。

### 6. 事实纠错与格式纠错混在同一个付费回路（放大器）

B2 r7修Marine人数/部署入口、r8修Medic升级用途/Goliath机制，是必要且真实的Plan修订。read附草稿、顶层字段、空占位则是工程传输问题，不应反复购买战略重写。

B2目前203条已完成调用记录，33条请求含local_contract_feedback，13种Schema；18,638,638 usage units，Provider累计1946.015秒。33不等于33个独立bug，也不是所有调用都是无效纠错。未知传输费用仍另存，未当作0。

## 实际链路

```mermaid
flowchart TD
 A[角色与当前资料] --> B[基础prompt和Schema]
 B --> C[审核政策与修复包装再次改写]
 C --> D[模型回复]
 D --> E[多层解码和语义校验]
 E -->|读取被格式拒绝| F[同角色付费纠错]
 F --> D
 E -->|合法读取| G[原件读取和保存]
 G --> D
 E -->|最终判断| H[作者修订或保留]
 H --> I[Builder联合提交与受影响复审]
 E -->|保存答异常| J[外层按错误分支恢复]
 J --> E
```

主要偏差在请求最后组装、角色阶段解码、保存答再次消费。不是每次Native都算错，也不是Planner始终不能决定。

## 建议整体修复顺序（尚未实施）

1. 同一角色×阶段描述符生成最终prompt、允许动作、Schema和消费规则。审核政策只改判断标准，不覆盖读取/提交要求；字段完整路径明确。
2. 首次、编辑、补读确认、保存答重验统一消费一个标准结果。包装由工程处理；真正缺少选择才询问模型；草稿未批准、事实错误仍阻塞。旧版本只在边界适配，不继续往主循环追加错误特例。
3. 按当前可达工具核对源Schema→编译→Native→后继消费；明确剩余legacy能力，分批迁移。事实同源，战略取舍不升级成工程门禁。
4. 使用共用产品单步驱动，精确选择work/阶段。已有真实失败答和A2/C/D正确答共同作为回放材料，验证读取→送达→判断→作者→提交→冷恢复。复用已过证据，不重跑无关规则或整局。

恢复前必须同时证明：正常表达可推进；非法选择/错误事实仍拒；已付费答不重买；来源和草稿不丢；各入口结果一致。不能仅以B2最后放行代替这些要求，也不能要求策略最优才放行。当前仍暂停，未开始此改造。

## 证据及边界

[只读比较摘要](../build/slice272-engineering-trace-uYxalQ/summary.json)；同目录A2.json、B2.json、C.json、D.json记录实际requestRef/replyRef、Schema和形态；comparison.log记录统计。

这是静态追踪与已有运行证据，不是新的功能测试，未证明全工具无错、无干预稳定或策略优越。只使用公开回复，没有读取凭据或输出隐藏思维链。

分析会话因长期累积大对象耗尽4GiB堆，随后独立读取完成；生产已先停止，原件不变。四组workflow体积约1.9/12.2/60.7/132.1MiB，历史体积和分析方式是独立性能债，不是此次格式拦截根因。

暂停状态：C27/D31/A2-3准出，B2-8未准出；E231仅RED，未实施补丁。P0–P6 3/7、T27 5/6、T23 33/36；余272/248/249/250，新局0/12。
