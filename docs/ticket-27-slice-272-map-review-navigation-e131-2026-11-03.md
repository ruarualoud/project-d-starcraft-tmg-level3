# T27/S272 P2/P5：地图审核的当前事实入口（E131）

## 具体失败与职责

原D r27 的地图审核第四次请求重复读取已经送达的两段一般规则，同时仍在查当前地图坐标。已在保存边界关闭7073，未发第五次请求。四次共379570 units，0新Native实验；不是地图审核通过。

真实请求的目录只有kind名称和数量，没有解释官方规则文字与已执行查询的区别。模型连续使用`kind:official_source`搜索地图/部署；其结果是规则段落。当前部署几何实际存在于`tool_receipt`1570、对应投影2053，四项绑定与当前scope一致。旧map_summary的规则/军表/source不同，不能把它升级为当前事实。新查询字符串本身还会算读取进展；本项先修确定的来源导航缺口，不宣称已解决所有重复搜索。

## Producer → Consumer 合同

1. 共享目录明确各kind的来源含义；结果、过滤和数字句柄不变，不自动扩大搜索、不批准事实。
2. 地图领域审核只收到与当前army/rules/map/source逐项一致、原件status=completed、operation为map_summary或map_deployment的几何导航。标题只用于减少原件读取，必须再核验原件类型；没有符合来源就空列表，不补造数据。
3. 导航提供原始evidenceNumber、真实JSON Pointer和原工具证明范围；不复制数值、不宣布已读、不推断路线/到达/控点/未来得分。通过同一reader取得原件；审核不能派新实验。
4. 只接新组装的map_and_arrival领域请求；在途旧请求/已付费回复不重写，其他角色/领域不获额外职责。原任务、claims、审核义务、输出Schema不变。
5. 同产品工程门先复现缺导航，再验证当前来源可读、旧绑定/错误角色排除、冷恢复和原D不变；不运行无关门，不调用模型/Native。通过后再决定真实续行。

## 实际状态

工程尚未执行；不计验收或策略提升。正式接受记录3/7，D未过；T27 5/6，T23 33/36，剩余272/248/249/250四片，实验0/12。原B暂停，A–C原件不改。

## 本次工程进展
YXi4Uj已在实际Product请求边界复现缺少当前地图来源导航，0Provider/Native/原D写。修复三个运行文件：共享目录kind说明、role-communication当前几何导航、read-role单一接线。修后同一命令只跑一次，已过“同Product当前地址/原审核义务与Schema不变”及“错绑定/错领域/错角色不提升”两门，冷恢复仍在执行。旧map_summary没有混作当前来源。

修后bKcMts同Product三门全部通过，包括冷恢复同导航、原D字节不变；零Provider/Native/原D写。已过不重跑。下一只续原D当前地图审核，实际模型是否采用正确来源另验。

## 原D真实采用（尚非终审通过）
同r27请求e710f36d→回复522eca7b，146057units、Provider6.094秒。模型明确改读1559/1570/2168三份当前部署几何及其证明范围，再读1635控点、1585/1588单单位时序原件。16个实际JSON Pointer全部status=read，零path_missing；没有继续official_source同义搜索、没有新Native/新实验。结果faf6b44f为needs_model_choice，已仅续同一角色消费这些事实。原Plan/draftRef不变，不能把找到材料算最终通过。

## 真实判定与新发现
第二次925320f4（177561units、11.142秒）结束检索，2a6acc62=evidence_ready但verdict=needs_evidence。它正确区分几何/单单位/联合证明，也承认无见证不是不可达；却仍要求作者将已声明条件前提再次降为条件前提，并把原有界问题重新列为necessary_fact。本项两次323618units、0Native，Plan未改、未批准。36155已closed/exit0。当前Plan原文明确有subject to whole-squad arrival/control和marker-reachability-fail触发器；不能把审核意见直接当新的实验授权。E132在question-routing找到domain_review没有复用source_review权限门，先修该源头交接。
