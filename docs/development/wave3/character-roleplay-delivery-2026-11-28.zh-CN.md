# 六位副官资料与扮演交付（2026-11-28）

核心问题已按实际回答完成本轮针对性复测。六位副官的31个默认时代、2个精确任务阶段均有完整CCv3 JSON、PNG与独立世界书。资料库保留原始记录、来源定位、已读范围和缺口。

## 交付入口

- [通用SOP](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/character-knowledge-roleplay-SOP.zh-CN.md)
- [资料包目录](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/adjutant-roleplay-v1/README.zh-CN.md)
- [ZIP](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/adjutant-roleplay-v1.zip)
- [来源与逐题审阅](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/character-roleplay-source-judge-final-2026-11-28.zh-CN.md)
- [实际调用、用量与回执](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/live-evaluation-summary.public.json)

## 实测结果

| 路径 | 实际证据 | 本轮判定 |
| --- | --- | --- |
| 凯瑞甘初遇 | k-dev-meeting.r10 | 核心通过；保留阵营措辞歧义 |
| 凯瑞甘主宰任务 | k-dev-overmind.r12 | 通过：Amerigo提案、动机、反对、许可、护卫、记录结果 |
| 雷诺初遇与双人同问 | r-held-meeting.r7 / duo-meeting.r8 | 目标事件通过；声音独立性仍可打磨 |
| 雷诺查尔撤离 | r-held-char.r12 | 通过：医护、第二队、等待、阻击、紧急时船先走与泰凯斯 |
| 雷诺问凯瑞甘具体任务 | duo-r-asks-k.r8 | 本题通过 |
| 凯瑞甘问雷诺菲尼克斯 | duo-k-asks-r.r11 | 本题通过；历史通讯与现在感受分开 |
| 同一对话连续两题 | duo-fenix-sequence.r14 → duo-meeting-sequence.r14 | 当前3.0.9同ID两题通过；原5条历史前缀保持，旧失败保留 |
| 诺娃与斯通 | nova-held.r10 | 本题通过 |
| 阿塔尼斯战后调查/重建 | artanis-held.r10 | 本题通过 |
| 扎加拉服从/思维改进 | zagara-held.r10 | 本题通过 |
| 泽拉图与拉莎加尔 | zeratul-held.r10 | 核心通过；未证夜间氛围不作史实认证 |
| 早期凯瑞甘的未来反事实 | k-era-held.r10 | 本题通过 |

完整回答、卡hash和实际Provider回执保存在evaluation目录。R1–R11的泛化、时间/视角、漏答与截断失败全部保留；成功回执表示请求完成，不表示剧情正确。带held字样的历史case ID保留原名，本轮不宣称严格未见题泛化。

当前卡3.0.9；语料1.0.7（abefa8660502bb87564877d5b5818fde6440f463af5a2c0210967076d7abb5aa）。R12只将两条任务连续记忆改用ST深度0插入；正文、其他提示字段与触发保持。前一版本其他五位的提示正文相同，凯瑞甘的发问风格在R11单独复测；并未把所有题重新运行成同一版本。最终完整格式/范围回归与33张PNG回读另行验证。

## 可读来源覆盖

| 角色 | 已核验事件视角 | 有完整目标/行动/结果的场景 | 其中一手完整场景 |
| --- | ---: | ---: | ---: |
| 凯瑞甘 | 48 | 27 | 23 |
| 雷诺 | 34 | 24 | 24 |
| 扎加拉 | 5 | 3 | 0 |
| 诺娃 | 9 | 7 | 7 |
| 阿塔尼斯 | 7 | 3 | 3 |
| 泽拉图 | 7 | 2 | 2 |

这是角色视角分母，可共享同一原事件，不等于独立作品数。115项来源/作品索引分别记录访问与阅读范围；完整小说已读数量为0，SC2全任务脚本仍有缺口。只有已核验且该角色可知的内容进入可用记忆；作者视角、未来、失忆与过期关系保持门禁。原游戏定位抽取已按官方安装包分段重现，19个比较单位/115项比较无差异，总下载约9.87MiB，未执行游戏。

## 工程与本房状态

- 场景知识库/标准卡：个人知情、检查点、失忆、分支、当前/历史关系和跨应用enabled状态接通；普通闲聊不带剧情，泛问用概览，具体问题取整场。
- Provider：保留原生角色消息顺序，实际API消息hash进入回执；使用同一GPT-5.4 mini、medium推理、默认采样、有限输出余量，无自动重试。
- 客户端：新增开聊前的故事时代选择；仅将标准对白里双重转义的段落分隔符显示为换行，原记录不改。
- 完整格式、当前生产检索、最终请求和既有OpenAI/凭据合同检查均通过。Web代码导出已完成，类型新增诊断0；本轮最终数据由后端完整卡接口提供。
- 原房间、旧聊天与调用账本保留，棋盘仍r0。Key已加密保存并经多次实际冷恢复使用，最终服务状态configured=true/persisted=true。
- 已准备凯瑞甘与雷诺同处HotS末的全新会话，只有两条作者开场，准备过程模型调用0；剩余2次模型回复。双人同答一轮使用2次。
- Mac锁屏导致最后页面检查中断；后续实答通过原服务已有player1接口完成，证据标actual_local_service_HTTP_response。浏览器早期实测仍单独保留，当前页面可在解锁后刷新。

本长任务新增47次物理请求，累计56/58；其中46次有成功用量回执，估算0.1374825美元，另1次截断请求没有用量回执。估算不含该未知项，不是账单或账户余额。另有2次历史本地额度拒绝和1次关闭会话的继续拒绝未出站，不算物理调用。没有因换Key、重启或改上限清空分母。

[可直接阅读的模型原答样本](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/build/playtest-web/character-knowledge/roleplay-samples.zh-CN.md)。

原房间：[回到我的准备房间](http://127.0.0.1:5483/prepare?lineup=56eb99e7-3424-4841-ad0e-ffa0f48453c3)。以我的席位进入对战后展开战术通讯，可直接体验；无需重填Key。

## 后续内容工作

继续取得合法小说全本与SC2任务原文，按SOP逐章/逐任务补场景；保留新事件与新问法作真正未见验收，再扩大质量声明。当前这些目标路径的通过不能推出全原著覆盖或所有问法稳定。
