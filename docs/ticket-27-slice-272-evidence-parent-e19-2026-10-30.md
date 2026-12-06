# E19：已存证据型选择的父态传递

T27/S272。D r23/e5004；PID23109已正常关闭。先工程单步再真实请求，不重放成功前缀或清计数。

## 反例与来源

E18已真实交付局部问题。作者批准单Marine部署；空参数被Native参数合同拒绝（b0f94cb7），修复模型b491b1f8正确改查`space.solve_formation`，没有猜坐标。但de9bedeb实际查询落在初始09cd8aa5，而非选定后态0100d6e0，返回CURRENT_ACTION_QUERY_DOMAIN_UNKNOWN。原查询不是不可达证明，未发生部署。

共享`projectRosterWorkflowDelegatedScenesV1`已支持继承选定domain的父态，却只接受inputBindings.sourceResultRef；来源是同批work时有此字段，来源是保存evidence时只有sourceEvidenceId。不是模型需要再手抄hash，是消费方漏掉合法来源类型。

## 最小改动与边界

Producer为原Native选择绑定记录；Consumer为共享场景身份投影、同源prompt与工具执行。保留work型来源逻辑；evidence型从当前工作流的明确证据ID解析其原artifact，核对原工具来源的完整stateRef与已绑定stateRef相等，再传递该来源标识。不得从文字/最新场景猜测，不把artifactRef冒称work resultRef；不改原回执或军表Plan。

只对已委托的同domain队形前置查询继承场景；不选择队形，不给其他查询默认父态。错误引用/冲突拒绝；显式stateRef仍不覆盖。旧unknown保留，不当0/不可达。

## 本次单步门

用真实失败记录复现evidence来源被丢弃；正确投影须返回0100d6e0且保留来源ID。实际Product Run中显式注入只读工具口，捕获传递参数后停止，不伪造Native结果；验证同domain/原参数、冷重新构造、错来源及错domain拒绝、显式父态不覆写、生产原字节不变。已通过E18门不重跑。真实查询须在本门通过后通过原产品纠错路径继续。

## 工程结果与diff

`build/slice272-evidence-parent-e19-ReT5cf/result.json` RED准确复现stateRef缺失；修复后`build/slice272-evidence-parent-e19-RWzJxk/result.json`一次GREEN。实际Product Run捕获base为branch/0100d6e0，原queryKind/domain及参数文本未改，来源/域冲突拒绝、显式父态不覆盖、冷构造无重发。0真实Provider/Native/生产写，只有一次显式工具口参数捕获，不是模拟的规则成功。

产品只改`roster-workflow-state-reference-v1.mjs`：识别原绑定已保存的sourceEvidenceId，通过当前证据目录读回确切artifact，核对完整stateRef，保留selectedSourceEvidenceId/selectedSourceArtifactRef；同批sourceResultRef路径不变。新增仅本具体bug的单步脚本和本记录。不是新增队形求解器或工具版本，不删除旧unknown。

PID36644正打开同产品原D单步客户端，日志`build/slice272-product-generation-v645-SHfF8N/runtime-e19-parent-recovery-1793307684559.log`。起点r23/e5004，下一为原队形查询的input-repair，未重置历史/稿/费用。真实效果待记录。

## 来源可读地址补齐与当前停点

PID36644已正常close/exit0；原D r23/e5017，稿ad55d4b7不变，无pending。3次真实准备请求93288＋94101＋95045＝282434 units，真实原件1d07386c/e1b7684a/0711065f保留。后两次重复读取1469失败回执，已停，不再无改动请求。

实际请求确已收到正确父态和selectedSourceEvidenceId，但assigned_evidence_references共246项中没有这个源菜单，读编号1454没有交付。来源ID存在不等于调用数字读取工具时可用。新增同Product Run请求截取门`debug-slice272-parent-source-read-e19.mjs`：rHepyU RED复现缺编号；修共享引用枚举识别selectedSourceEvidenceId，且在目录组装前把同一delegatedScenes交给枚举器，uN8YoN一次GREEN。实际请求交付1454/current/bodyRead=false，原正文确含选定domain；0真实Provider/Native/生产写，未把导航算作已读。前面父态门不重跑。

E19最终产品diff三处：state-reference支持保存证据身份；repair-dependencies识别其明确来源ID；read-role把同源场景投影接进数字读取导航。无人工补参数/手改checkpoint/清计数/新场景。**真实队形查询尚未成功重跑，不能宣称部署或策略已收敛。** 下一只在原r23/e5017继续同一input-repair；新请求已能拿到精确源菜单编号，保留原3次读取与旧错误；若再次重复立即停，不放任循环。
