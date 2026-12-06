# 产品网页验收：隔离局面与用户 Key

归属 T23/S248；整体仍 33/36。本页记录当前已证边界与继续工作，不能据此称产品已可交付。

## 验收方式

用户已确认棋盘验收不必打满一局。由服务端在独立测试房准备明确标注的局面，网页仍调用正式 LegalSpace → Preview → Confirm → Apply → Replay。只模拟起点、外部回复和需要覆盖的条件；不模拟规则计算结果。源对局只读，测试不进入战报、Wiki 或训练数据。

当前脚本 `scripts/serve-starcraft-ui-scenarios-v1.mjs` 复用真实产品工厂、Native runtime、HTTP adapter 和同一 Web 构建。不增加公开的任意状态修改接口，也不挂载模型 Provider。第一场景保留原 r11 的地图、军表和棋子位置，将起点设置为第一回合 cleanup，单位已激活、一张卡已耗尽。

必须覆盖：

- setup：部署/进场、合法边界、预备队与人口提示。
- 回合切换 teardown/setup：结束效果、状态/卡牌刷新、先手、下一回合人口与增援、切换通知。
- 射击/近战/伤亡/分伤/反应与状态标记，地图边界和地形有效。
- 终局：本方胜、败、平局；终局不再提供下一动作，并可查看回放。
- 双客户端更新、断线恢复、窄屏和副官浮窗。

## 已有证据与尚缺边界

- `build/starcraft-product-integration-20261109/ui-revision-sync-result.json`：第二客户端合法 pass，当前网页无手动刷新 r2→r3；控制权隔离提示正确，零模型调用。
- `cross-round-ui/browser-progress.json`：网页已执行控制点计算、第一回合计分（0:0）、终局检查至 r3；随后断网；恢复后同隔离房已完成回合末效果至 r4。清理刷新、先手和下一回合初始化尚未验收，前四步不重跑。
- 已发现进场提示 marker 缺几何显示；计分预测存在独立 unknown 接线，均未宣称完成。
- 真实人类动作→AI自主动作、副官真实回复的既有证据仍复用；不为了UI再跑整局。

## 用户新要求：BYOK 的责任与接线

当前产品 companion 与 opponent 默认可读取开发机 Keychain；新产品必须去掉这种默认兜底。尚未完成改造，不宣称已有席位隔离。

| 消费入口 | Key 所有者 | 必须验证 |
|---|---|---|
| 人人对战副官 | 发起该对话的认证玩家席位 | 两席不同Key互不串用；对方不可读取或替换；无Key只影响自己的AI功能 |
| 人机对战 AI 对手 | 发起人类玩家 | 与该玩家副官使用同一用户授权；缺Key不调用开发Key |
| 人机副官 | 发起人类玩家 | 取对话的权威席位绑定，不信任请求伪造seat |
| AI写表/Plan | 发起规划的用户 | 同样不读取开发默认Key；后继开局继承明确用户授权 |

工程数据流：用户密文输入控件 → 认证产品入口 → 按房间/席位或规划用户保存的安全凭据引用 → 既有隔离Provider worker。模型、Plan、回放、日志和另一玩家都不能接收明文Key。产品状态只返回是否配置/是否可用，替换与撤销需关闭旧worker，禁止失败后回退到开发Key。

已有可复用接缝：opponent stack 的 `credentialIngress`；companion Provider 的安全 worker；companion request metadata 已由服务端绑定 roomId/seatKey。需检查所有首次、恢复、重连、换Key、规划到房间的消费者，再做零模型工程交接，最后才真实验证。

正式四组策略对局是独立实验，沿原房继续；本次产品Key改造不对运行中实验静默切换凭据。


## P6 / 用户房间凭据接线（2026-11-10）

已复现待验的具体缺口：product-room-host.startAI创建provider未传credentialIngress；全产品companion共享一个默认Keychain Provider。create人机房即可能创建开发Key Worker。

本项改动限定正式产品Host，不改四组实验入口或其凭据。HTTP provider-key操作先由readRoom认证实际席位；请求体不允许seat/room覆盖。房间内存凭据槽只保留Buffer并按席位串行调度，更换/撤销等待已开始请求完成、关闭旧Worker、清零旧字节；排队旧版本请求拒绝，不回退。人人副官按metadata中的服务端绑定席位，用户人机对手固定引用本房player1授权。服务重启要求重新输入；不保存到Plan/回放/日志/浏览器。

消费者：host.handle(GET/POST/DELETE provider-key)→roomCredentialRegistry；host.startAI/decisionPort.decide→registry player1 opponent→live-opponent-provider-stack credentialIngress；companion-room-session-service服务端metadata→Host路由→registry本席companion→companion-live-provider credentialIngress；首次/更换/撤销/冷启动共用该路径。Web Client Domain私有seat凭据构造请求，UI仅拿状态。规划用户凭据到开局继承仍未覆盖，不能宣称完整BYOK。

唯一工程验证：真实产品HTTP建/开房缺Key红例；修后相同原房HTTP绑定/跨席拒绝/人机读取player1/两席副官隔离/更换关闭/撤销/冷重开不保存；仅Provider边界注入，不发真实模型、不改原实验。新测试只为这项明确开发Key误用缺口。

P6用户房间Key接线未完成（2026-11-10T00:06:59.173Z）：上一段工程门发现scopedCompanion漏标准portId，现补同合同身份；新门已过无默认Provider、认证Key及越席拒绝，但主动AI阶段未产生Provider派发，未证明凭据进入对手。已保留result.json的三项通过证据；后继必须从已保存真实房状态定位未派发原因，不重跑三项前缀。轮换、PvP双席、副官、冷恢复及浏览器操作仍待；不宣布产品可验收。无真实模型/开发Key使用。

P6验收停点归因：保存bot的preexecutionDeferralStateHash已设置、lastAttemptedStateHash=null，首次drive实际仅排入异步预演。测试未消费preexecution_search_started后继便断言派发，属于夹具。续验复用三项已过证据；只对明确turn_handoff/preexecution等待态继续tick，不重试真实失败。副官请求按真实packageIds合同、pending时用显式continue。此改动仅验证脚本，不改模型调度策略。


P6 余项继续（2026-11-10）：六项对手凭据边界已通过，opponent-passed.json作为断点。PvP夹具改为真实owner recovery→invite→invite-exchange，不假定预置第二席；副官包从认证catalogue读取，不读Host未公开packages属性。本轮只运行--pvp-only，0真实模型，三项通过前缀及三项对手验证都不重跑。上次ROOM_CREATE_FAILED与ENOSPC同期但原底层message未保存，不能追认根因；若余项仍失败，记录准确停点，不自动多轮重放。


### 2026-11-10 PvP 余项实际结果

仅执行 `--pvp-only` 一次，复用已过六项。PvP建房、owner恢复、邀请第二席、第一席副官Provider读取其本席Key实际通过至Provider边界；第二席创建会话返回 `CHARACTER_PRESENTATION_STATE_MISSING`，产品缺口尚未修复，停止本余项循环。没有调用真实模型；不将其归为模型或网络错误。结果 `build/starcraft-product-user-key-20261110/result.json`，已保存 `pvp-ready.private.json` 供后继从此处继续，不再重建PvP或重跑对手前缀。轮换后PvP第二席/冷重启/UI仍未整体准出。
