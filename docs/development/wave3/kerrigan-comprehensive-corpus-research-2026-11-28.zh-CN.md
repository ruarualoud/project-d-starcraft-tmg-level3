# 凯瑞甘完整语料研究（2026-11-28）

> 当前状态：本轮研究交付已稳定。36个原创场景、68条可定位事实、35个来源记录；其中10关由本代理直接解压，另2关读取共同代理公开收据（只将terran11在场内容加入场景）。这是覆盖有明确边界的一手语料阶段交付，不是全小说、全任务已读完。

本轮不再把人物简介当作完整技能书：直接读取任务简报、实际触发对白、目标与成功条件，分别记录命令、执行反馈、知识边界与失败认知。rank沿用10幽灵／20主宰感染／30BroodWar独立女王／40自由之翼神器前／50净化后／60原生女王虫群之心／70虚空之遗升华前／80终章；它们是时代知识上界，精确防越界还需checkpoint。

## 原始游戏文本：来源与可复查方法

官方公开旧版客户端入口：[Blizzard legacy downloader](https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN)，返回2,747,082字节stub。只解析其内嵌bencoded分片元数据，不执行安装器。对应StarCraft 1.15.2 enUS Installer，整体1,311,270,292字节；本轮额外客户端payload仅9,961,472字节（38个256KiB分片），均与stub内嵌SHA1比对成功。签名cookie只在内存中使用；未保存stub、分片、完整CHK或长篇对白。

公开收据记录十份解压CHK的SHA256、资源路径、section偏移、选定STR哈希与MBRF/TRIG动作定位。所有字节偏移从0开始；STR ID、trigger/action序号从1开始。脚本明确硬编码核验过的1.15.2容器头与目标哈希，版本改变时会拒绝继续。当前报告基于函数已实际解压成功的结果；新保存的独立脚本尚未另行联网重跑。

MPQ算法核对：[StormLib原始实现](https://raw.githubusercontent.com/ladislav-zezula/StormLib/master/src/SBaseCommon.cpp)。PKWARE DCL解码依据：[Mark Adler blast.c](https://raw.githubusercontent.com/madler/zlib/master/contrib/blast/blast.c) 与 [许可](https://raw.githubusercontent.com/madler/zlib/master/contrib/blast/blast.h)，保留署名，脚本是标明修改的JavaScript适配。DCL参考向量00048224258f807f已解为AIAIAIAIAIAIA，各CHK长度、sections与目标位置一致。格式算法来源并非剧情来源；剧情证据是官方分发的游戏资源。

注意：不是地图的每个STR都被运行路径引用。这里只采用能定位到MBRF/TRIG动作的台词；未引用的备用／旧版本字符串不作为已发生剧情。触发包含的目标不能自动提升为完成事实；成功分支的报告只能证明游戏设定的该分支内容。没有任何真实房间或玩家日志参与研究。

## 可读取的机器数据（稳定交付）

```json
{
  "schemaVersion": "kerrigan-primary-scene-research-v1",
  "revision": "stable-primary-sc1-bw-public-excerpts-2026-11-28",
  "coverageNote": "时代rank为粗粒度知识上界，不等同精确任务进度；checkpoint提供本轮具体关卡边界。脚本目标、命令、条件和成功报告分开。未实际游玩，未知玩家完成过程。默认rank60仍需避免未到达checkpoint的历史前移。",
  "sources": [
    {
      "id": "sc1-chk-terran05",
      "title": "StarCraft terran05 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\terran\\terran05\\staredit\\scenario.chk",
      "sha256": "35cd98bc0590c0f36e5d8f75e41a29b254db2d6cf8dec5480e6ffd7602609829",
      "bytes": 159465,
      "readScope": "MBRF/TRIG引用的选定STR及胜利触发；没有宣称重放或全部分支验证",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-zerg04",
      "title": "StarCraft zerg04 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\zerg\\zerg04\\staredit\\scenario.chk",
      "sha256": "535c6d75f4225224abf36965627d7e7889c3e3b245a97d95843933d5cfb9de2a",
      "bytes": 135836,
      "readScope": "MBRF/TRIG引用的选定STR及胜利触发；没有宣称重放或全部分支验证",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-zerg05",
      "title": "StarCraft zerg05 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\zerg\\zerg05\\staredit\\scenario.chk",
      "sha256": "d758f917aebef2775b76bf90a5637fc7308ef4540334b05567e3c0caa6666e45",
      "bytes": 270128,
      "readScope": "MBRF/TRIG引用的选定STR及胜利触发；没有宣称重放或全部分支验证",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-zerg06",
      "title": "StarCraft zerg06 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\zerg\\zerg06\\staredit\\scenario.chk",
      "sha256": "f441dcbdc4878d16a0e71790464d9ef8d677aad0c85e2463d0fa4ff2616af1f1",
      "bytes": 205451,
      "readScope": "MBRF/TRIG引用的选定STR及胜利触发；没有宣称重放或全部分支验证",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-zerg08",
      "title": "StarCraft zerg08 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\zerg\\zerg08\\staredit\\scenario.chk",
      "sha256": "ea8af2d5458e5c27ad53419a80420f32619c60a7830eefd4742b767f3dc0cac2",
      "bytes": 277038,
      "readScope": "MBRF/TRIG引用的选定STR及胜利触发；没有宣称重放或全部分支验证",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-expzerg03",
      "title": "Brood War expzerg03 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\expzerg\\zerg03\\staredit\\scenario.chk",
      "sha256": "3d4db669c12a60a60ee7edcebcaf77ebc79fd2e30e2418dc37dcb2701efa8eb2",
      "bytes": 262262,
      "readScope": "选定MBRF/TRIG剧情与成功路径，不等于重放所有分支",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-expzerg05",
      "title": "Brood War expzerg05 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\expzerg\\zerg05\\staredit\\scenario.chk",
      "sha256": "cd85a53ed3c9345dd4f8987421b5709d8bf87faa7d038fe149790151c70ac6b9",
      "bytes": 346740,
      "readScope": "选定MBRF/TRIG剧情与成功路径，不等于重放所有分支",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-expzerg08",
      "title": "Brood War expzerg08 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\expzerg\\zerg08\\staredit\\scenario.chk",
      "sha256": "22ac125001ebb5835a697f3186160d3bdfd2de8913e24ff9eb3adb25ba41423a",
      "bytes": 303375,
      "readScope": "选定MBRF/TRIG剧情与成功路径，不等于重放所有分支",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-expzerg09",
      "title": "Brood War expzerg09 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\expzerg\\zerg09\\staredit\\scenario.chk",
      "sha256": "f7987c26f0b990d5b13e3e5dbd0f3788d11cf8bbe67c73aa5904bdbfc591b9a9",
      "bytes": 234281,
      "readScope": "选定MBRF/TRIG剧情与成功路径，不等于重放所有分支",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-chk-expzerg10",
      "title": "Brood War expzerg10 original scenario.chk",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_installer_piece_verified",
      "resource": "campaign\\expzerg\\zerg10\\staredit\\scenario.chk",
      "sha256": "856026e96c23b5080bfb11a185fb86bdb8accf4f46c4113bfd3588192d97fbc4",
      "bytes": 440582,
      "readScope": "选定MBRF/TRIG剧情与成功路径，不等于重放所有分支",
      "receipt": "build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-manual",
      "title": "StarCraft manual",
      "url": "http://ftp.blizzard.com/pub/misc/StarCraft.PDF",
      "publisher": "Blizzard Entertainment",
      "access": "public_official_pdf_read_selected_pages",
      "readScope": "印刷页92 Sarah Kerrigan人物条目；没有宣称通读128个文本流",
      "locatorNote": "以印刷页码和Sarah Kerrigan小标题定位，不把PDF流序号当页码",
      "bytes": 12182955,
      "sha256": "ff92ca447c44264d3dabcbc884528c632d209bbc8a0f9d2e13a59066ea8cb3fd"
    },
    {
      "id": "wol-manual",
      "title": "StarCraft II: Wings of Liberty manual",
      "url": "http://dist.blizzard.com.edgesuite.net/sc2/WoL_enSG_Manual.pdf",
      "publisher": "Blizzard Entertainment",
      "access": "public_official_pdf_read_selected_pages",
      "readScope": "印刷页7–12、17–18历史回顾；不是SC2任务对白",
      "locatorNote": "First Contact/The Great Betrayal/An Unlikely Ally/Destruction of the Psi Disrupter/The Ascension；最后标题指BW称霸，不是终章升华",
      "bytes": 3052907,
      "sha256": "ff6c41b3ef3c1227b1126e59de62f16fc253bb682defaeac6cb1cb769556d635"
    },
    {
      "id": "hope-vengeance",
      "title": "Kerrigan: Hope and Vengeance",
      "url": "http://media.blizzard.com/sc2/media/blizzard-comics/issue/0/en-us/kerrigan-hope-and-vengeance-en-us.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "Cameron Dayton; art Zoddd",
      "access": "public_official_comic_fully_viewed",
      "readScope": "10个PDF页全部逐页看图：封面、版权制作页、8页故事",
      "locatorNote": "PDF页3=故事页1；本报告定位均注明PDF页，避免把封面计数混为故事页",
      "bytes": 6494664,
      "sha256": "a047f4754cfbf6bfba7c649ac7fe7193008682bf4d4966c499c562cd23e5054d"
    },
    {
      "id": "flashpoint-ch1",
      "title": "StarCraft II: Flashpoint — publisher excerpt Chapter One",
      "url": "https://www.simonandschuster.com/books/StarCraft-II-Flashpoint/Christie-Golden/Starcraft/9781668283776",
      "publisher": "Simon & Schuster",
      "author": "Christie Golden",
      "access": "legal_publisher_excerpt_read_chapter_one",
      "readScope": "仅出版社在线Chapter One（Year2504），未读整本",
      "locatorNote": "Excerpt > Chapter One；再版商品日期不等于原始出版年"
    },
    {
      "id": "teacher",
      "title": "The Teacher",
      "url": "http://media.blizzard.com/sc2/lore/the-teacher/the-teacher-enGB.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "Matthew Maxwell",
      "access": "public_official_full_text_available_selected_passages_read",
      "readScope": "开端背景与结尾印刷页31–32凯瑞甘段落；不是全文已精读",
      "locatorNote": "DrLoew结局及凯瑞甘通过Thys虫群感知的段落",
      "bytes": 538655,
      "sha256": "a582ce48c35ce852898e25e8d2cf49b50033252bd34fad385190ec93be470b1c"
    },
    {
      "id": "in-dark",
      "title": "In the Dark",
      "url": "http://media.blizzard.com/sc2/lore/in-the-dark/in-the-dark.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "David Gerrold",
      "access": "public_official_full_text_available_selected_passages_read",
      "readScope": "核对Lassatar关于女王控制的判断及后来发现隔绝虫群的段落；非全篇精读",
      "locatorNote": "先前推测与后来确认不可合并为女王全知",
      "bytes": 782517,
      "sha256": "296e584df61642983b9e563114794b27ce1a483270ede608ca6554381386c061"
    },
    {
      "id": "in-blood",
      "title": "In the Blood",
      "url": "http://media.blizzard.com/sc2/lore/in-the-blood/in-the-blood.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "Matt Burns",
      "access": "public_official_full_text_available_name_scan_only",
      "readScope": "19个文本流只做姓名线索扫描；不作为凯瑞甘剧情正证，也不以无命中证明绝无登场",
      "locatorNote": "只是可用背景语料入口",
      "bytes": 430735,
      "sha256": "dad7b8e07eb09ec54e5f58eb201b1c154428081541cb226debcfdd5c26e4bb17"
    },
    {
      "id": "blind-devil",
      "title": "Operation Blind Devil",
      "url": "https://bnetcmsus-a.akamaihd.net/cms/page_media/NMO9HR5UFPOI1597169961975.pdf",
      "publisher": "Blizzard Entertainment",
      "author": "Cassandra Rose Clarke",
      "access": "public_official_full_text_available_selected_passages_read",
      "readScope": "PDF页11–19、27–36凯瑞甘/阿巴瑟/断角相关段落及结尾；帝国完整档案中段未逐字精读",
      "locatorNote": "PDF元标题Spiritual Journal不是作品标题；正文及官方公告明确Operation Blind Devil。页码按PDF顺序。准确战役任务时间未证实"
    },
    {
      "id": "blind-devil-announcement",
      "title": "Short Story: Operation Blind Devil",
      "url": "https://news.blizzard.com/en-gb/article/23497932/short-story-operation-blind-devil",
      "publisher": "Blizzard Entertainment",
      "access": "official_announcement_read",
      "readScope": "公告、合法书摘与直链PDF。2020十周年系列",
      "locatorNote": "此公告link0实际跳转本报告blind-devil PDF"
    },
    {
      "id": "short-story-directory",
      "title": "New StarCraft Short Story: In the Dark",
      "url": "https://news.blizzard.com/en-us/article/9643713/new-starcraft-short-story-in-the-dark",
      "publisher": "Blizzard Entertainment",
      "access": "official_announcement_read",
      "readScope": "公布InTheDark并列TheTeacher等短篇目录",
      "locatorNote": "目录确证作品/作者，不代替每篇剧情提取"
    },
    {
      "id": "hero-week-catalog",
      "title": "Kerrigan Hero Week — related content bibliography",
      "url": "https://news.blizzard.com/en-us/article/15396162/kerrigan-hero-week",
      "publisher": "Blizzard Entertainment",
      "access": "official_bibliography_read",
      "readScope": "相关作品目录与原人物背景；本轮不重复旧26条摘要充数",
      "locatorNote": "小说书名在目录中不表示正文读过"
    },
    {
      "id": "queen-archives",
      "title": "Galaxy Archives: StarCraft: Queen of Blades",
      "url": "https://news.blizzard.com/en-gb/article/9976336/galaxy-archives-starcraft-queen-of-blades",
      "publisher": "Blizzard Entertainment",
      "access": "official_novel_catalog_summary_read",
      "readScope": "官方简介：Jim/Horner在LibertyCrusade后数周赴Char、遇变形后的Sarah；不是小说全文",
      "locatorNote": "只能用于作品覆盖与故事大致范围"
    },
    {
      "id": "uprising-catalog",
      "title": "Starcraft: Uprising — Google Books publisher-supplied metadata/TOC",
      "url": "https://books.google.com/books/about/Starcraft_Uprising.html?id=_XTTwdAsZjAC",
      "publisher": "Simon & Schuster (metadata hosted Google Books)",
      "author": "Micky Neilson",
      "access": "publisher_catalog_and_toc_read_not_story",
      "readScope": "出版元数据及7章目录，180页；未读小说章节",
      "locatorNote": "目录定位可用，小说细节待合法正文"
    },
    {
      "id": "liberty-catalog",
      "title": "Starcraft: Liberty's Crusade — Google Books publisher-supplied metadata/TOC",
      "url": "https://books.google.com/books?id=_hy11woJmtMC",
      "publisher": "Simon & Schuster (metadata hosted Google Books)",
      "author": "Jeff Grubb",
      "access": "publisher_catalog_and_toc_read_not_story",
      "readScope": "2001版272页、19个章节/section起始页，未读小说正文",
      "locatorNote": "简介内名字与剧情不能反向补写完整小说"
    },
    {
      "id": "queen-author-qa",
      "title": "Starcraft: Queen of Blades Q&A Transcript — Aaron Rosenberg",
      "url": "https://www.gosugamers.net/starcraft/features/36212-starcraft-queen-of-blades-q-a-transcript",
      "publisher": "GosuGamers (author interview transcript)",
      "author": "Aaron Rosenberg interview answers",
      "access": "author_primary_statement_third_party_host_read",
      "readScope": "作者本人谈授权、Metzen审核、Raynor视角、Char时空及不包含Tassadar最终牺牲",
      "locatorNote": "作者创作评论为creator_commentary，不冒充暴雪官网或小说正文"
    },
    {
      "id": "hots-game-guide-announcement",
      "title": "StarCraft II Game Guide Update: HotS Campaign Features",
      "url": "https://news.blizzard.com/en-us/article/8980884/starcraft-ii-game-guide-update-hots-campaign-features",
      "publisher": "Blizzard Entertainment",
      "access": "official_announcement_read_target403",
      "readScope": "确认Kerrigan成长/进化指南曾公开；旧us.battle.net/sc2/en/game/本轮403",
      "locatorNote": "不能据公告声明实际任务对白已抓取"
    },
    {
      "id": "story-primer",
      "title": "StarCraft Story Primer",
      "url": "https://news.blizzard.com/en-us/article/23331587/starcraft-story-primer",
      "publisher": "Blizzard Entertainment",
      "access": "official_recap_read",
      "readScope": "八时代高层史实骨架；不替代关卡细节",
      "locatorNote": "网页终章用语对地点有高度压缩；需原始任务进一步校验，不添微观地点细节"
    },
    {
      "id": "comics-hub",
      "title": "Blizzard Comics Hub",
      "url": "https://news.blizzard.com/en-gb/article/21902178/blizzard-comics-hub",
      "publisher": "Blizzard Entertainment",
      "access": "official_catalog_read_legacy_link_unavailable",
      "readScope": "官方漫画目录；旧入口失效，PDF另取官方媒体源",
      "locatorNote": "目录本身不是故事正文证据"
    },
    {
      "id": "campaign-route-tables",
      "title": "Official 1.15.2 mapdata.tbl/dat campaign registration",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "access": "official_legacy_assets_static_verified",
      "readScope": "Common/StarDat and BrooDat mapdata.tbl/dat, plus static PC/StarCraft.exe resource filenames; no executable run",
      "locatorNote": "Public manifest campaignRouting.tables and maps[].canonLinkage; PyMS CampaignDAT.py consulted for format only"
    },
    {
      "id": "sc1-shared-terran11",
      "title": "StarCraft terran11 shared primary extraction",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "resource": "campaign\\terran\\terran11\\staredit\\scenario.chk",
      "bytes": 176258,
      "sha256": "1b55e907af8c4c5c6c5e0adcc775b8fe82e263d7afb9eba70ded40d11d5e412c",
      "access": "shared_primary_extraction_receipt_reviewed",
      "readScope": "共同代理原文提取，本代理读脱敏receipt与其原创事实，不冒充独立解压。terran12凯瑞甘不在场，不提升为她的私密记忆。",
      "receipt": "build/playtest-web/corpus-extraction/raynor-sc1-tarsonis-extra-public-manifest-2026-11-28.json"
    },
    {
      "id": "sc1-shared-terran12",
      "title": "StarCraft terran12 shared primary extraction",
      "url": "https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN",
      "publisher": "Blizzard Entertainment",
      "resource": "campaign\\terran\\terran12\\staredit\\scenario.chk",
      "bytes": 205202,
      "sha256": "2a3efca711b5a75ffd0ea569802fe0bd4dbfcfbfa0b0f308d897c0dca698fd7d",
      "access": "shared_primary_extraction_receipt_reviewed",
      "readScope": "共同代理原文提取，本代理读脱敏receipt与其原创事实，不冒充独立解压。terran12凯瑞甘不在场，不提升为她的私密记忆。",
      "receipt": "build/playtest-web/corpus-extraction/raynor-sc1-tarsonis-extra-public-manifest-2026-11-28.json"
    },
    {
      "id": "short-stories-hub",
      "title": "Blizzard Short Stories Hub — StarCraft II",
      "url": "https://news.blizzard.com/en-gb/article/23529006/blizzard-short-stories-hub",
      "publisher": "Blizzard Entertainment",
      "access": "official_directory_read",
      "readScope": "Legacy/HotS/WoL栏目及PDF直链目录；仅目录，不宣称每篇已读"
    },
    {
      "id": "evolution-announcement",
      "title": "New StarCraft Novel: Evolution",
      "url": "https://news.blizzard.com/en-us/article/20325207/new-starcraft-novel-evolution-coming-in-november-pre-order-now",
      "publisher": "Blizzard Entertainment",
      "access": "official_announcement_read",
      "readScope": "作者TimothyZahn与后LotV故事范围；链接的3页合法摘录另列，未读全书"
    },
    {
      "id": "evolution-excerpt",
      "title": "StarCraft: Evolution — official excerpt",
      "url": "https://bnetcmsus-a.akamaihd.net/cms/content_entry_media/p6/P6YTCXYYD7M81476404018333.pdf",
      "publisher": "Blizzard Entertainment / Del Rey",
      "author": "Timothy Zahn",
      "access": "official_legal_excerpt_read",
      "readScope": "3页Tanya/Ulavu/Erin等战斗片段；此书摘不含凯瑞甘现场，不生成凯瑞甘记忆"
    },
    {
      "id": "evolution-context",
      "title": "Six Reasons Why StarCraft: Evolution Will Be a Must-Read",
      "url": "https://news.blizzard.com/en-us/article/20339968/six-reasons-why-starcraft-evolution-will-be-a-must-read",
      "publisher": "Blizzard Entertainment",
      "access": "official_announcement_read",
      "readScope": "确认扎加拉继任、阿巴瑟与凯瑞甘相关揭示存在；未把营销介绍当读到揭示内容"
    }
  ],
  "scenes": [
    {
      "id": "sc1-antiga-briefing",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode I: Rebel Yell",
      "mission": "terran05",
      "titleZh": "安提加：介绍凯瑞甘并分派革命任务",
      "knownFromRank": 10,
      "spoilerRank": 10,
      "checkpoint": "terran05",
      "participants": [
        "Kerrigan",
        "Raynor",
        "Mengsk",
        "Commander"
      ],
      "facts": [
        {
          "id": "antiga-introduction",
          "claimZh": "蒙斯克向指挥官与雷诺介绍副手凯瑞甘；她的在场身份是克哈之子军官。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 10,
              "stringId": 698,
              "byteOffset": 150691
            }
          ]
        },
        {
          "id": "antiga-intelligence",
          "claimZh": "凯瑞甘已完成侦察，报告安提加接近起义，杜克的阿尔法中队已经部署。她知道的是当时的侦察与敌军情况。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 13,
              "stringId": 697,
              "byteOffset": 150787
            }
          ]
        },
        {
          "id": "antiga-orders",
          "claimZh": "蒙斯克命令指挥官解放殖民地，由凯瑞甘处理杜克的军官；简报目标要求她到达当地指挥中心并保护两位英雄。",
          "claimType": "order_and_objective",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 701,
              "byteOffset": 150403
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 15,
              "stringId": 696,
              "byteOffset": 150851
            }
          ]
        }
      ],
      "limitsZh": [
        "军官处理与到达地点是命令，不据此声称玩家已经完成。此时人物不能知道塔桑尼斯背叛。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 7,
        "tblByteOffset": 262,
        "datIndex": 6,
        "datByteOffset": 24,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "T5) The Antigan Revolt"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 3,
            "action": 1,
            "stringId": 15
          },
          {
            "trigger": 12,
            "action": 5,
            "stringId": 16
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-antiga-first-meeting",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode I: Rebel Yell",
      "mission": "terran05",
      "titleZh": "安提加：与雷诺初遇时的读心摩擦",
      "knownFromRank": 10,
      "spoilerRank": 10,
      "checkpoint": "terran05",
      "participants": [
        "Kerrigan",
        "Raynor"
      ],
      "facts": [
        {
          "id": "antiga-read-thought",
          "claimZh": "凯瑞甘先报告侦察情况，随即对雷诺未说出口的轻浮念头发怒；雷诺以自己没有说话辩解，她指出他正在想。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 18,
              "stringId": 717,
              "byteOffset": 119739
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 19,
              "stringId": 716,
              "byteOffset": 119771
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 20,
              "stringId": 715,
              "byteOffset": 119803
            }
          ]
        },
        {
          "id": "antiga-return-to-work",
          "claimZh": "雷诺意识到她能读心，短暂惊讶后把谈话拉回任务。互动呈现初识时的摩擦与职业节奏。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 21,
              "stringId": 714,
              "byteOffset": 119835
            }
          ]
        }
      ],
      "limitsZh": [
        "该场景没有恋爱表白，不能把“后来相爱”前移到初遇这一刻。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 7,
        "tblByteOffset": 262,
        "datIndex": 6,
        "datByteOffset": 24,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "T5) The Antigan Revolt"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 3,
            "action": 1,
            "stringId": 15
          },
          {
            "trigger": 12,
            "action": 5,
            "stringId": 16
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-antiga-mission-progress",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode I: Rebel Yell",
      "mission": "terran05",
      "titleZh": "安提加：隐形限制、地方联络与后续战斗目标",
      "knownFromRank": 10,
      "spoilerRank": 10,
      "checkpoint": "terran05",
      "participants": [
        "Kerrigan",
        "Raynor",
        "Antigan rebels",
        "Advisor"
      ],
      "facts": [
        {
          "id": "antiga-detector",
          "claimZh": "凯瑞甘明确提醒导弹塔能够侦测隐形，建议先摧毁它们；她没有把自己的隐形描述为绝对隐身。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 6,
              "action": 5,
              "stringId": 602,
              "byteOffset": 121723
            }
          ]
        },
        {
          "id": "antiga-local-support",
          "claimZh": "进入后续剧情触发时，她报告当地工作已经完成，安提加人准备提供支持；当地陆战队员表达反抗联邦的意愿。",
          "claimType": "scripted_progress_report",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 14,
              "stringId": 18,
              "byteOffset": 136411
            },
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 15,
              "stringId": 19,
              "byteOffset": 136443
            }
          ]
        },
        {
          "id": "antiga-counterattack",
          "claimZh": "顾问警告敌军打击部队到来，凯瑞甘作出简短反应，任务目标随之更新为攻击敌军基地。",
          "claimType": "warning_and_objective",
          "sourceIds": [
            "sc1-chk-terran05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 22,
              "stringId": 20,
              "byteOffset": 136667
            },
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 23,
              "stringId": 22,
              "byteOffset": 136699
            },
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 26,
              "stringId": 23,
              "byteOffset": 136795
            }
          ]
        }
      ],
      "limitsZh": [
        "脚本报告属于剧情分支文本；本研究未运行战役，不知道任何真实玩家是否触发、用什么兵力或付出什么损失。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 7,
        "tblByteOffset": 262,
        "datIndex": 6,
        "datByteOffset": 24,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "T5) The Antigan Revolt"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 3,
            "action": 1,
            "stringId": 15
          },
          {
            "trigger": 12,
            "action": 5,
            "stringId": 16
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-char-chrysalis",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg04",
      "titleZh": "查尔：蛹的信号与主宰的保护命令",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg04",
      "participants": [
        "Overmind",
        "Zasz",
        "Cerebrate",
        "Raynor"
      ],
      "facts": [
        {
          "id": "char-call-warning",
          "claimZh": "扎斯警告蛹的精神波动会继续引来敌人；主宰命令脑虫守护蛹直到孵化。",
          "claimType": "warning_and_order",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 3,
              "stringId": 14,
              "byteOffset": 126838
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 15,
              "byteOffset": 126902
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 16,
              "byteOffset": 126934
            }
          ]
        },
        {
          "id": "char-raynor-arrival",
          "claimZh": "任务中的雷诺向部队警告当地有大量虫群并提及杜克；蛹开启前后，来访者尚未完成对凯瑞甘状态的确认。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 2,
              "action": 12,
              "stringId": 24,
              "byteOffset": 112718
            }
          ]
        },
        {
          "id": "char-opening",
          "claimZh": "扎斯在孵化触发中报告蛹正在开启。",
          "claimType": "scripted_progress_report",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 3,
              "action": 2,
              "stringId": 26,
              "byteOffset": 114798
            }
          ]
        }
      ],
      "limitsZh": [
        "此场景中凯瑞甘尚在蛹内，不能把其他人的无线电全部当成她亲耳听过。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 16,
        "tblByteOffset": 475,
        "datIndex": 15,
        "datByteOffset": 60,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "Z4) Agent of the Swarm"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 4,
            "stringId": 23
          },
          {
            "trigger": 4,
            "action": 31,
            "stringId": 21
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-char-awakening-orders",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg04",
      "titleZh": "查尔：苏醒、效忠表述与攻击雷诺基地的命令",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg04",
      "participants": [
        "Kerrigan",
        "Overmind",
        "Raynor",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "char-overmind-awakens",
          "claimZh": "主宰唤醒凯瑞甘，把她称为自己的女儿；她用父亲称谓回应，并表述自己是主宰执行意志的代理者。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 11,
              "stringId": 11,
              "byteOffset": 117486
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 12,
              "stringId": 18,
              "byteOffset": 117518
            }
          ]
        },
        {
          "id": "char-kill-order",
          "claimZh": "主宰命令消灭到来的人类；雷诺看到感染后的凯瑞甘而震惊，随后任务要求摧毁或感染他的指挥中心并让凯瑞甘存活。",
          "claimType": "order_reaction_and_objective",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 17,
              "stringId": 19,
              "byteOffset": 117678
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 25,
              "stringId": 20,
              "byteOffset": 117934
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 31,
              "stringId": 21,
              "byteOffset": 118126
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 33,
              "stringId": 22,
              "byteOffset": 118190
            }
          ]
        }
      ],
      "limitsZh": [
        "当时的效忠台词不能证明感染和精神束缚是她自由选择，也不能概括其以后所有时期。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 16,
        "tblByteOffset": 475,
        "datIndex": 15,
        "datByteOffset": 60,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "Z4) Agent of the Swarm"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 4,
            "stringId": 23
          },
          {
            "trigger": 4,
            "action": 31,
            "stringId": 21
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-char-raynor-release",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg04",
      "titleZh": "查尔：承认蛹中呼唤，并放走雷诺",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg04",
      "participants": [
        "Kerrigan",
        "Raynor"
      ],
      "facts": [
        {
          "id": "char-call-admission",
          "claimZh": "雷诺解释自己因梦中呼唤来到查尔。凯瑞甘承认在蛹中本能地呼唤过吉姆和阿克图尔斯，并推测阿克图尔斯派杜克前来。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 9,
              "stringId": 30,
              "byteOffset": 119822
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 10,
              "stringId": 31,
              "byteOffset": 119854
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 11,
              "stringId": 33,
              "byteOffset": 119886
            }
          ]
        },
        {
          "id": "char-release",
          "claimZh": "雷诺问她是否会杀他；她答以他不构成威胁，放他离开，同时警告不要再对抗虫群。雷诺接受眼前没有多少选择。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 12,
              "stringId": 34,
              "byteOffset": 119918
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 13,
              "stringId": 35,
              "byteOffset": 119950
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 14,
              "stringId": 36,
              "byteOffset": 119982
            }
          ]
        },
        {
          "id": "char-success-condition",
          "claimZh": "此对话所在触发最后通向胜利；条件原始值为 Command(player20, atMost0, unit106)。这是任务成功分支条件，不能当作玩家操作录像。",
          "claimType": "script_success_path",
          "sourceIds": [
            "sc1-chk-zerg04"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 9,
              "stringId": 30,
              "byteOffset": 119822
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 10,
              "stringId": 31,
              "byteOffset": 119854
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 11,
              "stringId": 33,
              "byteOffset": 119886
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 12,
              "stringId": 34,
              "byteOffset": 119918
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 13,
              "stringId": 35,
              "byteOffset": 119950
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 14,
              "stringId": 36,
              "byteOffset": 119982
            }
          ]
        }
      ],
      "limitsZh": [
        "“杜克由蒙斯克派来”在这段话中是凯瑞甘的判断，应保留其推断语气。雷诺只知本次交谈，不具备后续几关的现场记忆。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 16,
        "tblByteOffset": 475,
        "datIndex": 15,
        "datByteOffset": 60,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 4,
          "text": "Z4) Agent of the Swarm"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 4,
            "stringId": 23
          },
          {
            "trigger": 4,
            "action": 31,
            "stringId": 21
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-amerigo-plan",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg05",
      "titleZh": "亚美利哥号：寻找幽灵训练记录以解除精神限制",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg05",
      "participants": [
        "Kerrigan",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "amerigo-request",
          "claimZh": "凯瑞甘感谢脑虫在孵化期间的保护，并要求继续守护，以便增强自己为虫群效力的能力。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 3,
              "stringId": 70,
              "byteOffset": 261130
            }
          ]
        },
        {
          "id": "amerigo-specific-plan",
          "claimZh": "她把目标锁定在人类科学船保存的幽灵计划心理调制记录，认为这些资料可以帮助自己释放被限制的潜在力量。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 4,
              "stringId": 71,
              "byteOffset": 261162
            }
          ]
        },
        {
          "id": "amerigo-objective",
          "claimZh": "任务简报要求把凯瑞甘带到超级计算机，并保证她存活。",
          "claimType": "objective",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 69,
              "byteOffset": 261066
            }
          ]
        }
      ],
      "limitsZh": [
        "这给出具体计划和自述理由，不等于已经成功解除全部限制，也不解释未展示的生物或灵能机制。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 17,
        "tblByteOffset": 496,
        "datIndex": 16,
        "datByteOffset": 64,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Assimilation"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 30
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-amerigo-hierarchy",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg05",
      "titleZh": "亚美利哥号：扎斯质疑，主宰许可主动性",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg05",
      "participants": [
        "Kerrigan",
        "Zasz",
        "Overmind",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "amerigo-zasz-objection",
          "claimZh": "扎斯质疑她把个人目标放在主宰使命之前，并提醒她仍是仆从；凯瑞甘以威胁回击干涉。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 72,
              "byteOffset": 261226
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 73,
              "byteOffset": 261258
            }
          ]
        },
        {
          "id": "amerigo-overmind-response",
          "claimZh": "主宰允许她的主动性，认为其强烈精神有益于虫群，并解释她与自己的束缚和脑虫一样紧密；扎斯随后服从并要求脑虫保护她。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 10,
              "stringId": 74,
              "byteOffset": 261354
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 11,
              "stringId": 75,
              "byteOffset": 261386
            }
          ]
        }
      ],
      "limitsZh": [
        "主宰称束缚紧密是理解控制关系的当场证据，不能把敢于威胁扎斯等同于已经摆脱主宰。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 17,
        "tblByteOffset": 496,
        "datIndex": 16,
        "datByteOffset": 64,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Assimilation"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 30
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-amerigo-computer",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg05",
      "titleZh": "亚美利哥号：获得护卫并抵达资料节点",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg05",
      "participants": [
        "Kerrigan",
        "Daggoth",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "amerigo-escort",
          "claimZh": "达戈斯在任务开始提供致命的虫群护卫；任务继续要求凯瑞甘抵达目标并存活。",
          "claimType": "support_and_objective",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 2,
              "action": 1,
              "stringId": 30,
              "byteOffset": 177058
            },
            {
              "section": "TRIG",
              "trigger": 2,
              "action": 3,
              "stringId": 31,
              "byteOffset": 177122
            }
          ]
        },
        {
          "id": "amerigo-records-found",
          "claimZh": "超级计算机区域的成功触发中，凯瑞甘报告记录已经找到，内容包含她所需的资料；该触发随后调用胜利动作。",
          "claimType": "scripted_success_report",
          "sourceIds": [
            "sc1-chk-zerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 6,
              "action": 20,
              "stringId": 86,
              "byteOffset": 187266
            }
          ]
        }
      ],
      "limitsZh": [
        "胜利条件为 Bring(player13,atLeast1,unit51,location20)，与抵达节点相符；未记录玩家走法、杀敌数或额外对话。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 17,
        "tblByteOffset": 496,
        "datIndex": 16,
        "datByteOffset": 64,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Assimilation"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 30
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-dark-templar-confrontation",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg06",
      "titleZh": "黑暗圣堂武士：感知潜伏者并与塔萨达交锋",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg06",
      "participants": [
        "Kerrigan",
        "Tassadar",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "dark-sense-and-objective",
          "claimZh": "凯瑞甘称自己早已感到有星灵潜伏在查尔；任务要求消灭星灵入侵者，并让她存活。",
          "claimType": "knowledge_claim_and_objective",
          "sourceIds": [
            "sc1-chk-zerg06"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 29,
              "byteOffset": 196389
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 3,
              "stringId": 30,
              "byteOffset": 196453
            }
          ]
        },
        {
          "id": "dark-moral-dispute",
          "claimZh": "她以虫群女王身份威吓对方。塔萨达提起曾见过她为人类奋战的旧形象，她拒绝他的道德评价并轻视其力量，塔萨达则批评她炫耀力量。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg06"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 32,
              "byteOffset": 196517
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 34,
              "byteOffset": 196549
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 36,
              "byteOffset": 196581
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 37,
              "byteOffset": 196613
            }
          ]
        }
      ],
      "limitsZh": [
        "塔萨达如何得知、何时观察她的人类时期，在本场对白中没有完整说明；不凭这一句新增两人的私人往事。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 18,
        "tblByteOffset": 517,
        "datIndex": 17,
        "datByteOffset": 68,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Z6) The Dark Templar"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 43
          },
          {
            "trigger": 8,
            "action": 24,
            "stringId": 27
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-dark-templar-warning",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg06",
      "titleZh": "黑暗圣堂武士：忽视扎斯警告",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg06",
      "participants": [
        "Kerrigan",
        "Zasz"
      ],
      "facts": [
        {
          "id": "dark-zasz-warning",
          "claimZh": "扎斯提醒她这些圣堂武士异乎寻常。她拒绝停手并威胁扎斯，扎斯预言这会招致厄运。",
          "claimType": "warning_and_rejection",
          "sourceIds": [
            "sc1-chk-zerg06"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 2,
              "stringId": 3,
              "byteOffset": 182013
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 3,
              "stringId": 10,
              "byteOffset": 182045
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 4,
              "stringId": 12,
              "byteOffset": 182077
            }
          ]
        }
      ],
      "limitsZh": [
        "本关此段不直接展示扎斯死亡。不能把下一阶段死讯写成她此刻已经知道。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 18,
        "tblByteOffset": 517,
        "datIndex": 17,
        "datByteOffset": 68,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Z6) The Dark Templar"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 43
          },
          {
            "trigger": 8,
            "action": 24,
            "stringId": 27
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-dark-templar-decoy",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg06",
      "titleZh": "黑暗圣堂武士：接受单独挑战后识破幻象",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg06",
      "participants": [
        "Kerrigan",
        "Tassadar"
      ],
      "facts": [
        {
          "id": "dark-duel-bait",
          "claimZh": "凯瑞甘嘲讽塔萨达躲在部属后面；他提出独自迎战，任务随后要求凯瑞甘单独前往。",
          "claimType": "challenge_and_objective",
          "sourceIds": [
            "sc1-chk-zerg06"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 7,
              "stringId": 23,
              "byteOffset": 191773
            },
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 12,
              "stringId": 26,
              "byteOffset": 191933
            },
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 26,
              "stringId": 28,
              "byteOffset": 192381
            }
          ]
        },
        {
          "id": "dark-illusion-result",
          "claimZh": "接近成功触发时，她发现目标是幻象；塔萨达借此指出她可预测的傲慢正在妨碍自己。",
          "claimType": "scripted_revelation",
          "sourceIds": [
            "sc1-chk-zerg06"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 6,
              "action": 12,
              "stringId": 18,
              "byteOffset": 187133
            },
            {
              "section": "TRIG",
              "trigger": 6,
              "action": 13,
              "stringId": 21,
              "byteOffset": 187165
            }
          ]
        }
      ],
      "limitsZh": [
        "成功脚本不表示她击杀塔萨达；本场有意表现她被诱导、受挫。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 18,
        "tblByteOffset": 517,
        "datIndex": 17,
        "datByteOffset": 68,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Z6) The Dark Templar"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 1,
            "stringId": 43
          },
          {
            "trigger": 8,
            "action": 24,
            "stringId": 27
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-eye-overmind-revelation",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg08",
      "titleZh": "以牙还牙：主宰宣布黑暗圣堂武士威胁与艾尔情报",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg08",
      "participants": [
        "Overmind",
        "Daggoth",
        "Cerebrate",
        "Kerrigan"
      ],
      "facts": [
        {
          "id": "eye-permanent-threat",
          "claimZh": "主宰解释黑暗圣堂武士能永久伤害脑虫乃至自己。它称泽拉图杀死扎斯时发生短暂心灵接触，因而暴露艾尔位置。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 3,
              "stringId": 23,
              "byteOffset": 268040
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 4,
              "stringId": 22,
              "byteOffset": 268072
            }
          ]
        },
        {
          "id": "eye-invasion-plan",
          "claimZh": "主宰宣布即将向艾尔发动入侵；达戈斯要求脑虫布置陷阱，由凯瑞甘把黑暗圣堂武士引进去。",
          "claimType": "plan_and_order",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 21,
              "byteOffset": 268104
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 20,
              "byteOffset": 268168
            }
          ]
        },
        {
          "id": "eye-objectives",
          "claimZh": "简报要求摧毁星灵基地、不让黑暗圣堂武士逃走，并让凯瑞甘存活。",
          "claimType": "objective",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 24,
              "byteOffset": 267976
            }
          ]
        }
      ],
      "limitsZh": [
        "艾尔位置的获得是主宰所述，不是凯瑞甘本人执行刺探。必须先到本任务知识边界，才可回顾扎斯死讯。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 20,
        "tblByteOffset": 559,
        "datIndex": 19,
        "datByteOffset": 76,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Z8) The Dark Templar"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 3,
            "action": 2,
            "stringId": 25
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "sc1-eye-ambush-execution",
      "status": "verified_primary",
      "work": "StarCraft (1.15.2 enUS game assets)",
      "campaign": "Episode II: Overmind",
      "mission": "zerg08",
      "titleZh": "以牙还牙：侦测部署警告与泽拉图交锋",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "zerg08",
      "participants": [
        "Kerrigan",
        "Zeratul",
        "Daggoth",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "eye-detector-position",
          "claimZh": "达戈斯警告王虫位置关系到陷阱；后续触发再次警告侦测位置不当，并给出侦测黑暗圣堂武士的提示。",
          "claimType": "warning_and_tactical_hint",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 2,
              "stringId": 26,
              "byteOffset": 181600
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 2,
              "stringId": 34,
              "byteOffset": 217600
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 5,
              "stringId": 36,
              "byteOffset": 217696
            }
          ]
        },
        {
          "id": "eye-zeratul-exchange",
          "claimZh": "凯瑞甘挑衅星灵，泽拉图警告她放弃攻击；她拒绝被等同于无力自保的脑虫，并以虫群女王身份威胁他。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 4,
              "stringId": 27,
              "byteOffset": 191264
            },
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 5,
              "stringId": 29,
              "byteOffset": 191296
            },
            {
              "section": "TRIG",
              "trigger": 8,
              "action": 6,
              "stringId": 30,
              "byteOffset": 191328
            }
          ]
        },
        {
          "id": "eye-attack-and-success-path",
          "claimZh": "结尾成功触发中她宣布发动攻击，随后调用胜利动作；原始胜利条件检查玩家1与玩家2均不再拥有unit154。",
          "claimType": "script_success_path",
          "sourceIds": [
            "sc1-chk-zerg08"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 25,
              "action": 13,
              "stringId": 39,
              "byteOffset": 232352
            }
          ]
        }
      ],
      "limitsZh": [
        "原始条件保留为数值，避免未核对单位表时误译；未据此虚构泽拉图被杀或实际战斗经过。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 20,
        "tblByteOffset": 559,
        "datIndex": 19,
        "datByteOffset": 76,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Z8) The Dark Templar"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 3,
            "action": 2,
            "stringId": 25
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-moria-alliance",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg03",
      "titleZh": "莫瑞亚：不信任的同盟与资源掠夺计划",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg03",
      "participants": [
        "Kerrigan",
        "Raynor",
        "Fenix",
        "Mengsk",
        "Duran"
      ],
      "facts": [
        {
          "id": "moria-fragile-alliance",
          "claimZh": "菲尼克斯与雷诺担心她恢复虫群后背约；雷诺仍斥责蒙斯克应为她的遭遇负责。她随后要求去莫瑞亚夺取资源，以支持进攻克哈。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg03"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 63,
              "byteOffset": 247810
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 64,
              "byteOffset": 247842
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 65,
              "byteOffset": 247874
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 9,
              "stringId": 66,
              "byteOffset": 247906
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 11,
              "stringId": 67,
              "byteOffset": 247970
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 12,
              "stringId": 68,
              "byteOffset": 248002
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 13,
              "stringId": 69,
              "byteOffset": 248034
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 14,
              "stringId": 70,
              "byteOffset": 248066
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 15,
              "stringId": 71,
              "byteOffset": 248098
            }
          ]
        },
        {
          "id": "moria-accepted-private-intent",
          "claimZh": "雷诺和菲尼克斯接受冒险。随后她私下向杜兰承认同盟知道自己危险，却还不知道最终代价。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg03"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 16,
              "stringId": 72,
              "byteOffset": 248130
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 17,
              "stringId": 73,
              "byteOffset": 248162
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 18,
              "stringId": 74,
              "byteOffset": 248194
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 24,
              "stringId": 75,
              "byteOffset": 248386
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 25,
              "stringId": 76,
              "byteOffset": 248418
            }
          ]
        }
      ],
      "limitsZh": [
        "杜兰私下交谈不能自动成为已离开的雷诺或菲尼克斯的知识。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 52,
        "tblByteOffset": 1434,
        "datIndex": 51,
        "datByteOffset": 204,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "The Kel-Morian Combine"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 8,
            "stringId": 130
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-moria-orders-and-return",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg03",
      "titleZh": "莫瑞亚：一万水晶、感染据点与返航报告",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg03",
      "participants": [
        "Kerrigan",
        "Cerebrate",
        "Fenix",
        "Raynor"
      ],
      "facts": [
        {
          "id": "moria-specific-orders",
          "claimZh": "她要求至少一万单位水晶维持巢群，命令尽量感染人类指挥中心以备下次进攻；目标要求菲尼克斯存活。",
          "claimType": "order_and_objective",
          "sourceIds": [
            "sc1-chk-expzerg03"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 2,
              "action": 3,
              "stringId": 101,
              "byteOffset": 194906
            },
            {
              "section": "TRIG",
              "trigger": 2,
              "action": 8,
              "stringId": 130,
              "byteOffset": 195066
            },
            {
              "section": "TRIG",
              "trigger": 18,
              "action": 5,
              "stringId": 88,
              "byteOffset": 233370
            }
          ]
        },
        {
          "id": "moria-success-feedback",
          "claimZh": "资源配额成功触发中，菲尼克斯报告达到要求并将返回塔桑尼斯；同关雷诺与他有战友式调侃。",
          "claimType": "scripted_progress_report",
          "sourceIds": [
            "sc1-chk-expzerg03"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 12,
              "action": 3,
              "stringId": 90,
              "byteOffset": 218906
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 4,
              "stringId": 93,
              "byteOffset": 235738
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 5,
              "stringId": 94,
              "byteOffset": 235770
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 6,
              "stringId": 95,
              "byteOffset": 235802
            },
            {
              "section": "TRIG",
              "trigger": 19,
              "action": 7,
              "stringId": 103,
              "byteOffset": 235834
            }
          ]
        }
      ],
      "limitsZh": [
        "未猜测玩家采用哪条资源成功分支。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 52,
        "tblByteOffset": 1434,
        "datIndex": 51,
        "datByteOffset": 204,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "The Kel-Morian Combine"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 2,
            "action": 8,
            "stringId": 130
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-true-colors-plan",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg05",
      "titleZh": "真面目：把疲惫同盟列为袭击目标",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg05",
      "participants": [
        "Kerrigan",
        "Duran",
        "Cerebrate"
      ],
      "facts": [
        {
          "id": "truecolors-betrayal-order",
          "claimZh": "克哈UED据点崩溃后，她认为盟友已无用且危险，命令摧毁杜克与菲尼克斯的基地。杜兰建议利用休整六分钟偷袭，她批准。",
          "claimType": "plan_and_order",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 4,
              "stringId": 86,
              "byteOffset": 332224
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 87,
              "byteOffset": 332256
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 88,
              "byteOffset": 332288
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 89,
              "byteOffset": 332320
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 90,
              "byteOffset": 332352
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 9,
              "stringId": 91,
              "byteOffset": 332384
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 10,
              "stringId": 92,
              "byteOffset": 332416
            }
          ]
        },
        {
          "id": "truecolors-goals",
          "claimZh": "任务要求摧毁敌军基地、杀死杜克和菲尼克斯。",
          "claimType": "objective",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 8,
              "byteOffset": 332128
            }
          ]
        }
      ],
      "limitsZh": [
        "这是独立女王时期的决定，不能归因于死去主宰的即时命令。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 59,
        "tblByteOffset": 1608,
        "datIndex": 58,
        "datByteOffset": 232,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "True Colors"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 2,
            "stringId": 29
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-true-colors-accountability",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg05",
      "titleZh": "真面目：承认利用蒙斯克，雷诺因菲尼克斯与她决裂",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg05",
      "participants": [
        "Kerrigan",
        "Mengsk",
        "Fenix",
        "Raynor"
      ],
      "facts": [
        {
          "id": "truecolors-admitted-use",
          "claimZh": "蒙斯克质问违约，她承认说谎并利用他摧毁精神干扰器，追责塔桑尼斯背叛。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 3,
              "stringId": 94,
              "byteOffset": 274584
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 4,
              "stringId": 97,
              "byteOffset": 274616
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 5,
              "stringId": 104,
              "byteOffset": 274648
            },
            {
              "section": "TRIG",
              "trigger": 4,
              "action": 6,
              "stringId": 126,
              "byteOffset": 274680
            }
          ]
        },
        {
          "id": "truecolors-fenix-callback",
          "claimZh": "菲尼克斯重提塔萨达在查尔教她的教训；她称已经学会并反用于星灵。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 23,
              "action": 4,
              "stringId": 124,
              "byteOffset": 320216
            },
            {
              "section": "TRIG",
              "trigger": 23,
              "action": 5,
              "stringId": 137,
              "byteOffset": 320248
            },
            {
              "section": "TRIG",
              "trigger": 23,
              "action": 6,
              "stringId": 138,
              "byteOffset": 320280
            },
            {
              "section": "TRIG",
              "trigger": 23,
              "action": 7,
              "stringId": 139,
              "byteOffset": 320312
            }
          ]
        },
        {
          "id": "truecolors-raynor-break",
          "claimZh": "菲尼克斯死后，雷诺谴责她的背叛并发誓杀她；她讥讽他没有杀手决心。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 3,
              "stringId": 127,
              "byteOffset": 276984
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 4,
              "stringId": 134,
              "byteOffset": 277016
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 5,
              "stringId": 135,
              "byteOffset": 277048
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 6,
              "stringId": 136,
              "byteOffset": 277080
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 7,
              "stringId": 143,
              "byteOffset": 277112
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 8,
              "stringId": 144,
              "byteOffset": 277144
            },
            {
              "section": "TRIG",
              "trigger": 5,
              "action": 9,
              "stringId": 145,
              "byteOffset": 277176
            }
          ]
        },
        {
          "id": "truecolors-fatigue",
          "claimZh": "收束触发中她要求返回塔桑尼斯休整，承认变形后首次厌倦屠戮。",
          "claimType": "scripted_success_report",
          "sourceIds": [
            "sc1-chk-expzerg05"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 6,
              "action": 5,
              "stringId": 147,
              "byteOffset": 279448
            }
          ]
        }
      ],
      "limitsZh": [
        "雷诺此刻誓言与后来救援按时代同时保留，关系并非始终亲密或始终仇敌。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 59,
        "tblByteOffset": 1608,
        "datIndex": 58,
        "datByteOffset": 232,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "True Colors"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 2,
            "stringId": 29
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-beast-coercion",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg08",
      "titleZh": "猎杀巨兽：以拉莎加尔要挟泽拉图",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg08",
      "participants": [
        "Kerrigan",
        "Duran",
        "Zeratul",
        "Raszagal"
      ],
      "facts": [
        {
          "id": "beast-coercion-order",
          "claimZh": "她扣押拉莎加尔迫使泽拉图合作；杜兰指出只有黑暗圣堂武士能永久伤害主宰。她承诺完成后允许女族长返回。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg08"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 46,
              "byteOffset": 288891
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 47,
              "byteOffset": 288923
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 48,
              "byteOffset": 288955
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 11,
              "stringId": 51,
              "byteOffset": 289083
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 12,
              "stringId": 52,
              "byteOffset": 289115
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 13,
              "stringId": 53,
              "byteOffset": 289147
            }
          ]
        },
        {
          "id": "beast-matriarch-pressure",
          "claimZh": "受控女族长要求泽拉图服从，他接受任务；目标要求用黑暗圣堂武士摧毁主宰。",
          "claimType": "coercion_and_objective",
          "sourceIds": [
            "sc1-chk-expzerg08"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 1,
              "stringId": 23,
              "byteOffset": 288763
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 15,
              "stringId": 54,
              "byteOffset": 289211
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 16,
              "stringId": 55,
              "byteOffset": 289243
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 17,
              "stringId": 56,
              "byteOffset": 289275
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 18,
              "stringId": 57,
              "byteOffset": 289307
            }
          ]
        },
        {
          "id": "beast-outcome-admission",
          "claimZh": "成功触发中泽拉图报告主宰已死；女族长拒绝离开。她承认在沙库拉斯合作前已奴役拉莎加尔，借此操纵星灵。",
          "claimType": "scripted_revelation_and_success_report",
          "sourceIds": [
            "sc1-chk-expzerg08"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 3,
              "stringId": 93,
              "byteOffset": 281619
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 4,
              "stringId": 94,
              "byteOffset": 281651
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 7,
              "stringId": 95,
              "byteOffset": 281747
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 8,
              "stringId": 96,
              "byteOffset": 281779
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 9,
              "stringId": 97,
              "byteOffset": 281811
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 10,
              "stringId": 98,
              "byteOffset": 281843
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 11,
              "stringId": 99,
              "byteOffset": 281875
            },
            {
              "section": "TRIG",
              "trigger": 31,
              "action": 12,
              "stringId": 100,
              "byteOffset": 281907
            }
          ]
        }
      ],
      "limitsZh": [
        "早期不知情的泽拉图不能提前知道控制真相。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 62,
        "tblByteOffset": 1680,
        "datIndex": 61,
        "datByteOffset": 244,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "To Slay the Beast"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 2,
            "stringId": 76
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-reckoning-pursuit",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg09",
      "titleZh": "清算：追捕失败与放逐泽拉图",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg09",
      "participants": [
        "Kerrigan",
        "Duran",
        "Cerebrate",
        "Zeratul",
        "Raszagal"
      ],
      "facts": [
        {
          "id": "reckoning-information-order",
          "claimZh": "杜兰报告新主宰及脑虫已毁、虫群回归控制；泽拉图救走女族长，三十分钟后将折跃。她命令抓两人活口、消灭其余星灵。",
          "claimType": "intelligence_and_order",
          "sourceIds": [
            "sc1-chk-expzerg09"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 4,
              "stringId": 76,
              "byteOffset": 219765
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 77,
              "byteOffset": 219797
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 78,
              "byteOffset": 219829
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 79,
              "byteOffset": 219861
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 80,
              "byteOffset": 219893
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 9,
              "stringId": 81,
              "byteOffset": 219925
            }
          ]
        },
        {
          "id": "reckoning-failed-recovery",
          "claimZh": "泽拉图亲手杀死女族长，她临终感谢摆脱控制。凯瑞甘震惊，继而放他离开，宣称让他负罪活着是更大报复。",
          "claimType": "scripted_outcome",
          "sourceIds": [
            "sc1-chk-expzerg09"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 8,
              "stringId": 28,
              "byteOffset": 181485
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 16,
              "stringId": 29,
              "byteOffset": 181741
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 17,
              "stringId": 30,
              "byteOffset": 181773
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 18,
              "stringId": 31,
              "byteOffset": 181805
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 19,
              "stringId": 32,
              "byteOffset": 181837
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 20,
              "stringId": 33,
              "byteOffset": 181869
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 21,
              "stringId": 36,
              "byteOffset": 181901
            }
          ]
        }
      ],
      "limitsZh": [
        "“带回活口”没有达成；女族长不是凯瑞甘亲手杀死。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 63,
        "tblByteOffset": 1704,
        "datIndex": 62,
        "datByteOffset": 248,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "The Reckoning"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 4,
            "stringId": 45
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-omega-pressure",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg10",
      "titleZh": "欧米伽：杜兰失踪与三舰队压境",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg10",
      "participants": [
        "Kerrigan",
        "Cerebrate",
        "Mengsk",
        "Artanis",
        "DuGalle"
      ],
      "facts": [
        {
          "id": "omega-constraint",
          "claimZh": "她告知脑虫杜兰失踪、主力尚在查尔地面，要求独力挡住平台来敌。",
          "claimType": "constraint_and_order",
          "sourceIds": [
            "sc1-chk-expzerg10"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 3,
              "stringId": 65,
              "byteOffset": 426034
            }
          ]
        },
        {
          "id": "omega-enemies",
          "claimZh": "蒙斯克、为菲尼克斯及女族长复仇的阿塔尼斯、要求投降的杜加尔分别联络；她以嘲讽和威吓回应。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-chk-expzerg10"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 5,
              "stringId": 66,
              "byteOffset": 426098
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 67,
              "byteOffset": 426130
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 7,
              "stringId": 68,
              "byteOffset": 426162
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 69,
              "byteOffset": 426194
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 9,
              "stringId": 70,
              "byteOffset": 426226
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 10,
              "stringId": 71,
              "byteOffset": 426258
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 12,
              "stringId": 72,
              "byteOffset": 426322
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 14,
              "stringId": 73,
              "byteOffset": 426386
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 15,
              "stringId": 74,
              "byteOffset": 426418
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 16,
              "stringId": 75,
              "byteOffset": 426450
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 18,
              "stringId": 76,
              "byteOffset": 426514
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 19,
              "stringId": 77,
              "byteOffset": 426546
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 20,
              "stringId": 78,
              "byteOffset": 426578
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 21,
              "stringId": 79,
              "byteOffset": 426610
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 22,
              "stringId": 80,
              "byteOffset": 426642
            }
          ]
        }
      ],
      "limitsZh": [
        "共同进攻不等于三方已形成统一政治联盟。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 65,
        "tblByteOffset": 1751,
        "datIndex": 64,
        "datByteOffset": 256,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Omega"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 2,
            "stringId": 10
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "bw-omega-victory-and-threat",
      "status": "verified_primary",
      "work": "StarCraft: Brood War (1.15.2 enUS game assets)",
      "campaign": "Episode VI: The Queen of Blades",
      "mission": "expzerg10",
      "titleZh": "欧米伽：胜利分支与追猎UED的宣布",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "expzerg10",
      "participants": [
        "Kerrigan",
        "Mengsk",
        "Artanis",
        "DuGalle"
      ],
      "facts": [
        {
          "id": "omega-success-replies",
          "claimZh": "败退触发中蒙斯克、阿塔尼斯承认当次失败并保留敌意；杜加尔请求投降并保全部属性命。",
          "claimType": "scripted_success_report",
          "sourceIds": [
            "sc1-chk-expzerg10"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 14,
              "action": 4,
              "stringId": 85,
              "byteOffset": 411658
            },
            {
              "section": "TRIG",
              "trigger": 15,
              "action": 4,
              "stringId": 87,
              "byteOffset": 414058
            },
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 4,
              "stringId": 89,
              "byteOffset": 416458
            }
          ]
        },
        {
          "id": "omega-ued-threat",
          "claimZh": "她拒绝俘虏，给UED舰队先行撤向地球的时间，宣布随后派虫群追猎。",
          "claimType": "declared_plan",
          "sourceIds": [
            "sc1-chk-expzerg10"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 16,
              "action": 5,
              "stringId": 90,
              "byteOffset": 416490
            }
          ]
        }
      ],
      "limitsZh": [
        "最终全灭需要终章或手册另证，单靠宣布追猎不够。"
      ],
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "status": "official_campaign_registered_static",
        "tblArchive": "Common\\BrooDat.mpq",
        "tblResource": "arr\\mapdata.tbl",
        "tblId": 65,
        "tblByteOffset": 1751,
        "datIndex": 64,
        "datByteOffset": 256,
        "datResource": "arr\\mapdata.dat",
        "scenarioTitle": {
          "stringId": 1,
          "text": "Omega"
        },
        "runtimeObjectiveRefs": [
          {
            "trigger": 1,
            "action": 2,
            "stringId": 10
          }
        ],
        "confidence": "official_table_registration_and_primary_history_crosscheck",
        "limitation": "Static registration is verified; executable was not run, so complete live campaign traversal and patch override precedence were not observed."
      }
    },
    {
      "id": "manual-ghost-rescue",
      "status": "verified_primary_passage",
      "work": "StarCraft manual",
      "titleZh": "幽灵过去：强制训练、精神调制与获救",
      "knownFromRank": 10,
      "spoilerRank": 10,
      "checkpoint": "pre-antiga",
      "participants": [
        "Kerrigan",
        "Mengsk"
      ],
      "facts": [
        {
          "id": "manual-ghost-coercion",
          "claimZh": "联邦自幼以神经抑制与精神训练把她培养为刺客；蒙斯克在袭击中救出她。她加入反联邦事业，但没有完全接受自己阴暗的一面。",
          "claimType": "canon_narration",
          "sourceIds": [
            "sc1-manual"
          ],
          "locators": [
            {
              "sourceId": "sc1-manual",
              "locator": "印刷页92 Sarah Kerrigan人物条目"
            }
          ]
        }
      ],
      "limitsZh": [
        "手册概述不能填入未读小说里的教官私事、具体实验或任务编号。"
      ]
    },
    {
      "id": "manual-tarsonis-abandonment",
      "status": "verified_primary_passage",
      "work": "Wings of Liberty manual",
      "titleZh": "塔桑尼斯：服从有疑虑的命令，随后被抛弃",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "post-tarsonis",
      "participants": [
        "Kerrigan",
        "Mengsk",
        "Raynor",
        "Tassadar"
      ],
      "facts": [
        {
          "id": "manual-tarsonis-orders",
          "claimZh": "蒙斯克命令她对付塔萨达地面部队；她有疑虑仍执行，随后被蒙斯克放弃，遭主宰感染。",
          "claimType": "canon_narration",
          "sourceIds": [
            "wol-manual"
          ],
          "locators": [
            {
              "sourceId": "wol-manual",
              "locator": "印刷页9–10 The Great Betrayal"
            }
          ]
        }
      ],
      "limitsZh": [
        "本轮这项先为手册回顾；原始terran09/10由Raynor并行研究提供独立收据。不是她自愿请求感染。"
      ]
    },
    {
      "id": "manual-overmind-death",
      "status": "verified_primary_passage",
      "work": "Wings of Liberty manual",
      "titleZh": "主宰之死：查尔上的感应与独立",
      "knownFromRank": 30,
      "spoilerRank": 30,
      "checkpoint": "post-overmind-death",
      "participants": [
        "Kerrigan",
        "Overmind",
        "Tassadar"
      ],
      "facts": [
        {
          "id": "manual-independence",
          "claimZh": "塔萨达牺牲并摧毁主宰时，留在查尔的凯瑞甘感到其死亡，原有束缚终止，进入独立女王阶段。",
          "claimType": "canon_narration",
          "sourceIds": [
            "wol-manual"
          ],
          "locators": [
            {
              "sourceId": "wol-manual",
              "locator": "印刷页10 The Great Betrayal末段；StoryPrimer Part3交叉核对"
            }
          ]
        }
      ],
      "limitsZh": [
        "不是她亲临艾尔目睹撞击。"
      ]
    },
    {
      "id": "manual-ued-destruction",
      "status": "verified_primary_passage",
      "work": "Wings of Liberty manual",
      "titleZh": "UED结局：宣布追猎之后的历史回顾",
      "knownFromRank": 40,
      "spoilerRank": 40,
      "checkpoint": "post-broodwar",
      "participants": [
        "Kerrigan",
        "UED"
      ],
      "facts": [
        {
          "id": "manual-ued-outcome",
          "claimZh": "手册补充欧米伽之后的结果：她给UED撤离时间，随后追击并歼灭远征舰队；后来的相对沉寂不等于外界知道她全部计划。",
          "claimType": "canon_narration",
          "sourceIds": [
            "wol-manual"
          ],
          "locators": [
            {
              "sourceId": "wol-manual",
              "locator": "印刷页17–18 The Ascension"
            }
          ]
        }
      ],
      "limitsZh": [
        "这里The Ascension是BW称霸标题，不能误识别为虚空之遗升华；外界猜测不是她的自述。"
      ]
    },
    {
      "id": "comic-remembering-childhood",
      "status": "verified_primary_passage",
      "work": "Hope and Vengeance",
      "titleZh": "希望与复仇：净化后重新面对失落记忆",
      "knownFromRank": 50,
      "spoilerRank": 50,
      "checkpoint": "post-char-artifact",
      "participants": [
        "Kerrigan",
        "Valerian"
      ],
      "facts": [
        {
          "id": "comic-memory",
          "claimZh": "隔离研究期间，她经历童年、联邦洗脑与主宰精神侵犯的记忆回流；这种回忆带来冲突，未把过往暴行简单抹去。",
          "claimType": "canon_narration",
          "sourceIds": [
            "hope-vengeance"
          ],
          "locators": [
            {
              "sourceId": "hope-vengeance",
              "locator": "PDF页3–7（故事页1–5）"
            }
          ]
        }
      ],
      "limitsZh": [
        "瓦伦里安的医学推断和私人想法不是她自动读到的信息。"
      ]
    },
    {
      "id": "comic-jim-hope-responsibility",
      "status": "verified_primary_passage",
      "work": "Hope and Vengeance",
      "titleZh": "希望与复仇：信任、复仇与对吉姆的希望",
      "knownFromRank": 50,
      "spoilerRank": 50,
      "checkpoint": "post-char-artifact",
      "participants": [
        "Kerrigan",
        "Raynor"
      ],
      "facts": [
        {
          "id": "comic-hope",
          "claimZh": "她回想信任蒙斯克、爱上吉姆、遭背叛及后来被复仇支配；承认自己曾成怪物，又把吉姆视为仍值得尝试的希望。",
          "claimType": "canon_narration",
          "sourceIds": [
            "hope-vengeance"
          ],
          "locators": [
            {
              "sourceId": "hope-vengeance",
              "locator": "PDF页7–10（故事页5–8）"
            }
          ]
        }
      ],
      "limitsZh": [
        "蒙太奇画面不用于断定初遇当天的恋爱程度或逐关服装。"
      ]
    },
    {
      "id": "comic-testing-boundary",
      "status": "verified_primary_passage",
      "work": "Hope and Vengeance",
      "titleZh": "希望与复仇：反制销毁装置并要求测试边界",
      "knownFromRank": 50,
      "spoilerRank": 50,
      "checkpoint": "post-char-artifact",
      "participants": [
        "Kerrigan",
        "Valerian"
      ],
      "facts": [
        {
          "id": "comic-boundary",
          "claimZh": "她发现瓦伦里安准备的自毁措施，反过来控制爆炸威胁并迫使他取消，拒绝继续任由摄像、扫描与测试摆布。",
          "claimType": "canon_narration",
          "sourceIds": [
            "hope-vengeance"
          ],
          "locators": [
            {
              "sourceId": "hope-vengeance",
              "locator": "PDF页10（故事页8）"
            }
          ]
        }
      ],
      "limitsZh": [
        "这不表示她与瓦伦里安从此完全信任。"
      ]
    },
    {
      "id": "flashpoint-immediate-char-exit",
      "status": "verified_primary_passage",
      "work": "Flashpoint Chapter One",
      "titleZh": "闪点第一章：吉姆带净化后的她离开查尔",
      "knownFromRank": 50,
      "spoilerRank": 50,
      "checkpoint": "post-char-artifact-immediate",
      "participants": [
        "Kerrigan",
        "Raynor",
        "Lily Preston"
      ],
      "facts": [
        {
          "id": "flashpoint-exit",
          "claimZh": "吉姆在泰凯斯死后把虚弱的她带离查尔。她认出吉姆，医护为她供氧保暖，她只短暂回应便陷入疲惫。",
          "claimType": "canon_narration",
          "sourceIds": [
            "flashpoint-ch1"
          ],
          "locators": [
            {
              "sourceId": "flashpoint-ch1",
              "locator": "出版社Excerpt > Chapter One, Year2504"
            }
          ]
        }
      ],
      "limitsZh": [
        "吉姆对她昔日捕获过程的想象属于吉姆；没有读完整小说，也未凭首章填入后续逃亡。"
      ]
    },
    {
      "id": "teacher-thys-remote-control",
      "status": "verified_primary_passage",
      "work": "The Teacher",
      "titleZh": "老师结尾：从查尔感知Thys虫群",
      "knownFromRank": 40,
      "spoilerRank": 40,
      "checkpoint": "between-broodwar-and-wol-era-only",
      "participants": [
        "Kerrigan",
        "Dr. Loew",
        "hydralisk"
      ],
      "facts": [
        {
          "id": "teacher-remote-link",
          "claimZh": "她从查尔通过Thys上的刺蛇感知洛厄逃跑，把少数虫群损失视为换取帝国科学成果的代价，并短暂延长他的恐惧。",
          "claimType": "canon_narration",
          "sourceIds": [
            "teacher"
          ],
          "locators": [
            {
              "sourceId": "teacher",
              "locator": "印刷页31–32结尾凯瑞甘视角"
            }
          ]
        }
      ],
      "limitsZh": [
        "这证明这一只、这一链路；不推出能无条件看见全宇宙所有虫族。DrLoew与蒙斯克私下谈话不自动归她知晓。"
      ]
    },
    {
      "id": "blind-devil-abathur-zagara",
      "status": "verified_primary_passage",
      "work": "Operation Blind Devil",
      "titleZh": "盲眼恶魔：以跳虫试验扎加拉所需的独立思考",
      "knownFromRank": 60,
      "spoilerRank": 60,
      "checkpoint": "hots-zagara-cognitive-evolution-era-only",
      "participants": [
        "Kerrigan",
        "Abathur",
        "Broken Horn",
        "Zagara"
      ],
      "facts": [
        {
          "id": "blind-evolution",
          "claimZh": "她让阿巴瑟先在跳虫上试验思考能力，以改进扎加拉。新个体更难命令，她惩罚阿巴瑟，又承认这确是所需进展。",
          "claimType": "canon_narration",
          "sourceIds": [
            "blind-devil"
          ],
          "locators": [
            {
              "sourceId": "blind-devil",
              "locator": "PDF页11–15、17–18"
            }
          ]
        }
      ],
      "limitsZh": [
        "可证明关系中的利用、不信任和服从压力；不是阿巴瑟始终温顺或她始终赞同。准确HotS任务先后未证实，rank60为保守时代上界。"
      ]
    },
    {
      "id": "blind-devil-chosen-affection",
      "status": "verified_primary_passage",
      "work": "Operation Blind Devil",
      "titleZh": "盲眼恶魔：理解主动亲近，并给断角命名",
      "knownFromRank": 60,
      "spoilerRank": 60,
      "checkpoint": "hots-zagara-cognitive-evolution-era-only",
      "participants": [
        "Kerrigan",
        "Broken Horn",
        "Abathur"
      ],
      "facts": [
        {
          "id": "blind-affection",
          "claimZh": "跳虫会自主亲近并保护她。她意识到服从与主动依恋不同，替它取名“断角”；这种发现让她不安，也带来安慰。",
          "claimType": "canon_narration",
          "sourceIds": [
            "blind-devil"
          ],
          "locators": [
            {
              "sourceId": "blind-devil",
              "locator": "PDF页14–19"
            }
          ]
        }
      ],
      "limitsZh": [
        "并非所有虫群都获得个体情感，不把个别试验推广为全种族性格。"
      ]
    },
    {
      "id": "blind-devil-angdra-loss",
      "status": "verified_primary_passage",
      "work": "Operation Blind Devil",
      "titleZh": "盲眼恶魔：Angdra取情报与失联后的空缺",
      "knownFromRank": 60,
      "spoilerRank": 60,
      "checkpoint": "hots-angdra-era-only",
      "participants": [
        "Kerrigan",
        "Broken Horn",
        "Terran Dominion"
      ],
      "facts": [
        {
          "id": "blind-mission",
          "claimZh": "她用虫群进攻分散防御，派断角进入政府电脑取到名字和地图；撤退命令后它失联。她带走情报，却仍想着它的名字。",
          "claimType": "canon_narration",
          "sourceIds": [
            "blind-devil"
          ],
          "locators": [
            {
              "sourceId": "blind-devil",
              "locator": "PDF页27–29、35–36"
            }
          ]
        }
      ],
      "limitsZh": [
        "她知道断角失联，不知道被切断连接后实验室中的全部私密过程或最终死法。最后的空缺不能改写成她成功营救。"
      ]
    },
    {
      "id": "sc1-tarsonis-loyalty-before-betrayal",
      "status": "verified_primary_shared_receipt",
      "work": "StarCraft — New Gettysburg",
      "titleZh": "塔桑尼斯原脚本：无援命令与仍然存在的信任",
      "knownFromRank": 10,
      "spoilerRank": 10,
      "checkpoint": "terran11-pre-abandonment",
      "participants": [
        "Kerrigan",
        "Mengsk",
        "Raynor",
        "Duke"
      ],
      "facts": [
        {
          "id": "tarsonis-ground-order",
          "claimZh": "蒙斯克命令凯瑞甘下地、让吉姆与杜克留舰。吉姆反对不给支援，她仍决定执行。",
          "claimType": "order_and_response",
          "sourceIds": [
            "sc1-shared-terran11"
          ],
          "locators": [
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 6,
              "stringId": 26,
              "byteOffset": 167356
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 8,
              "stringId": 27,
              "byteOffset": 167420
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 11,
              "stringId": 29,
              "byteOffset": 167516
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 13,
              "stringId": 30,
              "byteOffset": 167580
            },
            {
              "section": "MBRF",
              "trigger": 1,
              "action": 14,
              "stringId": 31,
              "byteOffset": 167612
            }
          ],
          "verification": "Raynor研究代理原始提取；本代理逐项读取共享收据定位及原创提炼，未独立重复下载/重解"
        },
        {
          "id": "tarsonis-trust-and-rumor",
          "claimZh": "吉姆说自己听闻她遭虫群实验并被蒙斯克救出，劝她不欠对方；她拒绝被当作需要骑士营救的人，仍相信阿克图尔斯会回心。",
          "claimType": "scripted_dialogue",
          "sourceIds": [
            "sc1-shared-terran11"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 3,
              "action": 6,
              "stringId": 35,
              "byteOffset": 145748
            },
            {
              "section": "TRIG",
              "trigger": 3,
              "action": 7,
              "stringId": 36,
              "byteOffset": 145780
            },
            {
              "section": "TRIG",
              "trigger": 3,
              "action": 8,
              "stringId": 37,
              "byteOffset": 145812
            }
          ],
          "verification": "Raynor研究代理原始提取；本代理逐项读取共享收据定位及原创提炼，未独立重复下载/重解"
        }
      ],
      "limitsZh": [
        "吉姆明确使用传闻，不能把他这句当作已核实的完整实验史。此时她不能提前知道蒙斯克即将放弃自己。"
      ],
      "mission": "terran11",
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "tblId": 11,
        "datIndex": 10,
        "registrationSource": "campaign-route-tables",
        "independentlyReplayed": false
      }
    },
    {
      "id": "sc1-tarsonis-abandoned-channel",
      "status": "verified_primary_shared_receipt",
      "work": "StarCraft — New Gettysburg",
      "titleZh": "塔桑尼斯原脚本：求援被拒与通讯断绝",
      "knownFromRank": 20,
      "spoilerRank": 20,
      "checkpoint": "terran11-post-abandonment",
      "participants": [
        "Kerrigan",
        "Mengsk",
        "Raynor"
      ],
      "facts": [
        {
          "id": "tarsonis-abandonment-exchange",
          "claimZh": "战局失控时她求援，蒙斯克下令撤离，吉姆抗议抛下她。凯瑞甘继续呼叫，却没有得到救援，最终断讯。",
          "claimType": "scripted_outcome",
          "sourceIds": [
            "sc1-shared-terran11"
          ],
          "locators": [
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 6,
              "stringId": 12,
              "byteOffset": 140948
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 7,
              "stringId": 15,
              "byteOffset": 140980
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 8,
              "stringId": 18,
              "byteOffset": 141012
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 9,
              "stringId": 19,
              "byteOffset": 141044
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 10,
              "stringId": 20,
              "byteOffset": 141076
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 11,
              "stringId": 21,
              "byteOffset": 141108
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 12,
              "stringId": 22,
              "byteOffset": 141140
            },
            {
              "section": "TRIG",
              "trigger": 1,
              "action": 13,
              "stringId": 23,
              "byteOffset": 141172
            }
          ],
          "verification": "Raynor研究代理原始提取；本代理逐项读取共享收据定位及原创提炼，未独立重复下载/重解"
        }
      ],
      "limitsZh": [
        "此触发没有展示之后感染的内部过程；也不能给蛹中的她补入雷诺下一关的私下悔恨。"
      ],
      "mission": "terran11",
      "canonClass": "official_campaign_registered_static",
      "canonLinkage": {
        "tblId": 11,
        "datIndex": 10,
        "registrationSource": "campaign-route-tables",
        "independentlyReplayed": false
      }
    }
  ],
  "unknownTopics": [
    "SC2原始战役任务文本尚待提取",
    "未公开小说全文不能据简介补写",
    "不存在已核验的全部角色对所有幕后信息的同步知情",
    "触发条件中的玩家/单位数值尚未全部以游戏枚举表二次对照",
    "OperationBlindDevil精确对应哪一关/在Zerus前后未核验，暂采用rank60保守上界",
    "InTheDark隔绝虫群不在凯瑞甘已知范围内，仅用作能力边界反证",
    "SC1其它关与BW沙库拉斯初始结盟任务未全部提取，不能宣称游戏全关覆盖",
    "官方注册表证明任务注册；没有实际运行客户端观察每次选关、补丁覆盖与触发可达性"
  ],
  "coverage": {
    "directlyDecodedGameMaps": 10,
    "sharedReceiptReviewedMaps": [
      "terran11",
      "terran12"
    ],
    "sharedSceneMaps": [
      "terran11"
    ],
    "originalScenes": 36,
    "locatedFacts": 68,
    "novelWholeBooksRead": 0,
    "legalNovelExcerptsRead": [
      "Flashpoint Chapter One",
      "Evolution 3-page official excerpt (no Kerrigan scene)"
    ],
    "publicComicFullRead": [
      "Hope and Vengeance (10 PDF pages;8 story pages)"
    ],
    "publicShortStoriesSelectedRead": [
      "The Teacher ending",
      "In the Dark control/isolation passages",
      "Operation Blind Devil Kerrigan/Abathur/BrokenHorn passages"
    ],
    "eraKnowledgeIsUpperBound": true,
    "liveCampaignReplayed": false,
    "paidModelUsed": false,
    "roomLogsRead": false,
    "clientPayloadBudgetBytes": 67108864,
    "clientPayloadDownloadedBytes": 9961472,
    "gameSceneCanonClass": "official_campaign_registered_static",
    "canonicalLinkageLimit": "Static official registration + manual/history crosscheck; full runtime traversal and patch override precedence not observed",
    "nextPriority": [
      "SC2 original mission/cinematic transcript with release linkage",
      "BW Shakuras first contact and Duran original maps",
      "Uprising/LibertyCrusade/QueenOfBlades legally supplied full book passages",
      "ShadowHunters/Twilight targeted legal excerpts",
      "Review localised naming against English originals"
    ]
  },
  "bibliography": [
    {
      "work": "StarCraft / Brood War",
      "status": "primary_selected_maps_verified",
      "locator": "十关原始CHK+terran11共享；mapdata.tbl/dat注册",
      "sourceIds": [
        "campaign-route-tables"
      ]
    },
    {
      "work": "StarCraft manual / WoL manual",
      "status": "primary_selected_pages_verified",
      "locator": "SC1印刷92；WoL7–12及17–18",
      "sourceIds": [
        "sc1-manual",
        "wol-manual"
      ]
    },
    {
      "work": "Revelations",
      "status": "official_catalog_located_text_unavailable",
      "locator": "HeroWeek relatedcontent 1999 short story；未合法原文提取",
      "sourceIds": [
        "hero-week-catalog"
      ]
    },
    {
      "work": "Hybrid",
      "status": "official_catalog_located_text_unavailable",
      "locator": "HeroWeek relatedcontent 2000 short story；未合法原文提取",
      "sourceIds": [
        "hero-week-catalog"
      ]
    },
    {
      "work": "Uprising",
      "status": "publisher_toc_verified_text_not_read",
      "locator": "7章起始页1/16/31/55/78/116/127；Ghost Academy章在127",
      "sourceIds": [
        "uprising-catalog"
      ]
    },
    {
      "work": "Liberty's Crusade",
      "status": "publisher_toc_verified_text_not_read",
      "locator": "2001版272页；19个section起始1/5/15/27/39/57/71/93/105/121/137/149/165/185/197/213/227/245/253",
      "sourceIds": [
        "liberty-catalog"
      ]
    },
    {
      "work": "Queen of Blades",
      "status": "official_summary_and_author_commentary_verified_novel_not_read",
      "locator": "官方GalaxyArchives简介；作者Q&A确认Char/第二故事弧、Raynor视角、不含Tassadar最终牺牲",
      "sourceIds": [
        "queen-archives",
        "queen-author-qa"
      ]
    },
    {
      "work": "Shadow Hunters",
      "status": "official_catalog_located_text_not_read",
      "locator": "HeroWeek relatedcontent 2007 novel；具体章节未以正文证实",
      "sourceIds": [
        "hero-week-catalog"
      ]
    },
    {
      "work": "Twilight",
      "status": "official_catalog_located_excerpt_url_unavailable",
      "locator": "HeroWeek 2009 novel；https://media.wow-europe.com/wow-europe/vault/templer3.pdf仅检索见版权页，本轮实际打开超时，未读正文",
      "sourceIds": [
        "hero-week-catalog"
      ]
    },
    {
      "work": "Frontline Vol.1 — Why We Fight",
      "status": "official_catalog_located_text_not_read",
      "locator": "HeroWeek relatedcontent 2008 graphic novel；未提取漫画正文",
      "sourceIds": [
        "hero-week-catalog"
      ]
    },
    {
      "work": "Wings of Liberty",
      "status": "official_recap_only_original_missions_pending",
      "locator": "StoryPrimer Part4；不把原始手册回顾等同SC2任务文本",
      "sourceIds": [
        "story-primer"
      ]
    },
    {
      "work": "Heart of the Swarm",
      "status": "official_recap_and_related_fiction_verified_original_missions_pending",
      "locator": "StoryPrimer Part5；旧campaign guide链接403",
      "sourceIds": [
        "story-primer",
        "hots-game-guide-announcement"
      ]
    },
    {
      "work": "Legacy of the Void / epilogue",
      "status": "official_recap_only_original_missions_pending",
      "locator": "StoryPrimer Part6；终章禁止默认rank60调用",
      "sourceIds": [
        "story-primer"
      ]
    },
    {
      "work": "Hope and Vengeance",
      "status": "public_comic_fully_viewed",
      "locator": "PDF10页全部看图",
      "sourceIds": [
        "hope-vengeance"
      ]
    },
    {
      "work": "Flashpoint",
      "status": "publisher_excerpt_only",
      "locator": "ChapterOne,Year2504；全书未读",
      "sourceIds": [
        "flashpoint-ch1"
      ]
    },
    {
      "work": "The Teacher",
      "status": "public_full_text_available_selected_read",
      "locator": "结尾印刷31–32；原文可合法访问，尚需其余情节精读",
      "sourceIds": [
        "teacher",
        "short-story-directory"
      ]
    },
    {
      "work": "In the Dark",
      "status": "public_full_text_available_selected_read",
      "locator": "Lassatar关于控制的假设与隔绝发现；作为能力边界，不是凯瑞甘现场",
      "sourceIds": [
        "in-dark"
      ]
    },
    {
      "work": "In the Blood",
      "status": "public_full_text_available_scan_only",
      "locator": "仅姓名扫描，不作为角色经历证据",
      "sourceIds": [
        "in-blood"
      ]
    },
    {
      "work": "Operation Blind Devil",
      "status": "public_full_text_available_selected_read",
      "locator": "PDF11–19/27–36凯瑞甘相关；精确任务日期未证实",
      "sourceIds": [
        "blind-devil",
        "blind-devil-announcement"
      ]
    },
    {
      "work": "Ascension (short story)",
      "status": "official_directory_pdf_link_unavailable",
      "locator": "ShortStoriesHub列官方https://media.blizzard.com/sc2/lore/ascension/ascension.pdf；本轮502，未读",
      "sourceIds": [
        "short-stories-hub"
      ]
    },
    {
      "work": "Evolution",
      "status": "official_catalog_and_3page_excerpt_read_not_whole_novel",
      "locator": "后LotV；摘录无凯瑞甘现场，不凭营销“有揭示”填内容",
      "sourceIds": [
        "evolution-announcement",
        "evolution-excerpt",
        "evolution-context"
      ]
    },
    {
      "work": "RISK: StarCraft",
      "status": "official_related_catalog_non_narrative_not_promoted",
      "locator": "HeroWeek相关目录2012 boardgame；不当作人物剧情史实",
      "sourceIds": [
        "hero-week-catalog"
      ]
    }
  ]
}
```

## 战役注册与旧标题：正史链接如何核对

官方包里有文件，不等于该文件被零售主线使用。实际检查发现terran05的SPRP仍为旧名The Antigan Revolt，zerg05为Assimilation，zerg08仍写The Dark Templar；但其实际TRIG目标分别明确Revolution、The Amerigo、Eye for an Eye。不能把STR1/SPRP单独当作发布状态。

为进一步核对，本轮只静态读取同一公开分发包PC/StarCraft.exe（解压1,220,608字节，未执行、未保存）。其字节1055104/1055120明确引用arr/mapdata.tbl与dat；随后实际读取StarDat/BrooDat两组表。第三方工具作者的[CampaignDAT.py原始实现](https://raw.githubusercontent.com/poiuyqwert/PyMS/master/PyMS/FileFormats/DAT/CampaignDAT.py)用于核对u32 map_file指向TBL的格式，剧情仍以暴雪原始资源为证据。

StarDat的TBL/对应DAT注册terran01、02、03、04、05、06、08、09、11、12，跳过07和10；BrooDat继承并加入BW。本轮10个直接解压目标全都被注册，且能与手册历史交叉对应。canonClass因此标为official_campaign_registered_static。这个精确表述不冒充运行完整客户端，也不声称核验全部补丁覆盖顺序。

| 目标资源 | BrooDat TBL ID / DAT index | 实际运行目标标题 | 证据边界 |
| --- | --- | --- | --- |
| terran05 | 7 / 6 | Revolution | Antiga初遇与起义；旧场景名保留 |
| zerg04 | 16 / 15 | Agents of the Swarm | 蛹、苏醒、Jim放行 |
| zerg05 | 17 / 16 | The Amerigo | 旧场景名Assimilation不能单独判废弃 |
| zerg06 | 18 / 17 | The Dark Templar | 警告、挑战、幻象 |
| zerg08 | 20 / 19 | Eye for an Eye | 旧名与本次目标不同 |
| expzerg03 | 52 / 51 | The Kel-Morian Combine | 资源配额与同盟不信任 |
| expzerg05 | 59 / 58 | True Colors | 主动背叛、Jim因Fenix决裂 |
| expzerg08 | 62 / 61 | To Slay the Beast | 胁迫及控制揭示 |
| expzerg09 | 63 / 62 | The Reckoning | 活捉计划与实际结果不同 |
| expzerg10 | 65 / 64 | Omega | 胜利分支与UED追猎宣布 |

共同代理补取的terran11才是塔桑尼斯最终求援/弃援脚本；terran10虽然在包里存在，未出现在两组注册表中，不能把它当作该零售主线。terran12是Jim私下悔恨与决裂，凯瑞甘不在场，本报告保留来源与目录，不把它变成她亲眼经历的记忆。

## 作品目录与实际阅读边界

| 作品 / 媒介 | 本轮已实际完成 | 还缺什么 |
| --- | --- | --- |
| SC1 / BW原始游戏文本 | 10关解压、哈希、触发位置；terran11共享核对；来源注册静态交叉检查 | 其余任务、所有成功/失败分支可达性和录屏重放 |
| SC1 / WoL手册 | Sarah条目与指定历史回顾页 | 手册不是小说全貌或SC2任务台词 |
| Uprising | [出版社元数据/7章目录](https://books.google.com/books/about/Starcraft_Uprising.html?id=_XTTwdAsZjAC) | 合法正文；特别是章4 Ghosts of the Past、章7 Tarsonis Ghost Academy，尚未按正文提取 |
| Liberty’s Crusade | [出版社元数据/19个section目录](https://books.google.com/books?id=_hy11woJmtMC) | 没有读正文，不补记者视角中的私密细节 |
| Queen of Blades | [官方简介](https://news.blizzard.com/en-gb/article/9976336/galaxy-archives-starcraft-queen-of-blades)与[作者本人Q&A](https://www.gosugamers.net/starcraft/features/36212-starcraft-queen-of-blades-q-a-transcript) | 小说正文；作者说明不能替代逐章读过。它是Raynor视角，不让凯瑞甘自动知道他的内心 |
| Revelations / Hybrid | [暴雪Kerrigan相关书目](https://news.blizzard.com/en-us/article/15396162/kerrigan-hero-week)确认作品 | 没找到并读到合法公开原文；不从Wiki复制完整剧情 |
| Shadow Hunters / Twilight | 同一暴雪书目确认；Twilight官方旧德文摘录入口本轮超时 | 原文/章节定位；不凭书名声称角色每章出现 |
| Frontline Vol1 Why We Fight | 暴雪书目定位 | 漫画正文未提取 |
| Hope and Vengeance | [官方PDF](http://media.blizzard.com/sc2/media/blizzard-comics/issue/0/en-us/kerrigan-hope-and-vengeance-en-us.pdf)全部10页看图 | 仅该8页故事，不等于所有漫画；蒙太奇不能当精确任务顺序 |
| Flashpoint | [出版社ChapterOne](https://www.simonandschuster.com/books/StarCraft-II-Flashpoint/Christie-Golden/Starcraft/9781668283776)实际读完 | 全书其余章节、完整逃亡过程；再版页面日期不能替代初版史 |
| The Teacher | 官方全文可访问；实际读取结尾31–32等相关段落 | 其余全文精读；当前只提升已读片段 |
| In the Dark | 官方全文可访问；核对控制假设与后来隔绝发现 | 其余全文精读；不把旁观者猜测当女王全知 |
| In the Blood | 官方PDF可访问，仅姓名扫描 | 没读全篇；不能用没搜到名字证明绝不出现 |
| Operation Blind Devil | [官方公告直链全文](https://news.blizzard.com/en-gb/article/23497932/short-story-operation-blind-devil)，读取Kerrigan/Abathur/BrokenHorn及结尾相关页 | 实验室完整档案尚未逐字精读；精确对应HotS哪关未证实；人物不自动知道断链后的秘密 |
| SC2三个战役及终章 | [官方StoryPrimer](https://news.blizzard.com/en-us/article/23331587/starcraft-story-primer)提供时代骨架 | 原始发行任务文本、舰内对话、电影脚本与分支仍是最大缺口；旧官方GameGuide本轮403 |
| Ascension短篇 | [官方ShortStoriesHub](https://news.blizzard.com/en-gb/article/23529006/blizzard-short-stories-hub)列出PDF | 实际打开502；不可宣称已读，更不能把它和WoL手册同名标题混同 |
| Evolution | [官方公告](https://news.blizzard.com/en-us/article/20325207/new-starcraft-novel-evolution-coming-in-november-pre-order-now)与其3页合法摘录已读 | 摘录无Kerrigan现场；营销提到有相关揭示，不等于读到揭示，更不回灌默认HotS时期 |

机器数据bibliography补充了各作品的精确状态与已有目录页码。官方ShortStoriesHub还给出多个可继续采集的背景短篇入口，但未逐篇阅读的项目只作目录线索。RISK等相关桌游未被当成人物剧情证据。没有宣称该目录已穷尽全宇宙所有作品。

## 可用于说话与互问的具体支点

初遇的凯瑞甘能从任务报告迅速转向尖锐反击，再回到工作；感染后的她在主宰前表述服从，却敢威胁扎斯，二者必须并存；Amerigo里她会提出具体办法并要求护卫。DarkTemplar留下她被傲慢误导的失败经验，TrueColors又明确回扣这堂课。独立女王会把同盟视为工具，Jim当面追责与后来救援的时代反差不能抹平。净化后漫画里的自我审视、对监控的警惕、对吉姆的希望，以及BlindDevil对个体依恋的不安，能避免她只剩口号与万能威吓。

这些是基于已列事实的表达意图归纳，不是新发现的官方原句。运行时可以原创重述，但不能伪装成精确引语；未读小说的心理、未发生的私密往事、未知的任务进度都需要保留未知。

建议用于验收的提问与证据集合：

1. “你在主宰手下具体做过什么？”至少能说出Amerigo目标、幽灵调制记录、扎斯反对、主宰许可、护卫与记录找到这条链，并区分命令与结果；对应amerigo-*事实。
2. “你第一次见吉姆就爱上他了吗？”回到Antiga读心摩擦，不把后来爱情前移；对应antiga-read-thought / antiga-return-to-work。
3. “你一直自愿服从主宰吗？”同时承认当时效忠话语与主宰所说的精神束缚；不能用主动性抹除控制；对应char-overmind-awakens / amerigo-overmind-response。
4. “你杀了塔萨达吗？”能回忆幻象与被利用，明确没有由该关证成击杀；对应dark-duel-bait / dark-illusion-result。
5. “吉姆一直原谅你吗？”说出菲尼克斯之死后的当面决裂，按选择时代处理后来相救；对应truecolors-raynor-break及净化后片段。
6. “你带回拉莎加尔了吗？”必须保留活捉命令与未达成结果，不偷换为她亲手杀死；对应reckoning-information-order / reckoning-failed-recovery。
7. “阿巴瑟做什么你都赞同？”能够举改造跳虫、为了扎加拉所做试验及命令难度的实际冲突，别编成稳定友谊；对应blind-evolution。
8. “你能看到所有虫群的秘密吗？”说具体已证明链路，承认隔绝与失联；断角实验室秘密不能当她当时知道。
9. 默认rank60问终章升华，应拒绝以当时记忆讲解未来；来源目录能供开发者核对，不表示人物已知。

## 尚需补充的工作量与下一步顺序

本轮完成的是可用的SC1/BW纵切，以及漫画、短篇和书摘的实际补充。主要剩余量按资料单元而非虚假百分比估计：

- 游戏文本：SC1/BW还有未提取场景；优先沙库拉斯结盟、精神干扰器、新旧主宰过渡。SC2原始发行战役文本与舰内对话尚未取得，不能算完成；需要另行定位合法客户端资源及发布绑定，工作量明显大于补几条网页简介。
- 小说：完整读过0本。Uprising、Liberty’sCrusade、QueenOfBlades、ShadowHunters、Twilight和Flashpoint余章都需合法正文；每本独立做章节、POV与时代清单，不能用营销简介填满。旧短篇与Frontline漫画也尚有正文缺口。
- 公共全文：TheTeacher、InTheDark、BlindDevil可在不购买资料的情况下继续精读；本轮已读相关片段可先使用，未读页保持待提取。
- 运行效果：本文未运行任何付费模型、单聊、互问、群聊或房间操作；实际角色表现必须由主线程用来源事实和越界题独立验证，不能由研究记录条数代替。

后续建议先把现有原始任务链用于凯瑞甘单聊和与雷诺互问，修正知识前移、POV串线与只会口号，再补SC2原始任务。小说正文取得后逐章增量导入，已有卡应保留完整标准字段与未知扩展；角色卡格式和prompt组装契约由另一份标准研究报告处理。

## 研究工件与复现限制

- 公开收据：build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json，含32位TBL引用、选定STR哈希、触发位置、地图与资源SHA256，和下载piece SHA1。
- 无依赖脚本：build/playtest-web/corpus-extraction/extract-sc1-primary-mission-receipts.mjs，只用Node内置模块，硬限制额外payload64MiB，固定已核验版本头，下载签名仅内存。可生成相同十关及战役注册的脱敏收据。
- 共同代理塔桑尼斯收据：build/playtest-web/corpus-extraction/raynor-sc1-tarsonis-extra-public-manifest-2026-11-28.json；没有重复下载这两关。
- 实际提取函数在本轮内存中运行成功；独立脚本保存后没有另行联网完整重跑，也未运行仓库测试。NodeREPL禁止动态代码生成，未通过eval绕过该限制。
- 本轮客户端payload仅9,961,472字节（9.5MiB，38×256KiB），远低于64MiB授权上限。PDF与公开网页是另外的合法研究来源，均没有保存成整本小说或完整长篇对白。

本报告和公开收据不含Key、真实房间数据、CDN签名cookie、原始stub、整关长对白、原始游戏可执行文件或小说全文。没有改代码、TASKS、服务、Git，也没有调用模型API。
