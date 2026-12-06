# E208：作者命令包装与安全暂停后的原答复用

归属 P1/P2/P5；不新增 Ticket，不计正式验收增量。

## 真实故障与目标

C/DS r26 同一战略检查点两份原答分别为 e1a2d17c、003e4dc6。内层 disposition 明确为 investigate，外层 action 也误写成 investigate；第一份另缺空 catalogueQueries。原请求要求外层 read/catalogue/finish。旧包装校验拒绝了无歧义的提交，并发生一次付费纠错，仍重复该错误。

安全停止后现场 work.status=ready、pending=null，纠错原件保留。原 Journey 只扫描 needs_repair，因此仅修 mapper 仍可能再次付费。不能手改现场状态来让测试通过。

交付：工程只生成外层 finish 和明确未使用的空查询数组，内层选择、假设、理由、条件、查询范围不改；正式产品在 ready/needs_model_choice/needs_repair 都可精确复用这一已保存回复。冲突、未知派发、无进展停止、过期绑定仍拒绝。

## 消费端与责任

| 入口 | 实现及验收范围 |
|---|---|
| 首次、读取后作者返回、包装展开、修订基线 | projectRosterStrategyRepairOutputV1 在所有包装前调用 projectRosterDecisionEnvelopeV1，并向后继身份投影传 canonical wire；外层策略字段以当前源 Schema 为准 |
| 保存答自动恢复 | Journey 的 revalidateRepairedSchemaReplies 与 workflow 的 revalidate_role_reply 共用 projectRosterDecisionEnvelopeRecoveryV1；精确最新 request/reply、scope、未决状态及幂等记录 |
| 局部修订专用命令 | 没有 decisions/disposition 源合同则不适用，不改其命令语义；旧基线仍通过上述共享入口解码 |
| 后继和冷恢复 | 原 ready 状态复制到隔离产品，正式 Journey 自动排入原答，Run 正常消费，准备下一实际请求并检查原作者授权；关闭重开后核对状态 |

模型负责调查选择及范围，Host 负责包装/恢复/身份；本项不批准调查结论或 Plan。D 已在运行的 Native 火力计算不在改动依赖中，不改规则、空间、采样或工具模块。旧进程缓存代码并在当前操作后安全退出；后续真实请求须新进程同版恢复。

## 证据与边界

build/slice272-decision-envelope-e208-kjYc9s/red.json 已用两份实际原答复现。后续 green.json、product.json 分别记录本次差异及实际产品后继；未通过前不恢复真实模型。E206/E207已过检查不重跑。

当前仅源码修复，产品验收待执行。原 C/D、旧回复、账目、计数、原 B 暂停点不修改；A2/B2及新对局不启动。正式 P0–P6 3/7、T27 5/6、T23 33/36；余 Slice272/248/249/250。

## 实际验收与续行

- 局部 green.json 11项通过：两份真实原答、四类冲突不改写、实际ready恢复资格、未知派发/无进展停止/已重验/过期绑定拒绝。未复跑E206/E207。
- product.json 最终3/3、exit0，0真实Provider/Native。正式Journey从实际ready自动排入原答；原Run消费并补读2份引用资料；下一请求是source_confirmation，尚未接受调查授权。strategy_semantic_repair.priorOperation完整保留investigate及三支Marine/三点/第二回合的nextInvestigation，exact_read_results实际交付两个来源；原答/费用/次数/草案不变，冷恢复一致。
- 两次夹具失败如实保留：先误期望直接evidence_ready；后误从已省略的旧wire模板读取pendingProposal。实际产品已将选择放在priorOperation并保留原件。后续仅读保存结果及继续尚未执行的请求/冷读，没有重放已过消费和读取。不是两项新的产品bug，也不是已完成联合路线实验。
- 四个运行源文件改变：新增共享decision-envelope、semantic-repair边界接入及canonical wire、workflow类型化原答复用、Journey覆盖ready/needs_model_choice的同一恢复。两个具体bug脚本、本文和运行记录同步；不提交、不清理。
- 原C/DS12579、C/K312580、D/K312581用e208同版启动，清单build/e208-live-current.json。D/DS68410仍执行先前Native火力，收到安全停止信号后等待本次计算结束，不重放或杀掉；随后才以新进程续行，未设置自动重启。原B/A2B2/新局不动。

工程修复完成不等于最终军表/Plan、策略提升或流程收敛。正式3/7、T275/6、T2333/36、余272/248/249/250、新局0/12不变。

### 真实确认已返回

C/DS请求39128f8419ab418eafd4db21d00b289170f74c9498270eeea0ba56de9e79e403、回复1f67e4c20d0b02007725951a70dcea54705262e3e859065177483f2356d54163已接受，原frontier为evidence_ready、failure=null；实际生成其investigation后继。作者保持2000矿军表/Plan r26不变，明确授权三支Marine→marker1/3/5、最多第二回合的联合见证，停止于计分前控制检查，不扩大到整场。该调用输入272691/输出1247/合计273938 units，费用沿原账记录；这不是纯格式纠错，而是两份原件交付后的实际作者确认。来源补读已过、联合实验结果未出，不宣称Plan准出/策略提升。

C/K3 r24 Teach运行，D/K3 r32来源审核已交回作者source-revision，均未准出。D/DS既有Native仍在执行，不由旧ready日志判断停止；详细快照build/e208-live-observation.json。
