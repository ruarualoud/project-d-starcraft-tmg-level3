# E229：完整作者回复的结构恢复，不丢真实修改

Ticket27/Slice272 P2/P5，2026-11-06；原B2仍Plan6，C/D/A2保持准出，无新对局。

## 故障与根因

E228之后实际作者已选择修正三处Plan：两支Marine从9模型改为6模型，Armed and Ready改为非玩家Entry Edge，并补限制；同时保留当前2000矿军表与气体取舍。原答三次JSON无效，最后一份 31ffbe019c088f4fb17f110f0265549e85e8f09384cc0e8d3d7e57ea485aa135 多闭合一个对象，末尾还重复空strategicChanges与null mutation。简单删除括号后直接JSON.parse会静默让后写空值覆盖真实修改，不能采用。

## 合同和实现

新增roster-completed-json-v1.mjs；在实际完成且原始回复hash匹配的read-role消费/保存答恢复中使用。只处理单一作者revise、一个局部结构闭合错误，完整文档须只有一个解释。自带保留成员的解析过程；仅同一decision内的mutation/strategicChanges空占位与唯一非空值可归位。非空冲突、其它重复字段、缺内容/多错/歧义继续拒绝。保留原始付费答、移除位置、空字段与恢复hash；所有语义/当前事实/军表权限/提交/复审仍走原链路。其它Provider适配器不受影响；同read-role的完整答消费可用，但本项真实失败是DS。

不是审核放宽：原答的部署规则修订仍要实际提交、重新审核。气矿取舍只是作者选择，不据结构修复认定策略更优。

## 验证边界

证据：build/slice272-completed-json-e229-EDDXuE。

- red.json：实际完整答无法解析、末尾空字段会覆盖修改，已复现。
- local.log：本次编辑代码时JS replacement的美元转义造成语法错误，未运行任何行为检查，属开发操作错误；已改为函数replacement。
- local-r2.log / local.json：真实修改与策略变化保留、非空冲突拒绝、非revise不推断、精确原答恢复，4项通过。
- product.json：首产品暴露来源确认仍直接取原reply.output（null），已统一使用同一结构解码。原答补读后仍需作者确认，不能靠恢复自动批准。
- product-r2.json：同Product Journey实际消费→必要来源读取→实际作者确认请求→冷恢复，执行中；0真实Provider/Native。原“直接提交”的测试预期过宽，改成真实来源确认边界，没有跳过该环节。

原B2工作流/调用/费用尚未改变；完成产品门后只续原目录，不清计数、不开新局。正式P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250。

## 产品最终结果

product-final.json / product-final.log：2/2通过，15952 exit0。product-r2失败是夹具误取pendingProposal和未分组results；实际新合同把完整修改放在strategy_semantic_repair.priorOperation，并保留10个问题，未丢。只用保存的真实确认请求续断言和冷恢复，原答消费/补读不重跑。当前原B2 PID18693以同版plain resume，等待真实作者读源确认。工程门不代表Plan已改或最终准出。
