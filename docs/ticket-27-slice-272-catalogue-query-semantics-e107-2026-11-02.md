# T27/S272 P2/P5：目录搜索语义缺口 E107

## 真实缺陷
D r25 对手域审核三次请求仍在补读。第二次把 `stalker zealot adept sentry ability rule` 当多主体搜索，返回0；第三次12项读取有9项重复、3项新增己方卡牌，尚无判断。原文确已注册为 unit-source:army_units:stalker/zealot/adept/sentry；不能解释为缺官方材料。

实现 searchRosterWorkflowSourceCatalogueV1 对标准化后的完整查询做 includes，即连续子串匹配，不是词袋或语义搜索。现描述称“title/ID AND normalized text”，未明确完整短语含义；实际是元数据或一个字符串字段命中。旧结果不修改，不把0解释为源不存在。

## 本次合同与范围
Producer：catalogue-v1 的目录能力说明和结果诊断。Consumer：所有使用现有 action=catalogue 的读角色，当前 D final-review:r25:opponent_and_counters。
明确 normalized_substring、单条多词查询必须连续匹配、不同主体通过 catalogueQueries 的不同项查询、空查询可浏览。0结果仅说明本查询未匹配，不证明缺资料。工程不自动拆词、更换条件、选战略、生成事实或改变搜索排序、命中、原编号。

原 D 41884 已在无在途边界 close/exit0，r25/event8690；没有继续第四次盲调。先离线原请求 RED，再一次 GREEN：真实短语0/独立词可查 → 同Product请求收到合同并执行四独立查询 → 冷恢复仍保留原查询0、当前草案和未批准状态。只重放已保存或显式注入模型回复，0Provider/Native/原D写。通过后才恢复原D同一审核，旧计数保留。

另行观察P2成本：当前请求 reviewScope 126561字符、assigned_evidence_references 119746字符、两份目录合计133936字符。该体积记录属于后续分块效果验收，本次不混改依赖投影或搜索策略。

## 工程结果

47XjEs RED后，仅修改共享catalogue模块；cU9OUx一次GREEN三门全过，0Provider/Native/原D写，1次显式离线注入。完整短语仍0、四独立词命中真实官方原件、同Product实际请求与查询保存、冷恢复旧0结果与新导航并存均已验证。没有把导航当已读/事实批准，原r25/原件/费用未改。证据：build/slice272-catalogue-query-semantics-e107-cU9OUx/{result.json,request.json,cold-request.json,checkpoint.json}。不重跑旧门。真实模型是否因此收敛另验。

04:43:35Z原D78354加载同原r25/event8690成功；04:44:23Z只发一次advance:final-review:r25:opponent_and_counters，先观察同次结果，不重发、未prepare或清计数。

## 真实采用

04:45:46Z原D结果a2b6e49c正常catalogue_search_completed，实际模型be781aeb自主提出六个独立能力名查询（Path of Shadows、Resonating Glaives、Leg Enhancements、Guardian Shield、Force Field、Blink），没有重做旧整句搜索。已确认Leg Enhancements命中3源、Guardian Shield/Force Field各命中Sentry、Blink命中Stalker；原数字句柄/原件不变。现有read-only discriminator把action=read/空reads/非空queries确定性投影为catalogue，原回复保留，未计事实批准。新码1Flash190701units，模型7.376秒；下一同域原文读取已提交一次，未得最终审核。

04:47:38Z实际8015eb93请求并完成四种对手单位/abilities原文与参与方/units读取，5df5a523记录newReadCount5；不是重复旧原文。下一同域判断已发送一次，尚无结论。

## 本段真实闭环完成

04:50:02Z结果0f304302：opponent_and_counters=supported，requiredData/requiredDecisions均空。作者新增对手段已与实际冻结阵容和单位能力原文核对；反制效果仍为定性判断，不是实测优势，整份D仍未准出。

1. [完整脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/e39f813207c695f692aa5a1ff98259aabef356adabbbb12a28b8a7d831e1f9af.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/be781aeb087c07a6040eb8abc930a3c85dd8e597f5dcdcb23b35bbf7be55d827.json)，190701 units。
2. [完整脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/fdd1ce384a7c745c9b1afa737db78f5dca434f236426583419f79951618e4c3e.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/8015eb9355ddab7a67602cd2f1facde6e63be87deb8e33bea86a57fbdee08ed8.json)，194504 units。
3. [完整脱敏请求](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/1712aa268a991465be5a8c9ac59c1cb7c48e6aa1baf10a94787985fd6c0fd268.json) → [原回复](../build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/167d1b520eb93eaae1cdf10fbaea9897673fdb0e17d37f82048626b9a42b548c.json)，198262 units。

新码3个真实请求合计583467 units：六能力分项检索→五项新增原文→最终域判断。未重做旧查询/Native，没有新语义纠错，没有手改结果；工程三门已过不重跑。旧原文/三次准备/零匹配/费用完整保留。

下一具名final-review:r25:plan_continuity首次当前版本审核已提交，军表/r25不变，先观察e107-d-live.log同次结果。剩余域与联合时序必要未知未宣称关闭。
