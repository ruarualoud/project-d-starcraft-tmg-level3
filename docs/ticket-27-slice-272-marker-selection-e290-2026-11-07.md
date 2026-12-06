# E290：语义任务点编号到Native身份

T27/S272 P3/P5。真实P4有限联合部署查询：Native中Marine及任务点均存在，但参与者markerId使用印刷编号5/1/3，旧工具只接受mission-marker-5/1/3，并将单位和点位错误合并为not_in_common_native_source。模型由此误解为预备队不能部署；该结论不采纳，P4已安全暂停。原始拒绝、请求、原生正文与红灯见build/slice272-marker-selection-e290-RaARTU。

合同：模型选择目标点及行动；Host从当前Native地图唯一匹配真实id或十进制印刷number，不构造前缀、不模糊匹配、不改位置/行动/权重。目标点缺失或歧义与单位/阵营错误分开。参与者、目标锚点、control_objective目标共用映射；单单位和联合时序入口共用，返回原选择到id的映射。原答/旧回执不改，来源与规则版本不更新。

受影响消费端：pregame-temporal-formation-intent-v1的语义目标编译与坐标读取；pregame-joint-temporal-v1的参与者与队形；pregame-single-unit-temporal-v1的单目标与队形。首次、编辑、纠错均经过相同Native工具入口，旧内部ID保持原值。工程先过真实失败输入的同执行器/原生端口、正反例及恢复范围，再发依赖该工具的新模型。不能把编译通过视为到达或控点成功。

原失败工具没有执行Native动作；其旧战略回交包含错误来源解释。恢复必须保留原记录，并由产品原工具/职责继续；不得手写结果或沿用“预备队缺失”结论。

## 工程验证进行记录

真实原请求红灯red.json已确认：单位和印刷任务点均存在，旧混合身份校验误拦。已改三共享文件：pregame-temporal-formation-intent-v1.mjs、pregame-joint-temporal-v1.mjs、pregame-single-unit-temporal-v1.mjs。正向映射、内部ID不变、未知/歧义点拒绝、缺单位独立拒绝、单单位同映射均已执行通过，不再重跑。

夹具三次失败保留：相对support导入位置错误；负例替换参与者却未同步行动表，提前触发正确的行动表校验；夹具未接正式工厂getCandidateInput，缺失配置端口。这些不是模型或规则计算失败，不能当产品修复数。按用户已明确修复后可补一次的常设授权，只续未过的原生工具段，已接原当前draft.candidateInput，原始输入/军表不改。

剩余门green.mjs沿正式工具执行器+真实Native源与已保存分支，当前PID60233，状态以green-result.json及进程为准。原P4已停止；工具通过后仍须把旧错误诊断的交接处理清楚，不能自动把预备队不可用解释带入下一作者。没有调用真实模型或启动对局。

## 旧错误交接修正

原P4两个暂停的experiment_planner已读旧混合诊断，一条已回交方法责任角色。当前发送端prepareRosterToolRepairMethodRequestV1现对实际送达的该精确旧错误附明确诊断修订：印刷点编号不是单位缺失证明，当前Host按Native地图绑定，不要求改起点或策略，不增额度、不回写旧请求/回复。首次/局部纠错/父级方法/冷恢复都在同read-role发送入口；在途旧请求不改身份。需要实际Product两角色最终请求捕获和冷读后才能恢复模型。原生工具门已passed（63步、222.044秒、bounded_search_no_witness；仍有18分支，不能证明不可达）。

父级实际请求进一步证明没有原错误体，只有previousMethod的“预备队不可用”解释；首次父级断言因此确实失败，不能归为模型错误。projectRosterWorkflowReturnedMethodFactsV1漏跟methodContinuationOf及其orderRepairOf所有者，且只投影成功步骤。现沿显式同方法关系补原结果引用+code/detail，不推断成功，不扩张访问或重跑工具。局部修复角色的已通过捕获保留；父级传递的这次源码改变须在实际最终请求确认。第二捕获夹具只改数组顺序未清掉其自身断言失败，故未新增产品证据；不作为产品缺陷。

## 准出与原断点恢复

- green-result.json：通过；原请求63个Native步骤/222.044秒，无工具失败；bounded_search_no_witness，64状态上限仍余18分支，不能推断不可达。
- handoff-source-fix-result.json：两个实际角色的最终Product请求包含原诊断及修订，冷恢复保留原稿、旧结果与ready责任；0模型/Native，原生产字节不变。第一角色已过捕获保留；父级缺原诊断由本共享文件显式延续关系修复。
- release-decision.json记录7个相关源码当前版本及适用证据，不是新运行时哈希门。E288工程提交已过项不重跑。
- 原空表r5续production-e288（69468），原固定表r2续production-e290（69475）；latest-production.json为恢复入口，实际活跃需核实。无新工作流/对局，不重置旧调用与费用。真实推进和策略效果尚待观察。
