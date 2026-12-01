# Wave4 v31 离线人机测试

准备 Node.js 24 和 pnpm 9.12。在仓库根目录运行以下命令。首次安装依赖需要访问 npm 源。依赖就绪后，导出 Web 和运行测试房都可以离线完成。

```bash
pnpm -C apps/starcraft-tmg-expo install --frozen-lockfile
node scripts/serve-wave4-v31-human-bot.mjs
```

打开终端 `ready` 行中的 `entry` 链接，进入 P2 人类席。P1 本地程序会先处理阿拉纳克的技能和自动命中流程。界面显示轮到 P2 后，可预览并确认反应或跳过。确认后 P1 接着处理后续步骤，再将行动交回 P2。

这个测试房使用 Standard 2000 分的阿拉纳克、狂热者突击阶段预摆场景，双方共用 Wave4 v31 冻结规则，几何继续标记为工程估算。它覆盖定点战斗和双席交接。服务监听 `127.0.0.1`，随机分配端口，房间保存在进程内存中，退出即结束。P1 是读取权威合法动作的确定性测试策略，全程无模型调用，也无需 API Key。

重用第一次生成的 Web 资源时，再次运行同一条启动命令即可。更新代码后加 `--rebuild-web` 重新导出。有本地 Web 导出时可以指定 `--web-root <目录>`，也可以用 `--port <端口>` 固定端口。

冻结装载器读取已提交的 v31 组件包、源数据和快照。维护者如需重新生成组件包，可在备齐历史编译产物的工程工作树运行 `node scripts/pack-wave4-v31-human-bot-release.mjs`，并核对生成的发布清单哈希。

此前 Wave4 完整回合的只读归档从第 1 轮开局走到第 2 轮移动，验证了 29 条签名动作和双席回放一致。[历史测试桌面截图](evidence/wave4-v31-round-desktop.png)
