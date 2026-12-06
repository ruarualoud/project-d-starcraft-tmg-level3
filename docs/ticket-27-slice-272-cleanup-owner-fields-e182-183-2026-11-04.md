# T27/S272 E182–E183：授权清理与作者字段归位接线

## 清理结果
本次用户明确要求“空间看你这个路径占的比较多，先彻底清理一下；然后继续CD”。
- 删除30份已通过工程测试的重复 workflow.json，磁盘块925,917,184字节。
- 对不可变、内容寻址 artifacts 做原始字节 SHA256 核对后，以硬链接合并7,176份重复原件，实际释放3,457,081,344字节。
- 合计可核算释放4,382,998,528字节（约4.08GiB）。观察时可用17.8GiB；可用空间的全部变化不能归因于本次删除。
- 10份同名但字节不同的原件未合并，保留原样。源码、生产/原始暂停断点、模型原文、工具原件、费用、报告、截图均保留；所有原件路径仍可读取。
- 精确删除和去重清单：build/e182-authorized-cleanup-8nO0fK/summary.json、passed-state-deletion-receipt.json、deduplicated-files.jsonl。
- 一次维护脚本换行转义错误在任何去重前退出；修正后成功。没有安装、下载或Git提交。

## 当前生产状态
K3用户报告额度耗尽、约七点恢复；不再派发。
C/K3已返回r22旧比较适用性确认，随后因comparison review convergence停止；尚未成品验收。
D/K3已消费原磁盘中断前保存的回复并完成末尾比较操作，两个事实汇总请求报provider.api_error，unknown费用保留；不重复测量。
C/DS r22=2000矿/195气，新的作者回复是结构嵌套错误，未获最终验收。C/D完成后才启动fresh A2/B2，无新对局。

## E183具体缺陷与修复合同
实际C/DS请求d130f8d8、回复9c798747：五字段多嵌一层，造成10条missing/additional_property错误。
共享schema-owned parent projector已经能无歧义归位，但owner criterion wrapper先校验整个wire，导致共享归位没有执行机会。

Producer=原始付费Provider回复；consumer=owner criterion mapper→author question mapper→同Product作者决策。
仅将已有、唯一属于父对象且父槽为空的字段原值上移一层，再严格校验。冲突/缺值/未知字段仍拒绝，不生成事实、不选择战略、不更改原始回复。
新增精确同任务/同绑定的已付费回复重验资格；没有清历史、重置计数或重新调用模型。
涉及源码：
- packages/roster-strategist/roster-comparison-intent-v1.mjs
- packages/roster-strategist/roster-workflow-read-role-v1.mjs

## 验证状态
实际修前失败：build/slice272-owner-fields-e183-ITcBJH/red.json。
定点工程：scripts/debug-slice272-owner-fields-e183.mjs，结果以同目录result.json为准。
局部原值保留/冲突拒绝已通过；同Product消费及冷恢复仍在执行，不据局部通过宣称生产已恢复。
正式独立验收3/7，T27 5/6、T23 33/36；关联余272/248/249/250，新局0/12。

## E183工程收口与真实续行
3/3通过，0Provider/Native：五处原值归位及冲突拒绝；同Product消费paid回复后交付3份引用来源；冷恢复保留结果/调用/草案。第一次产品断言错写evidence_ready，实际合法状态needs_model_choice（来源确认），失败报告保留；只从已保存结果补余项，未重新advance或重跑局部门。
PID30192已沿C/DS原r22同Product续行，优先消费原9c798747回复；K3保持暂停。此为工程收口，C/D正式成品仍待，A2/B2未启动。

### 实际DS已越过原停点
C作者第4次真实回复已保存aa9795d9：明确保留第二台Goliath及现Plan，将未测比较保留为optional probe而不伪造测量；当前Army仍2000矿/195气/r22。已入component choices、scoring、map、combat、opponent、continuity及retain独立审查，尚未准出。原工程脚本错误状态断言也已按实际合同改正；冷恢复余项证据复用，不重跑。D/DS旧49仍存在2792来源读进度/旧反馈缺口，未为追求并行盲目重启；D/K3等额度恢复。
