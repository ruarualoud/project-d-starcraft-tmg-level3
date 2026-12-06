# v31 人人房隔离恢复

从 Alarak 2000 分验收房的已封存 r0 恢复一个独立副本。原房、双席凭证、规则绑定和建军数据继续保留在原验收位置。凭证和逐路径清单只进入私有回执。

`scripts/pin-wave4-shared-table.py <Expo 导出目录> <assets/client 目录>` 生成按 SHA-256 寻址的只读目录。内容键覆盖所有路由文档、JavaScript 和素材。单页导出补齐战桌和搜索宿主实际请求的静态路由。搜索使用原有玩家战桌的 Web 根目录参数，历史观战使用原有只读服务的 Web 根目录参数，两者都指向同一内容键的 `web` 子目录。

1. 用 `scripts/restore-wave4-alarak-room.py <固定构建的 web 绝对路径>` 新建恢复目录。脚本核对数据库完整性、房号和 r0、两份军表以及房间目录的逐文件哈希。遇到事务文件时，应另取一致检查点。
2. 用 `node scripts/serve-wave4-pvp-engineering-v1.mjs <恢复目录> <固定构建的 web 绝对路径> --wave4-human-abilities --ephemeral-port` 启动副本。
3. 用 `node scripts/verify-wave4-pvp-engineering-web-v1.mjs <恢复目录> --scale=Standard --restored-alarak` 验两个独立浏览器上下文中的房间恢复、双方原生部署、战场模型和签名重放。可用 `CHROME_BIN` 指定本机 Chrome。结果写入恢复目录的 `restored-alarak.public.json`。
4. 用 `node scripts/verify-wave4-shared-table.mjs <固定构建目录> <搜索战桌 origin> <历史观战 origin> <历史房号> <回执文件>` 从两个产品入口读取战桌页面、脚本和单位素材，核对清单哈希，并从历史观战页核对可见棋子与签名修订。搜索宿主应使用隔离的可写预算根，观战宿主使用历史房的一致副本。

本次容量复核排除了已清的 78 个目录。另外 41 个目录均保留。逐目录的内容 SHA-256、可恢复副本、直接引用检查和候选状态已交总协调的 Wave4 私有收件目录。

本次代表房的原生签名链从 r0 到 r5。两席均看到 1261 × 842 的地图、一个 Alarak 模型和六个陆战队模型，各自的重放哈希与 r5 相同。[房间与双席结果](evidence/restored-alarak-dual-seat.public.json)

搜索隔离战桌及历史观战静态处理器已从与代表房相同的固定导出读取房间 HTML、JavaScript 与素材，并逐一核对 SHA-256。可使用 `--assets-only` 单独复核该资源入口。[两个实际入口的哈希回执](evidence/shared-table-entry.public.json)

同一份固定导出随后接入历史 r27 房的隔离只读副本。实际观战浏览器载入战桌并显示 35 个模型，公开修订和状态哈希与 r27 恢复回执一致。
