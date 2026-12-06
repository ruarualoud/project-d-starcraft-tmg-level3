# E296：单决策和决策数组共享外包层归位

T27/S272 P2/P5，属于E294同一建设命令覆盖补全。原空表已到r7，但首次finish把唯一完整nextStep选择平铺到根；旧归位只覆盖single decide。连续三答均因缺decisions数组而拒绝，RED原件已复现，原r7不改。

统一按保存Schema的decisionShape决定容器：single为decision，multiple为decisions[0]；仅在容器不存在且根有明确nextStep时归位，模型公开理由/问题/证据/操作值不变。已存在容器不覆盖，非空冲突/无操作仍拒绝；不做选表决策。共享首次/后续/恢复沿E294同一函数和既有保存答恢复；只改此一源码。

唯一验证：真实原件RED→完整语义保留与冲突拒绝→同产品原已付费答消费→实际后继→冷恢复。已过E294字段层级门不重跑；新容器路径单独一次。0模型，原回复/费用/旧失败保留。

本次真实原答还省略revise的nextInvestigation与comparisonClosureRequest。二者按发送合同均nullable，缺省表示没有追加授权；Host仅在显式revise分支补null，mutation/strategicChanges及主动investigate/close操作仍须模型给出。已给值与冲突不覆盖。首补验未到产品阶段，保留失败，不调用模型。

2026-11-07T16:36:17.255Z focused-result.json通过实际原答消费→source_confirmation→冷恢复；调用仍3、原r7不改。原r7续production-e296，PID36772；最终军表/策略未准出。
