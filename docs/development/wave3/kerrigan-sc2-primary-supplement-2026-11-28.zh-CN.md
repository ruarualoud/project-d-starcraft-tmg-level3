# 凯瑞甘SC2时期一手补充：有界检索结果（2026-11-28）

本轮没有取得泽鲁斯、营救雷诺、克哈决战和升华四段的完整发行任务原文，因此新增原生战役场景为0。实际新增可读材料是两条官方编剧场景/关系解释与两条创作语境记录；它们明确标为creator_commentary，不冒充角色对白或全关文本。原36场景报告保持不变。

## 实际取得与可用内容

[官方CreativeDevelopment Q&A Part4](https://news.blizzard.com/en-us/article/7713050/starcraft-ii-creative-development-q-a-part-4)给出查尔具体行动链：女王为了寻找神器派出多数虫群，帝国舰队出现后召回，只有邻近巢群及时返回；作者将决定性胜负归于雷诺使用神器。它比一句净化梗概具体，但仍是作者解释。该文也解释雷诺四年间态度变化与洞穴中的最终选择，不能倒推凯瑞甘知道他的全部内心。

[官方Q&A Part3](https://news.blizzard.com/en-us/article/7646518/starcraft-ii-creative-development-q-a-part-3)补充WoL时期预言的有限含义及蒙斯克保留泰凯斯的风险判断。它们是创作语境与外部计划，不直接生成凯瑞甘私密记忆，也不能覆盖后来发行LotV终章的后续事实。

官方[OpeningCinematic公告](https://news.blizzard.com/en-gb/article/10042809/heart-of-the-swarm-opening-cinematic-revealed)及[2013LaunchPressKit](https://blizzard.gamespress.com/en-GB/StarCraft-II-Heart-of-the-Swarm-2013-Launch-Press-Kit-2)可实际读取。只定位了官方嵌入影片及宣传片资产，没有观看或转录影片；140MB宣传片未下载。公开视频的存在不能代替读取字幕、镜头或发行任务绑定。

## 短篇核对及容易误用的标题

通过[官方ShortStoriesHub](https://news.blizzard.com/en-gb/article/23529006/blizzard-short-stories-hub)的链接，本轮成功用HTTP取得Ascension（779,917字节），读到PartOne的Alarak/Ji’nara/Nuroka/Ma’lash与Rak’Shir对话，另对25个文本流作目标人物名扫描。它讲塔达林升格权力斗争，不是凯瑞甘的终章升华。PDF元数据残留es-MX，实际正文是英文；报告以正文识别作品，不凭元数据标题猜内容。

ChildrenOfTheVoid、SectorSix、ItWillEndInFire三份官方PDF也实际HTTP200取得并作相关名字扫描；没有本轮足以提升的凯瑞甘目标场景。只扫描不能证明她绝不出现，故不把这三篇写成已全文精读或阴性事实。原始PDF和长篇文字只驻留研究内存，没有保存到仓库。

## 四个核心缺口

| 目标 | 本轮取得 | 仍缺原文 |
| --- | --- | --- |
| 泽鲁斯重生 | 官方回顾索引已知；没有新任务正文 | 当地任务/对话/转变片段及发行绑定 |
| 营救雷诺 | 旧角色简介只作索引，不重复计数 | 监狱船目标、动作、结果、救援后交谈 |
| 克哈与蒙斯克 | 官方影片目录可定位，未观看/转录 | 三关任务、平民抉择、宫殿与最终对白 |
| 升华与阿蒙终战 | 排除同名短篇误用 | Ouros、精华转移、交棒、终战及尾声的原始文本 |

搜索返回的玩家Wiki、论坛讨论、用户上传影片或泄漏结局都未用作一手剧情证据。即使论坛在暴雪域名下，也不能把玩家帖子当作官方作者。旧26条与原36场景没有复制进本报告充数。

## 稳定机器数据

```json
{
  "schemaVersion": "kerrigan-sc2-primary-supplement-v1",
  "revision": "stable-bounded-research-2026-11-28",
  "coverageNote": "补充报告，不修改原36场景。严格区分实际任务原文、官方创作解释、宣传目录和未取得。rank是粗粒度知识上界，不是任务进度。",
  "outcome": {
    "newVerifiedNativeCampaignScenes": 0,
    "newOfficialCreatorContextRecords": 2,
    "additionalCreatorCommentaryRecords": 2,
    "coreTargetGaps": 4,
    "newFictionScenesPromoted": 0,
    "existingScenesDuplicated": 0
  },
  "sources": [
    {
      "id": "sc2-creative-qa4",
      "title": "StarCraft II Creative Development Q&A — Part4",
      "url": "https://news.blizzard.com/en-us/article/7713050/starcraft-ii-creative-development-q-a-part-4",
      "publisher": "Blizzard Entertainment",
      "author": "Brian Kindregan",
      "sourceClass": "official_creator_commentary",
      "access": "read_complete_public_article",
      "readScope": "全文三个问答及结尾；特别为查尔兵力/神器问题和雷诺改变态度问题",
      "locatorNote": "问题二：帝国舰队为何能攻入Char；答案内依次为损耗、四年重建、寻找神器、召回、神器决定胜负。问题一：雷诺为何从誓杀到救援。无虚构网页锚点。"
    },
    {
      "id": "sc2-creative-qa3",
      "title": "StarCraft II Creative Development Q&A — Part3",
      "url": "https://news.blizzard.com/en-us/article/7646518/starcraft-ii-creative-development-q-a-part-3",
      "publisher": "Blizzard Entertainment",
      "author": "Brian Kindregan",
      "sourceClass": "official_creator_commentary",
      "access": "read_complete_public_article",
      "readScope": "全文三个问答；主宰控制、孟斯克/泰凯斯安排与预言解读",
      "locatorNote": "问题二：泰凯斯为谁工作；问题三：预言与远见的解释。属于当时作者解释，不是角色对白。"
    },
    {
      "id": "sc2-hots-opening-announcement",
      "title": "Heart of the Swarm Opening Cinematic Revealed",
      "url": "https://news.blizzard.com/en-gb/article/10042809/heart-of-the-swarm-opening-cinematic-revealed",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_announcement",
      "access": "article_read_video_not_watched",
      "readScope": "正文关于神器净化与虫群分散的发布说明；HTML内官方嵌入视频定位，未观看或转录视频",
      "locatorNote": "正文前3段；iframe指向https://www.youtube.com/watch?v=ETGRY_3583c。不把影片未看的镜头写成核实。"
    },
    {
      "id": "sc2-hots-press-kit",
      "title": "StarCraft II: Heart of the Swarm 2013 Launch Press Kit",
      "url": "https://blizzard.gamespress.com/en-GB/StarCraft-II-Heart-of-the-Swarm-2013-Launch-Press-Kit-2",
      "publisher": "Blizzard Entertainment (GamesPress press center)",
      "sourceClass": "official_media_catalog",
      "access": "catalog_html_read_video_not_downloaded",
      "readScope": "附件目录和Vengeance宣传片文件元数据；没有取得四个目标关卡的脚本文本/字幕",
      "locatorNote": "Vengeance trailer附件，视频约140MB，本轮未下载；不保存临时签名下载参数。"
    },
    {
      "id": "sc2-ascension-short",
      "title": "Ascension — Robert Brooks short story",
      "url": "http://media.blizzard.com/sc2/lore/ascension/ascension.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "Robert Brooks",
      "sourceClass": "official_public_fiction",
      "access": "http_200_selected_opening_read_and_name_scan",
      "bytes": 779917,
      "sha256": "26a7d361fc5215dadd788b29c0467677e1db006fce68f940332a8762ac06c022",
      "readScope": "25页PDF；实际读PartOne开头至Ji’nara传达Nuroka挑战Ma’lash的对话，并对25个文本流作人物名线索扫描；未宣称全文精读",
      "locatorNote": "PDF第2–4页/PartOne，Alarak、Ji’nara、Nuroka与Rak’Shir。它不是Kerrigan升华的任务文本。PDF元信息出现es-MX但实际正文为英文，标题与作者以正文为准。"
    },
    {
      "id": "sc2-short-stories-hub",
      "title": "Blizzard Short Stories Hub — StarCraft II",
      "url": "https://news.blizzard.com/en-gb/article/23529006/blizzard-short-stories-hub",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_directory",
      "access": "directory_read",
      "readScope": "Legacy of the Void栏目与其官方PDF链接",
      "locatorNote": "Legacy of the Void下依次ItWillEndInFire/SectorSix/ChildrenOfTheVoid/PerditionsCrossing/Ascension；目录不证明每篇包含Kerrigan。"
    },
    {
      "id": "sc2-story-primer-index",
      "title": "StarCraft Story Primer",
      "url": "https://news.blizzard.com/en-us/article/23331587/starcraft-story-primer",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_recap_index_only",
      "access": "previously_read_reused_as_index",
      "readScope": "Part5与Part6只作时代/任务调查索引；不重复旧摘要算新增场景",
      "locatorNote": "原有研究已使用；不充当逐关原始剧情脚本。"
    },
    {
      "id": "sc2-hots-guide-index",
      "title": "StarCraft II Game Guide Update: HotS Campaign Features",
      "url": "https://news.blizzard.com/en-us/article/8980884/starcraft-ii-game-guide-update-hots-campaign-features",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_guide_announcement",
      "access": "announcement_read_target403",
      "readScope": "公告可读；其旧GameGuide目标https://us.battle.net/sc2/en/game/本轮前次核对403",
      "locatorNote": "仅确认曾有Kerrigan成长指南，不表示拿到战役对白。"
    },
    {
      "id": "sc2-children-void",
      "title": "Children of the Void",
      "url": "http://media.blizzard.com/sc2/lore/children-void/children-void.pdf",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_public_fiction",
      "access": "http200_targeted_name_scan_only",
      "bytes": 863859,
      "sha256": "947c459350c8f53a4b2b757be603edf27665dd3138ccb3a5d610dcec8be42e9f",
      "textStreams": 43,
      "readScope": "通过内置zlib读取可识别PDF文字流，对Kerrigan/QueenOfBlades/Zerus/Ouros/Raynor/Mengsk作目标扫描；未全文精读，不能据无命中证明绝无出现",
      "locatorNote": "仅作相关人物/场景线索扫描，没有在本轮取得足以提升的目标场景。"
    },
    {
      "id": "sc2-sector-six",
      "title": "Sector Six",
      "url": "http://media.blizzard.com/sc2/lore/sector-six/sector-six.pdf",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_public_fiction",
      "access": "http200_targeted_name_scan_only",
      "bytes": 779684,
      "sha256": "70ddf5d6fc86711dc1932e0efc37b68bb2d83b363c2a7a75bca96a3818396542",
      "textStreams": 40,
      "readScope": "通过内置zlib读取可识别PDF文字流，对Kerrigan/QueenOfBlades/Zerus/Ouros/Raynor/Mengsk作目标扫描；未全文精读，不能据无命中证明绝无出现",
      "locatorNote": "扫描命中前部帝国/Moebius背景提及Mengsk；没有据此生成Kerrigan经历。"
    },
    {
      "id": "sc2-end-in-fire",
      "title": "It Will End in Fire",
      "url": "http://media.blizzard.com/sc2/lore/end-in-fire/end-in-fire.pdf",
      "publisher": "Blizzard Entertainment",
      "sourceClass": "official_public_fiction",
      "access": "http200_targeted_name_scan_only",
      "bytes": 710286,
      "sha256": "f8ab5f73f752ac9d5a795e1405bcf6831fc6c3855f0c85707ac714aba5205355",
      "textStreams": 25,
      "readScope": "通过内置zlib读取可识别PDF文字流，对Kerrigan/QueenOfBlades/Zerus/Ouros/Raynor/Mengsk作目标扫描；未全文精读，不能据无命中证明绝无出现",
      "locatorNote": "仅作相关人物/场景线索扫描，没有在本轮取得足以提升的目标场景。"
    }
  ],
  "scenes": [
    {
      "id": "sc2-char-artifact-dispatch-creator-context",
      "kind": "creator_scene_context",
      "status": "verified_official_creator_commentary",
      "canonClass": "official_creator_commentary",
      "titleZh": "查尔：为寻找神器分散兵力，入侵出现后召回",
      "work": "Wings of Liberty — Char finale, author explanation",
      "era": "rank40,神器净化前",
      "knownFromRank": 40,
      "spoilerRank": 50,
      "checkpoint": "wol-char-finale",
      "participants": [
        "Kerrigan",
        "Zerg broods",
        "Dominion fleet",
        "Raynor"
      ],
      "goalZh": "编剧解释女王认为神器比入侵更危险，因此优先寻找神器碎片。",
      "actionZh": "把多数虫群派离查尔寻找碎片；帝国舰队出现后召回。",
      "obstacleZh": "只有邻近巢群及时返回，其他仍在路上。",
      "outcomeZh": "作者将最终胜负归于雷诺使用神器，不能仅以舰队强度解释。",
      "facts": [
        {
          "id": "char-dispatch-risk",
          "claimZh": "她把多数虫群派离查尔寻找神器碎片，把神器判断为更危险的威胁。",
          "claimClass": "creator_commentary",
          "sourceIds": [
            "sc2-creative-qa4"
          ],
          "locators": [
            {
              "sourceId": "sc2-creative-qa4",
              "locator": "问题二答案，四年后的帝国舰队段落及其后“calculated risk”段落"
            }
          ],
          "nativeGameDialogue": false
        },
        {
          "id": "char-limited-recall",
          "claimZh": "舰队出现后她召回虫群，但只有邻近巢群及时返回，其余仍在路上。",
          "claimClass": "creator_commentary",
          "sourceIds": [
            "sc2-creative-qa4"
          ],
          "locators": [
            {
              "sourceId": "sc2-creative-qa4",
              "locator": "问题二答案，召回虫群段落及下一段开头"
            }
          ],
          "nativeGameDialogue": false
        },
        {
          "id": "char-artifact-outcome",
          "claimZh": "编剧解释普通入侵并未决定胜局，雷诺使用神器才改变结果。",
          "claimClass": "creator_commentary",
          "sourceIds": [
            "sc2-creative-qa4"
          ],
          "locators": [
            {
              "sourceId": "sc2-creative-qa4",
              "locator": "问题二答案最后一段"
            }
          ],
          "nativeGameDialogue": false
        }
      ],
      "characterKnowledgeZh": "作者明确赋予她对神器危险的判断与下达派遣/召回命令的行动；未提供角色当场完整说法。",
      "knowledgeLimitZh": "没有取得原任务、对白触发或事后讲述，不能伪造她对所有返航巢群、敌方私下计划的精确记忆。",
      "roleMemoryEligible": false,
      "runtimeUseNote": "可作为带来源的作者背景解释；若需第一人称角色记忆，先补任务原文/人物知情桥接，不能冒充新发现台词。"
    },
    {
      "id": "sc2-char-raynor-choice-creator-context",
      "kind": "creator_relationship_context",
      "status": "verified_official_creator_commentary",
      "canonClass": "official_creator_commentary",
      "titleZh": "雷诺的变化：四年间隔与查尔的最终选择",
      "work": "Wings of Liberty — author explanation",
      "era": "rank40–50",
      "knownFromRank": 50,
      "spoilerRank": 50,
      "checkpoint": "post-char-artifact",
      "participants": [
        "Raynor",
        "Kerrigan",
        "Tychus"
      ],
      "goalZh": "解释雷诺为何从BW时期的誓杀走向拯救。",
      "actionZh": "作者强调四年间情绪与失落发生变化；到洞穴时雷诺已作出选择。",
      "obstacleZh": "他过去遭背叛的愤怒并未因叙事需要而被宣布不存在。",
      "outcomeZh": "最终保护凯瑞甘、射杀泰凯斯是作者解释的选择收束。",
      "facts": [
        {
          "id": "raynor-four-year-evolution",
          "claimZh": "作者把雷诺的变化联系到四年反思、女王沉寂及他对失去莎拉的执念，不把情绪视为停在BW结尾。",
          "claimClass": "creator_commentary",
          "sourceIds": [
            "sc2-creative-qa4"
          ],
          "locators": [
            {
              "sourceId": "sc2-creative-qa4",
              "locator": "问题一答案，四年间隔至失落/酒精段落"
            }
          ],
          "nativeGameDialogue": false
        },
        {
          "id": "raynor-cave-commitment",
          "claimZh": "编剧认为到洞穴面对泰凯斯和凯瑞甘时，雷诺已决定承担保护她的代价。",
          "claimClass": "creator_commentary",
          "sourceIds": [
            "sc2-creative-qa4"
          ],
          "locators": [
            {
              "sourceId": "sc2-creative-qa4",
              "locator": "问题一答案开头，讨论Tychus的段落"
            }
          ],
          "nativeGameDialogue": false
        }
      ],
      "characterKnowledgeZh": "这是关于雷诺的作者解释；凯瑞甘可以经历救援，但没有证据让她当时知道他四年间每次反思。",
      "knowledgeLimitZh": "不推导雷诺从来没有因菲尼克斯愤怒、不推导他原谅全部暴行，也不提前给她营救雷诺之后的对话。",
      "roleMemoryEligible": false,
      "runtimeUseNote": "用于关系连续性与避免“始终仇敌/始终甜蜜”的开发者检查；不自动注入为她的私密见闻。"
    }
  ],
  "commentaryRecords": [
    {
      "id": "sc2-prophecy-conditional-author-explanation",
      "status": "verified_official_creator_commentary",
      "claimClass": "creator_commentary",
      "sourceIds": [
        "sc2-creative-qa3"
      ],
      "summaryZh": "作者说明WoL的预言与主宰异象并不等于宣布凯瑞甘天生是救世主；抵抗黑暗之声的能力与可能性不应写成她当时已知自己必将升华。",
      "locator": "问题三答案，最后两段（预言内容、主宰异象、能抵抗黑暗之声的领袖）",
      "knowledgeBoundary": "这是WoL创作语境，不能覆盖LotV发行终章已实际发生的后续；也不能把作者解释当角色亲耳听到。",
      "roleMemoryEligible": false
    },
    {
      "id": "sc2-mengsk-tychus-external-plan-context",
      "status": "verified_official_creator_commentary",
      "claimClass": "creator_commentary",
      "sourceIds": [
        "sc2-creative-qa3"
      ],
      "summaryZh": "作者解释蒙斯克保留泰凯斯这张牌，因为他面临虫群与神器等更大风险；“MediaBlitz”未立即改变该安排。",
      "locator": "问题二答案，解释MediaBlitz时机与孟斯克风险判断的段落",
      "knowledgeBoundary": "属于孟斯克私下判断；没有证据表明当时凯瑞甘知道该交易和所有指令。",
      "roleMemoryEligible": false
    }
  ],
  "gaps": [
    {
      "id": "zerus-primary-mission-gap",
      "targetZh": "泽鲁斯重生",
      "eraRank": 60,
      "status": "primary_mission_text_not_obtained",
      "existingIndex": [
        "sc2-story-primer-index"
      ],
      "obtainedZh": "只有已知官方回顾层索引；本轮没有取得新的发行任务正文。",
      "missingZh": "泽鲁斯当地任务简报、Shondar/原生虫群对话、转变过程的发行脚本及其任务绑定；不能用Wiki转录或宣传片猜完整内容。",
      "scenePromotionAllowed": false
    },
    {
      "id": "raynor-rescue-primary-mission-gap",
      "targetZh": "营救雷诺",
      "eraRank": 60,
      "status": "primary_mission_text_not_obtained",
      "existingIndex": [
        "sc2-story-primer-index"
      ],
      "obtainedZh": "旧官方角色简介存在救援梗概，但本轮不重复计入新增场景。",
      "missingZh": "监狱船任务目标、登船/战斗/找到雷诺的具体过程及救援后对话的原始任务或官方文本。",
      "scenePromotionAllowed": false
    },
    {
      "id": "korhal-mengsk-primary-mission-gap",
      "targetZh": "克哈决战与蒙斯克之死",
      "eraRank": 60,
      "status": "primary_mission_text_not_obtained",
      "existingIndex": [
        "sc2-story-primer-index"
      ],
      "obtainedZh": "官方launch presskit仅定位宣传影片；140MB影片没有下载、观看或转录。",
      "missingZh": "克哈三关、对平民与瓦伦里安的抉择、宫殿遭遇与最终对白的发行任务/电影文本；未验证用户上传“原结局/泄漏结局”的版本。",
      "scenePromotionAllowed": false
    },
    {
      "id": "ascension-primary-mission-gap",
      "targetZh": "升华与对阿蒙终战",
      "eraRank": 80,
      "status": "primary_mission_text_not_obtained",
      "existingIndex": [
        "sc2-story-primer-index"
      ],
      "obtainedZh": "官方短篇Ascension已取得并读开头，但确认其主角是Alarak；不属于该目标。",
      "missingZh": "LotV终章、Ouros揭示与精华转移、Zagara接棒、最终战斗及尾声的发行任务/电影原文和时序绑定。",
      "scenePromotionAllowed": false
    }
  ],
  "readAudit": {
    "officialSearchBatches": 4,
    "publicFictionPdfsDownloaded": 4,
    "downloadedPdfBytes": 3133746,
    "gameClientPayloadDownloadedThisSupplement": 0,
    "modelCalls": 0,
    "rawPdfsSaved": false,
    "fullCopyrightTextSaved": false,
    "serviceChanged": false
  },
  "exclusions": [
    "搜索引擎返回的玩家Wiki、用户上传过场与论坛讨论不作为核实依据。",
    "域名属于blizzard.com的玩家论坛仍然是用户内容，不升级为官方剧情。",
    "官方PDF可访问并完成关键词扫描，不等于整篇精读或证明无角色出现。",
    "影片通过官方文章嵌入，只确认来源；未观看、未取得字幕时不生成镜头或对白事实。",
    "Ascension是同名短篇，其内容不能根据标题冒充Kerrigan升华。",
    "不以旧26条/原36场景重复增加新语料数量。"
  ],
  "nextAcquisitionRequirement": "若继续取得四个目标的完整战役原文，需要另行定位公开官方发行客户端的任务/电影本地化文本与发布绑定，或用户合法提供相应游戏导出；不以无证转录代替。"
}
```

## 阅读与实现边界

JSON的scenes是作者解释记录，不是新取得的原生游戏场景，均roleMemoryEligible=false；适合做来源清晰的开发者检查。若要把其中行动改写为第一人称人物记忆，仍需主线程核对知识桥接与任务边界。未获四段原文时，应保留原有高层事实与未知，不生成精确对白、隐秘想法或虚构战斗细节。

本轮完成一轮有界检索（4组搜索，以及确定链接的官方页面/4份PDF读取），停止继续撒网。没有下载新增游戏客户端payload，没有安装依赖、调用模型、读取房间/Key或修改服务/代码/TASKS/Git。下一步若继续采集，需要定位官方发行客户端的任务与电影本地化资源，并像SC1那样核对版本、发布路由和实际触发；这一项尚未完成。
