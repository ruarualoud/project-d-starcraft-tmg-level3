# E149：P5 Provider 503恢复合同对齐

原D作者请求503已保存，但核心和产品HTTP只接受SEND_FAILED/AMBIGUOUS；Secure Provider既有共享函数已支持502/503/504。09:04Z原命令明确复现TRANSPORT_RESUME_INVALID，未发新模型。

生产者：真实dispatch；消费者：Web或控制器→核心一次授权→原pending→Secure Provider精确body校验→原角色来源返回。入口和核心复用既有判定，不改prompt、草案、费用或次数。可能收费必须allowUnknownCharge，不自动无限重试；400/401/403/429/容量拒绝不能借此恢复。

仅具体Bug验收：真实D隔离状态、同原请求、完整Product和HTTP；Secure Worker边界注入503，冷恢复后同body读取真实保存来源，再冷恢复结果。保留原D/暂停B/AC，0真实Provider/Native。先RED后源码修复及一次GREEN；不重跑旧通过门。注入读取用于传输，不作策略证据。

## 实际结果

- RED：build/slice272-provider-503-e149-djC4nB/result.json，同产品 HTTP 返回400，确认恢复入口拒绝503。
- GREEN：build/slice272-provider-503-e149-betWyb/result.json，唯一一次GREEN，3/3通过；原请求原body单次授权、Product冷恢复正常消费注入的来源读取、第二次冷读保留旧失败/费用/草案且原D字节不变。0真实Provider/新Native，2次受控Worker注入。既有通过门未重跑。
- 四处生产改动：Secure Provider共享failure判定、workflow核心、provider boundary和产品journey恢复入口统一现有502/503/504条件；未知费用授权和一次恢复限制保留，400/401/403/429及容量错误不能混入。
- 原D8242已关闭；真实作者503的pending和未知费用保留。按用户最新要求不再调用DeepSeek。未恢复对局或原B。
- 临时Kimi Code/K3仅隔离复用一次原组件审核输入，成功返回59,934 units/244,042ms；supported遗漏升级用途并混淆固定对手输入，未采纳为D验收。详[D策略审计](ticket-27-slice-272-D-post2000-strategy-audit-2026-11-03.md)。
