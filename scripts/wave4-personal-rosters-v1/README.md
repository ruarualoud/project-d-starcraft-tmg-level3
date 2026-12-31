# Wave4 个人军表与人机准备

个人军表和人机赛前准备已发布到[测试服](https://192.144.128.100/)。[公网验收记录](site-report.md)区分测试服实战和本机验证。需要工程树已有的 Node 24、前端依赖、冻结产品包和 Luna 成品表。没有新增依赖。

## 2026-12-31 版本与复核

中文状态和空反应窗口的处理见[原房与本机验证](conditions-report.md)。人机自动接手、建房内存和等待时间见[人机实测](auto-report.md)。先前版本 `20d4714b4459207b` 的[双端验证及原房复核](site-report.md)保留供对照。

### 后续个人版网页构建

在 `personal-web-*/build/expo-public-*` 内，未改动的原始 Expo 导出继续只读使用。只改战桌转换时直接把已核对的 `expo` 目录作为输入，为新版本单建输出目录。需要新导出时保留独立的导出路径。构建和验收都保留每版独立的 `served` 路径。沿用已有构建树时先在该树的 `scripts/` 下单建组装脚本目录，同步下文三个文件及 `web-conditions.cjs`、`reaction-pass.cjs`。中文词表从同一构建树的 `apps/starcraft-tmg-expo/personal` 读取。

[stage-web.mjs](stage-web.mjs) 在新构建树内接入 [static-clone.cjs](static-clone.cjs)。对既有构建树，用 `node static-clone.cjs "$web"` 生成同目录的 `assemble-static.cjs`，再用它组装。这里的 `web` 是该树的 `scripts/build-public-expo`。组装前同步 `web-table.cjs`、`web-screen.cjs`、`web-autoplay.cjs`。地图缩略图和卡图安装脚本也共用摘要检查。先用旧版本清单按 SHA-256 找到相同字节，缺失时使用原始资源。核对源文件后，同卷 APFS 使用 `cp -c` 写时复制，复查目标内容与独立 inode。禁止硬链接，禁止共享数据库、凭据、用户文件或其他可写运行状态。原有副本的清理由磁盘维护会话统一负责。

- 战桌的「单位」页从同版本冻结数据读取公开技能和武器数值。用棋子的 `equipment` 和 `selectedUpgradeNames` 区分实装、替换和其他武器资料。预备队每行显示规模、人口和升级，点「升级效果与技能」查看正文。己方备注仅存在当前浏览器，按房间、席位和单位实例隔离，清空并保存即可移除。参考说明不授予行动权限。
- 开始回合时，仅当前席位页面可见且唯一动作是无选择的确定性任务结算时，自动走签收通道。先手、分支、随机任务和本阶段 Pass 保持手动。当前席位的完整裁判菜单仅允许放弃本次反应时，前台页面自动提交放弃，有可用反应时仍由玩家决定。电脑席位遇到同样的空窗口可直接提交，无需调用模型。
- 塔达林在移动阶段先部署或激活单位，结束激活前依裁判菜单使用「前置水晶塔」，在地面层选距所有敌方模型超过 10″ 的空位。
- 人人房的副官优先使用本席自己的设置。已授权账号在选用 DeepSeek 且没有个人 Key 时，按次确认使用项目凭据。服务端从门禁确认的账号读取授权，仅供本次请求。其他账号和其他供应商不会继承授权。
- 网页版本 `f0374a5223d5c03c` 接回 45 个单位的原图和大卡，在小队、大队和切换编制时显示人口。双表赛可以选一份后点「复制为第二表」，两表共用选牌。详见[本次实测](site-report.md)。以下清单对应本版之前的基线。

- [测试服验收记录](site-report.md)对应服务端 `da8793ce7ea1a4c8` 和网页 `9f51eaeefee35487`。仓内保留[网页文件摘要](release-1231/web.json)和[卡图定位及摘要](release-1231/cards.json)。前者覆盖导出目录的 211 个静态文件，本次增量发布更新了其中 96 个文件。
- 账号与人机源码在 [server](server) 和 [ui](ui)。[军表预设](../wave4-luna-rosters-v1/presets.json)与[场景推荐](../wave4-luna-rosters-v1/coverage.json)可以直接交给组装脚本，无需重新调用模型。原始模型回执、临时验收目录、房间数据、账号库与密钥均留在版本库外。文中指向 `build/`、`checks/` 的链接供原构建机复查。
- 整包复建依赖既有构建环境。网页需本机 `codex/wave4-expo-parity-1230` 的 `d6326f8b77cbdb6e8684b7a50370bb57fa4501e2` 与 `e2df5a7c484540ea4b7bfb27210fb2b08b6361cf`、已有依赖和素材。服务端需冻结的 flow17、flow19、Wave3 编译数据及提供方运行时。验收工具依赖的 `scripts/lib/development-context.mjs` 和 `scripts/lib/product-boundary-check.mjs` 与 `225418eaea1cc853f2d53de6b4be5508f82d4d5b` 中的版本一致。仅检出本次提交可在 Node 24 上执行 `node --test test.mjs`。

## 战桌操作

- 点棋子切换观察者，点「显示威胁」看该单位投影。切换棋子会清除上一把武器的筛选。点侧栏「威胁」可切换武器、原地射击、移动后射击、冲锋或整方叠加。
- 「视线 LOS」核对一对模型。已有选中模型时，以它为起点。连续点目标即可比较，清除后重选起点。红色为遮挡，琥珀色为经过地形仍通视。说明采用裁判返回的有效体型、判定地形和原因。
- 「视野」显示观察者对场上敌方模型的逐一判定。✓ 表示可见，× 表示被挡，? 表示待核。悬停可预览，在侧栏点名字锁定。可切换本模型、小队任一和全员共同。地面底色可关闭或选择假设目标体型。它按地形轮廓采样，高台、底盘边缘、开口和直接掩护等由模型判线处理，不能据此推定武器能否射击。
- 「地形」用于点查地形类型、体型和高台。图层与缩放、模型与语音、战况、房间设置都在地图上方。地图与决策区同屏，长清单在面板内滚动。
- 部署时先看领队底盘，再锁定领队逐个放置成员或选择紧凑队形。水晶塔使用房间的圆形底盘数据。预览只辅助摆位，提交前后均以裁判校验为准。

## 玩家流程

1. 用邀请码进入测试服。大厅和军表页均可设用户名并领取一次性展示的身份 Key。复制或下载后确认。回访可在邀请页直接用用户名和身份 Key 登录，已登录时可以改名、更换 Key、退出。更换后其他登录失效。当前没有找回已丢失 Key 的服务。
2. 游客继续使用本机原稿。登录后看到账号自己的军表，可单选或批量导入旧稿，保留本地原件。支持按数据版本、分值和势力指定默认表，历史恢复、删除、7 天只读链接、撤销和另存。分享仍在邀请门内。多个设备同时编辑时展示双方差异，允许另存或确认覆盖。修改不会改动已经开局的房间。
3. 选择 500 或 2000，人机和 AI 写表均先选地图、任务、部署，再选军表及来源。500 分和 2000 分各可选 7 项任务。点击任务看计分摘要、原文、回合数与补给，点击部署在地图上查看红蓝入场边、6″ 影响区和任务点。指定电脑军表、选择预设时直接写 Plan。Agent 现场写表时先选电脑势力，显示写表进度，官方验表后写 Plan。赛前只送对方势力、公开地图与任务以及电脑自己的军表。服务器先校验玩家军表，模型写电脑军表和 Plan 时均看不到玩家编制。准备完按原公开表流程开局。该产品约束比默认亮表时间更保守，不改变原双表赛的锁选。
4. 选择推荐预设，前三项分别对应三个电脑种族。Luna 根据地图、部署、玩家种族和电脑种族从已通过官方校验的军表中选择，支持同族对战。500 分 3 图 × 6 部署，2000 分 6 图 × 7 部署，原始预设为 Hold Position 编制，可跨任务复用。本局 Plan 和房间计分使用实际所选任务。需要按任务重组时选择 Agent 现场写表。共 [540 条选表结果](../wave4-luna-rosters-v1/coverage-report.json)，用了 28 份不同军表。原有 24 份通用表、6 份专项表和入门编队继续保留。选预设不会计入玩家个人写表费用。个别地图上的推荐墙体挡住任务点时，界面会列出需改成 Size 1 的墙体，必须先同意或者改选配置。
5. 军表编辑页可用 AI 从零生成或基于原表调整，支持打法、必选和排除项。单位和战术卡用目录 ID，升级用原名。预览明细后决定另存或覆盖指定原版本。已登录的 2000 分账号可生成同势力互补双表，逐份校验，两份一起另存。双表赛的任务和部署仍在现有双表面板里逐表选择。
6. 人机准备和个人 AI 写表均可选择 DeepSeek Flash 或 Luna。分别填写自己的 DeepSeek 或 OpenAI API Key，确认计费与 Token 上限。使用 Luna 要有相应模型访问权限。切换会清空 Key、保存偏好和计费勾选。开始后任务按模型锁定，恢复时核对原选择。写表每份自动给最多三次候选，手动重试会再提示计费。Plan 和对战按当前合法空间执行。API Key 默认只在本次准备和房内存中使用，用户可选本房加密保存。选项不适用于个人改表。房内显示所选模型，点用量看写表、Plan、对战和副官的输入输出。模型回执不明的请求显示待确认，预留额度不会当作已确认消耗。用量以供应商账单为准。

### 指挥卡及卡图

- 进入军表的「指挥卡」查看默认展开的中文效果、触发阶段、费用、资源与槽位。点图放大，查看本场英文原文。「选入」「再加一张」「移除」独立处理数量。更换或移除阵营会清空该表单位和战术卡，有内容时先确认。双表对方的指挥卡在双方提交后只读展示，差异开关按每种卡携带的数量比较。
- 文字取自测试服冻结的 Wave4 目录，中文为项目译文。图来自仓内九份[官方可打印卡表](https://starcraft-tmg.com/downloads)，清单见 [card-sheets.json](card-sheets.json)。49 张指挥卡使用印刷正面，14 张任务和 13 张部署使用对应分值的印刷图。旧版图文与现行卡文有出入时，以当前房间规则为准。另 10 张没有匹配的仓内原图，显示带自制图标的中文信息卡。
- 在本目录执行 `node make-card-art.mjs "$web"` 可从现有 PDF 生成独立 WebP 图和逐卡来源证明。完成 Expo 导出和地图构建后执行 `node make-card-art.mjs "$web" "$output"` 注册到该次发布。用 `node check-deck.mjs "$server" "$output"` 验证来源哈希、卡名、效果数量、数值、76 张印刷图和 10 张信息卡。中文条目见 [command-zh.ts](ui/command-zh.ts)。

### 任务卡与部署卡

- 人机与 AI 写表使用当前发行数据中的 14 个任务版本。对应 Hold Position、Fire in the Sky、Artefact Hunt、Gather the Resources、Frontlines、Divide and Conquer 和 Supply Drop。人人 Standard 2000 双表新房开放全部 7 张标准任务与 7 张标准部署。原有准备房沿用建房时的牌池，单表固定预设不变。
- 双表赛先选地图或掷 D6，各自提交两份同族军表。每份表各带 2 张不同任务和 2 张不同部署。双方交齐再公开候选，秘密锁选后同时揭晓。每个牌池按席位区分重名卡，非控制方排除 2 张，控制方从余下 2 张选 1 张。3 种地形组合需双方明确确认指定墙从尺寸 2 改为 1。选牌详情沿用地图册的任务卡与部署叠图。
- [双表开局](server/tournament.mjs)只接受原有或当前完整牌池。被禁掉的补充部署仍需核验来源，使用补充数据的条件是进入双方已锁定的牌池。争夺神器的掉落规则沿用开局绑定的 Wave3 任务来源，并在建立和恢复房间时核对任务和来源哈希。
- 任务卡读取固定数据集的计分、额外条件、初始设置和补给。开局检查所选任务与运行时、计分档、回合数、补给、提前胜利条件一致。空投使用 FAQ v1.3 的优先权前激活流程。原生计分执行器及其他分支的规则不变。
- 地图标记以左下角为原点，坐标轴向右、向上。部署卡指定入场边与任务点，任务控制激活和计分。红蓝色带是影响区，单位部署距离取决于该单位及部署动作。预览只显示开场位置，不同步局内控制状态。可点击「只看地形」或点图翻转。分而治之另画四分区，空投开场未激活的点用虚线圈。

### 地图来源与操作范围

- 《StarCraft TMG》[英文主规则书](https://archon-studio.com/files/manuals/sc/StarCraft-TMG_EN.pdf#page=118)印刷页 116–121 对应标准战 D6，122–124 对应遭遇战 D3。中文地形名是 UI 别名。地图册使用同源图，保留骰号与页码。与经典 RTS 地图和部署卡名分开。已开局后只允许浏览。
- 未入房不显示房间、复盘和副官。真实席位可在「房间与规则」核验本局回放。测试服未提供 Skill 训练服务。
- 人机准备和个人写表可通过 preparation/benefits 取得当前账号的 DeepSeek 授权标志。单一已批准 UID 由运维在服务端核准并加密绑定，显示名、席位链接和邀请码都不授予资格。不得传 API Key、切换供应商或指定房间保存。每次准备确认计费，按原有额度和调用明细结算。房间中模型端点同时检查账号和席位。没有公开绑定接口。

## 代码与授权边界

- stage-web.mjs 由 build/expo-parity-1230-nZiSYY/committed 和同源 trial 取得 d6326f8b 基线与补齐素材，按固定 Git 版本叠加战桌加载改动。首次公网发布使用 e1d054f2 基线，本轮基线 e2df5a7c。此前本地验证包含 18ec3508。公网静态文件又由战桌优化会话兼容更新，重发前须核对当前版本。
- stage-server.mjs 在新的 build/personal-server-* 目录接入 flow19 的双进程房间池、账号、准备任务与人机模块。首次开局沿用容量预留，重试按已绑定房间路由回原进程。独立构建两版已知的网关文件，发布只选与当前线上哈希匹配的一版。
- server/access.mjs 与 vault.mjs 处理 /starcraft-tmg-level3/product/v1/vault/ 下的 claim、login、session、list、save、pair、delete、history、default、import、share、shared、revoke、rename、rotate 和 logout。网关使用同源检查及 HttpOnly Secure 会话，身份 Key 仅留摘要。独立邀请码按票据 ID 限领，公共测试码按入场会话限领。生产如需每码一人须只发独立票据。账号不替代席位授权。
- server/preparation.mjs、host.mjs、generator.mjs 和 meter.mjs 处理同一前缀 preparation/ 下的 recommend、start、next、status、recover、cancel、retry、launch、usage。均用 POST。网关覆写内部身份头，后端必须仅监听受保护的本机端口。身份、个人军表与用量均在各自所属记录内检查。游客任务按入场会话隔离。所有权和房间席位仍各自鉴权。
- 客户端保存准备任务 ID 供同标签页刷新续接。状态和版本由服务端决定，客户端重复提交旧版本不会触发新调用。进度和计费按阶段结算。断网先查状态和原回执。已发请求无法通过取消免单。任务参数、经过校验的军表、计划和准备回复保存在服务器，正式运营前应确定保留期限及清理策略。
- 来源为官方目录、地图配置器及军表编译器。Plan 覆盖目标、部署、优先级、每支部队的任务及适应条件，绑定地图、规则版本、电脑编制和对方势力。它是对战模块使用的轻量赛前计划，未接入完整 Teach 或逐轮训练。Plan 不授予席位、合法性或裁决权限，trainingTruth 为 false。

## 可复验入口

在本目录使用仓内已有依赖。以下工程测试均使用合成身份与固定模型回复，无需真实 API Key，也不会生成 Luna 表。请勿让测试脚本指向线上目录。

```sh
node --test test.mjs
node ui-test.mjs
server=$(node stage-server.mjs)
node rules-test.mjs "$server"
node --max-old-space-size=508 --max-semi-space-size=8 ability-test.mjs "$server" --timed-skills --reference-replay
node --max-old-space-size=508 --max-semi-space-size=8 ability-test.mjs "$server" --zeratul --shade
node --max-old-space-size=508 --max-semi-space-size=8 ability-test.mjs "$server" --reaction-status
node dual-matrix.mjs "$server"
node dual-check.mjs "$server" --all
node smoke.mjs "$server" --matrix --drop --grant
node model-check.mjs "$server"
node opponent-test.mjs "$server"
node cold-check.mjs "$server"
web=$(node stage-web.mjs)
(cd "$web" && node scripts/build-public-expo/index.cjs)
node screen-test.mjs "$web"
node battle-test.mjs "$server" "$(ls -dt "$web"/build/expo-public-* | head -1)"
node conditions-test.mjs "$server" "$(ls -dt "$web"/build/expo-public-* | head -1)"
```

本地导出补齐地图、选卡资源并链接 served 后，在本机 `node browser-trial.mjs "$server"` 中输入 `enter|claim|check-battle`。该命令只接受本地合成账号。它用两种屏宽完成双表开局、部署、放塔、查看对方雷诺、检查副官确认以及备注恢复。在浏览器截断发送请求，不会调用付费模型。

完整 Web 导出后需运行 `node make-previews.mjs "$server" "$output"`，其中 output 为本次导出目录。该步骤核对 9 张原图哈希并写入发布清单。如需验证静态资源，在新的本机服务器目录上将 --web=构建产物目录 传给 smoke.mjs。目录应指向包含 release.json 的 expo-public-*。本次 [构建清单](../../build/personal-web-tgpXsn/build/expo-public-UBUtlK/release.json) 与 [网关及冷检查](../../build/personal-server-8UA3LK/build/wave4-web/smoke-8lZzL6/checkpoint/boundary.json) 仅存本机。

规则性能复验见 [预演与回放记录](rules-report.md)。rules-test.mjs 逐模块核对规则包替换位置并测试动态数据隔离。--timed-skills 固定部署、前置水晶塔和结束激活，--reference-replay 在本机关闭房间后改用原始深拷贝和完整摘要计算，从已落盘的记录重放。需要定位开销时另跑 --timed-skills --profile，采样产生额外开销。发布包不含性能分析脚本。

dual-matrix.mjs 覆盖 6 × 7 × 7 个双表选牌流程，军表编译使用固定测试返回。dual-check.mjs 以两个席位走正式军表校验、禁选、建房和入场，--all 逐一选中每张标准任务和部署，重启验证补充部署与争夺神器。browser-trial.mjs 的 play-dual 仅允许本地合成身份，check-dual 只检查目录和大厅。

mission-check.mjs 接收隔离服务器目录与已完整开局的本机 smoke 子目录，用两档原始测试军表核对 14 份工程开场和战桌计分绑定。smoke.mjs 用临时本机端口和隔离的测试库启动真实网关和引擎。加 --prepare-only 仅检查开局前路径，cold-check.mjs 同样加该参数。offline-reply.mjs 只由测试子进程加载。opponent-test.mjs 在真实对手模块的 worker 边界注入响应，验证绑定计划、有限动作和计量。冷检查读取本次测试生成的账本和房间来源文件，不读取席位密钥，不声称整局已复盘。部署时需要独立的邀请配置、外部入口、持久化目录与安全凭据库。此次只验证单个引擎进程。

## 选择模型和 2000 分试局

- server/models.mjs 固定两个服务商的模型和接口。DeepSeek Flash 保留原对战接口，Luna 使用同项目 Wave4 预设生成器的 GPT-5.6-Luna、xhigh、Responses 传输和独立 worker。stage-server.mjs 只打包所依赖的运行模块，角色合约和身份凭据保护沿用服务端版本。任务数据、Plan 绑定、开局来源、凭据存储目录和账本均按选择处理。旧任务默认 DeepSeek。禁止在失败时切换服务商或把一个服务商的 Key 发往另一个服务商。
- model-check.mjs 验证两种真实 worker 的临时凭据握手、写表、Plan、对战、副官的离线请求序列化及回执归属。测试不向模型发送请求。组件测试检查改选模型会清除已填的测试 Key 及原授权。
- [可导入的军表](terran-2000.txt) 和 [试局记录](match-sample.md)。在新的本机暂存目录上执行 `node duel.mjs "$server" luna` 或将末尾参数换为 deepseek。此脚本由 local-decision-port.mjs 在测试子进程中接管模型回复，按每次当前可见菜单交互输入，不会使用真实密钥。人工席由脚本经正常控制租约、预览、确认及提交操作。完成后执行 `node check-duel.mjs 试局目录` 核对冷账本、Plan、菜单、行动和回放证明。

## 部署和用量

- 服务器用官方部署几何工厂列出 12 张卡。stage-deployments.mjs 逐字节复核已审的源图，用 rebindOfficialUnchangedReviewedDeploymentGeometryV1 在单独的本机候选清单中补齐第 13 张 MEETING ENGAGMENT。原始包、双人选牌池和已有房间不变。新增部署进入 Plan 哈希及房间来源，额外部署单独绑定清单哈希。
- server/table.mjs 只改变指定人机组合上电子建议的墙体 Size。地图原图、地形轮廓、部署边、任务点坐标和放置限制均不变。低墙约定与 Plan 绑定。verify-tables.mjs 核验调整后的场景，grid-check.mjs 交叉核对 60 组地形证据及推荐结果。推荐接口按玩家军表的权威种族筛选，不接收客户端自报种族。
- server/battle-facts.mjs 将可见的地形栅格合并成明确标注近似值的外接矩形。模型仍从当下合法菜单选动作，裁判使用完整地图验证。原始和省略 channels 包装的单通道答复均需通过同一内容校验。Plan 校验失败后，恢复会先读取原回执，只有需要重新请求模型才提示再次计费。
- 带 --paid-round 的试局会向对应服务商发出真实请求，须先获得本次付费授权。模拟玩家使用雷诺中线火力网，选用 Luna 预先编制的达拉姆表，分别走推荐预设和指定表路径。resume-fixture.mjs 仅服务于本机临时测试房，使用房主工厂重新签发测试席位并检查回放。它不打包到服务器，不引入 HTTP 恢复接口。check-duel.mjs 冷读同一份房间来源、逐步记录与用量。

## 发布前的本地验收

- 12 项服务端测试覆盖隔离、跨设备、冲突、只读分享、双表事务、预算、模型锁定、重复提交和异常计费。React 组件测试覆盖三种来源，包含未授权禁止启动、可见写表与 Plan、Token 与开局交接。纠正了重复点击已选预设会清掉选择的问题。
- [全量推荐和低墙开局](../../build/personal-server-GTD2IC/build/wave4-web/smoke-12BlBs/checkpoint/boundary.json)覆盖 500 和 2000 分两种分值、三种电脑军表来源和双表预览保存。[独立的补充部署检查](../../build/personal-server-nZvxxv/build/wave4-web/smoke-eeKJkp/checkpoint/boundary.json)验证第 13 张部署与历史部署的开局和冷读。工程测试使用固定模型回复，原始预设的付费写表见 [30 份军表的验证记录](../wave4-luna-rosters-v1/report.json)。
- [全图证据](checks/grid.json)涵盖 60 个场景的地形和部署审核，54 个保留默认配置，6 个使用低墙约定。Luna 按最初的地形建议选表，低墙调整发生在选表之后。玩家确认约定后，写表或 Plan 使用实际开局配置。全量覆盖指推荐与地形检查。另选 2000 分地图 2 和 Gauntlet 跑了两个实际人机首回合，见[对战与账单](round-sample.md)。
- 最新严格类型检查通过。首次 Web 导出在资源解析时中断，补齐同版本素材和 FAQ 后分步执行离线 Metro 导出、构建和验证。4 份个人组件与大厅的源码映射一致，14 个 Web 模块通过指纹核验，15 份 HTML、3 对压缩资源已生成。本机邀请网关对大厅、军表、席位恢复页面以及两份 Brotli 脚本的内容核对通过。未做真实浏览器双设备端到端验收。
- 测试不使用玩家个人 API Key。真实联网验证仅限授权的 Luna 选表、两种模型的赛前 Plan 和人机首回合。副官仍为离线接口检查。这部分本机试局未执行生产迁移、安装、发布或提交。
