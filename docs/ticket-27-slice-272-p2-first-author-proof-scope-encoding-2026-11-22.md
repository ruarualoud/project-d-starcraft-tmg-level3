# Ticket 27 / Slice 272 / P2 空表首轮工具证明范围去重

## 原因与改动

四组实际首轮请求中的能力目录、工具目录和调查准入反复放入完全相同的工具证明范围。原编码只在片段超过 2048 字符时合并重复值，因此较小的完整范围被反复展开。以联合时序为例，工具证明范围既出现在当前能力目录，也出现在到达和控点的调查准入条目。不同条目的证明要求、可查范围和数字上限仍分别保留。

新编码只对空表 r0 的首份策略作者请求启用。重复的较短 `proofScope` 使用现有同请求 JSON 指针格式，首次出现保留全文。作用域和完整原始输入仍留在 Host 请求；角色权限、分派、读取权、规则证据、模型输出 Schema、审核标准保持原版本。现场回退只需为后续新请求恢复 v1 选择，同时保留 v2 解码供已保存事件读取。

| 组别 | 原正文 B | 当前正文 B | 减少 | 工具证明范围引用 | 请求 |
| --- | ---: | ---: | ---: | ---: | --- |
| R1-DS | 264,389 | 256,287 | −3.06% | 19 | [完整首轮 Prompt](../build/slice272-p6-current-egress-vu80Pp/R1-DS/current-first-author.request.json) |
| R1-known-enemy | 310,986 | 302,884 | −2.61% | 19 | [完整首轮 Prompt](../build/slice272-p6-current-egress-vu80Pp/R1-known-enemy/current-first-author.request.json) |
| R1-other-opponent | 263,808 | 255,706 | −3.07% | 19 | [完整首轮 Prompt](../build/slice272-p6-current-egress-vu80Pp/R1-other-opponent/current-first-author.request.json) |
| R1-other-map | 264,421 | 256,319 | −3.06% | 19 | [完整首轮 Prompt](../build/slice272-p6-current-egress-vu80Pp/R1-other-map/current-first-author.request.json) |

## 用正式产品核对

四份请求从已有的四组独立 r0 源状态用正常工厂生成，在外发前停下。实际编码还原后与未压缩源对象逐字段一致；上下文哈希、系统指令和响应 Schema 完全一致。已有上下文和计分回执未重跑。开局探针仍拒绝缺少正式验收的草稿。模型、工具重放、建房、正式军表／Plan 均为零。

记录的四个 before-provider 原件通过正式工作流存储冷读，各自重建正文逐字节一致。以同份原请求用旧账本显式选择 v1，四组都重建已留存旧正文；旧请求拒绝使用仅新版发出的引用，新版拒绝被改动的内容校验值。额外核对两份固定表（初始及两次读回）和三份计分回交历史请求（事实汇总、Teach、作者），旧编码逐字节一致。本次兼容门对已保存请求使用只读重建。

改动文件为 [发送编码](../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs) 与 [首次作者请求入口](../packages/roster-strategist/roster-role-communication-v1.mjs)。P2 本项证明正文去重及历史兼容，实际 Token、模型是否充分利用合并引用、策略质量及全程稳定性待真实生成。整体验收维持 3/7，付费和开局暂停。

- [四组产品验证和引用原件](../build/slice272-p6-current-egress-vu80Pp/verification.json)
- [冷读及旧版兼容](../build/slice272-p6-current-egress-vu80Pp/cold-and-legacy-verification.json)
