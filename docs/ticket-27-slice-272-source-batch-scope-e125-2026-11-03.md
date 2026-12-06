# T27/S272 P2/P5：来源批量入口职责一致性与D父级回交（E125）

日期2026-11-03。保持P0–P6主线；不是新增Slice。原B暂停；A/B/C原件只读；D仍r26、draft 2a541123。正式接受记录3/7（B/C卡槽文案待修），T27 5/6、T23 33/36、剩余272/248/249/250；新对局0/12。

## 具体失败与修复边界

真实请求 a924b00d（source-presentation-v3:source-batch:0）仅审核三条同源事实，却含authoritative_decision_facts 60,608字节、builder_menu_source_coverage 11,227字节和draft_lifecycle_contract 1,863字节。E124限制只在linked单句触发，批量与没有linked执行证据的单句仍漏过。属于同一P2角色职责需求的入口覆盖缺口，不是模型不理解策略。

| 交接 | 唯一责任 | 本次变化 |
|---|---|---|
| 共享请求组装→单句/批量来源审核 | 逐条核对当前精确断言 | 所有claim/claimBatch共用职责过滤；整军表自动事实和写表菜单不默认送达；显式选源/原件读取/当前条件保留 |
| 审核输出→schema/语义校验 | 每条给出判定、理由与引用 | 批量是运输形式，不授予新调查权；无旧问题时dataQuestions为空；有旧问题时保留原列表的既有覆盖校验 |
| 失败或缺事实→父级 | 保存具体断言缺陷 | 仍可requires_revision/needs_evidence；不得以空问题清单掩盖错误，也不直接批准Plan |
| 断点→冷恢复 | 使用同一待处理请求 | 原件不写、Provider不派发，工程门核对冷恢复请求身份 |

只改roster-source-review-presentation-v1.mjs与roster-workflow-read-role-v1.mjs。批量表单单独注册batch_source_scope；原已付费请求的保存合同不替换。E124单句和普通覆盖审核权限保留；不新增工具/模型角色/Native查询。

## 工程验证

具体bug脚本 scripts/debug-slice272-source-batch-scope-e125.mjs。

- RED：build/slice272-source-batch-scope-e125-wjClEz，实际错误为Batch source role still receives the whole-army author packet，0Provider/Native。
- 一次GREEN在build/e125-source-batch-gate.log，最终路径及余项见后续追加；已过门不重跑。
- 输入核对真实原claimBatch/sourceDirectory/explicit reads完整；注入新无限未来问题应被schema拒绝；同Product新请求与冷恢复都须通过后才加载生产。

## 实际D推进（修复前在途请求，原件保留）

同一个D产品工作流控制器2027仅执行剩余source-batch:0两次调用，正常closed。第一次主动读取六份已存原件；第二次产出三条supported，结果1d1716f5e519c0bb1b5a8edc4094a3dfdd7c201d85e26baf3e45b58cbdaa73c8，dataQuestions均空，状态evidence_ready。三条分别是有限联合查询未得见证、不能据此证明不可达、没有计分/未来控制/Plan批准。并未重新计算地图。

第一次request a924b00d→reply abfcb2f8，39,798输入/151输出；第二次192,395输入/861输出。合计232,193输入/1,012输出，233,205 units，历史费用全部保留。不得把这三条通过扩大成父级或D整份Plan通过；旧claim2已requires_revision。

下一步工程门过后只执行尚未开始的claim1数字核对，再按现有产品机制将原错误句子回到作者修订。不重跑已通过四条断言，不启动新时序搜索，不修改原回复、原Plan或未知结论。

## 工程余项结果

n0aE5U/result.json三项全部通过：真实批量原命题/来源/读取保持、同Product职责输入、冷恢复同contextHash且原D未写。第一次产品夹具错误要求localObligation；独立来源任务的真实身份是assignment.workId。已仅修该夹具，跳过已过形状检查，完成身份与冷恢复余项。0Provider/Native，原始D未改。

## 新代码实际续行

- 数字断言claim1结果2242b19e，supported、dataQuestions=[]，1次39,340输入/459输出；未补查或重算Native。
- 原委托覆盖审读取11份已存原件后，d3b3466b明确supported，并将原精确谓词分类answered_fact：委托允许有界unknown，原查询已按此返回；不表示联合控点成功。两次输入55,965＋199,754，输出153＋1,238。
- Product正常sync生成source-revision:review-v10:presentation-v3，sourceRepairStage.phase=source_claim_correction，necessaryQuestions=[]，只保留claim2事实矛盾。原作者修订已派发；不是工程手改结论。
- 截至此处累计5次Provider、530,114 units，尚未计在途作者修订；0新Native动作或地图搜索。

## 原作者实际纠错与剩余复审

作者ca0a4223经原件补读确认后，99d36cc6→cf052dbd已evidence_ready：status=answered，workOrders=[]，unresolvedQuestions=[]。撤回部署不可达推断，明确真实deploy存在、有限无见证不等于不可达；父级联合控制主张仍未证。两个作者调用149,798＋370,623 units。

Product产生受影响来源复审。发现作者conditions从4条增加为5条，新增一条纠错/部署证据说明；当前缓存把全部conditions纳入每条断言指纹，因此连文字未变的断言也未命中复用。不是旧判断自动失真，也不自动批准新作用域。记录为Medium效率项：将可执行假设条件与纠错说明/来源叙述的依赖粒度分开；当前仅执行确实改变的source-batch:2，其余同文字队列未派发。没有通过手改conditions、删工作单或重写旧判决凑复用。

另有Medium输入/存储耗时：原事实作者第一请求准备约2分钟，Provider9.324秒；补读后确认准备约2分多钟，Provider11.732秒。请求仍有全军表事实61,836字节/Builder数字15,344字节/菜单11,227字节；当前source_claim_correction不需要大部分写表材料。先记录准确职责与依赖，再按同Product门局部减少，不能丢原问题/原始源/已有结论。此次纠错成功，尚未证明整个流程性能合格。

## 本轮最终结果（同产品真实证据）

修订后两条部署断言已通过：2d3bf101df563061976d0b95319a5e0a304c0134e816355130a035dc051480b0，两个supported，dataQuestions均空，evidence_ready。第一条只陈述真实起点预备队，第二条由原Native转换证明实际deploy发生；不证明联合控点。

本次真实自动纠错链：首次批量回复混合read和checks，d3363a71记录read_requires_reads_only及四个未读引用；沿原产品同角色反馈，6b02eccc自行改为只读四份原件，66175327 reads_completed；随后正常提交并通过2d3bf101。未新增代码修这次模型输出、未手改回复、未补造Native。

本轮两份控制器日志合计10次Provider：1,383,127输入、6,442输出、1,389,569 total units，价格/实际收费以原账本与Provider为准，不清旧账。0新Native动作/搜索，无对局。

最终改动：2处运行文件（source-review-presentation、workflow-read-role）统一单句/批量来源职责及校验Schema；1份具体bug脚本通过三项工程门；CURRENT_WORK、TASKS、PROJECT_MEMORY及本报告更新。无提交、安装、删除或子代理。

剩余：D r26整份Plan未批准；新的source-batch:0、claim:1与父覆盖审核因作者条件文字变化仍待处理。应先将实际作用域条件和纠错说明的依赖区分清楚；不得无依据忽略条件、手工改旧原件、把旧审核当新条件批准。优先沿同产品工程门证明正确复用，再继续产品回交；不要重开2000状态地图搜索。3/7仍只是已有正式接受记录，B/C文案修订另待，六能力中的策略优越性仍未证明。
