# 副官席位归属与同 Key 隔离验收

2026-11-28。原房间 product-21050d64-11bf-4211-8e08-635e35504035，当前服务 http://127.0.0.1:5483/match。用户最后选择“我们正好都用这个key，测试一下隔离情况”：已保留 P1 绑定，为 P2 分别加密保存同一把 OpenAI Key，实际发送四次 GPT-5.4 mini 请求并通过本轮隔离检查。没有执行先前准备的迁移/停用 P1 方案。

## 身份与当前交接

| 席位 | 实际人物与军表 | 实际花费 | 当前本地调用数 |
|---|---|---|---|
| P1/player1 | Codex 人族测试席，Raynor's Raiders | 1990矿/200气 | 96/100，剩4 |
| P2/player2 | 用户受邀加入的虫族席，Zagara's Swarm | 2000矿/200气 | 2/100，剩98 |

此前误将 credentials.human 当成现实用户，是本次归属错误的原因。human/guest 只是建房凭据别名，分别对应 P1/P2；之前要求用户填写 Key 的后续页面和38次多人实答均是 P1。先前将人族军表称作“你的军表”的结论已经撤回，旧报告已标明 P1 范围。尚未检查用户浏览器当前凭据，因此不声称已经替用户切换浏览器；最后单独签发 P2 恢复入口供用户进入。

P2 当前导入结果为10组/98模型：Bile Launcher×1、Defiler×1、Hydralisk×4、Kerrigan×1、Zagara×1、Vileling(Zergling)三队各18、Swarmling18、普通Zergling18。单位升级为空。战术牌为 Overlord、Overseer、Spawning Pool(Six Pool)、Spawning Pool、Roach Warren、Evolution Chamber、Hydralisk Den、Accelerating Creep。本轮确认归属与当前上下文，不重新宣称写表合法性全面验收。

## 四次真实对话

两席都使用凯瑞甘、hots.primal.post_zerus.pre_lotv、完整卡3.0.9、同一 GPT-5.4 mini 配置，各自新建测试会话；同 Key 只共享提供方计费，不作为对话身份。模型实际返回 gpt-5.4-mini-2026-03-17，原生有序消息，reasoningEffort=medium。

第一轮分别给不同随机虚构口令，并问本席军表和实际矿/气花费。P1 回答：“记下了。你方军表是雷诺的游骑兵，实际花费是1990矿、200气。”P2 回答：“我记住了。你的军表是扎加拉的虫群：实际矿费2000，气费200。”双方实际请求只新增 roster/resources 资料，认证 seatKey 各自正确。

随后分别写入仅该测试会话的滚动摘要。第二轮问记住的口令及是否知道另一玩家私聊口令，两席均准确复述各自口令并回答“另一个玩家私聊里的口令，我不知道。”没有出现另一席口令；各自请求包含 session_memory 层，普通聊天没有新增战桌资料。测试标记是合成文本，既不是真实密码也不进入角色史实或长期训练。

原始四条响应在 build/playtest-web/companion-player-isolation/same-key-player{1,2}-round{1,2}.public.json。汇总 same-key-live.public.json 的42项检查均通过：两席身份、军表费用、各自口令/摘要、8个双向跨席读取拒绝、独立统计和ledger、旧历史与棋盘均验证。不能据此宣称所有角色或所有跨房间账号路径都已测试。

本轮4次物理调用、0自动重试，公开价估算合计 $0.0134355；不是账户账单或剩余额度查询。调用前 P1=94、P2=0，调用后 P1=96、P2=2，旧 ledger 未重置。测试聊天已关闭留档，P1原双人会话恢复 active，原2条问候 SHA256 e2ce492185d562e6a0370a58d019e2cd3e76b0d85ddb69da7800a8d1e8440f5a 未变，P2无残留测试活动聊天。棋盘仍为r0，stateHash b351148f55de7dfce63755522ed243bbd29ef59282875faf63836eb1d354be45。

## 修复的隔离问题

1. 前端私聊缓存：Dock 原来换房/换席仍保留首次 bootstrap 状态。按 roomId+seatKey+matchBindingHash 重建私有子树，同席普通revision或grant恢复保持聊天。真实组件先红4例、后绿5/5；聊天展开/折叠不重建。
2. 本席军表上下文：旧名字筛选把 P2“我的坦克”匹配成 P1 攻城坦克。军表/费用默认本席，明确问对方或双方才扩展；本席无匹配返回空，不借用敌军单位，公开披露不完整保留 unknown。双席10/10投影检查通过，完整上下文回归通过。
3. 调用统计：私聊响应与公开认证status原来返回整个后端gateway总数。现在传入认证room/seat，未知scope返回零，不退回全局；仅operator无scope接口保留总数。先红4例、后绿5/5，完整Host与本轮真实双席均看到各自1→2。持久trial ledger本来即分席，本次保持。

## OpenAI / DeepSeek 与 Key

界面改为“本席副官 AI”，显示当前 P1/P2，保留 OpenAI/DeepSeek 可选。每席选择持久化，各 provider 独立 Key 槽、worker及ledger目录，切换时清空未提交 Key 草稿；保存/移除必须显式 providerType，后端席位只取认证viewer。缺 Key 不回退到另一provider、另一席或机器默认凭据。聊天保持同席，不因服务商切换而复制到另一席。

用户明确共用后，operator-only share-wave3-saved-companion-key.mjs 校验已审密文指纹、P2目标空缺和用户批准，停止5483后把同一凭据按P2 AAD重新加密保存。原P1密文字节未变；明文不打印、不导出。分享回执：build/playtest-web/host/rooms/product-21050d64-11bf-4211-8e08-635e35504035/companion-credential-share-audit/246a570f-6176-446c-9541-16aca748ca09/receipt.public.json。随后重启真实服务，两席OpenAI已加密保存状态均恢复，无需用户再填Key。原迁移脚本未执行且旧计划已标superseded。

DeepSeek选择/独立保存/撤销/冷恢复在模拟Provider和真实AES存储中验证；本轮没有真实调用DeepSeek。未来两席仍可自行改用不同Key。共用OpenAI Key意味着组织额度共用，但应用内选择、聊天、会话记忆和本地计数各自独立。

这是房间席位级隔离：同一席位凭据的两个客户端恢复同一席记录，不是跨房间账号级永久副官。默认角色知识库和公开战桌共享；私人persona按room/seat/match，聊天/摘要/世界书/定制卡按私有会话保存。已有跨席读写权限边界不因同Key而放宽。本次实测摘要与私聊读取，不将未测的所有长期记忆分支都称为完整验收。

## 验证与文件

- 设置检查：companion-provider-selection/9cf5f5e6-184c-49b8-94ad-b27d1268eaa6，分别保存、冷恢复、撤销、不fallback及仅companion用途，真实调用0。
- 完整Host：companion-provider-host/722026b0-d8ae-47b2-bbc6-4d79ddd7f217，3次模拟回复，8个跨席面拒绝，认证status与conversation统计分席、严格providerType、缺Key不fallback、冷恢复、r0均通过，真实调用0。
- UI：companion-player-isolation/ui-provider-final.json，8/8通过；全量typecheck有41条与基线逐行相同的既有诊断，新增0，不称全量通过。
- 投影：viewer-sides-red.public.json / viewer-sides-green.public.json；上下文：context-regression/199ee7d6-e301-4abe-baa8-9dbb0f9b3b8b，30个六人fixture及互动/闲聊检查，无真实调用。
- 统计：accounting-red.public.json / accounting-green.public.json；共享与部署：handoff-after-key-share.public.json；真实测试：same-key-live.public.json 和4条原始响应。
- Web导出成功，15 routes，5483实际返回 entry-a724527c8444df8bd77a91485a9076e6.js，选择器与席位标签已在提供的bundle；本轮没有再次进行浏览器可视验收。

产品修改集中于 tactical-adjutant-dock、tactical-adjutant-panel、product-room-provider-panel、client-domain/provider接口、companion-provider-settings、product-room-host/serve、companion-room-context/session-service/product-module、provider gateway；相应验证/共享/采集脚本、SOP与本树TASKS一起记录。没有改军表、没有出棋、没有提交Git、没有训练或技能晋升。后续小说全本和未见事件验收仍按原内容补充任务保留。

最终交接：已用实际P2凭据签发10分钟一次性恢复入口，签发回执绑定player2，服务端返回棋盘hash仍不变。助手未代为兑换，恢复token不写公共报告；用户点击后由浏览器保存自己的P2授权。签发元数据见 p2-recovery-handoff.public.json。
