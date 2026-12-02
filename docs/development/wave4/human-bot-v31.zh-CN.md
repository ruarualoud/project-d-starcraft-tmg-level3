# Wave4 v31 离线人机测试

## 拉取代码并从 Lenovo 加载素材

新检出使用以下命令。已有检出可切到 `codex/wave3-player-test` 后执行 `git pull --ff-only origin codex/wave3-player-test`。

```bash
git clone --branch codex/wave3-player-test --single-branch \
  git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git
cd project-d-starcraft-tmg-level3
```

挂载 Lenovo，确认素材目录包含以下文件。新增头像、录音、音效和本地 BGM 随外接盘交付。在另一台机器上使用时，将启动参数改为那台机器上的实际挂载路径。

```text
/Volumes/Lenovo/ProjectD-Codex/wave4-v31-human-test/
  unit-media/
    manifest.json
    files/
      <sha256>.webp
      <sha256>.ogg
      <sha256>.m4a
    coverage.public.json
  soundtrack/
    terran-one.mp3
    protoss-one.mp3
    zerg-one.mp3
```

准备 Node.js 24 和 pnpm 9.12。首次运行时，在仓库根目录装好依赖，再用下面的命令启动。依赖就绪后，导出 Web 和运行测试房均可离线完成。更新素材界面代码后的第一次启动使用 `--rebuild-web`，保证外接盘缓存的 Web 使用新代码。

```bash
pnpm -C apps/starcraft-tmg-expo install --frozen-lockfile
node scripts/serve-wave4-v31-human-bot.mjs \
  --artifact-root "/Volumes/Lenovo/ProjectD-Codex/wave4-v31-human-test" \
  --rebuild-web
```

打开终端 `ready` 行中的 `entry` 链接，进入 P2 人类席。P1 本地程序会先处理阿拉纳克的技能和自动命中流程。界面显示轮到 P2 后，可预览并确认反应或跳过。确认后 P1 接着处理后续步骤，再将行动交回 P2。

在棋盘点选阿拉纳克，棋盘下方的通讯栏会显示动图与来源。点击「开启语音」后点棋可听选中语音。带独立音效的单位会显示「试听」按钮。播放背景音乐时，从「游戏原声」选曲，再点「播放 BGM」。这个启动器的固定测试军表使用阿拉纳克和狂热者。全部 11 个更新单位的隔离 Chrome 点选回执在外接盘的 `unit-media-pick-proof-CsoxGd/chrome-media-picks.public.json`。

这个测试房使用 Standard 2000 分的阿拉纳克、狂热者突击阶段预摆场景，双方共用 Wave4 v31 冻结规则，几何继续标记为工程估算。它覆盖定点战斗和双席交接。服务监听 `127.0.0.1`，随机分配端口，房间保存在进程内存中，退出即结束。P1 是读取权威合法动作的确定性测试策略，全程无模型调用，也无需 API Key。

日常启动可省略 `--rebuild-web`，继续使用上次的 Web 导出。有本地 Web 导出时可以指定 `--web-root <目录>`，也可以用 `--port <端口>` 固定端口。

## 测试产物写入外接盘

用 `--artifact-root <目录>` 或 `STARCRAFT_TMG_TEST_ARTIFACT_ROOT` 指定产物目录。也可以在当前工作树的 `build/wave4-web/human-bot-v31/artifact-root.txt` 写入一行绝对路径，随后每次直接运行同一条启动命令。本机配置为 `/Volumes/Lenovo/ProjectD-Codex/wave4-v31-human-test`。指定 `/Volumes/` 下的路径时，启动会核对外接卷确实已挂载。

Web 导出写入该目录的 `web/`，每个测试房的公开启动摘要和机器动作回执写入 `runs/<房号>/`。截图验收和签名导出也放在外接盘对应的验收目录。每次结束测试时检查新产物路径。需要搬运的本地旧产物先打包到外接盘，核对源文件和归档 SHA-256，再迁走本地副本，并保留迁移清单。活跃房间、依赖安装和当前编译需要的源夹具继续留在原路径。

## 游戏头像、语音和原声

离线房从产物目录的 `unit-media/manifest.json` 读取 Wave4 素材，逐文件复核 SHA-256，并按房间冻结的数据版本交给战桌。`unit-media/coverage.public.json` 记录每个新增单位的来源类型、动画帧数和有录音的事件。选择棋子时，单位栏标明原版游戏动画、由游戏静帧呈现的战桌动效或游戏原型。共用游戏原型的棋子保留自己的单位标记。选择、确认、受伤和阵亡分别使用已核对的录音，未找到对应录音的事件保持安静。

启动时读取整份清单。更新素材包后重启测试房即可重读。素材清单缺失时，服务可以启动，战桌使用仓库已有的图像和单位标记。本地音轨缺失时，「游戏原声」会标明发行方的联网试听。若指定的外接卷未挂载，启动器会提示 `WAVE4_ARTIFACT_VOLUME_NOT_MOUNTED`。清单存在但校验失败时，先核对 `unit-media/files/` 是否完整，再按报错检查对应文件。

阿拉纳克、斯托科夫、感染坦克和感染导弹塔使用游戏原图制作通讯循环，感染歌利亚使用 Purification 官方单位照片。阿拉纳克的选中、移动确认和遇袭提示来自《星际争霸 II》，斯托科夫的已接入录音来自《风暴英雄》。三种 Scarab 的棋子和通讯头像各用独立的颜色与符号，普通型为金色菱形，Phasing 为蓝色双箭头，Solarite 为橙色爆芒。

点选单位后，通讯栏可以试听选中音或该单位可用的独立音效。塔达林水晶塔的点选音来自《星际争霸 II》标准神族水晶塔，感染导弹塔使用普通人族导弹塔的音效，感染坦克使用同游戏战役感染型的点选录音。界面单列这些点选音的来源。三种 Scarab 使用经典版的命中爆炸采样。[Wave4 逐单位素材核对](battlefield-media-inventory.zh-CN.md)

战桌的「游戏原声」面板从 `soundtrack/` 读取 `terran-one.mp3`、`protoss-one.mp3`、`zerg-one.mp3`。当前外接盘上三首为游戏录音版，文件哈希与原录音归档逐一一致，播放时长分别约为 8:53、8:53、8:38。文件来源和哈希记录于外接盘的 `soundtrack/sources.public.json`。可以分别启用单位语音和播放 BGM。[游戏录音归档](https://www.protoman.com/Music/Music/StarCraft/) [发行版曲目](https://macphersonrecords.com/starcraft)

## 机机房只读观战加载素材

先按上节导出新版 Web。下面的命令从机机房输出的目录读取 `room.sqlite` 和房间绑定，素材仍从 Lenovo 的 `unit-media/` 和 `soundtrack/` 加载。第二个参数是已导出的 Web 目录，`0` 会给这次观战分配独立端口。

```bash
node scripts/serve-dual-authored-room-observer-v1.mjs \
  "/实际路径/rooms/authored-房号" \
  "/Volumes/Lenovo/ProjectD-Codex/wave4-v31-human-test/web" 0 \
  --artifact-root "/Volumes/Lenovo/ProjectD-Codex/wave4-v31-human-test"
```

打开终端输出的 `observerUrl`。观战者在棋盘点选，两座塔的来源和试听在棋盘下方。观战服务按原房发布 ID 和数据哈希匹配媒体。作者流程派生的发布 ID 仍须匹配原始 v31 数据哈希，客户端只能查询当前观战房的已绑定发布。SQLite 以只读方式打开，所有请求使用公开观战视角。

冻结装载器读取已提交的 v31 组件包、源数据和快照。维护者如需重新生成组件包，可在备齐历史编译产物的工程工作树运行 `node scripts/pack-wave4-v31-human-bot-release.mjs`，并核对生成的发布清单哈希。

此前 Wave4 完整回合的只读归档从第 1 轮开局走到第 2 轮移动，验证了 29 条签名动作和双席回放一致。[历史测试桌面截图](evidence/wave4-v31-round-desktop.png)
