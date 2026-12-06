# T23/S248 E257：Kimi 原生输出容量绑定

## 真实问题与来源

R1-K3 r25 的原 Action 两次本机300秒超时，第二次原生记录只有一条 llm.request，无服务重试、无公开输出；旧请求、partial及未知费用均保留。诊断发现产品 selectedProfile.maxOutputUnits=32768，但 native request.maxTokens=1048576。该不一致已在本机真实 Kimi CLI＋本地 HTTP 模型端重现，red-capture.json；不是远程服务性能结论。

## 改动与边界

createKimiCodeLiveOpponentProviderStackV1 的同一 maxOutputUnits 同时给 profile 和 harness.maxCompletionTokens；createKimiCodeShadowDeliberationV1 仅对本子进程设置官方 KIMI_MODEL_MAX_COMPLETION_TOKENS。配置校验为正安全整数，未指定的离线 Teach 调用不改变原行为。全局 Kimi 配置、模型、thinking、prompt、工具、300秒期限均未改。新发送/纠错/恢复由同工厂加载；保存完整回复本地消费不发送，沿用原证明。

官方参数：[Kimi Code 环境变量](https://moonshotai.github.io/kimi-code/en/configuration/env-vars.html)。max_context_size 是上下文容量；KIMI_MODEL_MAX_OUTPUT_SIZE 属于 Anthropic，不用于此适配器。

## 一次对应验证

build/slice248-kimi-capacity-e257-UVhU5N/product-native-capacity.mjs 使用实际产品工厂的 preflight/openMatch、冻结真实 Skill 快照、原生 Kimi ACP，以及仅监听127.0.0.1的确定性假模型端。green-result.json：profile=32768、adapter=32768、实际 max_completion_tokens=32768，完整公开JSON返回，exit0。真实远程模型调用0，Native战斗0；临时原生会话是工程夹具，不作为战史或策略结果。原 red失败不重跑，无其它已过门重跑。

仍未证明：真实约307KB Action请求的完成时延是否改善。计划在当前三场之一完成后，用修复版原r25恢复一次；wait-kimi-e257.mjs PID13167，e257-once.json防重复，任何DS额度停止标记优先。不重建房，不重发已完成Planner，不清旧账。不允许再次失败后无限恢复。

## 当前交付

两处源文件、参数路径证明、一次空位恢复排队；不是五场对局完成。R1-DS 第2回合 movement 99动作；R1-known-enemy 第2回合 movement 87动作；R1-Daybreak 第1回合 movement 10动作。五场终局0/5。E252换对手余项许可未答，保持暂停。T27/S2725/6，P0–P6 3/7，T23/S24833/36；剩余272/248/249/250。

已知费用约¥101.43时发送过首个¥100通知，cost-notifications.json。DS实际余额耗尽才暂停后续模型发送；未知费用和K3订阅另计。
