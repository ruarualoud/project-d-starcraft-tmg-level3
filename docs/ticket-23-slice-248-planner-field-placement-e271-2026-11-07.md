# E271：Planner 已有语义值由 Host 归位

归属T23/S248及T27/P2/P5消费与恢复合同。K3原r57两份完整付费回复均将 changedAssumptions、opponentModelUpdates、unresolvedRisks、nextDecisionFocus 放在planning而非assessment；第一层还把informationNeeds、比较与formation参数放在planning外。Schema清楚，但归位器只捡回summary/lifecycle，消费器再称内容缺失。两次纠错反馈只给nextDecisionFocus、不带完整字段路径，导致重复改文字而不改层级。

约定：模型决定语义值；Host只处理包装、唯一字段归属和空占位。源为现有planningSubmissionTool/assessmentSubmissionSchema。不同非空值不择一；实际缺失仍交模型；数组[]是显式值，不当占位。原回复/费用/计数不可改写。

消费者：responseParts处理JSON channel及原生terminal；mapPlanningSubmission按现有Schema归位；首次生成、纠错、selectStarcraftTmgPlannerLocalReplayAttemptV1、Web/CLI同Live port共享。Action不改，Planner normalization v45用于已有答本地重验。反馈指出完整assessment字段路径。无Rules/策略prompt修改。

证据 build/slice248-planner-field-placement-e271-5bg2bG。真实原答red已见nextDecisionFocus undefined（stderr展示截断单列，原输入和red.json完整保留）；改后校验原值不变、同值去重、非空冲突/真实缺失仍拒绝。实际HTTP隔离原房消费已付费Planner→队形结果→下一Action发送暂停→冷读；通过前原房不发新请求。已过E270不重跑。

当前共享工程暂停，三场已排空，Daelaam E268离线查询不受影响。完整终局0/5、完成率不变。

局部green.json已通过；一次夹具错误将code断言写成message匹配，余项仅修断言后通过，已过前缀未重跑。第三份模型答在暂停前已自行修正并推进到Action；故产品复现必须显式注入第二份付费答的消费边界，原房和Provider账不改，不能称当前原房仍缺Planner。

补齐同一合同的冲突边界：外层与planning同时给不同nextDecisionFocus时，原筛选只含主字段会忽略assessment所有者。envelope-assessment-red.json具体复现，按同源assessment.properties扩充冲突字段集合后green通过。只新增这条具体bug检查，不重跑已过正例。正在执行的HTTP正例无冲突字段，调用路径/语义/源码其余部分完全未改，其证据限定复用；源码新旧差异只为冲突拒绝条件。

实际HTTP单步已通过（result.json，04:57Z）：保存第二份错层付费Planner自动消费，原选择/原值/2次历史纠错保留；真实space.solve_formation给出6个选项，外层自动进入Action并在发送守卫暂停；SQLite冷读一致。0新Provider、0Native，原房与全部原答/用量逐字节不变。隔离失败边界的排除后续记录详fixture-projection.json，不能当成真实历史快照。新增冲突负例仅扩大拒绝集合，正例没有冲突字段，不重跑已过HTTP。

原房04:59Z已观察：K3保留第三份已接受Planner，直接启动Action；没有重新请求Planner（live-resume-observation.json）。DS/known原房驱动均存活。原房动作尚待完成，不能把Action已发送当成Native成功。费用汇总约249.23元，未知费保留、K3订阅未货币化，下一通知300元。

原房后继完成：K3原r57→58由同一已接受Planner执行医疗兵Run，Native replayMatchesCurrent=true，截图0479-r058已目视。只新增Action一次124.158秒/262276units，旧2次语义纠错保留、无新Planner、无新语义纠错。live-original-result.json。不把孤立动作通过称全局稳定或策略更优。
