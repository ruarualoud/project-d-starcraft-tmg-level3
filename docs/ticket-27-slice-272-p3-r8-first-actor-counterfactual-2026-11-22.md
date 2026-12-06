# Ticket 27 / Slice 272 / P3–P4 — 虫族先行动时的中央路线对照

使用同一份 R1-DS 隔离 r8 军表，2000 矿、200 气。地图为 Standard D6-1，任务 Hold Position，部署 Gauntlet。两臂共用进入第二回合阶段选择前的 21 条原生动作和相同状态，固定同一组代表骰 `[1, 1, 1, 2]`。虫族赢得先手选择权，两臂区别是移动与突击阶段由谁先行动。比较期间虫族只作合法选择与跳过，首支 Marine 的 Move 和 Run 各模型坐标及路径一致，均不用 Tech Lab。

| 由谁先行动 | 首支 Marine 的中央到达 | 控制证据 |
| --- | --- | --- |
| 人族，移动与突击均先动 | 第 2 回合突击到达 | 同一局面中满足控制条件 |
| 虫族，移动与突击均先动，随后跳过 | 第 2 回合突击到达 | 原生第 5 据点查询包含所有竞争单位，控制合计人族 1、虫族 0。若位置、状态与 Supply 保持到 Cleanup，人族获得控制 |

本次只冷恢复保存的布置和 29 条 Native 回执，再执行一次只读控点查询。最后一个回执和查询状态的哈希一致。此前验收脚本漏等异步查询，空 JSON 无法证明控制。直接在长期 REPL 打开快照曾报注册表串验失败，同一原件在新进程通过原生校验。新进程第一次把项目根当旧资料根，在加载源锁时拒绝，没有恢复或执行动作。确认实际资料根和 20 个缓存路径后，定点完成冷读。原冻结文件、原房、军表及隔离 r8 Plan 都未修改。新增付费调用、动作重放与建房为零。

后续作者可把 r8 的“另一先手分支未覆盖”细化为“对手不干预时，两种阶段先行顺序均有到达见证”。遇到实际进场、阻断、交火或改变控点 Supply 时，仍应重查合法行动与控制。该查询属于后态控制预测，未推进计分回执。未验证多队双点、对手干预、收益差或策略提升。

- [同源对照与控制条件](../build/slice272-p3-r8-actual-first-actor-control-cold-20261122/verified-fixture/matched-control.public.json)
- [原生控点回执](../build/slice272-p3-r8-actual-first-actor-control-cold-20261122/verified-fixture/mission-marker-control.native.json) · [冷恢复](../build/slice272-p3-r8-actual-first-actor-control-cold-20261122/verified-fixture/verification.json)
- [人族先行动分支](../build/slice272-p3-r8-alternate-initiative-native-vKI2qW/native-arrival.public.json) · [共同父状态和虫族先行动的原动作](../build/slice272-p3-r8-first-actor-final-resume-yLUNU2/verification.json)
- [保留的资料根失败](../build/slice272-p3-r8-actual-first-actor-control-cold-20261122/verification.json)

P0–P6 完成度保持 3/7。此证据补 P3 条件到达与控点边界，尚未交由正式作者采用。正式独立模型生成、有策略收益的对照、最终交付和分组开局仍待。
