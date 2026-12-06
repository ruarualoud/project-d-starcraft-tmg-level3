# E269：K3 r53 单请求等待诊断

T23/S248，非新策略流程。两次 Action 请求各在本地约300秒取消；原生记录一次 llm.request、无服务/容量错误、无公开输出/用量，maxTokens已为32768。此前Planner两轮已成功，不能重建或重买。原生元数据证据见 R1-K3/r53-native-timeout-diagnostic.json；未导出隐藏推理。

仅修改 kimi-code-live-opponent-provider-stack-v1.mjs timeoutMs 300000→600000，模型、prompt、输出容量、工具与策略不变。属等待策略试验，不能声明已经修复服务或已证明长请求必能返回；这次不新增测试、不重跑既有业务门。源配置已核对，实际效果由一次原房r53受控续跑观察。旧两次未知费用/原答/Planner/计数全部保留。

恢复入口复用原已验证同房网络恢复脚本，新增一次锁 r53-timeout-once.json；wrapper40175/driver40188。再次超时则保持停止，不无限重发。后续记录结果于 r53-wait-policy-change.json。本项只影响K3等待，DS与Daelaam参数合同无变化。

## 原房实际结果（04:02Z）

原 r53 请求于03:50:37.386Z发出、03:57:25.131Z完整返回，407.745秒，超过旧300秒而在新600秒内。保留原两次Planner和两次不完整请求／未知费用，语义纠错0；原房实际执行Run到r54，replay一致，0433-r054完整桌面截图已目视。证据：matrix/R1-K3/r53-long-wait-result.json（matrix为build/r1-battle-matrix-e242-AcuVPu）。本例验证等待上限可避免过早取消，不证明模型服务性能恢复；同房后续继续。
