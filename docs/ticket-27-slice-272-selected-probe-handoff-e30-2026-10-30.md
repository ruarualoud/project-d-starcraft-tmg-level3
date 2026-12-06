# E30：作者选定的可选比较与局部事实查询

归属T27/S272 P1/P2/P3/P5。修复对象是新产品C真实作者7c1c69e的候选审计被问题分类拒绝，以及redesign操作职责描述冲突；不恢复C第五审，不重跑已过门，不修改原稿／回执／账本。

## 施工前合同

| Producer | Consumer | 本轮统一语义 |
|---|---|---|
| 作者的问题账本 | 发布门 | necessary_fact是发布需要解决的事实；optional_probe可在有依据时保留未定。Host不替作者升级或清除分类。 |
| 作者的显式nextInvestigation | 调查准入／调度 | 作者可以主动选一项optional_probe的有界事实子查询；必须提供完整proofContract、明确新观察和停止条件。未选可选项不自动调查。answered_fact、author_decision、future_condition不能冒充事实查询。 |
| 同一个授权 | 方法角色／覆盖审核 | 只调查expectedNewObservation，保留原可选问题及“本子查询不解决父比较”的边界。候选由作者给出，沿现有Builder转换传递，不由Host或方法角色换表。 |
| redesign操作说明 | 作者／价值审核／设计角色 | 作者必须先声明要比较的实际选择、条件化收益代价及结果怎样影响选择；设计角色细化实现，不替作者决定这些内容。redesign提案不等于已完成设计，更不等于实验通过。 |

不新增模型角色或查询实现。复用既有proofContract、candidateQuery、局部谓词投影和产品子任务；不增加模型必须抄写的字段。候选合法性仍由Native决定，停止中的paired comparison仍不可绕过独立准入。可选子查询未测或失败不自动批准Plan，也不自动把父问题改为answered。

## 定点工程准出

仅使用保存的真实作者请求1b054052与公开回复7c1c69e：先复现optional_probe分类误拦，再通过实际Product Run注入，观察同一候选入局部调查、实际方法请求收到明确候选和局部谓词，父可选问题／军表／Plan保持，冷恢复无重复。负例覆盖缺proof、错误问题分类、未选可选项不派发、未批准paired comparison仍拒绝。工具数值不mock成成功；本门不执行Native、不调用真实Provider、不改原C。

## 实际工程结果

- `kTKBZb` RED：原7c1c69e的完整候选审计授权仅因父问题optional_probe被拒绝，原有候选／proof参数未缺。
- `lPabvI`：源准入修复后原回复通过；缺proof、错误分类、未选可选项不派发均已通过。停止paired-comparison负例错误地从初始C推导了不存在的preflight权限，夹具失败；没有Native/Provider。
- `cqS3OH`：不重跑已过前段，明确注入NOT_AUTHORIZED后负例通过。实际Product Run随后复现第二处真实误拦：角色返回校验还用`requiredData.length`判断新版显式查询，拒绝已过准入的可选子查询。
- `JrcPRv` GREEN：修read-role，只对无nextInvestigation的旧回复保留该兜底，新合同复用同一准入检查。只补尚未过的产品交接：原回复一次注入→作者evidence_ready→实际事实子任务→下一方法请求收到原候选及expectedNewObservation，父optional_probe及未解状态保留，军表／Plan不变，冷读取不重复。0真实Provider、0Native、0原生产写。证据：[结果](../build/slice272-selected-probe-e30-JrcPRv/result.json)。旧已过门没有重跑。

改动四产品文件：fact-inquiry统一准入／局部投影；read-role移除新版重复且冲突的requiredData判断；strategy-progress和comparison-control统一作者／设计者职责说明。不新增角色、模型参数或规则数值，不把可选问题自动变成发布必答项。原C四次审核仍保留停止；没有真实第五审，不能声称C已经收敛。

Harness：harnessLoopUsed=true，targetGames=starcraft-tmg；promptPackRoutes为策略作者→事实方法，harnessToolsCalled仅隔离产品调用及保存证据读取；agentDecisionEvidence为原7c1c69e公开输出，未造新策略／测量／训练真值。回退条件：父问题被改成必答／answered、候选发生Host替换、查询变成全比较或冷恢复重复派发。D读取偏差另列E31，不算本门覆盖。
