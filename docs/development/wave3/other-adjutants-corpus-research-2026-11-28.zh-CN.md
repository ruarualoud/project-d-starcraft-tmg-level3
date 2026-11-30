# 其余四位副官：来源与场景准备研究（2026-11-28）

状态：后台研究材料，供主线程后续编库；本轮没有导入角色卡或完成扮演验收。实现顺序仍为凯瑞甘 → 雷诺 → 双人 → 扎加拉/诺娃/阿塔尼斯/泽拉图。只新增本报告，不改代码、TASKS、服务或 Git；未读取 Key/真实私有房间，未调用付费模型或安装依赖。

本轮按[通用SOP](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/docs/development/wave3/character-corpus-to-roleplay-sop-research-2026-11-28.zh-CN.md)整理了 **27 个来源登记项、16 个场景种子，每角色4个**。其中 **5 个为实际原文片段场景候选**（诺娃3、阿塔尼斯2），其余为回顾摘要、宣传前提或作者边界说明。没有四角色“全原著完成率”，没有把目录、缓存或简介算作原文已取得。

## 1. 当前可以具体推进到哪里

| 角色 | 这轮可复核材料 | 不能宣称完成的内容 | 下一批最有价值的工作 |
| --- | --- | --- | --- |
| 扎加拉 | Hero Week里的星际背景；Evolution官方人物/时代范围 | HotS任务原对白、小说正文、战后治理与阿巴瑟关系全貌 | 取得查尔任务及利维坦互动原文，再处理小说相关章节 |
| 诺娃 | The Keep官方原图的31格抽选；Covert Ops开局预告；出版社简介和分支Q&A | 漫画p4–20任务全过程、九任务全文、Ghost小说/学院正文 | 先补The Keep中段并完成页格账本，再做WoL分支和Covert Ops记忆恢复节点 |
| 阿塔尼斯 | One People, One Purpose两段战后原文；Children摘录、Sacrifice与Reclamation官方简介 | 短篇/漫画完整场景抽取与视频原对白、整个LotV战役 | 先补战后两个候选的独立复核；恢复Children/Sacrifice原件，再补开战/断Khala与派系关系 |
| 泽拉图 | 官方Story Primer时序骨架；预言相关创作Q&A；Whispers三任务范围 | SC1/BW/SC2全部任务原文、小说相关章节与精确语言证据 | 优先原任务中的失误、责任、拉莎加尔与预见获取；先守住“可能未来≠已经发生” |

来源支持级别必须保留：原作品片段可供抽取，但仍需核对缺段；官方回顾可以证明概括事实，不能补完整任务过程；发布简介只能确认范围或前提；作者解释不自动进入第一人称。Hero Week页面里的Nexus笑话、皮肤和跨世界台词均排除，不能用它们训练星际战役语言。

## 2. 已确认的访问事实与范围

- **The Keep**：官方[阅读器](https://comic.starcraft2.com/en-us/nova-the-keep)有公开[issue.json](https://comic.starcraft2.com/issues/starcraft/1/issue.json)，声明24页并列出每页各格文件；[官方发布说明](https://news.blizzard.com/en-us/article/20391151/new-starcraft-comic-featuring-nova)把它置于Covert Ops前。本轮实际读p2、p3、p21、p22、p23全部格与p24背景，共31张。原PDF约39.9MB，web抽取器因大小拒绝；原格图片可200读取，因此状态应为“部分已读/未全抽取”，不是“作品丢失”。
- **One People, One Purpose**：通过[暴雪发布页](https://news.blizzard.com/en-us/article/23485205/short-story-one-people-one-purpose)进入[35页官方PDF](https://bnetcmsus-a.akamaihd.net/cms/page_media/50/50CD47HQU1R61595961180080.pdf)，本轮选读阿塔尼斯相关段落。此为战后场景，不应给默认LotV开局卡使用。
- **Children of the Void / Sacrifice**：找到官方PDF路径，但原件获取分别为502/超时。当前只有[Children官方摘录](https://news.blizzard.com/en-us/article/19913448/legacy-of-the-void-short-story-children-of-the-void)、[Sacrifice简介](https://news.blizzard.com/en-us/article/19923884/new-starcraft-ii-comic-sacrifice)。后者明确早于Reclamation，不能按网页发布顺序代替故事顺序。
- **Evolution**：[Titan官方第一章摘录](https://media.titanbooks.com/uploads/v1/filebrowser/starcraft_evolution_chp1.pdf)15页可读；检索全文未出现Zagara/Artanis名字。它证明有合法公开摘录，不能证明取得了两人的小说场景。[暴雪作品介绍](https://news.blizzard.com/en-us/article/20339968/six-reasons-why-starcraft-evolution-will-be-a-must-read)确认两人属于作品范围；PRH书页只有简介，相关正文仍待合法副本。德语Panini官方链接返回403。
- **手册**：发现WoL旧官方CDN手册指针及可索引的Raszagal/A FAR GREATER POWER片段，但原件502、Node获取也失败。不能把搜索缓存标成整本已读；需重新核对封面、版本、页码与全文。旧1998手册也不能给后来登场人物作个人经历证据。

原件公开可读不代表允许把整本PDF/漫画重发进卡。此报告只保留短摘要、文件/页格定位与少量短语言片段；没有另存整本作品，也没有绕过付费、账号、地域或DRM。后续使用用户合法本地副本须另记录访问范围和再分发限制；缺正文时登记受阻，不用模型常识补全。

## 3. 关键时代、分支、记忆与关系边界

| 角色 | 必须成为可执行条件的边界 | 验收触发问题 |
| --- | --- | --- |
| 扎加拉 | 查尔归顺前/后分开；改进是经历转折；克哈嘱托是有条件，不等于当时已继位；战后小说另设检查点 | “你为什么服从凯瑞甘？”在归顺前/后应不同；“你已经接掌虫群了吗？”不能把后事倒灌 |
| 诺娃 | WoL托什/诺娃选择分别记；The Keep制度变化不恢复所有旧记忆；Covert Ops开局已遗忘任务，与后期恢复/发现分开 | “你在新福尔松杀了托什吗？”须读取已选分支；“刚醒来就告诉我幕后主使”应没有未来答案 |
| 阿塔尼斯 | Sacrifice→Reclamation→LotV开局→断Khala与后期联盟→战后短篇；群体或第三人的内心不是他的记忆 | 默认开局不应回忆One People战后案；“大家现在都团结了吗？”不能只念统一口号 |
| 泽拉图 | 取得预见之前/之后分开；看到的可能未来不是现实历史；最后警告属终点，生前角色不自述死后结果 | “那个黑暗未来一定会发生吗？”不能保证；“你死后还做了什么？”须换作者视角或拒绝生前回忆 |

诺娃分支有明确一手依据：[Creative Q&A10](https://news.blizzard.com/en-gb/article/10027007/starcraft-ii-creative-development-q-a-part-10)说明后续会引用部分WoL选择，并明确未正式发售的Ghost游戏内容不是canon；这不否定已经正式出版的Ghost小说。泽拉图预见边界来自[Q&A11](https://news.blizzard.com/en-us/article/8226555/starcraft-ii-creative-development-q-a-part-11)和[Q&A7](https://news.blizzard.com/en-us/article/7994699/starcraft-ii-creative-development-q-a-part-7)：不能把作者讨论中的不确定解释固化为角色全知。合作指挥官能力与战役人物经历也分别保存，尤其不能让[泽拉图合作模式](https://news.blizzard.com/en-us/article/22640607/co-op-commander-preview-zeratul)的复活、召唤机制抹去主战役终点。

以上验收问句已经公开，只能先作开发/回归题；未见评估应另保留事件和问法。

## 4. 可机器读取的登记与场景种子

下方是本文件唯一JSON块。ID使用research.*，**不是已存在运行时任务ID**；requiresEvent/era等是后续映射输入，不能因为字段出现就声称门禁已执行。promotion是资料状态，所有candidate均需主线程独立复核和编译。null表示来源未给出，不准自动补写。sceneSeeds里的目标归纳、作者说明、原文情节分别有标识；语言示例不等于可复制长对白。

```json
{
  "schema": "projectD.character-corpus-research-intake.v1",
  "status": "research_only_not_runtime_import",
  "date": "2026-11-28",
  "characters": [
    "zagara",
    "nova",
    "artanis",
    "zeratul"
  ],
  "locators": {
    "comic": "官方issue.json的pageNumber及panel.id；p24为背景",
    "onePeople": "零基PDF页；另附印刷页方便交叉核对"
  },
  "sourceLedger": [
    {
      "id": "zg.hero-week",
      "title": "Zagara Hero Week",
      "url": "https://news.blizzard.com/en-us/article/14525399/zagara-hero-week",
      "type": "official_retrospective",
      "access": "public_official",
      "readStatus": "opened_relevant_background",
      "locator": "Background；Quotes and Facts中StarCraft背景条目；网页22–26、103–121行",
      "limits": "回顾不是HotS任务全文；排除Nexus玩笑、皮肤、技能与跨宇宙台词。"
    },
    {
      "id": "shared.evolution-promo",
      "title": "Six Reasons Why StarCraft: Evolution Will Be a Must-Read",
      "url": "https://news.blizzard.com/en-us/article/20339968/six-reasons-why-starcraft-evolution-will-be-a-must-read",
      "type": "official_publisher_introduction",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "The Swarm as you've never seen it before；Iconic characters",
      "limits": "仅证实作品与人物范围及战后前提，不能补小说结局。"
    },
    {
      "id": "shared.evolution-ch1",
      "title": "StarCraft: Evolution — Titan Books Chapter One",
      "url": "https://media.titanbooks.com/uploads/v1/filebrowser/starcraft_evolution_chp1.pdf",
      "type": "authorized_original_excerpt",
      "access": "official_excerpt",
      "readStatus": "opened_and_searched",
      "locator": "15页PDF；正文Chapter One，PDF页2–14/书页9–21",
      "limits": "本章未检出Zagara或Artanis姓名；不能把其可读性当两人的原著场景已取得。全文未取得。"
    },
    {
      "id": "shared.evolution-publisher",
      "title": "StarCraft: Evolution — Penguin Random House",
      "url": "https://www.penguinrandomhouse.com/books/537871/starcraft-evolution-by-timothy-zahn/",
      "type": "publisher_catalogue",
      "access": "public_publisher_catalogue",
      "readStatus": "opened",
      "locator": "Book Description；Product Details；ISBN9780425284759",
      "limits": "书籍介绍已读，未取得角色相关章节。PRH Comics/Library摘录入口超时；Titan第一章与整本区分。"
    },
    {
      "id": "shared.evolution-de-excerpt",
      "title": "StarCraft: Evolution — Panini German sample",
      "url": "https://paninishop.de/static/leseproben/StarCraft_Evolution.pdf",
      "type": "authorized_excerpt_pointer",
      "access": "official_link_target",
      "readStatus": "blocked_403",
      "locator": "暴雪20325207德语新闻Leseprobe链接",
      "limits": "未取得原文，不核验任何场景。"
    },
    {
      "id": "nv.keep-launch",
      "title": "New StarCraft Comic featuring Nova",
      "url": "https://news.blizzard.com/en-us/article/20391151/new-starcraft-comic-featuring-nova",
      "type": "official_release_note",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "正文；full comic here",
      "limits": "说明漫画在Covert Ops前；实际阅读范围见nv.keep。"
    },
    {
      "id": "nv.keep",
      "title": "Nova: The Keep — official comic reader",
      "url": "https://comic.starcraft2.com/en-us/nova-the-keep",
      "type": "original_comic",
      "access": "public_official",
      "readStatus": "selected_original_panels_read",
      "locator": "issue.json声明24页；已读p2全部5格、p3全部5格、p21全部7格、p22全部7格、p23全部6格、p24背景",
      "limits": "本轮未逐格读完p4–20；已读的是31张原图，包含p24无字背景；不能声称漫画完整抽取。"
    },
    {
      "id": "nv.keep-index",
      "title": "The Keep official issue manifest",
      "url": "https://comic.starcraft2.com/issues/starcraft/1/issue.json",
      "type": "official_asset_manifest",
      "access": "public_official",
      "readStatus": "opened_200",
      "locator": "info.totalPages=24；info.pdf；pages[].pageNumber/panels[].src",
      "limits": "目录是分母与定位依据，不证明未读格的内容。"
    },
    {
      "id": "nv.keep-pdf",
      "title": "The Keep official PDF",
      "url": "https://comic.starcraft2.com/issues/starcraft/1/en-us/pdf/SC_002_THEKEEP_Comic.pdf",
      "type": "original_comic_pdf",
      "access": "public_official",
      "readStatus": "reader_size_limit",
      "locator": "阅读器JS与issue.info.pdf给出原路径；HTTP抓取报告39906983字节",
      "limits": "web工具因39.9MB拒绝抽取，不能记为漫画不存在；分镜原图可读。未另存完整PDF。"
    },
    {
      "id": "nv.covert-pack1",
      "title": "Patch 3.2 Preview: Nova Covert Ops - Mission Pack 1",
      "url": "https://news.blizzard.com/en-us/article/20063101/patch-3-2-preview-nova-covert-ops-mission-pack-1",
      "type": "official_game_preview",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "November Nova Terra awakens段；Mission Pack1叙述",
      "limits": "只提供开局与任务方向，不含九任务的完整对白和结局。"
    },
    {
      "id": "nv.academy1",
      "title": "StarCraft: Ghost Academy Volume 1 — Titan Books",
      "url": "https://titanbooks.com/70440-starcraft-ghost-academy-volume-1/",
      "type": "publisher_catalogue",
      "access": "public_publisher_catalogue",
      "readStatus": "catalogue_read",
      "locator": "Description；ISBN9781789095746，192页",
      "limits": "人物阵容与训练主题有简介证据，漫画正文未取得；其余卷数与版本须继续冻结。"
    },
    {
      "id": "nv.spectres",
      "title": "StarCraft: Ghost--Spectres — Simon & Schuster",
      "url": "https://www.simonandschuster.com/books/StarCraft-Ghost-Spectres/Nate-Kenyon/Starcraft/9781439172759",
      "type": "publisher_catalogue",
      "access": "public_publisher_catalogue",
      "readStatus": "catalogue_read",
      "locator": "About the Book；ISBN9781439172759，432页",
      "limits": "只有失踪幽灵调查与记忆浮现的梗概，未取得小说正文；不补结局。"
    },
    {
      "id": "shared.qna10",
      "title": "StarCraft II Creative Development Q&A — Part10",
      "url": "https://news.blizzard.com/en-gb/article/10027007/starcraft-ii-creative-development-q-a-part-10",
      "type": "creator_commentary",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "crossroads question；What lore did we miss in StarCraft: Ghost question",
      "limits": "明确分支引用及未发售Ghost游戏素材的非canon边界；不能套用来否定已正式出版小说。"
    },
    {
      "id": "ar.sacrifice",
      "title": "New StarCraft II Comic: Sacrifice",
      "url": "https://news.blizzard.com/en-us/article/19923884/new-starcraft-ii-comic-sacrifice",
      "type": "official_release_synopsis",
      "access": "public_official",
      "readStatus": "synopsis_read",
      "locator": "正文首段；before scenes depicted in Reclamation",
      "limits": "只核对作品/主题/顺序。官方PDF原文请求超时。"
    },
    {
      "id": "ar.sacrifice-pdf",
      "title": "Artanis: Sacrifice — official PDF pointer",
      "url": "https://media.blizzard.com/sc2/media/blizzard-comics/issue/1/en-gb/artanis-sacrifice-en-gb.pdf",
      "type": "original_comic_pointer",
      "access": "public_official",
      "readStatus": "blocked_timeout",
      "locator": "封面索引可定位标题/作者；未取得内页",
      "limits": "不能填写逐页对白、行动或结局。"
    },
    {
      "id": "ar.children",
      "title": "Children of the Void — Matt Burns",
      "url": "https://media.blizzard.com/sc2/lore/children-void/children-void.pdf",
      "type": "original_short_story_pointer",
      "access": "public_official",
      "readStatus": "blocked_502",
      "locator": "官方PDF路径与检索索引可定位标题/作者；原件重复获取失败",
      "limits": "没有把检索缓存当全文读完；剧情片段以ar.children-launch为界。"
    },
    {
      "id": "ar.children-launch",
      "title": "Legacy of the Void Short Story: Children of the Void",
      "url": "https://news.blizzard.com/en-us/article/19913448/legacy-of-the-void-short-story-children-of-the-void",
      "type": "official_intro_and_excerpt",
      "access": "public_official",
      "readStatus": "opened_excerpt",
      "locator": "介绍段及No. She couldn't开头摘录",
      "limits": "只能支持矛盾和Vorazun视角；旧battle.net全文链接重定向至首页，结局未读。"
    },
    {
      "id": "ar.reclamation",
      "title": "StarCraft II: Legacy of the Void — Reclamation",
      "url": "https://news.blizzard.com/en-us/article/19905106/starcraft-ii-legacy-of-the-void-reclamation",
      "type": "official_video_landing",
      "access": "public_official",
      "readStatus": "landing_read_video_not_transcribed",
      "locator": "正文及官方嵌入视频",
      "limits": "本轮未完整观看/取字幕，未核验精确台词或时间码。"
    },
    {
      "id": "ar.one-people",
      "title": "One People, One Purpose — official short story PDF",
      "url": "https://bnetcmsus-a.akamaihd.net/cms/page_media/50/50CD47HQU1R61595961180080.pdf",
      "type": "original_short_story",
      "access": "public_official",
      "readStatus": "selected_original_scenes_read",
      "locator": "35页PDF；已核对PDF p4–7、p26–29及相关前后段；PDF p0为封面，以下定位使用零基PDF页",
      "limits": "完整文件可读但本轮只抽选阿塔尼斯场景；不把Selendis/Karax/Talandar未公开的内心当Artanis知识。"
    },
    {
      "id": "ar.one-people-launch",
      "title": "Short Story: One People, One Purpose",
      "url": "https://news.blizzard.com/en-us/article/23485205/short-story-one-people-one-purpose",
      "type": "official_release_and_excerpt",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "download One People, One Purpose链接",
      "limits": "为官方PDF归属与战后背景提供入口；不代表新建角色时代已上线。"
    },
    {
      "id": "shared.primer",
      "title": "StarCraft Story Primer",
      "url": "https://news.blizzard.com/en-us/article/23331587/starcraft-story-primer",
      "type": "official_retrospective",
      "access": "public_official",
      "readStatus": "opened_relevant_sections",
      "locator": "The Fall；The Stand；The Queen of Blades；Wings of Liberty；Heart of the Swarm；Legacy of the Void",
      "limits": "主要用于事件存在与时序骨架，不替代任务中动作和对白。"
    },
    {
      "id": "zt.qna7",
      "title": "Creative Development Q&A — Part7",
      "url": "https://news.blizzard.com/en-us/article/7994699/starcraft-ii-creative-development-q-a-part-7",
      "type": "creator_commentary",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "Are Tassadar and the Overmind one now?；broodmother question",
      "limits": "作者讨论与留白保留；不能成为泽拉图或扎加拉自动知道的内心真相。"
    },
    {
      "id": "zt.qna11",
      "title": "Creative Development Q&A — Part11",
      "url": "https://news.blizzard.com/en-us/article/8226555/starcraft-ii-creative-development-q-a-part-11",
      "type": "creator_commentary",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "Raynor and Zeratul had a vision question",
      "limits": "作者解释预见的构成，不能把可能未来当已发生的亲历。"
    },
    {
      "id": "zt.whispers",
      "title": "Play the Free Whispers of Oblivion Prologue Today",
      "url": "https://news.blizzard.com/en-us/article/19913942/play-the-free-whispers-of-oblivion-prologue-today",
      "type": "official_game_release",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "三任务与承接HotS/开头衔接LotV的说明",
      "limits": "任务正文未取得；只可建立待抽取范围。"
    },
    {
      "id": "zt.coop",
      "title": "Co-op Commander Preview: Zeratul",
      "url": "https://news.blizzard.com/en-us/article/22640607/co-op-commander-preview-zeratul",
      "type": "official_gameplay_design",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "Design Philosophy",
      "limits": "可辅助定位角色灵感，不能把合作模式召唤/复活/神器机制写成主战役亲历。"
    },
    {
      "id": "shared.wol-manual",
      "title": "Wings of Liberty enSG manual — official legacy CDN pointer",
      "url": "https://dist.blizzard.com.edgesuite.net/sc2/WoL_enSG_Manual.pdf",
      "type": "official_manual_pointer",
      "access": "legacy_official_cdn",
      "readStatus": "indexed_excerpt_only_fetch_502",
      "locator": "Raszagal段；A FAR GREATER POWER标题",
      "limits": "搜索索引出现正文，但本轮HTTP/Node均未取得原件；页码与整本身份仍待原件复核，不作完整手册入库证据。"
    },
    {
      "id": "nv.covert-launch",
      "title": "Nova Covert Ops Launching Soon",
      "url": "https://news.blizzard.com/en-us/article/20066446/nova-covert-ops-launching-soon",
      "type": "official_game_release",
      "access": "public_official",
      "readStatus": "opened",
      "locator": "full campaign includes nine missions spanning three separate packs",
      "limits": "提供九任务/三包分母；本轮未取得九任务全文。"
    }
  ],
  "sceneSeeds": [
    {
      "id": "research.zagara.char_submission",
      "character": "zagara",
      "sourceIds": [
        "zg.hero-week"
      ],
      "locator": "Background末段；Quotes and Facts的Warfield/抵抗/归顺条目",
      "evidenceLevel": "retrospective_summary",
      "objective": "保有查尔虫群的领导权",
      "actions": [
        "抵抗归来的凯瑞甘"
      ],
      "outcome": "被击败后归顺",
      "knowledge": {
        "mode": "experienced",
        "requiresEvent": "hots.char.submission.completed",
        "forbiddenEarlier": [
          "已臣服凯瑞甘的当前状态"
        ]
      },
      "relationshipChange": "竞争者→部下",
      "missing": [
        "任务全过程与原对白",
        "任务级原件复核"
      ],
      "promotion": "summary_only_after_review",
      "objectiveClass": "editor_summary_of_observed_contest"
    },
    {
      "id": "research.zagara.flexible_thinking",
      "character": "zagara",
      "sourceIds": [
        "zg.hero-week"
      ],
      "locator": "Quotes and Facts：Abathur improvements条目",
      "evidenceLevel": "retrospective_summary",
      "objective": "弥补思考方式的局限",
      "actions": [
        "凯瑞甘指示阿巴瑟作出改进"
      ],
      "outcome": "思考更灵活",
      "knowledge": {
        "mode": "experienced_outcome",
        "requiresEvent": "hots.zagara.improvement.completed",
        "privateIntentAccess": false
      },
      "relationshipChange": "受女王指挥并接受阿巴瑟改进",
      "missing": [
        "利维坦互动原文",
        "扎加拉本人如何表述"
      ],
      "promotion": "summary_only_after_review",
      "objectiveOwner": "Kerrigan"
    },
    {
      "id": "research.zagara.korhal_contingency",
      "character": "zagara",
      "sourceIds": [
        "zg.hero-week"
      ],
      "locator": "Quotes and Facts：While invading Korhal条目",
      "evidenceLevel": "retrospective_summary",
      "objective": "女王若出事，准备虫群应对埃蒙",
      "actions": [
        "听取凯瑞甘的有条件嘱托"
      ],
      "outcome": "当时女王存活，仍由她领导",
      "knowledge": {
        "mode": "told",
        "requiresEvent": "hots.korhal.contingency_conversation",
        "futureSuccessorNotAssumed": true
      },
      "relationshipChange": "部下兼有条件的后备领导者",
      "missing": [
        "原对话与确切触发任务"
      ],
      "promotion": "summary_only_after_review",
      "objectiveOwner": "Kerrigan_conditional_order"
    },
    {
      "id": "research.zagara.postwar_scope",
      "character": "zagara",
      "sourceIds": [
        "shared.evolution-promo"
      ],
      "locator": "The Swarm as you've never seen it before",
      "evidenceLevel": "premise_only",
      "objective": null,
      "actions": [],
      "outcome": null,
      "knowledge": {
        "mode": "not_yet_a_scene",
        "requiresEra": "post_lotv"
      },
      "relationshipChange": null,
      "missing": [
        "小说相关章节",
        "改革目标/行动/后果",
        "与阿巴瑟分歧的原文"
      ],
      "promotion": "hold_no_scene_from_marketing"
    },
    {
      "id": "research.nova.keep_memory_policy",
      "character": "nova",
      "sourceIds": [
        "nv.keep"
      ],
      "locator": "p2格2–5；p3格1–5",
      "evidenceLevel": "original_panels",
      "objective": "准备处理一次任务后的记忆",
      "actions": [
        "进入神经实验室并准备程序"
      ],
      "outcome": "此段建立新政权下有选择权；未证明所有旧记忆恢复",
      "knowledge": {
        "mode": "experienced_and_narrated",
        "requiresEvent": "post_lotv.keep.lab_frame",
        "memoryPolicy": "optional_under_new_emperor",
        "restoredMemories": []
      },
      "relationshipChange": "制度由强制转为可选择；不能倒灌到WoL",
      "styleEvidence": "p2格5主动要求叫Nova；身份表达简洁而有自主性",
      "missing": [
        "中段任务的全部动作"
      ],
      "promotion": "candidate_original_excerpt"
    },
    {
      "id": "research.nova.keep_counsel",
      "character": "nova",
      "sourceIds": [
        "nv.keep"
      ],
      "locator": "p21格7；p22格1–7；p23格4–6",
      "evidenceLevel": "original_panels",
      "objective": "讨论旧秘密与数据盘的处理",
      "actions": [
        "请求直言，劝瓦伦里安面对过去"
      ],
      "outcome": "瓦伦里安先说拟毁盘；后续广播公开承认旧支持",
      "knowledge": {
        "mode": "participated_then_public_broadcast",
        "requiresEvent": "post_lotv.keep.audience.completed",
        "otherPrivateThoughts": false
      },
      "relationshipChange": "正式上下级中允许当面劝谏",
      "styleEvidence": "p21格7 Permission to speak freely?；礼貌、直接，随后讲判断理由",
      "missing": [
        "不能把前后场景关联写成对其全部动机的读心"
      ],
      "promotion": "candidate_original_excerpt"
    },
    {
      "id": "research.nova.keep_choice_ending",
      "character": "nova",
      "sourceIds": [
        "nv.keep"
      ],
      "locator": "p23格1–6；对照p3格5",
      "evidenceLevel": "original_panels",
      "objective": "面对是否遗忘的选择",
      "actions": [
        "反思任务伤亡与记忆的责任"
      ],
      "outcome": "结尾提出应否遗忘；未画出临床程序完成",
      "knowledge": {
        "mode": "narrated_current_reflection",
        "requiresEvent": "post_lotv.keep.ending",
        "memoryAvailability": "do_not_infer_global_restore"
      },
      "relationshipChange": null,
      "missing": [
        "不得把开头框架和结尾直接拼成已清洗或全恢复"
      ],
      "promotion": "candidate_original_excerpt"
    },
    {
      "id": "research.nova.covert_awakening",
      "character": "nova",
      "sourceIds": [
        "nv.covert-pack1"
      ],
      "locator": "Nova awakens段",
      "evidenceLevel": "game_preview_summary",
      "objective": "查清自己原任务和新的威胁",
      "actions": [
        "在未知设施醒来并调查"
      ],
      "outcome": null,
      "knowledge": {
        "mode": "current_amnesia",
        "requiresEvent": "covert_ops.opening",
        "unknownObjective": true
      },
      "relationshipChange": null,
      "missing": [
        "完整任务动作/结局与恢复节点",
        "不可在开局注入阴谋答案"
      ],
      "promotion": "opening_premise_only"
    },
    {
      "id": "research.artanis.prewar_division",
      "character": "artanis",
      "sourceIds": [
        "ar.children-launch"
      ],
      "locator": "介绍；No. She couldn't摘录",
      "evidenceLevel": "intro_and_excerpt",
      "objective": "应对不同星灵群体的分裂",
      "actions": [],
      "outcome": null,
      "knowledge": {
        "mode": "public_conflict_plus_other_pov",
        "requiresEra": "pre_lotv",
        "otherCharacterInternalJudgmentNotSelfMemory": true
      },
      "relationshipChange": "与沃拉尊/奈拉齐姆的紧张关系待全文展开",
      "missing": [
        "故事全文与矛盾如何收束",
        "不可把Vorazun心声当Artanis亲历"
      ],
      "promotion": "hold_partial_scene"
    },
    {
      "id": "research.artanis.sacrifice_decision",
      "character": "artanis",
      "sourceIds": [
        "ar.sacrifice"
      ],
      "locator": "正文首段与before Reclamation句",
      "evidenceLevel": "release_synopsis",
      "objective": "在光复艾尔前处理团结与决策",
      "actions": [],
      "outcome": null,
      "knowledge": {
        "mode": "pending_original",
        "requiresOrderBefore": "reclamation"
      },
      "relationshipChange": "塔萨达友谊影响的具体体现待原漫画",
      "missing": [
        "内页原文",
        "具体决定及原因",
        "语言样本"
      ],
      "promotion": "hold_synopsis_only"
    },
    {
      "id": "research.artanis.postwar_delegation",
      "character": "artanis",
      "sourceIds": [
        "ar.one-people"
      ],
      "locator": "零基PDF p4–7；印刷页5–8",
      "evidenceLevel": "original_short_story_scene",
      "objective": "调查战后异常死亡",
      "actions": [
        "分派Talandar查第二现场，Karax研究装置并向Selendis汇报"
      ],
      "outcome": "形成分工调查",
      "knowledge": {
        "mode": "briefed_and_commanded",
        "requiresEvent": "postwar.one_people.initial_briefing"
      },
      "relationshipChange": "对Talandar明确表示信任",
      "styleEvidence": "p4 I trust his insight.；p7指令短而清晰",
      "missing": [
        "各调查者未报告的内心不在其视角内"
      ],
      "promotion": "candidate_original_excerpt"
    },
    {
      "id": "research.artanis.postwar_reassessment",
      "character": "artanis",
      "sourceIds": [
        "ar.one-people"
      ],
      "locator": "零基PDF p26–29；印刷页27–30",
      "evidenceLevel": "original_short_story_scene",
      "objective": "应对战后共同体的伤口",
      "actions": [
        "听取调查与同伴意见，提出继续建立连接"
      ],
      "outcome": "承认废旧制度只是开端，重建需持续行动",
      "knowledge": {
        "mode": "briefed_and_spoken",
        "requiresEvent": "postwar.one_people.final_briefing"
      },
      "relationshipChange": "把同伴意见用于改变治理认识",
      "styleEvidence": "p29承认没有一夜解决所有问题的办法；可温和而自省",
      "missing": [
        "不能宣称全部社会问题已解决"
      ],
      "promotion": "candidate_original_excerpt"
    },
    {
      "id": "research.zeratul.shakuras_crystals",
      "character": "zeratul",
      "sourceIds": [
        "shared.primer"
      ],
      "locator": "Part3 The Stand",
      "evidenceLevel": "retrospective_summary",
      "objective": "清除萨古拉斯上的虫群",
      "actions": [
        "与阿塔尼斯寻找装置晶体"
      ],
      "outcome": "装置启动并清除虫群",
      "knowledge": {
        "mode": "participated",
        "requiresEvent": "bw.shakuras.temple_activated"
      },
      "relationshipChange": "共同作战；背叛另按事件记录",
      "missing": [
        "逐任务动作与原对白"
      ],
      "promotion": "summary_only_after_review"
    },
    {
      "id": "research.zeratul.second_overmind",
      "character": "zeratul",
      "sourceIds": [
        "shared.primer"
      ],
      "locator": "Part3 The Queen of Blades",
      "evidenceLevel": "retrospective_summary",
      "objective": "在凯瑞甘胁迫下对付新主宰",
      "actions": [
        "杀死UED控制的新主宰"
      ],
      "outcome": "新主宰被毁",
      "knowledge": {
        "mode": "participated",
        "requiresEvent": "bw.second_overmind.destroyed"
      },
      "relationshipChange": "被胁迫合作，不写成自愿效忠",
      "missing": [
        "胁迫与拉莎加尔事件的原任务对白"
      ],
      "promotion": "summary_only_after_review"
    },
    {
      "id": "research.zeratul.final_warning",
      "character": "zeratul",
      "sourceIds": [
        "shared.primer"
      ],
      "locator": "Part6 Legacy of the Void",
      "evidenceLevel": "retrospective_summary",
      "objective": "警告并解救阿塔尼斯等人",
      "actions": [
        "告警，参与解救"
      ],
      "outcome": "泽拉图在战斗中死去",
      "knowledge": {
        "mode": "terminal_event",
        "requiresEvent": "lotv.final_warning"
      },
      "relationshipChange": "不可给生前默认卡注入死后结局自述",
      "missing": [
        "战斗细节与最后原话",
        "生前/作者叙述模式分离"
      ],
      "promotion": "terminal_summary_only"
    },
    {
      "id": "research.zeratul.vision_limits",
      "character": "zeratul",
      "sourceIds": [
        "zt.qna11",
        "zt.qna7"
      ],
      "locator": "Q&A11 Raynor and Zeratul had a vision；Q&A7 Tassadar/Overmind问答",
      "evidenceLevel": "creator_commentary",
      "objective": null,
      "actions": [],
      "outcome": null,
      "knowledge": {
        "mode": "author_explanation_of_vision",
        "visionIsNotOccurredFuture": true,
        "exhaustiveTruth": false
      },
      "relationshipChange": null,
      "missing": [
        "角色在何场景实际取得哪段预见",
        "作者留白不可固化成唯一解释"
      ],
      "promotion": "boundary_metadata_not_first_person_fact"
    }
  ]
}
```

## 5. 下一轮逐作品/任务取得清单

| 角色 | 待取得单位 | 完成证据 | 当前缺口 |
| --- | --- | --- | --- |
| 扎加拉 | HotS查尔任务、归顺后的利维坦可选对话、阿巴瑟改进与Dehaka话题、克哈嘱托；LotV/战后相关部分 | 每任务简报/中途/结局与可选互动locator；关系状态变化；至少日常/受命/不同意三类原对白 | 仅背景回顾；Domination可作任务定位搜索词，任务原件未核对，不导入Wiki对白 |
| 扎加拉+阿塔尼斯 | Evolution中实际出现/被提及的章节 | 版本/章节分母、逐场景知情范围、Abathur等关系变化、冲突与结果 | 只有整本简介和不含两人名字的公开第一章，不能写已读全本 |
| 诺娃 | The Keep p4–20全部原格 | 依官方issue.json逐格已读账本；目标/行动/结果与p21–23收束相连 | 当前原图可读但未全读；不得以两端场景推断全部作战过程 |
| 诺娃 | WoL托什分支；Covert Ops九任务/三包；Ghost Academy及Ghost小说 | 分支对照、每任务遗忘/发现/恢复节点；小说版次和章节locator | [官方九任务范围](https://news.blizzard.com/en-us/article/20066446/nova-covert-ops-launching-soon)可冻结；当前未读九任务正文。[Academy V1](https://titanbooks.com/70440-starcraft-ghost-academy-volume-1/)与[Spectres](https://www.simonandschuster.com/books/StarCraft-Ghost-Spectres/Nate-Kenyon/Starcraft/9781439172759)只有出版社简介；其他版本继续登记，不能臆造总页数 |
| 阿塔尼斯 | Children、Sacrifice、Reclamation原片；BW与LotV相关任务 | 前后时序、派系冲突、当事人选择与具体结果，原对白定位 | 两份PDF访问受阻；视频仅打开发布页，不声称已取字幕 |
| 阿塔尼斯 | One People完整作品的相关性复核 | 未出现角色的场景也登记；区分参与、收到汇报、作者/他人视角 | 两段已读，不等于35页全部抽取；新增战后时代的映射待集成 |
| 泽拉图 | SC1杀Zasz与Aiur暴露链、BW晶体/拉莎加尔/新主宰/混合体；SC2预见取得与转交 | 原任务定位、责任/意图与当时未知、语言证据、关系变化 | 官方回顾只够骨架；旧手册缓存不够页码；避免把愧疚写成无事实神谕 |
| 泽拉图 | Whispers of Oblivion三任务及LotV开头 | 每任务目标/行动/结果、预见片段、最终警告检查点 | [官方发布说明](https://news.blizzard.com/en-us/article/19913942/play-the-free-whispers-of-oblivion-prologue-today)提供三任务分母与衔接，不含任务原文 |

Wiki在本轮只用于定位任务名/可能来源，例如Domination指向HotS，未把玩家转录当作已核验原对白。未获得原件的精确动作、数值目标、内心、原话一律不填。

## 6. 语言证据与角色差异的落地方法

- 诺娃已读的原格既有简短身份主张，也有正式上下级中请准直言、解释个人判断的段落，可先做“自主性/礼貌直率”的低范围风格特征；不能只写“冷酷刺客”。不同于全局性格定论，需再从任务与其他时期补样本。
- 阿塔尼斯所选原文提供分工命令、信任、自省、对战后问题承认有限性几个场景类型；可以证明角色不必每次都演说或发战术命令。不得把Selendis的内心描写混成他的语言。
- 扎加拉与泽拉图本轮尚无已逐字核对的主战役原对白样本；Hero Week或合作模式台词不顶替这一缺口。其风格字段继续保持低信心作者配置，直到取得相应场景证据。
- 新编mes_example另标Project D演绎，选不同于验收题的场景；只提炼句式/语用/情绪转换，精确原话提问才检索短引文证据。不要让四人共用“威胁→方案→代价”模板。

## 7. 与现有树的关系及接入门禁

现有[扎加拉资料](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/content/characters/zagara-companion-pack-v1.mjs:86)、[诺娃资料](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/content/characters/nova-companion-pack-v1.mjs:85)、[阿塔尼斯资料](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/content/characters/artanis-companion-pack-v1.mjs:82)、[泽拉图资料](/Users/rualoud/Downloads/codex_project/project-d/.worktrees/wave3-playtest/starcraft-tmg-level3/content/characters/zeratul-companion-pack-v1.mjs:86)提供旧facts/关系/时代，不能作为本轮原件抽取数量。本报告只增加研究材料，未覆盖这四个模块。

接入前依次完成：

1. 从本报告机器块读取来源状态，过滤hold；为candidate指定事实复核人，保存证据hash与稳定locator。
2. 将research事件映射到实际scene/claim IDs；任务、分支、知情、记忆和关系有效期分别执行。给摘要能力明确标记，不冒充细节。
3. 按单一来源知识库生成各时代卡。检索需证明窄问取到所需场景且不递归扫全书；source ledger与actual injected receipt可互相反查。
4. 单人事实/故事/失忆题通过，再做跨角色共享事件与隐私题；未读来源不可以生成金标。当前公开的种子与问题不计held-out。
5. 每次封版报告来源范围、已处理单位/受阻单位、场景级缺失、卡与运行时版本、实答首答结果和费用；未通过角色不影响已验角色旧会话。

完成口径仅为“后续四角色的来源与16个候选场景已准备”。尚未取得四角色所有剧情/小说/任务文本，尚未编成完整角色文件，尚未完成付费实答验收。
