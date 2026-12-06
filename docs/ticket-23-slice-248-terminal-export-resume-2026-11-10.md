# S248：终局导出复用已完成格式

## 原因与范围

known 已在 r454 第五回合终局，10:12。2026-11-10T00:15:01Z 退出属于导出磁盘写满，非对局决策失败。454/454 编译检查点、完整 NDJSON/MuZero 与未完成 RLDS 均保留。

`training-export-v1.mjs/exportToDirectory` 原先每次恢复都重写三种格式；即使已有完整格式，也会同时建立 `.partial`，增加峰值磁盘。仅修改这个共享导出入口，不改游戏状态、规则、费用、模型请求或已编译训练步骤。

生产消费：S248 Host `writeTerminalEvolutionArtifacts` → 原 `compileToDirectory` → `exportToDirectory`。重启入口仍用原房 r454；只有终局导出，无新增动作。其它导出消费者共用相同函数。出现不同源内容、损坏文件时核验报错，不静默覆盖。

## 修改

最终文件存在时，以当前真实期望内容逐行核验后复用；不存在时才原子写入再核验。`.partial` 不作为完成证据。进度事件增加 `reused` 以便判断正在复用还是生成。已有文件不靠名字直接信任，也不新增全历史签名门。

## 唯一相关验证

`scripts/verify-terminal-export-resume-v1.mjs` 使用该真实终局的首个 Native step，注入“MuZero 完成后进程退出”。仅针对格式序列化与恢复，未重打对局或替代 Rules。

- `build/systematic-repair-20261110/export-resume/red.json`：旧代码确实重写 NDJSON，修改时间变化，失败已保存。
- 同目录 `remaining.json`：一次修后验证通过。两份完整文件原样复用，缺少的 RLDS 生成且与原件精确相等；不同 episode 被拒绝。0 模型、0 原房写入。
- 已过的格式和 Rules 验证不重跑。未运行全量测试。

2026-11-10T00:21Z 已确认旧 driver/Host 均退出，使用既有 `four-room-rewind/run-one.mjs` 启动原 known 终局导出。完整 454 步最终导出尚在运行，不能把这一项小范围验证称为真实大导出完成。

无清理删除、安装、子代理、K3或提交。磁盘待清理请求仍未答复，不因此自动删除。

恢复补记：第一次启动在外调前被旧 dist-product 的过期检查拒绝（SLICE248_CURRENT_WEB_EXPORT_STALE）；未重建已通过的前端，改用此前已构建的 dist-user-key。00:23:29Z driver23521 已启动，完整结果以原房终局导出进度为准。


### 已授权清理执行（2026-11-10T00:35:36.026Z）

按用户 `call_7e6c3866a1b34eea99511a0d45fa7b58` 许可，只删除既定10份工程临时数据库/席位副本：2678文件、3.328 GiB。原来源均存在且删除前确认未打开，未删报告/截图/当前房间或真实模型原件与费用。逐项清单 `build/systematic-repair-20261110/export-space/cleanup-executed.json`。恢复中的known driver23521/host23597仍存活，`terminal-export-progress.json` 已到454/454 compiled；没有重复启动或重打。完整格式导出尚未完成，不称完成。
