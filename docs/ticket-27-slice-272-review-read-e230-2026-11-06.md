# E230：审核先读规则时，临时判词不得阻止读取

## 实际问题与职责

B2 已提交 Plan7：2000矿/115气、8单位，Marine 2/3人数及 Armed and Ready 进场规则已修。opponent_and_counters 明确 action=read，选择51/57/78的 /rule，同时带一个尚待核对的 conditional check。共享消费器把该草稿当成完成判词检查，拒绝读取，三次错误为 read_requires_reads_only/evidence_not_read。不是审核认定策略差，也不是来源不存在。

读取阶段只负责取得指定原文；最终判词仍由模型读取后确认。共享 read preparation 原来只覆盖事实汇总，审核角色遗漏。现扩展同一函数至审核，原 checks 原样保存为 accepted=false 的 notes。finish 不改、未知选择不自动批准、没有有效读取的混合回复不归位。保存付费原答精确同 work/scope 可重新消费，不重买旧回复，不清历史。

## 改动与工程证据

运行源仅 packages/roster-strategist/roster-workflow-read-role-v1.mjs：首次/纠错/保存答消费共用读取投影；既有 Journey 恢复调用同一函数；后继请求携带未确认草稿和原文。

证据目录：build/slice272-review-read-e230-NVw0Ch。真实RED已复现；局部归位、finish/空读不变、非法selector拒绝及精确恢复通过。负例夹具错误使用不存在的 draftRevision 作为scope，已改为真实 plan binding，仅补余项通过；失败保留，不记产品缺陷。

正式Product原答消费→三份原文→同一审核确认→冷恢复正在执行，尚不计通过。0真实Provider、0Native；原B2保持停点。

## 产物状态

C Plan27、D Plan31、A2 Plan3已准出。B2未准出，不能称无干预稳定。P0–P6 3/7、T27 5/6、T23 33/36，余272/248/249/250，新局0/12。

## 产品门最终结果

product-final.json 2/2，38135 exit0。正式Journey已自动将原答入队；后续沿已保存断点使用同Product advance定点优先推进，未重建前缀。51/57/78三份规则value与冻结原件逐份一致，未确认草稿保留，原答不改、3次历史调用保留；冷恢复及原生产哈希不变。首次夹具截获了无关Teach请求，后续夹具未采用既有来源并集（漏dataQuestion选定57），两失败保留，只续未过项。0真实Provider/Native，未自动给判词或批准Plan。
