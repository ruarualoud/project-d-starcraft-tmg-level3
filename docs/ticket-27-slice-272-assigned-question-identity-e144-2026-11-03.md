# T27/S272 P1/P2/P5：审核问题身份由工程绑定（E144）

## 具体失败

D r29连续性round2最后付费回复a5f9f0ea共有22checks，q14正确选择了Marauder取舍检查，分类authored_choice及理由/来源已给，却漏抄原问题尾句once the optional firepower comparison is available，被carried_question_resolution_missing拦截。此处不需要再查地图或模型推理问题身份。

## 输入／输出／控制合同

- Producer：当前审核assignment的原始义务表与已有check短句柄。
- Consumer：同一个read-role请求入口和回复解码入口，普通finish与现有checkPatches局部修复共用。
- 新wire：有原问题的check只给一条dataQuestions，question=null；模型仍明确给classification/publicReason/evidenceNumbers。null只表示选择当前check已经指定的问题，不表示未知或通过。无固定原问题的主检查仍须给真实问题文字。
- Host：仅在新版请求明确登记的check上，将null绑定为该check原始问题；不做文本相似匹配、不猜分类、不补事实、不改理由或证据。不认识的check、多条答案、给其他问题文字或无固定问题却给null，都不得静默绑定。
- 局部修复只绑定显式patch目标，其他已保存check原样保留。旧付费请求没有新版标志则完全沿旧解释，不回写旧回复。
- 内部旧审核合同与后续source/coverage/release门保留；新版只移走模型不该复制的身份字段，不授予Plan通过。

## 验证

先在实际D隔离Product当前纠错请求复现无Host绑定。然后验证普通／局部修复同一映射，错误身份/歧义/旧合同，真实Product捕获→冷恢复→注入这次已付费判断（仅wire身份换null）→角色结果保存→父级仍保留其他未解。0Provider/Native/原D写。已过E143不重跑；本项会改请求schema及解码，所以必须验证同产品交汇。

原B暂停、A–C原件只读；D在保存边界关闭。正式3/7、T27 5/6、T23 33/36、余272/248/249/250。通过后才续原D同一纠错任务，保留原计数与费用，不新增实验。

## 工程结果

vKRAue实际RED确认旧合同仍要求抄写。W0OXuo一次GREEN 3/3、exit0：正常/局部映射及错身份/多答案/无绑定null/旧合同边界；同Product冷恢复；注入原模型判断经同Product保存且父级仍不准出。原D workflow字节不变、原付费回复不变，0Provider/Native，1次明确离线注入。只改统一问题身份模块和read-role接点；不是策略提高或D通过。已过不重跑。

工程通过后沿现有明确源修复授权，仅原D原连续性round2做一次局部修复；不重开调查、不重建房间，不清旧次数。

## 真实产品结果

6b0cba5c→17d1da88，Flash 269710units、11.697秒，唯一q14局部patch使用question=null，Host还原精确原问题；分类authored_choice和原理由/来源保持。结果5c7412b8为evidence_ready、correction=null，无新读/Native、无军表Plan变更。E144确实消除身份复制失败；仍不意味着D准出，其余审核分歧保留。下一只完成现有组件汇总与审核回交。
