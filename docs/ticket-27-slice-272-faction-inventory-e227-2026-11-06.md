# E227：势力组件的 Native 库存身份

Ticket27 / Slice272，P1/P5。B2 原流程已提交 Plan6、2000矿115气8单位；61190 exit0，停止于 final-review:r6:component_choices:check:1，ROSTER_INVENTORY_SOURCE_UNAVAILABLE。

## 来源与职责

当前 Plan 使用合法 componentKind=faction_card，并引用 tactical_cards:terran_armed_forces。Native 的 /audit/armyResourceBudgetResult/factionCard 含这张真实已选势力卡，但库存解释器仅建立 unit/card 两种主体，故在发模型前误报组件不存在。这是工程类型遗漏，不是模型不知道势力或网络失败。

两模块修复：共享 Builder 事实投影复制 factionCard 与准确来源路径；库存解释器将其绑定为 faction 身份。势力卡在本库存检查中不提供购买数量字段，槽位／技能仍由规则审核负责，不造0费用或0Supply。现有未发送请求恢复沿相同原件确认身份后自动接回，不清计数／改Plan／调用新规则计算。

## 验证

证据 build/slice272-faction-inventory-e227-nbc41b。真实失败 RED 已复现；局部四项通过：真实势力绑定、错误势力拒绝、同原件未发送恢复、已缩为6模型的Marine仍写9模型会返回事实矛盾。后者必须交作者修订，不能借本次修复放过。

同产品单步和冷恢复正在执行；只在隔离夹具中把受影响工作排到队首，未改任何角色身份／依赖／事实或状态。原生产与费用保持。产品门通过后才续原B2。

正式P0–P6 3/7、T275/6、T2333/36；CD/A2已ready，B2未准出，余272/248/249/250，新局0/12。

## 产品验证完成与续行

76991 exit0，两项产品检查一次通过，0真实Provider／Native查询。实际请求正确绑定势力卡，Native 6模型与原Plan9模型仍同时交付；冷恢复保持原稿／失败／来源。原B2已plain resume PID79194，e227-live.log；不是新建工作流、不清调用记录。最终审核与真实作者纠正仍待。
