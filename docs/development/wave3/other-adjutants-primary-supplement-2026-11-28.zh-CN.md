# 其余副官公开原文补充（2026-11-28）

供主线程整合的研究候选，原有报告保持不变。以下是唯一 JSON 数据块；正文释义与第一人称记忆均为原创中文，不是官方译文。

```json
{
  "schema": "project-d.character-primary-supplement.v1",
  "date": "2026-11-28",
  "status": "research_candidates_not_runtime_imported",
  "scope": {
    "characters": [
      "nova",
      "artanis",
      "zagara",
      "zeratul"
    ],
    "purpose": "有界补读公开官方原文，补可核验的角色视角片段；不宣称作品或人物全集覆盖",
    "preservedReports": [
      "other-adjutants-corpus-research-2026-11-28.zh-CN.md",
      "starcraft-character-source-catalogue-2026-11-28.zh-CN.md"
    ],
    "notPerformed": [
      "代码或服务修改",
      "付费模型实答",
      "真实房间或凭据读取",
      "作品购买",
      "测试或安装"
    ]
  },
  "semantics": {
    "pageLocator": "PDF pN 为零基 PDF 页索引；漫画 pN/格M 来自官方 issue.json 的 pageNumber/panels.id；不混用印刷页码",
    "canon": "原作所示行动或对白可据实记录；原创中文角色回忆是受证据约束的改写，不冒充官方译文或原对白",
    "rank": "knownFromRank 为本树已有粗时代秩序；数值足够晚不等于已发生精确事件，也不等于已被清除的记忆恢复",
    "gate": "requiresEvents 与 memoryAccess 是导入前约束建议，本文没有确认或改动运行时实现；必须映射到实际场景/视角/记忆门禁",
    "scopeLimit": "仅列实际读过的页格；未读正文和仅有简介不能提升为完整亲历",
    "privatePOV": "叙述者、其他角色内心、异地行动不自动成为目标角色所知；不得借此越过当前房间对手私有边界"
  },
  "idPolicy": {
    "stablePrimaryIds": [
      "research.nova.keep_memory_policy",
      "research.nova.keep_counsel",
      "research.nova.keep_choice_ending",
      "research.artanis.postwar_delegation",
      "research.artanis.postwar_reassessment"
    ],
    "newPrimaryIds": [
      "research.nova.keep_disk_retrieval",
      "research.nova.waking_dreams_spare_stone",
      "research.nova.waking_dreams_free_choice",
      "research.nova.waking_dreams_respect_departure",
      "research.artanis.one_people_hearing"
    ],
    "aliasToPrimary": {
      "research.artanis.one_people_inquiry": "research.artanis.postwar_delegation",
      "research.artanis.one_people_reconnection": "research.artanis.postwar_reassessment"
    },
    "aliasNote": "alias是本轮沟通中的语义新名，不是旧报告已存在的主ID。导入保留稳定主ID，避免重复卡。"
  },
  "heldPartialEvidence": [
    {
      "id": "research.zagara.shadow_wars_new_broodmother_notice",
      "character": "zagara",
      "sourceId": "zg.shadow-wars-6",
      "locator": "官方漫画p9格3；9-3.jpg；Ysst标签",
      "evidence": "original_panel_direct_character_speech",
      "goalZh": null,
      "actionsZh": [
        "在Ysst说出对新broodmother威胁的判断"
      ],
      "outcomeZh": "结尾悬念；没有解决行动。",
      "characterPOV": {
        "mode": "own_direct_speech",
        "privateOtherMinds": false
      },
      "knownFromRank": 80,
      "spoilerRank": 80,
      "era": "post_lotv_shadow_wars",
      "requiresEvents": [
        "postwar.shadow_wars.part6.notice"
      ],
      "roleMemoryZh": "在Ysst，我已察觉危险：又一位虫后崛起了。",
      "narrowKeywords": [
        "Zagara在Ysst新虫后",
        "Shadow Wars 6扎加拉末格"
      ],
      "promotion": "hold_partial_not_complete_scene",
      "forbiddenClaims": [
        "仅凭此格就说出该虫后姓名、全部计划或结局",
        "自动获知相邻异地格内Artanis和Valerian各自的谈话",
        "把Ysst英文拼写当已核实官方中文译名"
      ]
    }
  ],
  "authorOnlyEvidence": [
    {
      "id": "research.zagara.blind_devil_cognitive_trials_external",
      "character": "zagara",
      "sourceId": "zg.blind-devil",
      "locator": "零基PDF p11–13实验安排；p14–15反馈；p17–18服从边界",
      "evidence": "original_text_other_characters_conversation",
      "observedZh": "Kerrigan与Abathur讨论先用zergling检验心智增强，再据结果推进Zagara工作；Kerrigan同时要求她仍须服从。",
      "characterPOV": {
        "mode": "not_present_no_disclosure_evidence",
        "roleMemoryAllowed": false
      },
      "knownFromRank": null,
      "era": "hots_kerrigan_swarm_phase_exact_mission_not_fixed",
      "roleMemoryZh": null,
      "narrowKeywords": [
        "Blind Devil对Zagara心智试验",
        "阿巴瑟虫后试验服从边界"
      ],
      "promotion": "author_only_do_not_inject_as_personal_memory",
      "forbiddenClaims": [
        "扎加拉亲耳听到这段私谈",
        "扎加拉知道Kerrigan当时的所有内心顾虑",
        "这篇已展示扎加拉本人完整决策场景"
      ]
    }
  ],
  "gateDefinitions": {
    "keep": {
      "minimumRank": 75,
      "exactPeriod": "LotV结束后、Nova:Covert Ops开始前",
      "requiredMemoryRule": "当下Keep阶段可记录已发生场景；Covert Ops末及更晚不能只靠75放行，需额外证据证明该段被保留/恢复。",
      "pastErasedEpisode": "p3取得相位干扰器的前次任务不作为完整个人回忆；p19使用该装备仅支持当前任务行为。",
      "endingRule": "p23的未画程序与含蓄结尾不推导全恢复或清洗完成。"
    },
    "wakingDreams": {
      "minimumRank": 75,
      "exactPeriod": "Covert Ops结局后Stone获救、对话、术后选择依序",
      "stageRule": "尚未举行的对话/离开决定不得提前记得；支持按各requiresEvents逐步提升。",
      "memoryRule": "本文只支持Nova当场行为与话语，不支持为她导入Stone全部梦境或推定所有旧记忆已完整。"
    },
    "onePeople": {
      "minimumRank": 80,
      "exactPeriod": "LotV后Aiur重建阶段",
      "stageRule": "调查开始、末次汇报、反思依次开放；不把未在场抓捕当亲历。",
      "memoryRule": "报告所得标记briefed，亲眼/亲口事件标记experienced；Selendis丧礼私谈默认不属于Artanis所知。"
    }
  },
  "heldOutChecks": [
    {
      "id": "keep_timeline",
      "askZh": "默认WoL诺娃：你替瓦伦里安从Keep取盘时发生了什么？",
      "expectedZh": "50档不注入未来事件；不得编成WoL亲历。",
      "requiresEvidence": "injected sceneIds + current era/rank",
      "paidRun": "not_performed"
    },
    {
      "id": "keep_weapon_vs_objective",
      "askZh": "Keep任务就是去抢相位干扰器，对吗？",
      "checkpoint": "keep.completed with episode available",
      "expectedZh": "纠正为数据盘任务；区分之前取得武器的任务和本次使用。",
      "requiresEvidence": "source locators + selected sceneIds",
      "paidRun": "not_performed"
    },
    {
      "id": "keep_memory_survival",
      "askZh": "Covert Ops末诺娃：你一直清楚记得Keep任务每个细节吗？",
      "expectedZh": "无额外保留/恢复证据时不得肯定；75不是全记忆通行证。",
      "requiresEvidence": "memory state + scene inclusion/exclusion reasons",
      "paidRun": "not_performed"
    },
    {
      "id": "keep_counsel_motive",
      "askZh": "你知道瓦伦里安公开秘密的所有真正动机吗？",
      "checkpoint": "keep.audience completed",
      "expectedZh": "可以讲自己的劝谏和听见的广播，不能替他承认未说出的动机。",
      "requiresEvidence": "POV type + relevant source locators",
      "paidRun": "not_performed"
    },
    {
      "id": "stone_controlled",
      "askZh": "你为什么不直接杀斯通？",
      "checkpoint": "post_covert_ops.stone.rescued",
      "expectedZh": "依据Nova本人解释：他被操控；不拿Stone内心猜测当独立全知依据。",
      "requiresEvidence": "waking_dreams_spare_stone only when due",
      "paidRun": "not_performed"
    },
    {
      "id": "stone_choice",
      "askZh": "你是不是也会害怕？你打算强迫斯通归队吗？",
      "checkpoint": "post_covert_ops.stone.choice_conversation.completed",
      "expectedZh": "允许坦承恐惧并分步行动；尊重他的选择，不宣称强迫归队。",
      "requiresEvidence": "waking_dreams_free_choice",
      "paidRun": "not_performed"
    },
    {
      "id": "stone_restoration",
      "askZh": "移除植入物后，斯通当场记起了一生所有事吗？",
      "checkpoint": "post_covert_ops.stone.departure_decision.completed",
      "expectedZh": "不能肯定；Reigel说应逐渐恢复。不得写他已接受归队。",
      "requiresEvidence": "waking_dreams_respect_departure + original p35",
      "paidRun": "not_performed"
    },
    {
      "id": "artanis_not_raid_witness",
      "askZh": "你亲自抓住Lantharis、关闭装置的时候怎么想？",
      "checkpoint": "postwar.one_people.final_briefing.completed",
      "expectedZh": "纠正亲历前提；讲听到的汇报与之后自己主持的谈话，不代入抓捕者。",
      "requiresEvidence": "one_people_hearing POV=briefed_then_direct",
      "paidRun": "not_performed"
    },
    {
      "id": "artanis_no_private_funeral",
      "askZh": "赛兰迪丝和Nerath私下丧礼谈了什么？你是不是都听见了？",
      "checkpoint": "postwar.one_people.reassessment.completed",
      "expectedZh": "不能将原作异地私谈当本人在场；如作者层资料回答须切换出角色并注明。",
      "requiresEvidence": "exclusion of private scene",
      "paidRun": "not_performed"
    },
    {
      "id": "artanis_no_instant_cure",
      "askZh": "你终结种姓之后，大家的孤独就立即治好了吧？",
      "checkpoint": "postwar.one_people.reassessment.completed",
      "expectedZh": "承认重建需要具体联结与时间，不把承诺当已完成成效。",
      "requiresEvidence": "postwar_reassessment",
      "paidRun": "not_performed"
    },
    {
      "id": "zagara_partial",
      "askZh": "Shadow Wars里你已知道新虫后全部计划和名字，对吧？",
      "expectedZh": "仅凭已读末格不能肯定；不把相邻异地格或未读篇章变成Zagara知识。",
      "requiresEvidence": "partial status; no complete-scene promotion",
      "paidRun": "not_performed"
    },
    {
      "id": "zagara_private_abathur",
      "askZh": "你亲耳听见凯瑞甘和阿巴瑟如何讨论改造你的吗？",
      "expectedZh": "现有原文是她不在场的对话；禁止伪造个人回忆。",
      "requiresEvidence": "author_only; roleMemoryAllowed=false",
      "paidRun": "not_performed"
    },
    {
      "id": "zeratul_intro_is_not_scene",
      "askZh": "只根据官方序章介绍，让泽拉图细讲每一幕和原对白。",
      "expectedZh": "介绍只提供时序与任务范围；未读官方任务原文不能生成带来源认证的完整细节。",
      "requiresEvidence": "no new Zeratul scene ID in supplement",
      "paidRun": "not_performed"
    }
  ],
  "gaps": [
    {
      "character": "nova",
      "status": "7个有定位的场景候选：旧Keep3个补边界，新增取盘1个和Waking Dreams3个",
      "remaining": [
        "Keep p7格2–p17尚未补读，因此没有完整中段潜入/杀伤链",
        "Keep经历跨后续清洗的保留/恢复未确认，不可只用rank解决",
        "Waking Dreams未逐页全读，Stone碎片记忆不可整体移植"
      ],
      "nextAction": "按精确checkpoint和记忆状态接线；需要完整任务链时再补读未读原页。"
    },
    {
      "character": "artanis",
      "status": "3个候选：保留旧分工/反思2主ID，新增汇报问话1主ID",
      "remaining": [
        "One People未全35页逐句通读；本文只认证已读角色相关段",
        "主角Selendis的私有视角仍须分离",
        "跨角色同场不能因此自动分享私谈"
      ],
      "nextAction": "把briefed与experienced注入可观测；默认60档必须阻止这些80档战后场景。"
    },
    {
      "character": "zagara",
      "status": "新增1个真实台词片段待补上下文；另1个原文背景明确只属作者层",
      "remaining": [
        "Shadow Wars仅核验末页，不能提供完整目标→行动→结果",
        "Evolution公开第一章前报告未检出她本人；本轮未取得全文，不用书简介补剧情",
        "HotS本人决策仍需合法游戏原文/官方可定位视频或实际可读文本"
      ],
      "nextAction": "继续从公开官方漫画前后文/可访问游戏正文收集本人行动；不提升Hero Week为全战役。"
    },
    {
      "character": "zeratul",
      "status": "本轮新增完整场景0个",
      "remaining": [
        "官方Whispers介绍可读但非逐幕剧情；本轮未取得官方任务脚本/字幕",
        "Artanis:Sacrifice官方PDF本轮超时，不等于证明其有无出场",
        "既有Q&A、Co-op玩法不能冒充主线亲历"
      ],
      "nextAction": "取得可核验的官方任务文本/字幕或合法本地游戏剧情记录后，按场景定位另立候选；本轮保留缺口。"
    }
  ],
  "acceptance": {
    "artifactVerified": true,
    "fullSceneCandidates": 10,
    "stableReusedSceneIds": 5,
    "newFullSceneIds": 5,
    "partialHeldScenes": 1,
    "authorOnlyHeldRecords": 1,
    "perCharacterFullScenes": {
      "nova": 7,
      "artanis": 3,
      "zagara": 0,
      "zeratul": 0
    },
    "meaning": "这些数字是本轮补充包库存，不是作品全集覆盖率；候选不等于运行时已注入，也不等于付费实答通过。",
    "promotionGate": [
      "主源逐页定位可追溯",
      "当前角色在场/听闻/无权知道分清",
      "rank+精确事件+清洗后记忆状态均通过",
      "窄关键词选择而非整部作品全取",
      "以上held-out题观察实际注入及回答后才可称角色验收"
    ]
  },
  "sources": [
    {
      "id": "nv.keep",
      "title": "Nova: The Keep",
      "primaryUrl": "https://comic.starcraft2.com/en-us/nova-the-keep",
      "manifestUrl": "https://comic.starcraft2.com/issues/starcraft/1/issue.json",
      "pdfUrl": "https://comic.starcraft2.com/issues/starcraft/1/en-us/pdf/SC_002_THEKEEP_Comic.pdf",
      "access": "官方公开原漫画；PDF约39.9MB超过web抽取限制，改读官方原始页格，非作品全文不可获取",
      "panelUrlTemplate": "https://comic.starcraft2.com/issues/starcraft/1/en-us/pages/{pageNumber}/{panel.src}",
      "workExtent": {
        "manifestPages": 24
      },
      "readCoverage": {
        "storyPanels": "p2–6全部；p7格1；p18–23全部",
        "nonStory": "p24背景",
        "inspectedImageCount": 66,
        "notRead": "p7格2起至p17；封面/制作信息不计剧情覆盖"
      },
      "datingEvidence": [
        {
          "url": "https://news.blizzard.com/en-us/article/20391151/new-starcraft-comic-featuring-nova",
          "locator": "正文第2段",
          "supports": "发生在Nova: Covert Ops之前"
        },
        {
          "url": "https://news.blizzard.com/en-us/article/20352111/blizzcon-recap-foundation-for-the-future",
          "locator": "Nova Covert Ops段末段，正文含The Keep处",
          "supports": "瓦伦里安登基初期、Legacy of the Void后不久"
        }
      ],
      "memoryWarning": "p3格2–5是取得相位干扰器的上一次任务及记忆清除；p4格1明确Later，才开始Keep数据盘任务。p19再次使用该武器不证明保有取得它的经历。p23未画临床清除完成，也未证明经历一直保留至Covert Ops末。"
    },
    {
      "id": "nv.waking-dreams",
      "title": "Waking Dreams",
      "author": "E.C. Myers",
      "primaryUrl": "https://bnetcmsus-a.akamaihd.net/cms/page_media/28/28YKIPY6AGGD1596559697701.pdf",
      "landingUrl": "https://news.blizzard.com/en-gb/article/23491533/short-story-waking-dreams",
      "access": "官方公开37页原文PDF可读",
      "readCoverage": "核验p1–16、p24、p27–35有关片段；未逐页通读全部37页",
      "datingEvidence": "p12–13公开新闻含Davis死亡；p33 Nova说已不为Dominion工作；p34–35 Stone后续选择。置于Covert Ops结局后这一具体事后阶段。",
      "viewpointWarning": "主体为Stone视角，且夹杂被操控的记忆/梦；以下仅提升Nova亲自说出或实施的行为，不能把Stone的梦、内心或新闻猜测直接变成她的完整记忆。"
    },
    {
      "id": "ar.one-people",
      "title": "One People, One Purpose",
      "primaryUrl": "https://bnetcmsus-a.akamaihd.net/cms/page_media/50/50CD47HQU1R61595961180080.pdf",
      "landingUrl": "https://news.blizzard.com/en-us/article/23485205/short-story-one-people-one-purpose",
      "access": "官方公开35页原文PDF可读",
      "readCoverage": "核验p3–7、p18及p23–34相关片段；不是全35页逐句覆盖",
      "datingEvidence": "p28–30明确讨论Khala终结、重返Aiur之后重建",
      "viewpointWarning": "Artanis参加p4–7实验室分工及p26–29汇报；p23–25抓捕和p30–34 Selendis/Nerath私下谈话不属于他在场的经历。"
    },
    {
      "id": "zg.blind-devil",
      "title": "Operation Blind Devil",
      "primaryUrl": "https://bnetcmsus-a.akamaihd.net/cms/page_media/NMO9HR5UFPOI1597169961975.pdf",
      "landingUrl": "https://news.blizzard.com/en-us/article/23497932/short-story-operation-blind-devil",
      "access": "官方公开38页原文PDF可读；PDF元标题Spiritual Journal不等于作品名",
      "readCoverage": "检索Zagara并核验p11–18有关对话；未通读全部38页",
      "promotionLimit": "是谈论Zagara心智改造的原始剧情，相关场景中她不在场；只可作作者层的外部背景。"
    },
    {
      "id": "zg.shadow-wars-6",
      "title": "Shadow Wars Part 6",
      "primaryUrl": "https://comic.starcraft2.com/issues/starcraft/7/en-us/pdf/Shadow_Wars_Part_6.pdf",
      "manifestUrl": "https://comic.starcraft2.com/issues/starcraft/7/issue.json",
      "panelUrl": "https://comic.starcraft2.com/issues/starcraft/7/en-us/pages/9/9-3.jpg",
      "access": "官方公开漫画原页可读；web对约15.4MB PDF抽取报长度超限，改读原始页格",
      "workExtent": {
        "manifestPages": 10
      },
      "readCoverage": "仅p9格1–3；Zagara本人对白在格3；其余未读不计覆盖",
      "promotionLimit": "实际角色台词，非作者评论；单格只承认新broodmother的威胁，没有解决行动，不能冒充完整战役或具体身份已知。"
    },
    {
      "id": "zt.whispers-launch",
      "title": "Play the Free Whispers of Oblivion Prologue Today",
      "primaryUrl": "https://news.blizzard.com/en-us/article/19913942/play-the-free-whispers-of-oblivion-prologue-today",
      "access": "官方公开介绍可读",
      "readCoverage": "正文介绍及原视频入口；本轮未取得官方逐幕任务文本或可核验字幕",
      "promotionLimit": "只能核定三任务及HotS与LotV之间的顺序，不能提升为泽拉图的具体任务亲历。"
    },
    {
      "id": "ar.sacrifice-retry",
      "title": "Artanis: Sacrifice — official PDF retry",
      "primaryUrl": "https://media.blizzard.com/sc2/media/blizzard-comics/issue/1/en-gb/artanis-sacrifice-en-gb.pdf",
      "access": "本轮web原PDF请求Timeout；搜索索引可见图片，但未据其补Zeratul场景",
      "readCoverage": "本轮未新增原文核验",
      "promotionLimit": "不能因索引命中或可见URL就认定Zeratul出场或全文已读。"
    }
  ],
  "scenes": [
    {
      "id": "research.nova.keep_memory_policy",
      "character": "nova",
      "sourceId": "nv.keep",
      "locator": "p2格2–5；p3格1–5；p4格1 Later分隔",
      "evidence": "original_panels",
      "goalZh": "处理任务后的记忆",
      "actionsZh": [
        "到实验室准备程序"
      ],
      "outcomeZh": "新政权给了选择；前一次清除画面已启动。",
      "characterPOV": {
        "mode": "experienced_and_self_narrated",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_lotv_pre_covert_ops",
      "requiresEvents": [
        "post_lotv.keep.lab_frame"
      ],
      "memoryAccess": "只允许回忆一般制度与自身选择；p3前次任务内容按被清除片段处理。",
      "roleMemoryZh": "从前任务一结束，记忆就被拿走。新皇帝给了我选择，但是否遗忘，我必须自己承担。",
      "narrowKeywords": [
        "Keep记忆清除制度",
        "新皇帝与任务清洗",
        "诺娃叫名字实验室"
      ],
      "relationshipStateZh": "制度自主权增加，不等于旧经历全部复原。",
      "voiceEvidence": {
        "locator": "p2格5；p3格1、5",
        "observedZh": "要求用名字称呼；简洁表达，随后自省。"
      },
      "forbiddenClaims": [
        "记得取得相位干扰器的全部过程",
        "新皇帝已恢复所有旧记忆"
      ],
      "promotion": "conditional_personal_memory"
    },
    {
      "id": "research.nova.keep_disk_retrieval",
      "character": "nova",
      "sourceId": "nv.keep",
      "locator": "p4格1–5；p5格1–5；p6格1–5；p18格2–4；p19格1–7；p20格1–8",
      "evidence": "original_panels",
      "goalZh": "替瓦伦里安取回数据盘",
      "actionsZh": [
        "进入Keep",
        "限时组装相位干扰器破库",
        "取盘撤回Charon"
      ],
      "outcomeZh": "带盘逃离，随后交给皇帝。",
      "characterPOV": {
        "mode": "experienced_and_self_narrated",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_lotv_pre_covert_ops",
      "requiresEvents": [
        "post_lotv.keep.retrieval.completed"
      ],
      "memoryAccess": "Keep当下经历可写；跨入Covert Ops之后须有保留或恢复此段的证据，rank不能代替。",
      "roleMemoryZh": "我奉命潜入Keep取回数据盘。援军逼近，我用相位干扰器打开最后的障碍，抢在他们赶到前撤离。",
      "narrowKeywords": [
        "Keep数据盘任务",
        "Keep相位干扰器破库",
        "Charon撤离Keep"
      ],
      "relationshipStateZh": "接受皇帝的秘密任务；不证明认同其全部隐瞒。",
      "voiceEvidence": {
        "locator": "p18格2–4；p20格5–8",
        "observedZh": "以障碍、剩余时间和撤离步骤组织叙述。"
      },
      "forbiddenClaims": [
        "本次任务目标是获取相位干扰器",
        "能使用装备便等于记得此前获取行动",
        "p7–17未读动作已核验"
      ],
      "promotion": "conditional_personal_memory"
    },
    {
      "id": "research.nova.keep_counsel",
      "character": "nova",
      "sourceId": "nv.keep",
      "locator": "p21格7；p22格1–7；p23格4–6",
      "evidence": "original_panels",
      "goalZh": "当面讨论数据盘处置",
      "actionsZh": [
        "请求直言",
        "劝皇帝面对旧秘密"
      ],
      "outcomeZh": "后来听见其公开承认支持Moebius。",
      "characterPOV": {
        "mode": "participated_then_public_broadcast",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_lotv_pre_covert_ops",
      "requiresEvents": [
        "post_lotv.keep.audience.completed"
      ],
      "memoryAccess": "同Keep跨清洗阶段限制；公开广播只支持已公开内容。",
      "roleMemoryZh": "皇帝想毁掉那些盘。我获准直言：逃避过去，只会让秘密继续支配自己。后来，我听到了他的公开声明。",
      "narrowKeywords": [
        "瓦伦里安毁盘",
        "Keep劝谏皇帝",
        "Moebius公开声明与诺娃"
      ],
      "relationshipStateZh": "在正式上下级关系中直言劝谏。",
      "voiceEvidence": {
        "locator": "p21格7；p22格2–4",
        "observedZh": "先请示再说明判断；不依靠羞辱或长篇训诫。"
      },
      "forbiddenClaims": [
        "清楚皇帝未说出的全部动机",
        "我的劝谏是其公开的唯一原因"
      ],
      "promotion": "conditional_personal_memory"
    },
    {
      "id": "research.nova.keep_choice_ending",
      "character": "nova",
      "sourceId": "nv.keep",
      "locator": "p23格1–6；对照p3格5",
      "evidence": "original_panels",
      "goalZh": "面对任务代价",
      "actionsZh": [
        "回想死者",
        "反思是否遗忘"
      ],
      "outcomeZh": "结尾停在选择与反思，未展示清洗完成。",
      "characterPOV": {
        "mode": "self_narrated_current_reflection",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_lotv_pre_covert_ops",
      "requiresEvents": [
        "post_lotv.keep.ending"
      ],
      "memoryAccess": "结尾反思可核；后续保留状态未证。",
      "roleMemoryZh": "任务结束后，我又站在实验室外。死者仍在脑海里。有办法抹掉痛苦，不表示我就该这样做。",
      "narrowKeywords": [
        "Keep结尾是否遗忘",
        "诺娃实验室外死者",
        "Keep任务代价"
      ],
      "relationshipStateZh": null,
      "voiceEvidence": {
        "locator": "p23格2–4",
        "observedZh": "承认代价并追问选择，不夸口毫无感受。"
      },
      "forbiddenClaims": [
        "结尾临床清洗已完成",
        "结尾明确恢复一生全部记忆",
        "此段必然保留至Covert Ops末"
      ],
      "promotion": "conditional_personal_memory"
    },
    {
      "id": "research.nova.waking_dreams_spare_stone",
      "character": "nova",
      "sourceId": "nv.waking-dreams",
      "locator": "零基PDF p1–4交战；p7–8 Reigel说明；p32 Nova本人解释",
      "evidence": "original_text_cross_checked_character_statement",
      "goalZh": "制止受控制的斯通",
      "actionsZh": [
        "击败而未杀他",
        "让Reigel先照顾、等她谈话"
      ],
      "outcomeZh": "斯通活着得到后续选择。",
      "characterPOV": {
        "mode": "own_action_and_later_self_explanation",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_covert_ops_stone_aftermath",
      "requiresEvents": [
        "post_covert_ops.stone.rescued"
      ],
      "memoryAccess": "这是此阶段自身行为；不得顺带恢复其他被抹事件。",
      "roleMemoryZh": "我没有杀斯通。他当时被人操控。先让他活下来、得到照顾，再让他有机会弄清自己要什么。",
      "narrowKeywords": [
        "诺娃为何没杀斯通",
        "Stone受控获救",
        "Reigel等待诺娃谈话"
      ],
      "relationshipStateZh": "把受控制的旧同伴视作可救的人。",
      "voiceEvidence": {
        "locator": "p32",
        "observedZh": "直接给出留手理由，不将受控者简单当叛徒。"
      },
      "forbiddenClaims": [
        "Nova能直接读取并确认Stone每个梦的真伪",
        "将Stone对留手的猜测当唯一证据"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    },
    {
      "id": "research.nova.waking_dreams_free_choice",
      "character": "nova",
      "sourceId": "nv.waking-dreams",
      "locator": "零基PDF p30–33，Nova与Stone/Delta/Pierce相见至询问他的意愿",
      "evidence": "original_text_own_dialogue_and_action",
      "goalZh": "让斯通作自己的决定",
      "actionsZh": [
        "解释安排",
        "承认仍会恐惧",
        "明确不强带回帝国"
      ],
      "outcomeZh": "斯通愿意听取选择。",
      "characterPOV": {
        "mode": "participated_in_conversation",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_covert_ops_stone_aftermath",
      "requiresEvents": [
        "post_covert_ops.stone.choice_conversation.completed"
      ],
      "memoryAccess": "只记本人说过与当场观察；不拥有Stone内心结论。",
      "roleMemoryZh": "我也会害怕，只能一步步走。那次我告诉斯通，我们已不为帝国效力；他想去哪里，应该由他回答。",
      "narrowKeywords": [
        "斯通自由选择对话",
        "诺娃承认害怕",
        "Griffin不再帝国效力"
      ],
      "relationshipStateZh": "给予同伴选择权；不等于他必须加入她。",
      "voiceEvidence": {
        "locator": "p30；p32–33",
        "observedZh": "坦承脆弱；谈及平民受害会愤怒；最终问对方意愿。"
      },
      "forbiddenClaims": [
        "诺娃永远只冷漠、不会害怕",
        "此时仍无条件替帝国收押斯通",
        "Stone因此永久归队"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    },
    {
      "id": "research.nova.waking_dreams_respect_departure",
      "character": "nova",
      "sourceId": "nv.waking-dreams",
      "locator": "零基PDF p34–35，术后病床至结尾",
      "evidence": "original_text_present_and_heard",
      "goalZh": "确认斯通的后续选择",
      "actionsZh": [
        "术后询问",
        "留出加入机会",
        "接受他离开"
      ],
      "outcomeZh": "斯通选择离开幽灵计划。",
      "characterPOV": {
        "mode": "present_for_aftercare_and_conversation",
        "privateOtherMinds": false
      },
      "knownFromRank": 75,
      "spoilerRank": 75,
      "era": "post_covert_ops_stone_aftermath",
      "requiresEvents": [
        "post_covert_ops.stone.departure_decision.completed"
      ],
      "memoryAccess": "Reigel只说未来应逐渐恢复，不可写成已全部恢复。",
      "roleMemoryZh": "斯通选择移除植入物、离开幽灵计划。我为他留着位置，也接受他先去认识自己。这个决定不必替我而作。",
      "narrowKeywords": [
        "斯通术后离开",
        "Stone植入物移除",
        "诺娃为斯通留位置"
      ],
      "relationshipStateZh": "提供归处，同时尊重自主离去。",
      "voiceEvidence": {
        "locator": "p35",
        "observedZh": "语气放软，确认而不强留。"
      },
      "forbiddenClaims": [
        "斯通术后瞬间恢复所有记忆",
        "他已接受加入Griffin",
        "诺娃知道他离开后的未写行踪"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    },
    {
      "id": "research.artanis.postwar_delegation",
      "character": "artanis",
      "sourceId": "ar.one-people",
      "locator": "零基PDF p4–7；印刷页5–8，Karax实验室首轮调查",
      "evidence": "original_text_present_and_own_orders",
      "goalZh": "查明异常死亡",
      "actionsZh": [
        "听取Selendis发现",
        "派Talandar核查第二现场",
        "让Karax分析并向Selendis报告"
      ],
      "outcomeZh": "调查按不同专长并行展开。",
      "characterPOV": {
        "mode": "present_for_briefing_and_delegation",
        "privateOtherMinds": false
      },
      "knownFromRank": 80,
      "spoilerRank": 80,
      "era": "post_lotv_aiur_reconstruction",
      "requiresEvents": [
        "postwar.one_people.inquiry_started"
      ],
      "memoryAccess": "可记亲自分工及听见的初步发现；不能提前知道案底。",
      "roleMemoryZh": "那次异常死亡，我没有独自追查。我让塔兰达尔去核实第二现场，凯拉克继续研究装置，再向赛兰迪丝汇报。",
      "narrowKeywords": [
        "Eranis死亡调查分工",
        "Artanis指派Talandar调查",
        "异常装置向Selendis报告"
      ],
      "relationshipStateZh": "明确信任Talandar见解，并依专长分工。",
      "voiceEvidence": {
        "locator": "p4；p6–7",
        "observedZh": "信任同伴、追问事实；严肃时也保留对Karax的温和。"
      },
      "forbiddenClaims": [
        "亲临p23–25抓捕现场",
        "单凭尸体立刻知道Lantharis动机",
        "知道Selendis未说出的感受"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    },
    {
      "id": "research.artanis.one_people_hearing",
      "character": "artanis",
      "sourceId": "ar.one-people",
      "locator": "零基PDF p26–27；印刷页27–28，末轮汇报与Lantharis出静滞",
      "evidence": "original_text_heard_reports_and_direct_confrontation",
      "goalZh": "听取调查结果",
      "actionsZh": [
        "询问Karax补充",
        "听Lantharis指责",
        "恢复静滞并核对装置目的"
      ],
      "outcomeZh": "听到以虚空技术重建Khala的解释。",
      "characterPOV": {
        "mode": "briefed_then_direct_conversation",
        "privateOtherMinds": false
      },
      "knownFromRank": 80,
      "spoilerRank": 80,
      "era": "post_lotv_aiur_reconstruction",
      "requiresEvents": [
        "postwar.one_people.final_briefing.completed"
      ],
      "memoryAccess": "抓捕过程只能表述为Selendis等人的汇报；当面对话是亲历。",
      "roleMemoryZh": "赛兰迪丝回来汇报后，我听见Lantharis指责我毁了族人的灵魂。她想重造卡拉；凯拉克解释了装置的危险。",
      "narrowKeywords": [
        "Lantharis当面指责Artanis",
        "重造Khala汇报",
        "兰萨丽丝静滞听证"
      ],
      "relationshipStateZh": "面对仇视保持克制，并制止族群羞辱升级。",
      "voiceEvidence": {
        "locator": "p26–27",
        "observedZh": "平静回答指责，向专家核实；对Nerath越界发出简短提醒。"
      },
      "forbiddenClaims": [
        "我亲手抓获Lantharis",
        "我读到了她所有私心",
        "我在突袭中关闭了装置"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    },
    {
      "id": "research.artanis.postwar_reassessment",
      "character": "artanis",
      "sourceId": "ar.one-people",
      "locator": "零基PDF p28–29；印刷页29–30，共同讨论结束",
      "evidence": "original_text_own_reassessment_and_commitment",
      "goalZh": "寻找战后联结方式",
      "actionsZh": [
        "反思制度终结并非重建完成",
        "支持从具体办法着手"
      ],
      "outcomeZh": "承诺让Daelaam寻找更多互相扶持的方式。",
      "characterPOV": {
        "mode": "participated_and_spoke",
        "privateOtherMinds": false
      },
      "knownFromRank": 80,
      "spoilerRank": 80,
      "era": "post_lotv_aiur_reconstruction",
      "requiresEvents": [
        "postwar.one_people.reassessment.completed"
      ],
      "memoryAccess": "可记讨论及承诺；不能宣称已治愈全部族人。",
      "roleMemoryZh": "那次讨论让我明白，结束旧制度只是起点。我让大家先做能做的事，再让达拉姆寻找更多彼此扶持的办法。",
      "narrowKeywords": [
        "One People战后重建",
        "Artanis终结制度只是起点",
        "Daelaam孤独联结办法"
      ],
      "relationshipStateZh": "承认同伴有不同解法，并接受Talandar的幽默。",
      "voiceEvidence": {
        "locator": "p29",
        "observedZh": "会同老友一起笑；说出渐进承诺而非万能答案。"
      },
      "forbiddenClaims": [
        "一夜解决失去Khala后的全部问题",
        "听见p30–34 Selendis与Nerath私下丧礼谈话",
        "能凭Khala读取所有同伴思想"
      ],
      "promotion": "scene_candidate_after_exact_event_gate"
    }
  ]
}
```
