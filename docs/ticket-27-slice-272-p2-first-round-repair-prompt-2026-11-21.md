# Ticket 27 / Slice 272 P2 首轮修复请求按需交付

首轮修复角色只需使用同一 Setup 原件的准备合同，并在准备后续接原查询。两组原预备请求都自动附带了完整 Setup 动作目录。完整目录分别有 115／110 行，当前动作选项和禁用选项都为零。单这份动作投影约占 82 KB。

本次复用已有 Setup 动作目录的按需读取，只扩展到首次送达的首轮初始化修复。角色、准备类型、原生场景和当前根身份必须相符。每行动作仍有精确读取地址，原件仍可整份读取。任一动作有候选或禁用选项时保持完整交付。

| 正式预备请求 | 变更前 UTF-8 字节 | 变更后 UTF-8 字节 | 减少 | 可按需读取行数 |
|---|---:|---:|---:|---:|
| r19 | 195,402 | 125,774 | 35.63% | 115 |
| r8 | 195,051 | 125,684 | 35.56% | 110 |

两份请求经原暂停点冷读、正式角色装配和产品编码器生成。逐字段核对正式输出架构、原角色委托、实验操作合同、原生状态读取和动作目录之外的证据一致。通过产品读回目录行，且目录原件与修改前完整投影精确相等。7 个边界检查保留了有效候选、有禁用候选、另角色、另阶段、另根场景、另候选上下文和后续轮次的全量输出。

上表只量化编码后的请求正文。结构化输出合同大小和实际服务商计费不包含在此变化内。实际模型采用或策略等价仍未验证，零外发、零联合搜索重算、零新 Plan。P0–P6 仍为 3/7。

- r19 同材对照 [修改前](../build/slice272-p5-temporal-repair-scope-ugWKcJ/r19-repair-prepared.request.json) · [修改后](../build/slice272-p2-temporal-repair-prompt-xt6Eew/r19-repair-prepared.request.json)
- r8 同材对照 [修改前](../build/slice272-p5-temporal-repair-scope-ugWKcJ/r8-repair-prepared.request.json) · [修改后](../build/slice272-p2-temporal-repair-prompt-xt6Eew/r8-repair-prepared.request.json)
- [实测字节与原件读取](../build/slice272-p2-temporal-repair-prompt-xt6Eew/repair-role-delivery.json) · [适用范围检查](../build/slice272-p2-temporal-repair-prompt-xt6Eew/projection-boundaries.json)
- [原首轮修复及执行守卫](ticket-27-slice-272-p5-temporal-repair-scope-2026-11-21.md)
