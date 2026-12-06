# T27/S272 E114：失败位置与已执行前缀的事实交接

实际D第一次方法修订f45390a4称四队仍未部署。其实际请求3f94d640直接携带初始inspect（约494KB），失败摘要保留scheduleIndex=4却隐藏199个Native转换数组到按需读取区，没有直接展示已成功执行的四次部署。因此不能仅归因于模型能力，需先让错误修订收到明确的时间/来源边界。

## 本次合同

生产者：已保存的joint temporal原件；消费者：现有experiment planner错误修订角色。Host从每个具名失败的stateHash沿已记录parentStateHash回溯到同一原生起点，只展示该路径上与原schedule顺序严格一致的已执行单位动作；每步附原件Native动作地址和原schedule地址。不得拼合不同分支，不把源snapshot当失败位置，不推测缺失动作、失败原因或最终控制。若链断裂、循环、前驱不唯一或schedule不一致，明确缺失，绝不拼造prefix。

原角色仍选择如何修方法/是否回交，Host不改目标、坐标、动作或预算。原件、所有失败和延迟读取入口保留；该摘要不成为新的Native回执，也不自动批准Plan或未知到达。只对联合schedule的已记录失败增补事实视图；单单位接口不扩权。

## 验收

用实际c31fa31a复现摘要缺少四个已执行deploy；同产品source projection→read-role请求中显示正确前缀，冷恢复相同；注入断链/歧义/错schedule时不生成确定前缀；原件不改。先工程，后下一真实模型请求，不重跑原Native或已通过门。

## 工程结果

xNal4h RED准确复现；pT7rDg GREEN一次全部通过：实际c31fa31a四个已执行deploy及地址、断链/歧义/错schedule拒绝、真实Product source projection/read-role发出输入、序列化状态恢复后新kernel相同输入。0真实Provider/Native/原D写，不重跑已过门。源码新增pregame-temporal-prefix-v1.mjs，outcome诊断v2接入；未改Native搜索/旧原件/全量读取资格。

新D 87cedbb0已推进R2，但75次PREGAME_JOINT_TEMPORAL_TERRAIN_CHANGED，属于待诊断工程隔离异常；不调用其新input-repair，让工程先查。E114目前仅工程过，还未交下一真实模型。
