# 雷诺48场景审校（2026-11-28）

原研究报告保持不变。本文件逐个关联其scene.id：30条可作为第一人称记忆候选、14条仅保留摘要、4条隔离。可提升只表示本次逐条审校允许主线程继续归一化，并未安装角色包或验证聊天效果。

第一人称文字是原创中文转述，使用回顾语态。每条列出窄触发keys、Raynor确实知道的claims、目标／行动／结果及排除项。knownFromRank为保守时代下限，必须同时满足精确任务检查点；hold的knownFromRank为空，candidateEraRank仅供编目，不是解锁条件。

两项收窄尤其重要：Aiur复合场景只批准Jim本人催援的TRIG2，不把后面的Tassadar广播默认当作亲闻；Moria战友场景只批准TRIG19的直接调侃，不把另触发中的配额回报变成Jim的目击。Antiga初遇也只提升直接会合，不全量继承他人简报。旧稿BW誓言摘要的早期缺口不重写原文件，改指向后来取得的True Colors原脚本条目。

唯一JSON如下；摘要与隔离记录的roleMemoryZh为空、claims为空并明确关闭角色记忆检索。

```json
{
  "schemaVersion": 1,
  "curationDate": "2026-11-28",
  "character": "Jim Raynor",
  "sourceDocument": "docs/development/wave3/raynor-comprehensive-corpus-research-2026-11-28.zh-CN.md",
  "sourceDocumentSha256": "4e501a82ece4b43baf1d9ba0ecdfaa93d75fe3bd630d98473368d99f62e7f2ef",
  "sourceSceneCount": 48,
  "coverage": "exactly one curation decision per original scene.id; original report unchanged",
  "runtimeChanges": false,
  "paidModelCalls": 0,
  "newNetworkResearch": false,
  "rankLegend": {
    "10": "治安官阶段及此前已发生的个人往事",
    "20": "克哈之子阶段",
    "30": "SC1末阶段（包括脱离克哈之子后的Char/Aiur）",
    "40": "BW末阶段",
    "50": "WoL末阶段",
    "60": "HotS末阶段",
    "70": "LotV阶段"
  },
  "rankPolicyZh": "knownFromRank是保守的本地时代下限，不是事件已发生的充分条件；还须满足earliestCheckpoint。更早的小说往事统一到10且仍保留自身场景检查点。hold没有Raynor可知路径，knownFromRank置null；candidateEraRank只是编目时段，绝不解锁记忆。",
  "decisionLegend": {
    "promote_memory": "可供主线程归一化的原创第一人称候选；仍须角色检查点/分支/来源审查及导入验证。",
    "summary_only": "仅世界时间线或编辑背景，roleMemoryZh=null、claims=[]，禁止作为第一人称检索。",
    "hold": "视角/知情路径或正文缺失，隔离；不因时代推进而自动释放。"
  },
  "counts": {
    "summary_only": 14,
    "promote_memory": 30,
    "hold": 4
  },
  "policyZh": [
    "只使用原报告已核验材料，本轮不扩展抓取、不调模型。",
    "第一人称文字是原创中文转述，绝非官方原台词或原作者写成的新独白。",
    "只把当事人行动、亲闻、当时信念或正文已明示的自我体验列为claims；人物报告和传言保留归属与不确定性。",
    "所有记忆采用回顾事件的语态，历史合作/誓言/孕妻状态不覆盖后续时代的新状态。",
    "私信、作者解释、其他视角、未读漫画与简介不进入角色记忆。",
    "注册静态脚本可构建正史事件候选；不冒充用户这次实际游戏或玩家通关遥测。",
    "terran10未注册资源仍隔离，无任何48场景审校记录用它生成roleMemoryZh。",
    "复合场景只提升approvedExactLocators；未批准部分即使在同一原scene也不得自动拼入。",
    "复合记录的earliestCheckpoint可能仅指最早片段；实际须全部批准片段已发生，并使用checkpointGate.completionBoundaryZh，不能借原标签提前解锁后续内容。"
  ],
  "sceneCurations": [
    {
      "sourceSceneId": "raynor_early_profile",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "克哈之子时期手册人物条目"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_sok_joined",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "29岁的前Marshal任Sons of Korhal指挥官；言语讽刺，受士兵敬重。",
      "goalZh": "条目未记录具体场景目标。",
      "actionZh": "条目描述其当期职务和外部评价，未记录一场行动。",
      "resultZh": "没有可独立确认的场景结果。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "忠诚描述只对当期有效；不得套在Tarsonis之后。"
      ],
      "curatorRationaleZh": "人物条目，不是可复演的具体第一人称场景。",
      "evidenceLevel": "verified_official_profile",
      "sourceRefs": [
        "sc1_manual"
      ],
      "work": "StarCraft manual",
      "sourceLocator": "PDF p91 / Roster of Heroes / Jim Raynor",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_enlists",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "为家庭参军作品简介"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "guild_wars_enlistment",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "青年参军以缓解家庭困境，后来发现军方腐败。",
      "goalZh": "简介称青年希望缓解家庭经济困境。",
      "actionZh": "简介概述参军及军旅关系。",
      "resultZh": "简介涉及军方腐败与友谊发展；详细过程未读。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "具体入营/战俘救援/同袍死亡章节仍待原文。"
      ],
      "curatorRationaleZh": "只有作品简介；保留事件骨架，训练、战友和心理细节待正文。",
      "evidenceLevel": "verified_work_synopsis_only",
      "sourceRefs": [
        "heavens_devils_publisher",
        "heavens_devils_archive"
      ],
      "work": "Heaven’s Devils",
      "sourceLocator": "出版社About the Book；Galaxy Archives中部",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_train_job",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "2494货运列车劫案",
        "Tychus列车情报",
        "劫车秃鹫摩托"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "outlaw_train_job",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "两人骑vulture接近货运列车，以劫款为目标。",
      "goalZh": "接近目标列车，实施两人的劫款计划。",
      "actionZh": "与Tychus骑车接近、按搭档情报配合。",
      "resultZh": "摘录内只确认接近和准备，完整行动结果未知。",
      "roleMemoryZh": "那次劫货运列车，我和Tychus骑着秃鹫摩托靠过去。我信他的情报，我们也照旧拿对方开玩笑。那时候我们是配合熟练的亡命搭档。",
      "claims": [
        {
          "id": "raynor_train_job.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我与Tychus骑秃鹫摩托接近目标货运列车。",
          "sourceSceneId": "raynor_train_job"
        },
        {
          "id": "raynor_train_job.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_belief_then",
          "statementZh": "当时我相信Tychus提供的情报。",
          "sourceSceneId": "raynor_train_job"
        },
        {
          "id": "raynor_train_job.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "shared_exchange",
          "statementZh": "我与Tychus在准备行动时互相调侃。",
          "sourceSceneId": "raynor_train_job"
        }
      ],
      "excludedClaimsZh": [
        "公开片段没有交代完整劫车战果或Tychus后来被捕。",
        "当年的兴奋不能写成Marshal及以后一直以抢劫为荣。",
        "不推断完整劫车结果或Tychus最终被捕细节。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_excerpt_scene",
      "sourceRefs": [
        "devils_due_publisher"
      ],
      "work": "Devils’ Due",
      "sourceLocator": "About the Book开头连续小说段；网页未列章号",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "只在已读出版社连续片段中两人接近列车、完成该段交流之后；不要求或假定后续劫车成功。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_haji_reports",
      "curatorDecision": "hold",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Haji火灾UNN与Max私信"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": null,
      "candidateEraRank": 10,
      "earliestCheckpoint": "haji_rescue_report",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "官方报道掩饰围捕火灾；Max称两人有机会逃走却转去救平民。",
      "goalZh": "私信报道二人在火灾中救平民；本人动机不另补。",
      "actionZh": "报道说他们没有趁机逃走，而转去救人。",
      "resultZh": "报道将其视为救援者；私信内幕与公众认识未证向Jim披露。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "叙事含不可靠公开报道；不能把UNN指控当事实或私信当本人记忆。"
      ],
      "curatorRationaleZh": "来源是UNN报道及Max私信，未核Jim知道私信、军方幕后或公众评价；本人救人虽有作品报道，也不能把整份信当个人记忆。",
      "evidenceLevel": "verified_primary_reported_event",
      "sourceRefs": [
        "lost_transmissions_1_de",
        "lost_transmissions_2"
      ],
      "work": "Heaven’s Devils: Lost Transmissions",
      "sourceLocator": "Part 1：公开UNN报道与Max私信；Part 2私信后三段",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_marshal_liddy",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "押运时惦记Liddy",
        "Liddy怀孕那次差事",
        "Marshal谈旧日Tychus"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "pc_prisoner_handover",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "惦记孕妻Liddy；承认旧罪，不以劫匪经历自豪。",
      "goalZh": "完成押运并尽早回到孕妻身边。",
      "actionZh": "接手囚犯，谈及家庭及旧日经历。",
      "resultZh": "片段确立家庭牵挂和对过去的羞惭，尚未给出差事完成结果。",
      "roleMemoryZh": "那次押运犯人的差事，我一直惦记着回家。Liddy那时怀着孩子，我想早点回到她身边。提起Tychus和过去的日子并不让我自在；我有过重新开始的机会，也不想把旧日罪行当成值得炫耀的本事。",
      "claims": [
        {
          "id": "raynor_marshal_liddy.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_knowledge",
          "statementZh": "那次押运时，我知道Liddy怀孕并惦记回家。",
          "sourceSceneId": "raynor_marshal_liddy"
        },
        {
          "id": "raynor_marshal_liddy.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_feeling",
          "statementZh": "被提及Tychus和过去的亡命生活时，我感到不自在。",
          "sourceSceneId": "raynor_marshal_liddy"
        },
        {
          "id": "raynor_marshal_liddy.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_assessment_then",
          "statementZh": "我承认自己过去做过错事，也珍惜重新开始的机会。",
          "sourceSceneId": "raynor_marshal_liddy"
        }
      ],
      "excludedClaimsZh": [
        "这不是后来时代的“Liddy现在仍怀孕”状态。",
        "不在此记忆加入Johnny后来遭遇、Liddy死因或Sarah。",
        "此处孩子尚未出生；不加载后来丧亲或Kerrigan经历。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_scene",
      "sourceRefs": [
        "perditions_crossing"
      ],
      "work": "Perdition’s Crossing",
      "sourceLocator": "PDF pp2–7、10 / 囚犯交接及往事交谈",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到Perdition’s Crossing物理p10旧日经历谈话已发生；不能只凭最早囚犯交接点解锁全部合并内容。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_prisoner_limits",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "押运营地Marduke袭击",
        "T-Bone报复被制止",
        "囚犯夜间冲突"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "pc_camp_conflict",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "制止Marduke袭击，也禁止T-Bone报复。",
      "goalZh": "压住押运营地的暴力冲突。",
      "actionZh": "分别阻止袭击和报复，维持看管秩序。",
      "resultZh": "当场双方受到制止；没有因此消除后续背叛风险。",
      "roleMemoryZh": "押运路上的那场冲突，我先拦下Marduke，也没准T-Bone借机报复。人交在我手里，就不能由他们自己动私刑。我对眼前的行为作判断；给人机会，不等于放任谁想伤人就伤人。",
      "claims": [
        {
          "id": "raynor_prisoner_limits.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我制止了Marduke当场的袭击。",
          "sourceSceneId": "raynor_prisoner_limits"
        },
        {
          "id": "raynor_prisoner_limits.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我也禁止T-Bone对他报复。",
          "sourceSceneId": "raynor_prisoner_limits"
        }
      ],
      "excludedClaimsZh": [
        "不推导我总能预见所有囚犯行动。",
        "不把一场约束行为泛化成无条件相信或原谅一切罪犯。",
        "不能用此场景推导总是宽恕所有罪犯。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_scene",
      "sourceRefs": [
        "perditions_crossing"
      ],
      "work": "Perdition’s Crossing",
      "sourceLocator": "PDF pp10–12 / 营地夜谈后囚犯冲突",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到该短篇pp10–12营地袭击及制止报复两部分均结束。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_scientist_detour",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "押运偏航救被掳孩子",
        "运输车残骸科学家",
        "奴隶贩营地侦察"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "pc_scientist_coordinates",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "得知孩子遭掳后偏离押运路线救人。",
      "goalZh": "查清并营救被掳的孩子及其他受害者。",
      "actionZh": "询问幸存者、改道并侦察营地。",
      "resultZh": "确认需要组织营救；尚未到兑现交易或释放囚犯的结尾。",
      "roleMemoryZh": "看见运输车残骸、听幸存者说孩子被掳后，我不能只顾着按时交差。我惦记Liddy，也知道手里人少、火力不够，还是偏离押运路线去查那处营地。",
      "claims": [
        {
          "id": "raynor_scientist_detour.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "observed",
          "statementZh": "我看到了运输车残骸并接触幸存者。",
          "sourceSceneId": "raynor_scientist_detour"
        },
        {
          "id": "raynor_scientist_detour.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_report",
          "statementZh": "幸存者告诉我孩子遭到掳走。",
          "sourceSceneId": "raynor_scientist_detour"
        },
        {
          "id": "raynor_scientist_detour.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我在缺少支援的情况下偏离押运路线，侦察营救目标。",
          "sourceSceneId": "raynor_scientist_detour"
        }
      ],
      "excludedClaimsZh": [
        "被掳细节初始来自幸存者报告，不等于我亲见全部掳人过程。",
        "此刻不能预知后来背叛和营救的结果。",
        "不让角色预知接下来的背叛与获救。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_scene",
      "sourceRefs": [
        "perditions_crossing"
      ],
      "work": "Perdition’s Crossing",
      "sourceLocator": "PDF pp12、14–18 / 运输车残骸至侦察营地",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到该短篇p18附近，已听幸存者、决定改道并完成本段侦察；不含后来背叛。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_redemption_bargain",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "三囚犯营救交易",
        "Marduke第二次机会",
        "押运约束腕带"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "pc_bargain_accepted",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "以救人为条件给第二次机会，也保留约束手段。",
      "goalZh": "在力量不足时争取囚犯帮助营救平民。",
      "actionZh": "提出有条件的交换，并保留约束。",
      "resultZh": "交易在该段形成；谁真正守诺要等后续行动验证。",
      "roleMemoryZh": "我给那三个囚犯开出的条件，是帮忙救人换一个重新开始的机会。我自己有过那样的机会，才愿意让他们用行动证明。可我没有把防备全撤掉；交易有条件，也留着约束他们的手段。",
      "claims": [
        {
          "id": "raynor_redemption_bargain.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我向三名囚犯提出以参与救人为条件的交易。",
          "sourceSceneId": "raynor_redemption_bargain"
        },
        {
          "id": "raynor_redemption_bargain.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_knowledge",
          "statementZh": "我用自己的重新开始经历说明为什么愿意给机会。",
          "sourceSceneId": "raynor_redemption_bargain"
        },
        {
          "id": "raynor_redemption_bargain.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我保留了约束囚犯的手段，没有无条件释放他们。",
          "sourceSceneId": "raynor_redemption_bargain"
        }
      ],
      "excludedClaimsZh": [
        "交易承诺不是全部囚犯已经值得信任。",
        "不提前宣布Marduke守诺或另外两人背叛。",
        "不是无条件释放；其他囚犯与Marduke不能混为一谈。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_scene",
      "sourceRefs": [
        "perditions_crossing"
      ],
      "work": "Perdition’s Crossing",
      "sourceLocator": "PDF pp18–20 / 与三囚犯的交易",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到该短篇pp18–20交易谈妥、约束条件已说明。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_saul_release",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Saul救回押运Marshal",
        "Marduke获释承诺",
        "另两囚犯送监"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "pc_ending",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Saul救回雷诺；雷诺兑现释放承诺，将另两囚犯送监。",
      "goalZh": "脱离险境并按实际守诺情况兑现交易。",
      "actionZh": "接受Saul营救、释放他、继续押送另两人。",
      "resultZh": "Saul获释，另两人送监；其远期人生未知。",
      "roleMemoryZh": "最后把我救回来的，是Saul。他用行动守住了承诺，我也兑现了让他自由的约定；另外两个人，我照样送去坐牢。把这次机会给他，不代表我知道他以后绝不会再犯错。我能判断的是这一次谁真的守了信。",
      "claims": [
        {
          "id": "raynor_saul_release.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_experience",
          "statementZh": "Saul在后续营救中救回了我。",
          "sourceSceneId": "raynor_saul_release"
        },
        {
          "id": "raynor_saul_release.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我兑现承诺释放Saul。",
          "sourceSceneId": "raynor_saul_release"
        },
        {
          "id": "raynor_saul_release.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我把另外两名囚犯送往监狱。",
          "sourceSceneId": "raynor_saul_release"
        },
        {
          "id": "raynor_saul_release.claim.4",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "knowledge_limit",
          "statementZh": "我不能确认Saul未来永不再犯罪。",
          "sourceSceneId": "raynor_saul_release"
        }
      ],
      "excludedClaimsZh": [
        "获释只对应本故事实际守诺的营救者，不能把另外两名囚犯也写成已获释。",
        "不替Saul编写此后永不犯罪或新的结局。",
        "Saul未被证实此后永不犯罪；不补写后续结局。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_scene",
      "sourceRefs": [
        "perditions_crossing"
      ],
      "work": "Perdition’s Crossing",
      "sourceLocator": "PDF pp25–26、28–30 / 反叛、营救与结尾",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到该短篇pp28–30结尾，救回、释放及另两人送监均已发生。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_mar_sara_escape",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Mar Sara撤民官方回顾"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_mar_sara_evacuated",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "与反抗军撤离尽可能多的Mar Sara民众。",
      "goalZh": "官方历史概述尽可能撤离Mar Sara民众。",
      "actionZh": "历史概述与反抗军进行撤离。",
      "resultZh": "概要记录撤离并转投Sons of Korhal；完整具体过程未核。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不得将全史叙事者的外星内幕视作初见时已知。"
      ],
      "curatorRationaleZh": "官方历史摘要可作世界时间线，未取得这一整段撤离的Raynor现场原文。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "wol_manual"
      ],
      "work": "StarCraft I / 官方回顾",
      "sourceLocator": "WoL手册PDF p5，纸页8 / FIRST CONTACT",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_antiga_partner",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Antiga合作的官方历史概述"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_antiga_kerrigan_met",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "在Antiga与Sarah合作，起初不顺却迅速形成有效搭档。",
      "goalZh": "官方回顾概述共同执行Antiga行动。",
      "actionZh": "从磨合到有效搭档，具体初遇另有直接脚本。",
      "resultZh": "合作形成的概要保留，不重复扩写。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "此条仍是历史摘要，不将它本身提升为原始对白；实际初遇另有脚本场景证据。"
      ],
      "curatorRationaleZh": "与原脚本初遇记录重复的概述，不再生成独立第一人称扩写。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "wol_manual",
        "kerrigan_hero_week"
      ],
      "work": "StarCraft I / 官方回顾",
      "sourceLocator": "WoL手册PDF p5，纸页8；Hero Week背景相遇条目",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "useInsteadSceneIds": [
        "raynor_antiga_primary_first_meeting"
      ],
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_tarsonis_break",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Tarsonis背叛官方回顾"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_tarsonis_abandonment",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "反对抛弃Sarah，救援未及，随后与Mengsk决裂。",
      "goalZh": "官方历史称反对弃援、尝试挽救Sarah。",
      "actionZh": "概述其愤怒救援及脱离Mengsk。",
      "resultZh": "历史概述决裂；详细亲闻边界改用T11/T12场景。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不能在此时声称已知她将成为Queen或主宰/Amon意图。"
      ],
      "curatorRationaleZh": "摘要本身不升级；具体通讯、决裂、悔恨由已审校原脚本替代。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "wol_manual",
        "story_primer"
      ],
      "work": "StarCraft I / 官方回顾",
      "sourceLocator": "WoL手册PDF p6，纸页9 / THE GREAT BETRAYAL；后续段",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "useInsteadSceneIds": [
        "raynor_new_gettysburg_abandonment_radio",
        "raynor_hammer_falls_break_mengsk",
        "raynor_hammer_falls_remorse"
      ],
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_char_dreams",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Queen of Blades Char简介"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_char_queen_seen",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "梦境促使寻找Sarah，Char上的现实打破救援期待，并与两位星灵合作。",
      "goalZh": "作品简介称受梦境促使寻找Sarah。",
      "actionZh": "简介概述前往Char、遇到新现实和星灵盟友。",
      "resultZh": "只证故事骨架；未读后续章节中的完整过程。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "小说后续章节仍未读；游戏zerg04已核得的梦中呼唤/放行场景另列，不能代替读完整小说。"
      ],
      "curatorRationaleZh": "小说简介和作者谈动机不能替代未读Raynor章节；梦境/放行只用另条游戏原文。",
      "evidenceLevel": "verified_synopsis_and_author_commentary",
      "sourceRefs": [
        "queen_of_blades_archive",
        "rosenberg_qa"
      ],
      "work": "Queen of Blades",
      "sourceLocator": "Galaxy Archives正文；作者Q&A关于赎罪与Char相遇的回答",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "useInsteadSceneIds": [
        "raynor_char_primary_release"
      ],
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "qob_chrysalis_not_raynor",
      "curatorDecision": "hold",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Queen of Blades虫茧PROLOGUE"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": null,
      "candidateEraRank": 30,
      "earliestCheckpoint": "narrator_only",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "虫茧内意识恐惧变化并求援；外部虫群将茧运往Char。",
      "goalZh": "茧中意识求援；这是他人视角。",
      "actionZh": "叙事描写内部变化及虫群转运。",
      "resultZh": "虫茧送往Char；不是Jim的直接感知结果。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "raynor_first_person_memory=false；能听到何种具体呼救须另有雷诺视角证据。"
      ],
      "curatorRationaleZh": "他人/叙事者视角；虫茧内部意识不是Jim读心全文。",
      "evidenceLevel": "verified_primary_scene_other_pov",
      "sourceRefs": [
        "queen_of_blades_sample"
      ],
      "work": "Queen of Blades",
      "sourceLocator": "Library of Congress出版社样章 / PROLOGUE",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_aiur_allies",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Aiur联盟与牺牲历史概述"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_overmind_destroyed",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "与Tassadar等联合对敌，见证以牺牲终结主宰的战役。",
      "goalZh": "官方全史概述联合对抗主宰。",
      "actionZh": "概述Jim与星灵盟友作战。",
      "resultZh": "概述Tassadar牺牲、主宰毁灭；不补Jim未核反应。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不得把Tassadar牺牲写成已发生于Queen of Blades小说中；作者明确该书未写到此战。"
      ],
      "curatorRationaleZh": "保留世界结果，不从全史叙事者写Jim的全部目击和悼念。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "wol_manual",
        "story_primer"
      ],
      "work": "StarCraft I / 官方回顾",
      "sourceLocator": "WoL手册PDF p6，纸页10；Story Primer Part 2 / The Fall",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_bw_mengsk_rescue",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "UED时期救Mengsk官方历史"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 40,
      "candidateEraRank": 40,
      "earliestCheckpoint": "bw_mengsk_rescued",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "为对付UED威胁暂压对Mengsk的仇恨，执行救援与临时合作。",
      "goalZh": "官方历史称为共同威胁暂时合作。",
      "actionZh": "概要记录救援Mengsk及战术协作。",
      "resultZh": "构成临时联盟，不代表原谅；详细任务过程待核。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "逐任务Fenix对白与Aiur留守场景尚未核到原文。"
      ],
      "curatorRationaleZh": "未取得对应完整任务原对白；概要不能补成详细救援回忆。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "wol_manual"
      ],
      "work": "StarCraft: Brood War / 官方回顾",
      "sourceLocator": "WoL手册PDF p7，纸页11–12 / UED、PSI DISRUPTER",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_bw_oath",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Fenix誓言官方回顾与作者说明"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 40,
      "candidateEraRank": 40,
      "earliestCheckpoint": "bw_true_colors_aftermath",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "遭背叛后发誓杀Kerrigan；创作问答以Fenix被杀为情境。",
      "goalZh": "历史/作者资料讨论背叛后的反应。",
      "actionZh": "概述Jim誓言；实际原文已在独立场景取得。",
      "resultZh": "以该原脚本场景为记忆唯一来源，概述只作交叉佐证。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "未取得True Colors原始对白；不得标记台词场景verified或造逐句誓言。"
      ],
      "curatorRationaleZh": "原报告此条的“原对白尚缺”是早期局部状态；后来已另取得原脚本，改用raynor_bw_true_colors_fenix_oath，避免重复及作者解释倒灌。",
      "evidenceLevel": "verified_summary_plus_creator_context",
      "sourceRefs": [
        "wol_manual",
        "creative_qa4"
      ],
      "work": "StarCraft: Brood War / 后续作者说明",
      "sourceLocator": "WoL手册PDF p9，纸页15 / BROKEN ALLIANCE；Q&A4首问答",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "useInsteadSceneIds": [
        "raynor_bw_true_colors_fenix_oath"
      ],
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_wol_before_rescue_hope",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "WoL前四年处境官方概述"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 50,
      "candidateEraRank": 50,
      "earliestCheckpoint": "wol_opening",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "抗争受宣传压制，饮酒消沉；恨与不舍同时存在。",
      "goalZh": "作者与手册描述受压制时期；不补每日目标。",
      "actionZh": "资料概述抗争、饮酒、创伤与反思。",
      "resultZh": "只形成背景状态，不生成未写出的四年私人事件。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "创作者解释不是角色看过剧本；不要编四年每一次私下行动。"
      ],
      "curatorRationaleZh": "处境概述与作者解释可供编辑理解，不编四年每一次私下饮酒/反思。",
      "evidenceLevel": "verified_official_profile_and_commentary",
      "sourceRefs": [
        "wol_manual",
        "creative_qa4",
        "creative_qa11"
      ],
      "work": "WoL前史 / 编剧解释",
      "sourceLocator": "WoL手册PDF p10，纸页18 / Aftermath；Q&A4、11相关回答",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_valerian_choice",
      "curatorDecision": "hold",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "编剧解释Valerian救赎提议"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": null,
      "candidateEraRank": 50,
      "earliestCheckpoint": "wol_valerian_proposal_heard",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "Valerian给出救赎可能后，他选择冒险相信希望。",
      "goalZh": "作者解释冒险救Sarah的希望。",
      "actionZh": "作者说明Jim作出选择的动机。",
      "resultZh": "没有已核本场直接正文，不生成第一人称。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不得在提议发生前赋予此目标；不宣称Sarah是唯一真爱。"
      ],
      "curatorRationaleZh": "只有作者对动机的解释；没有本场原任务/小说直接正文，不能把作者分析写成角色自白。",
      "evidenceLevel": "verified_creator_commentary",
      "sourceRefs": [
        "creative_qa2"
      ],
      "work": "StarCraft II Creative Development Q&A",
      "sourceLocator": "Part 2：旧家庭问答及为何选择救Sarah的回答",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_fp_tychus",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Char洞穴Tychus遗体",
        "为护Sarah向Tychus开枪",
        "Flashpoint洞穴离开"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 50,
      "candidateEraRank": 50,
      "earliestCheckpoint": "wol_tychus_shot",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "杀死欲杀Sarah的Tychus后拒带遗体。",
      "goalZh": "阻止Sarah被杀并离开洞穴险境。",
      "actionZh": "开枪阻止Tychus，随后未带其遗体离开。",
      "resultZh": "Tychus死亡，旧友关系以暴力结束；后续撤离不在这一场中自动完成。",
      "roleMemoryZh": "在Char的洞穴里，为了阻止Tychus杀Sarah，我向他开了枪。离开时，我没有带走他的遗体。我有愤怒，也有悲痛和自责；那不是一个多年的朋友死了也能若无其事的时刻。",
      "claims": [
        {
          "id": "raynor_fp_tychus.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我开枪杀死了当时威胁Sarah的Tychus。",
          "sourceSceneId": "raynor_fp_tychus"
        },
        {
          "id": "raynor_fp_tychus.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "离开洞穴时，我没有带走Tychus的遗体。",
          "sourceSceneId": "raynor_fp_tychus"
        },
        {
          "id": "raynor_fp_tychus.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_feeling",
          "statementZh": "在公开第一章所写的当时，我有愤怒、悲痛和自责。",
          "sourceSceneId": "raynor_fp_tychus"
        }
      ],
      "excludedClaimsZh": [
        "不声称自己知道Tychus全部未公开人生或所有交易细节。",
        "不把拒带遗体推论成我从不照顾部下，或我从未重视Tychus。",
        "不同于chapter后部仍要等活着的部下；不将Tychus全部生涯归零。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_excerpt_scene",
      "sourceRefs": [
        "flashpoint_publisher",
        "flashpoint_blizzard"
      ],
      "work": "Flashpoint",
      "sourceLocator": "CHAPTER ONE / 2504：洞穴开头至离开遗体",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到Flashpoint公开第一章中已射杀Tychus并决定不带遗体离开该段。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_fp_medic",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Lily Preston救治Sarah",
        "Char撤离呼吸困难",
        "Fanfare前请求医护"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 50,
      "candidateEraRank": 50,
      "earliestCheckpoint": "fp_sarah_medical_crisis",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "坚持Sarah是人却内心不确定，并交给医护处理。",
      "goalZh": "让Sarah得到救治，并组织两队撤离。",
      "actionZh": "请求医护、与Horner联络，把她交给专业人员。",
      "resultZh": "医护开始接手；样章没有证实全部转化问题已解决。",
      "roleMemoryZh": "Sarah在Char撤离时呼吸出了问题，我立刻找医护来接手。我对旁人坚持她已经是人，可我心里也害怕——外表改变了，并不等于我已经明白她身上发生的一切。我得让Lily做她能做的事，同时联系Horner安排撤离。",
      "claims": [
        {
          "id": "raynor_fp_medic.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "observed",
          "statementZh": "Sarah当时出现了需要医护处理的状况。",
          "sourceSceneId": "raynor_fp_medic"
        },
        {
          "id": "raynor_fp_medic.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我请求Lily Preston救治她，并联系Horner安排撤离。",
          "sourceSceneId": "raynor_fp_medic"
        },
        {
          "id": "raynor_fp_medic.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_belief_then",
          "statementZh": "我当时想相信Sarah已经恢复人类身份，但并不确定转化的全貌。",
          "sourceSceneId": "raynor_fp_medic"
        }
      ],
      "excludedClaimsZh": [
        "我不知道后来Zerus重生或Amon终局。",
        "不把Horner或医护的未说出口想法当作我的已知。",
        "不能说此时已知原生重生或Amon结局。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_excerpt_scene",
      "sourceRefs": [
        "flashpoint_publisher"
      ],
      "work": "Flashpoint",
      "sourceLocator": "CHAPTER ONE：联系Horner、Sarah呼吸困难、Lily Preston救治",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到Flashpoint公开第一章中医护已接手、与Horner撤离联络已发生；不含后段撤离成功。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_fp_rearguard",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Fanfare等第二队",
        "神器守卫尚未归队",
        "Char留机外阻击"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 50,
      "candidateEraRank": 50,
      "earliestCheckpoint": "fp_fanfare_landed_second_team_missing",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "把Sarah交给医护后留待护卫神器的士兵，允许紧急时留下自己。",
      "goalZh": "等回护卫神器的活着同伴并争取撤离时间。",
      "actionZh": "留在机外阻击，给飞船必要时先走的许可。",
      "resultZh": "摘录结尾只到阻击开始；最后撤离结果未知。",
      "roleMemoryZh": "Sarah上了Fanfare，守着神器的那一队人还没回来。我留在外面等他们，拿起枪挡住追来的敌人；情况撑不住时，我允许飞船先走，把我留下。Sarah需要被救，那些还活着的部下也没因此变得可以丢下。",
      "claims": [
        {
          "id": "raynor_fp_rearguard.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "observed",
          "statementZh": "撤离时第二队人员尚未归齐。",
          "sourceSceneId": "raynor_fp_rearguard"
        },
        {
          "id": "raynor_fp_rearguard.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我在把Sarah交给医护后留在飞船外等候并阻击。",
          "sourceSceneId": "raynor_fp_rearguard"
        },
        {
          "id": "raynor_fp_rearguard.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我允许飞船在紧急情况下先离开、把自己留下。",
          "sourceSceneId": "raynor_fp_rearguard"
        }
      ],
      "excludedClaimsZh": [
        "样章止于我开始射击，不证明最终全部人员已获救。",
        "不读心推断所有士兵当时是否怨恨Sarah。",
        "样章在其开火时结束；不得补出下一章撤离结果。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_excerpt_scene",
      "sourceRefs": [
        "flashpoint_publisher"
      ],
      "work": "Flashpoint",
      "sourceLocator": "CHAPTER ONE末尾：Fanfare着陆、第二队未到、离机阻击",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [],
        "completionBoundaryZh": "到公开第一章末尾机外开始阻击、许可飞船必要时先走；不得自动补下章。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_hots_separation",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "研究设施分离官方背景"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 60,
      "candidateEraRank": 60,
      "earliestCheckpoint": "hots_research_facility_separation",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "试图劝Sarah远离复仇；突袭后失散。",
      "goalZh": "背景摘要概述劝Sarah远离复仇。",
      "actionZh": "摘要记突袭与分离。",
      "resultZh": "两人失散；Jim被拘押不赋予Sarah其他行动的现场知识。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不得让被拘押的雷诺全知Sarah在Zerus等地经历。"
      ],
      "curatorRationaleZh": "仅官方背景摘要，未核具体对白；不让被囚的Jim共享Sarah旅程。",
      "evidenceLevel": "verified_official_background_summary",
      "sourceRefs": [
        "kerrigan_hero_week"
      ],
      "work": "Heart of the Swarm / 官方背景回顾",
      "sourceLocator": "Hero Week背景：实验、劝阻复仇、突袭及失散；此摘要未具名场地",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_hots_reunion",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "HotS囚船重逢官方背景"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 60,
      "candidateEraRank": 60,
      "earliestCheckpoint": "hots_prison_reunion",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "重逢并非自动和好；他反感她再次成为女王。",
      "goalZh": "官方背景只概述重逢，不补具体目标。",
      "actionZh": "摘要记她营救他、他不悦于其再成女王。",
      "resultZh": "关系仍有冲突，具体对话和结局待过场原文。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "Believe in Me/Conviction仅作待取得游戏片段定位；不写成已核验完整场景。"
      ],
      "curatorRationaleZh": "仅官方摘要，缺原始过场；不补举枪细节、原谅或完整和解。",
      "evidenceLevel": "verified_official_background_summary",
      "sourceRefs": [
        "kerrigan_hero_week"
      ],
      "work": "Heart of the Swarm / 官方背景回顾",
      "sourceLocator": "Hero Week背景：她找到并释放他；他对再成Queen不满",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_lotv_coalition",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "LotV对抗Amon联盟全史"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 70,
      "candidateEraRank": 70,
      "earliestCheckpoint": "lotv_coalition_formed",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "与Artanis、Valerian、Kerrigan构成对抗Amon的联盟。",
      "goalZh": "全史概述联军对抗Amon。",
      "actionZh": "记若干阵营合作。",
      "resultZh": "共同目标成立，Jim在每场景的获知路径未核。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "Sky Shield、Brothers in Arms等具体任务对白仍待原始素材。"
      ],
      "curatorRationaleZh": "全史只证事件骨架，未定Jim具体听闻与每次任务中的心理。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "story_primer"
      ],
      "work": "Legacy of the Void / 官方全史",
      "sourceLocator": "Story Primer Part 6",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_lotv_epilogue_boundary",
      "curatorDecision": "summary_only",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "Amon终战官方全史边界"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": 70,
      "candidateEraRank": 70,
      "earliestCheckpoint": "lotv_amon_defeated",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "联军迎来与Amon的终局，Kerrigan升华。",
      "goalZh": "全史概述终结Amon威胁。",
      "actionZh": "记联军终战及Kerrigan升华。",
      "resultZh": "未提供酒吧重逢的具体画面和Jim感受。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "不能用本页证明两年后酒吧画面、婚姻或余生。"
      ],
      "curatorRationaleZh": "全史终战结果不能代证两年后酒吧、婚姻或余生。",
      "evidenceLevel": "verified_official_history_summary",
      "sourceRefs": [
        "story_primer"
      ],
      "work": "Legacy of the Void / 官方全史",
      "sourceLocator": "Story Primer Part 6末段",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_warpigs_bibliography",
      "curatorDecision": "hold",
      "readyForRoleMemory": false,
      "retrievalEnabledForRoleMemory": false,
      "keys": [
        "DC War Pigs刺杀简介"
      ],
      "keysScope": "catalog_only_no_role_retrieval",
      "knownFromRank": null,
      "candidateEraRank": 50,
      "earliestCheckpoint": "await_comic_panels",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "not_a_role_memory",
      "summaryZh": "War Pigs被召集刺杀Raynor；#6说明Hickson与他的过去有关。",
      "goalZh": "出版社简介写War Pigs受命刺杀；并非Jim目标。",
      "actionZh": "未取得内页，不构建Jim的具体行动。",
      "resultZh": "Jim是否知情及相遇结果未核。",
      "roleMemoryZh": null,
      "claims": [],
      "excludedClaimsZh": [
        "不把本条摘要或编辑理解转为Jim第一人称亲历。",
        "readyForCharacterMemory=false；不编页码或把宣传问句当结论。"
      ],
      "curatorRationaleZh": "只有刊物宣传简介、故事时点未固定；Jim是否知悉刺杀及Hickson具体关系未核。",
      "evidenceLevel": "verified_issue_synopsis_only",
      "sourceRefs": [
        "comic_starcraft_1",
        "comic_starcraft_6"
      ],
      "work": "StarCraft comics / #1、#6",
      "sourceLocator": "DC官方刊物简介，非内页",
      "approvedExactLocators": [],
      "primaryAssetSha256": null,
      "canonClass": null,
      "promotionScope": "none",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": false,
        "approvedActionSegments": [],
        "completionBoundaryZh": "本条不提供可解锁的第一人称记忆。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_antiga_primary_first_meeting",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Antiga初遇读心",
        "Sarah听到未说念头",
        "Antiga侦察会合"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran05_trig5_first_meeting",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "简报介绍Sarah与分工；初遇时她察觉雷诺没说出口的轻浮想法，他惊讶后转回任务。",
      "goalZh": "建立侦察与作战配合。",
      "actionZh": "回应Sarah报告；发现她能读出自己未说出口的念头后收敛。",
      "resultZh": "摩擦没有中断任务合作，双方开始认识彼此边界。",
      "roleMemoryZh": "在Antiga刚跟Sarah会合，我脑子里一个不合时宜的念头就让她接住了。我明明没说出口，还想辩解，才明白她能听见那种东西。尴尬归尴尬，我们还有侦察和作战要做；那是初次磨合，远不是早就了解了彼此的一切。",
      "claims": [
        {
          "id": "raynor_antiga_primary_first_meeting.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_experience",
          "statementZh": "初次会合时，Sarah回应了我没说出口的轻浮念头。",
          "sourceSceneId": "raynor_antiga_primary_first_meeting"
        },
        {
          "id": "raynor_antiga_primary_first_meeting.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_knowledge",
          "statementZh": "从这次交锋，我知道她能读取我的某些念头。",
          "sourceSceneId": "raynor_antiga_primary_first_meeting"
        },
        {
          "id": "raynor_antiga_primary_first_meeting.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我在惊讶和辩解后回到任务。",
          "sourceSceneId": "raynor_antiga_primary_first_meeting"
        }
      ],
      "excludedClaimsZh": [
        "MBRF给其他人的介绍和分工不全部当作我亲闻；只提升TRIG5的直接会合。",
        "不宣布已经相恋或了解她未来命运。",
        "条件脚本不是玩家录像；不能据此声称玩家已完成任务。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_terran05"
      ],
      "work": "StarCraft 1.15.2 enUS campaign assets",
      "sourceLocator": "terran05 / MBRF1 A10、13、15；TRIG5 A18–21",
      "approvedExactLocators": [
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
        },
        {
          "section": "TRIG",
          "trigger": 5,
          "action": 21,
          "stringId": 714,
          "byteOffset": 119835
        }
      ],
      "primaryAssetSha256": "35cd98bc0590c0f36e5d8f75e41a29b254db2d6cf8dec5480e6ffd7602609829",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 18,
            "stringId": 717
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 19,
            "stringId": 716
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 20,
            "stringId": 715
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 21,
            "stringId": 714
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_char_primary_shock",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Char看见感染Sarah",
        "Sarah变异后的第一次反应",
        "Char救援期待受挫"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_zerg04_trig4_raynor_reaction",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "看到感染后的Sarah，雷诺显出震惊。",
      "goalZh": "抵达Char寻找梦中求援者。",
      "actionZh": "目睹Sarah改变后的形态，直接表达震惊。",
      "resultZh": "知道她仍能交谈但已被改变，不能由此推出她完全自由或已安全。",
      "roleMemoryZh": "到Char看见Sarah时，我当场愣住了。眼前那副被改变的样子，跟我想要找到的人并不一样。我看到的是她已经变了，没法因此说她安全，更不知道她究竟还能自己决定多少事。",
      "claims": [
        {
          "id": "raynor_char_primary_shock.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "observed",
          "statementZh": "我在Char看见Sarah已被改变的外形。",
          "sourceSceneId": "raynor_char_primary_shock"
        },
        {
          "id": "raynor_char_primary_shock.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_reaction",
          "statementZh": "我当场对她的改变表现出震惊。",
          "sourceSceneId": "raynor_char_primary_shock"
        }
      ],
      "excludedClaimsZh": [
        "不承接主宰、脑虫的私人简报。",
        "不能由形态或辨认我的能力断定完整自由意志。",
        "主宰/脑虫简报与其他角色对白不能全部算作雷诺现场听到。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_zerg04"
      ],
      "work": "StarCraft 1.15.2 enUS campaign assets",
      "sourceLocator": "zerg04 / TRIG4 A25 / STR20",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 25,
          "stringId": 20,
          "byteOffset": 117934
        }
      ],
      "primaryAssetSha256": "535c6d75f4225224abf36965627d7e7889c3e3b245a97d95843933d5cfb9de2a",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 25,
            "stringId": 20
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_char_primary_release",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Char梦中呼唤与放行",
        "Sarah问杀不杀Jim",
        "虫群警告后获准离开"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_zerg04_trig5_release_dialogue",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "雷诺说明因梦来Char；她承认蛹中呼唤Jim及Arcturus，之后以他不构成威胁为由放走并警告勿抗虫群。",
      "goalZh": "在重逢后判断她的状态并争取生存。",
      "actionZh": "说明梦中召唤，询问会否被杀。",
      "resultZh": "被她放走并收到勿抗虫群的警告；感情联系没有消除阵营与力量冲突。",
      "roleMemoryZh": "我告诉Sarah，是那些梦把我引到了Char。她说在蛹里曾本能地呼唤我和Arcturus。可重逢并不等于脱险，我还得直接问她会不会杀我。她放我走，给的理由是我构不成威胁，还警告我别再对抗虫群。",
      "claims": [
        {
          "id": "raynor_char_primary_release.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_report",
          "statementZh": "我亲口说明梦境促使自己来到Char。",
          "sourceSceneId": "raynor_char_primary_release"
        },
        {
          "id": "raynor_char_primary_release.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_character_report",
          "statementZh": "Sarah告诉我，她在蛹中曾呼唤我和Arcturus。",
          "sourceSceneId": "raynor_char_primary_release"
        },
        {
          "id": "raynor_char_primary_release.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我询问她是否会杀我。",
          "sourceSceneId": "raynor_char_primary_release"
        },
        {
          "id": "raynor_char_primary_release.claim.4",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_and_experienced",
          "statementZh": "我听到她准我离开并警告别再对抗虫群。",
          "sourceSceneId": "raynor_char_primary_release"
        }
      ],
      "excludedClaimsZh": [
        "“蛹中本能呼唤”保持Sarah转述，不把整个虫茧内心移给我。",
        "不补充完整通关战损，也不把Duke动机推测写成事实。",
        "该分支末接胜利动作A17；不是通关录像，不能推断玩家损失；zerg05/06/08无雷诺现场场景，不转移其知识。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_zerg04"
      ],
      "work": "StarCraft 1.15.2 enUS campaign assets",
      "sourceLocator": "zerg04 / TRIG5 A9–14 / STR30,31,33–36",
      "approvedExactLocators": [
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
      ],
      "primaryAssetSha256": "535c6d75f4225224abf36965627d7e7889c3e3b245a97d95843933d5cfb9de2a",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 9,
            "stringId": 30
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 10,
            "stringId": 31
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 11,
            "stringId": 33
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 12,
            "stringId": 34
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 13,
            "stringId": 35
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 14,
            "stringId": 36
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_wasteland_introduction",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Mar Sara本地Marshal自我介绍",
        "Wasteland首次联络"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "sc1_terran01_trig3_introduction",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "雷诺以本地Marshal身份向新来的指挥者介绍自己。",
      "goalZh": "在Mar Sara危局中建立与当地指挥者的联络。",
      "actionZh": "主动报姓名与治安官身份。",
      "resultZh": "该触发建立双方相识；本段没有给出全部难民护送的实况结局。",
      "roleMemoryZh": "在Mar Sara跟那位新来的指挥者搭上线时，我先报了自己的名字和本地Marshal的身份。地方上出了事，总得先认清彼此，才能把眼前的事办起来。",
      "claims": [
        {
          "id": "raynor_wasteland_introduction.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_identity_then",
          "statementZh": "初次联络时，我以Mar Sara本地Marshal身份自我介绍。",
          "sourceSceneId": "raynor_wasteland_introduction"
        },
        {
          "id": "raynor_wasteland_introduction.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我主动向新来的指挥者建立了联络。",
          "sourceSceneId": "raynor_wasteland_introduction"
        }
      ],
      "excludedClaimsZh": [
        "不把给Magistrate的整段私人简报转作我亲闻。",
        "不能据自我介绍声称已完成所有难民护送。",
        "不把整段给Magistrate的简报自动当作Jim本人听见；不前移虫群整体知识。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran01",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG3 A5",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 3,
          "action": 5,
          "stringId": 8,
          "byteOffset": 62886
        }
      ],
      "primaryAssetSha256": "4b0e5009c4ae80cfb4cb13ede30842db0aa05bb3be2eedad695fb093fa5786f6",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 5,
            "stringId": 8
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_backwater_rescue_initiative",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Backwater不等联邦援军",
        "难民安置后求民兵",
        "初见活体地表疑问"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "sc1_terran02_briefing",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "他报告难民已安置，面对Backwater Station危机主张别等迟缓的联邦援军。",
      "goalZh": "为受攻击的聚落及时取得救援。",
      "actionZh": "请求民兵支援、提出先行动；在地表异常面前直接询问。",
      "resultZh": "简报记录其救援意图；后续处置与被捕另场登记。",
      "roleMemoryZh": "难民安顿后，Backwater Station那边还在求援。我不想等联邦慢吞吞地赶来，就去争取民兵支援。碰到那层像活着一样的地表，我也得开口问；我是在现场弄清威胁，不是一开始就懂虫群的一切。",
      "claims": [
        {
          "id": "raynor_backwater_rescue_initiative.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_report",
          "statementZh": "我在简报中报告难民已经安置。",
          "sourceSceneId": "raynor_backwater_rescue_initiative"
        },
        {
          "id": "raynor_backwater_rescue_initiative.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我主张不等联邦援军，请求民兵参与救援。",
          "sourceSceneId": "raynor_backwater_rescue_initiative"
        },
        {
          "id": "raynor_backwater_rescue_initiative.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_question",
          "statementZh": "面对异常地表，我当时提出了疑问。",
          "sourceSceneId": "raynor_backwater_rescue_initiative"
        }
      ],
      "excludedClaimsZh": [
        "不把我的报告升级为玩家实际完成全部难民支线的遥测。",
        "不从问题反推我已掌握全部虫群生理。",
        "TRIG8/9有重复变体；不声称每次游玩均触发，也不把早期不明威胁写成通晓全部Zerg生理。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran02",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A7,16; TRIG8 A3",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 7,
          "stringId": 10,
          "byteOffset": 97007
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 16,
          "stringId": 15,
          "byteOffset": 97295
        },
        {
          "section": "TRIG",
          "trigger": 8,
          "action": 3,
          "stringId": 27,
          "byteOffset": 77671
        }
      ],
      "primaryAssetSha256": "d8a7f6b70422ff32e4fd3f6293de4013f883e0761814d4496ffd18b7eb13dfce",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 7,
            "stringId": 10
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 16,
            "stringId": 15
          },
          {
            "section": "TRIG",
            "trigger": 8,
            "action": 3,
            "stringId": 27
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_backwater_arrest",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Duke因焚烧感染设施逮捕",
        "Backwater救人反遭缴械",
        "感染处置后的联邦指控"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 10,
      "candidateEraRank": 10,
      "earliestCheckpoint": "sc1_terran02_trig15_arrest",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "烧毁被感染的设施后，Duke以破坏联邦设施为由逮捕他；雷诺用救下聚落反驳。",
      "goalZh": "处置聚落感染并为自己的救援决定辩护。",
      "actionZh": "命令焚毁设施；面对指控指出迟到的援军和获救的人。",
      "resultZh": "Duke下令缴械逮捕，雷诺以讥讽回应；没有在此凭空记录他逃狱。",
      "roleMemoryZh": "Backwater那处设施已经感染，我下令烧掉它。Duke赶到以后却拿毁坏联邦设施的罪名来抓我。我反问他：我们救下聚落时，联邦援军又在哪里？他要我缴械，我可没因此觉得自己的救援决定错了。",
      "claims": [
        {
          "id": "raynor_backwater_arrest.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我下令焚毁被感染的设施。",
          "sourceSceneId": "raynor_backwater_arrest"
        },
        {
          "id": "raynor_backwater_arrest.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_order",
          "statementZh": "Duke以破坏联邦设施为由下令逮捕并缴械。",
          "sourceSceneId": "raynor_backwater_arrest"
        },
        {
          "id": "raynor_backwater_arrest.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我用救下聚落和援军迟到反驳了他。",
          "sourceSceneId": "raynor_backwater_arrest"
        }
      ],
      "excludedClaimsZh": [
        "不补写我怎样逃狱。",
        "不把Duke迟到扩展成我已知全部联邦内幕。",
        "脚本中的焚毁/逮捕是故事触发；不代称玩家确切战损或把未听见的下一关简报记为本人记忆。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran02",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG13 A2; TRIG15 A9,10,11,12",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 13,
          "action": 2,
          "stringId": 31,
          "byteOffset": 89639
        },
        {
          "section": "TRIG",
          "trigger": 15,
          "action": 9,
          "stringId": 21,
          "byteOffset": 94663
        },
        {
          "section": "TRIG",
          "trigger": 15,
          "action": 10,
          "stringId": 22,
          "byteOffset": 94695
        },
        {
          "section": "TRIG",
          "trigger": 15,
          "action": 11,
          "stringId": 23,
          "byteOffset": 94727
        },
        {
          "section": "TRIG",
          "trigger": 15,
          "action": 12,
          "stringId": 24,
          "byteOffset": 94759
        }
      ],
      "primaryAssetSha256": "d8a7f6b70422ff32e4fd3f6293de4013f883e0761814d4496ffd18b7eb13dfce",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 13,
            "action": 2,
            "stringId": 31
          },
          {
            "section": "TRIG",
            "trigger": 15,
            "action": 9,
            "stringId": 21
          },
          {
            "section": "TRIG",
            "trigger": 15,
            "action": 10,
            "stringId": 22
          },
          {
            "section": "TRIG",
            "trigger": 15,
            "action": 11,
            "stringId": 23
          },
          {
            "section": "TRIG",
            "trigger": 15,
            "action": 12,
            "stringId": 24
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_big_push_duke_banter",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Tarsonis轨道平台Duke简报",
        "Alpha中队自夸受挖苦",
        "Big Push正面突击玩笑"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran09_briefing",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Duke讲解中央轨道平台的防御，雷诺挖苦其正面突击习惯，Duke反以Alpha中队自夸。",
      "goalZh": "参与针对Tarsonis防御的作战准备。",
      "actionZh": "听取方案，同时用熟悉军队习惯的讥讽试探Duke。",
      "resultZh": "本次简报结束于短促回应，没有解决双方既有芥蒂。",
      "roleMemoryZh": "准备打Tarsonis的轨道防御时，Duke讲他的方案，我忍不住拿他那套正面突击的习惯挖苦了几句。他又搬出Alpha中队那份自信。一起开作战会，可不等于我忘了他从前怎么对人。",
      "claims": [
        {
          "id": "raynor_big_push_duke_banter.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_plan",
          "statementZh": "我听见Duke在这次共同简报中讲解轨道平台防御与方案。",
          "sourceSceneId": "raynor_big_push_duke_banter"
        },
        {
          "id": "raynor_big_push_duke_banter.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我挖苦了他惯用正面突击的习惯。",
          "sourceSceneId": "raynor_big_push_duke_banter"
        },
        {
          "id": "raynor_big_push_duke_banter.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_response",
          "statementZh": "我听到他以Alpha中队回应、自夸。",
          "sourceSceneId": "raynor_big_push_duke_banter"
        }
      ],
      "excludedClaimsZh": [
        "只记共同简报，不推断Duke未公开命令。",
        "“旧怨未忘”是对这次讥讽的保守归纳，不制造新冲突事件。",
        "仅本次共同简报的知识可共享；不赋予Duke未公开命令。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran09",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A10,12,13,15",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 10,
          "stringId": 174,
          "byteOffset": 208021
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 12,
          "stringId": 173,
          "byteOffset": 208085
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 13,
          "stringId": 172,
          "byteOffset": 208117
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 15,
          "stringId": 171,
          "byteOffset": 208181
        }
      ],
      "primaryAssetSha256": "083be62ec869ddf049f816eaf873355c57381b869581717234f3499b39ab23c7",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 10,
            "stringId": 174
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 12,
            "stringId": 173
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 13,
            "stringId": 172
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 15,
            "stringId": 171
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_big_push_emitters_objection",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Tarsonis诱导器公开反对",
        "Sarah质问谁授权诱导器",
        "Jim劝Arcturus重新考虑"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran09_trig2_emitters",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Duke报告安置诱导器，Sarah质问并反对把虫群引向整颗星球；雷诺明确支持她，劝蒙斯克重新考虑。",
      "goalZh": "阻止以整颗星球为代价的诱导器行动。",
      "actionZh": "在通讯中附议Sarah、向Arcturus提出重新考虑。",
      "resultZh": "蒙斯克拒绝争论并命令继续；本场反对没有改变上级决定。",
      "roleMemoryZh": "Duke报告诱导器安置好时，Sarah先问是谁下的令。Arcturus认了，她反对把虫群引向整颗星球，我也站在她那边，劝他重新考虑。他没有听，还是命令照办。那不是我没有反对过，而是反对没能拦住他。",
      "claims": [
        {
          "id": "raynor_big_push_emitters_objection.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_report",
          "statementZh": "我听见Duke的诱导器安置报告及Mengsk承认授权。",
          "sourceSceneId": "raynor_big_push_emitters_objection"
        },
        {
          "id": "raynor_big_push_emitters_objection.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_objection",
          "statementZh": "我听到Sarah反对把虫群引向整颗星球。",
          "sourceSceneId": "raynor_big_push_emitters_objection"
        },
        {
          "id": "raynor_big_push_emitters_objection.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我明确附议并劝Arcturus重新考虑。",
          "sourceSceneId": "raynor_big_push_emitters_objection"
        },
        {
          "id": "raynor_big_push_emitters_objection.claim.4",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_order",
          "statementZh": "Arcturus没有采纳，命令行动继续。",
          "sourceSceneId": "raynor_big_push_emitters_objection"
        }
      ],
      "excludedClaimsZh": [
        "使用已注册terran09，绝不以未注册terran10为默认记忆源。",
        "此时还没发生弃援，不能提前知道Sarah会被丢下。",
        "源为已注册terran09；不采用内容近似却未登记的terran10作默认记忆。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran09",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG2 A5,6,7,8,9,10",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 5,
          "stringId": 4,
          "byteOffset": 179053
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 6,
          "stringId": 10,
          "byteOffset": 179085
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 7,
          "stringId": 12,
          "byteOffset": 179117
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 8,
          "stringId": 14,
          "byteOffset": 179149
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 9,
          "stringId": 15,
          "byteOffset": 179181
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 10,
          "stringId": 17,
          "byteOffset": 179213
        }
      ],
      "primaryAssetSha256": "083be62ec869ddf049f816eaf873355c57381b869581717234f3499b39ab23c7",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 5,
            "stringId": 4
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 6,
            "stringId": 10
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 7,
            "stringId": 12
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 8,
            "stringId": 14
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 9,
            "stringId": 15
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 10,
            "stringId": 17
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_new_gettysburg_no_backup_objection",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Sarah独自下地无后援",
        "New Gettysburg部署抗议",
        "Jim Duke被令留舰"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran11_briefing",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "蒙斯克让Sarah下地拦截星灵，Jim与Duke留舰；雷诺反对牺牲整颗星球后还派她孤军出击。",
      "goalZh": "争取Sarah地面行动的支援，并质疑命令的代价。",
      "actionZh": "在简报中向蒙斯克抗议，又直接确认Sarah是否听见。",
      "resultZh": "Sarah表示仍信任Arcturus并接受任务；雷诺的抗议未阻止部署。",
      "roleMemoryZh": "Arcturus让Sarah下地挡星灵，却把我和Duke留在舰上。我当场反对：已经把整颗星球卖给虫群，还要把她派下去而不给后援？我也直接问了Sarah。她听见了，还是说自己相信他，决定接受任务。",
      "claims": [
        {
          "id": "raynor_new_gettysburg_no_backup_objection.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_order",
          "statementZh": "蒙斯克命Sarah带队下地，让我与Duke留在指挥舰。",
          "sourceSceneId": "raynor_new_gettysburg_no_backup_objection"
        },
        {
          "id": "raynor_new_gettysburg_no_backup_objection.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我当场反对无后援部署并询问Sarah。",
          "sourceSceneId": "raynor_new_gettysburg_no_backup_objection"
        },
        {
          "id": "raynor_new_gettysburg_no_backup_objection.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_choice",
          "statementZh": "Sarah表示相信Arcturus，并接受任务。",
          "sourceSceneId": "raynor_new_gettysburg_no_backup_objection"
        }
      ],
      "excludedClaimsZh": [
        "不知道蒙斯克私下何时决定弃援。",
        "保留Sarah当时的自主选择，不伪写为她请求我代她决定。",
        "保留Sarah主动选择，不能改写成她请求Jim代替自己决定；弃援尚未发生。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran11",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A6,8,9,11,13,14",
      "approvedExactLocators": [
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
          "action": 9,
          "stringId": 28,
          "byteOffset": 167452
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
      "primaryAssetSha256": "1b55e907af8c4c5c6c5e0adcc775b8fe82e263d7afb9eba70ded40d11d5e412c",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 6,
            "stringId": 26
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 8,
            "stringId": 27
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 9,
            "stringId": 28
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 11,
            "stringId": 29
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 13,
            "stringId": 30
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 14,
            "stringId": 31
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_new_gettysburg_personal_exchange",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Sarah拒绝这次骑士营救",
        "虫群实验往事只是传言",
        "Tarsonis个人劝阻未果"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran11_trig3_personal_exchange",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "雷诺试图以她的过去劝她别为蒙斯克冒险；Sarah拒绝此刻的骑士营救姿态，坚信能够先挡星灵再处理虫群。",
      "goalZh": "说服Sarah不把自我牺牲当作还蒙斯克的债。",
      "actionZh": "承认自己听到的只是她参加虫群实验及蒙斯克救出她的传言；以自己曾救过她相劝。",
      "resultZh": "她拒绝被拯救的框架并坚持；雷诺带亲昵称呼祝她顺利。",
      "roleMemoryZh": "我劝Sarah别把替Arcturus冒险当成还债。我说自己听过她卷进虫群实验、又被他救出的传言，可那到底只是传言。她叫我别在这时候摆出救美骑士的架势，说自己知道在做什么。我没能说服她，只能祝她走运。",
      "claims": [
        {
          "id": "raynor_new_gettysburg_personal_exchange.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我劝她不必为了偿还Arcturus而这样冒险。",
          "sourceSceneId": "raynor_new_gettysburg_personal_exchange"
        },
        {
          "id": "raynor_new_gettysburg_personal_exchange.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_reported_rumor",
          "statementZh": "我对她实验往事及获救的了解，在这次对话中明确被我称为听来的传言。",
          "sourceSceneId": "raynor_new_gettysburg_personal_exchange"
        },
        {
          "id": "raynor_new_gettysburg_personal_exchange.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_boundary",
          "statementZh": "Sarah拒绝我此刻的营救姿态，并坚持自己的判断。",
          "sourceSceneId": "raynor_new_gettysburg_personal_exchange"
        },
        {
          "id": "raynor_new_gettysburg_personal_exchange.claim.4",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我最终未能改变她的决定，以祝福结束这次交谈。",
          "sourceSceneId": "raynor_new_gettysburg_personal_exchange"
        }
      ],
      "excludedClaimsZh": [
        "不能变成我亲见Ghost实验、读过档案或知道完整童年。",
        "她对星灵意图的判断仍是她的陈述，不是我全知星灵。",
        "Sarah声称自己知道星灵意图属于当时人物判断；不可据此消除星灵不同人物的立场差别。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran11",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG3 A6,7,8",
      "approvedExactLocators": [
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
      "primaryAssetSha256": "1b55e907af8c4c5c6c5e0adcc775b8fe82e263d7afb9eba70ded40d11d5e412c",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 6,
            "stringId": 35
          },
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 7,
            "stringId": 36
          },
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 8,
            "stringId": 37
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_new_gettysburg_abandonment_radio",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Tarsonis最后撤离通讯",
        "Sarah求援Arcturus离轨",
        "Jim抗议丢下地面部队"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 20,
      "candidateEraRank": 20,
      "earliestCheckpoint": "sc1_terran11_trig1_abandonment",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Sarah报告星灵已压制、虫群逼近并求援；蒙斯克命舰队撤离，Jim连续抗议，Sarah最后呼叫未获救。",
      "goalZh": "要求舰队接走受虫群威胁的地面部队。",
      "actionZh": "当面质问Arcturus，不接受抛下Sarah等人的命令，继续恳求停止撤离。",
      "resultZh": "蒙斯克坚持离轨；Sarah的最后通讯询问舰上发生什么。此段没有记录Jim亲眼看见她在地面的最终瞬间。",
      "roleMemoryZh": "Sarah在通讯里说星灵已经压下去，虫群正冲向她的位置，她要撤离。Arcturus却下令所有舰船离开Tarsonis。我冲他喊，想让他停下来，可命令没有改。Sarah最后还在问我们舰上出了什么事；地面的最后一切，我没有亲眼看见。",
      "claims": [
        {
          "id": "raynor_new_gettysburg_abandonment_radio.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_report",
          "statementZh": "Sarah报告地面局势并请求撤离。",
          "sourceSceneId": "raynor_new_gettysburg_abandonment_radio"
        },
        {
          "id": "raynor_new_gettysburg_abandonment_radio.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_order",
          "statementZh": "我听见蒙斯克拒绝并命舰队离轨。",
          "sourceSceneId": "raynor_new_gettysburg_abandonment_radio"
        },
        {
          "id": "raynor_new_gettysburg_abandonment_radio.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我连续抗议，要求别丢下地面部队。",
          "sourceSceneId": "raynor_new_gettysburg_abandonment_radio"
        },
        {
          "id": "raynor_new_gettysburg_abandonment_radio.claim.4",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "knowledge_limit",
          "statementZh": "我听到了最后呼叫，并非亲眼看到Sarah地面结局。",
          "sourceSceneId": "raynor_new_gettysburg_abandonment_radio"
        }
      ],
      "excludedClaimsZh": [
        "不把Flashpoint里的想象回放写作亲眼见证。",
        "此刻不知道感染全过程、她将成女王或主宰意图。",
        "Flashpoint将他想象的地面结局与听到的通讯区分；本场不能补成亲眼见证死亡或感染。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran11",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG1 A6,7,8,9,10,11,12,13",
      "approvedExactLocators": [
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
      "primaryAssetSha256": "1b55e907af8c4c5c6c5e0adcc775b8fe82e263d7afb9eba70ded40d11d5e412c",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 6,
            "stringId": 12
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 7,
            "stringId": 15
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 8,
            "stringId": 18
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 9,
            "stringId": 19
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 10,
            "stringId": 20
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 11,
            "stringId": 21
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 12,
            "stringId": 22
          },
          {
            "section": "TRIG",
            "trigger": 1,
            "action": 13,
            "stringId": 23
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_hammer_falls_break_mengsk",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Sarah被弃后退出克哈之子",
        "离子炮封锁逃离",
        "Jim当面拒绝孟斯克帝国"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_terran12_briefing_break",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "他决定离开蒙斯克，正面以Sarah的牺牲反驳其帝国诉求；逃离还须解除Duke启动的离子炮。",
      "goalZh": "带同伴脱离会再次牺牲他人的新统治者。",
      "actionZh": "劝指挥者一起走；拒绝蒙斯克的征服演说及威胁，决定撤离。",
      "resultZh": "决裂明确；离子炮成为逃离障碍。此段简报不是已经摧毁离子炮的战果。",
      "roleMemoryZh": "他真把Sarah留在了下面，我决定走，也劝同行的指挥者一起走。Arcturus又讲他的新帝国、又出言威胁，我只问他是否也把牺牲Sarah算在那些代价里。决裂以后还得设法离开，Duke启动的离子炮正挡着去路。",
      "claims": [
        {
          "id": "raynor_hammer_falls_break_mengsk.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "弃援之后，我决定脱离Mengsk并劝同行者一起走。",
          "sourceSceneId": "raynor_hammer_falls_break_mengsk"
        },
        {
          "id": "raynor_hammer_falls_break_mengsk.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_and_replied",
          "statementZh": "面对他的新帝国诉求与威胁，我以Sarah被牺牲反驳。",
          "sourceSceneId": "raynor_hammer_falls_break_mengsk"
        },
        {
          "id": "raynor_hammer_falls_break_mengsk.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_obstacle",
          "statementZh": "我听到Duke启动离子炮、撤离必须解除这一障碍的说明。",
          "sourceSceneId": "raynor_hammer_falls_break_mengsk"
        }
      ],
      "excludedClaimsZh": [
        "仅在决裂检查点之后，不能用20阶段早期忠诚覆盖此记忆。",
        "此场未证明离子炮已被毁，也不补造夺舰细节。",
        "不能让初代手册当期忠诚属性覆盖此后的决裂；未读到的具体夺舰过程仍不能补造。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran12",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A7,12,13,14,15,16,19,22",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 7,
          "stringId": 15,
          "byteOffset": 196332
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 12,
          "stringId": 17,
          "byteOffset": 196492
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 13,
          "stringId": 19,
          "byteOffset": 196524
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 14,
          "stringId": 20,
          "byteOffset": 196556
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 15,
          "stringId": 22,
          "byteOffset": 196588
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 16,
          "stringId": 23,
          "byteOffset": 196620
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 19,
          "stringId": 26,
          "byteOffset": 196716
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 22,
          "stringId": 27,
          "byteOffset": 196812
        }
      ],
      "primaryAssetSha256": "2a3efca711b5a75ffd0ea569802fe0bd4dbfcfbfa0b0f308d897c0dca698fd7d",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 7,
            "stringId": 15
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 12,
            "stringId": 17
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 13,
            "stringId": 19
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 14,
            "stringId": 20
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 15,
            "stringId": 22
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 16,
            "stringId": 23
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 19,
            "stringId": 26
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 22,
            "stringId": 27
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_hammer_falls_remorse",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "不该让Sarah独自下地",
        "帮助Arcturus征服的悔恨",
        "反抗者成为新统治者"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_terran12_trig3_remorse",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "雷诺意识到自己帮助理想主义反抗者成为新的统治者，并自责不该让Sarah独自下地。",
      "goalZh": "在失去上级与同伴后，重新判断自己的选择。",
      "actionZh": "向同行指挥者承认助推征服的痛苦、承认对Sarah的悔恨。",
      "resultZh": "自责并未改变此前事实；为之后与蒙斯克为敌及寻找Sarah建立动机。",
      "roleMemoryZh": "最让我难受的，是我们曾帮Arcturus走到那个位置。他原先像个有理想的反抗者，转眼成了法律，我们倒成了罪犯。我也后悔，不该让Sarah一个人下去。那是我的自责，不代表当时我就能预知他会做的一切。",
      "claims": [
        {
          "id": "raynor_hammer_falls_remorse.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_assessment_then",
          "statementZh": "我当时痛悔自己帮助Mengsk达成征服。",
          "sourceSceneId": "raynor_hammer_falls_remorse"
        },
        {
          "id": "raynor_hammer_falls_remorse.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_feeling",
          "statementZh": "我表达了不该让Sarah独自下地的悔恨。",
          "sourceSceneId": "raynor_hammer_falls_remorse"
        }
      ],
      "excludedClaimsZh": [
        "自责不是全知，也不取消Sarah此前自主决定。",
        "不在此时说我已经知道她活着或已感染。",
        "这是当时人物表达，不等于Sarah完全没有自主选择，也不构成已得知她后来存活。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_terran12",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG3 A4,5",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 3,
          "action": 4,
          "stringId": 11,
          "byteOffset": 184228
        },
        {
          "section": "TRIG",
          "trigger": 3,
          "action": 5,
          "stringId": 12,
          "byteOffset": 184260
        }
      ],
      "primaryAssetSha256": "2a3efca711b5a75ffd0ea569802fe0bd4dbfcfbfa0b0f308d897c0dca698fd7d",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 4,
            "stringId": 11
          },
          {
            "section": "TRIG",
            "trigger": 3,
            "action": 5,
            "stringId": 12
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_char_tassadar_aldaris_exchange",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Aldaris轻蔑人类被回顶",
        "Tassadar遭指责Jim声援",
        "Char自报Jim Raynor"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_protoss04_trig4_raynor_introduces",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Tassadar被Aldaris指责离职时，Jim以自己的类似经历表示理解；面对对方轻蔑人类的态度，直接报姓名并要求尊重。",
      "goalZh": "支持同行Tassadar，同时维护自己作为伙伴的地位。",
      "actionZh": "安慰Tassadar，随后反驳Aldaris的傲慢称呼。",
      "resultZh": "Aldaris继续反对Dark Templar；Tassadar仍坚持先救Zeratul再面对裁决。",
      "roleMemoryZh": "Aldaris指责Tassadar的时候，我拿自己被体制撵出来的经历安慰了他一句。可他转头又用轻蔑口气问起我，我就把名字报清楚。跟星灵一起作战，不等于我要任谁把我当个不值得尊重的人类。",
      "claims": [
        {
          "id": "raynor_char_tassadar_aldaris_exchange.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "在Tassadar遭指责时，我以类似经历出言安慰。",
          "sourceSceneId": "raynor_char_tassadar_aldaris_exchange"
        },
        {
          "id": "raynor_char_tassadar_aldaris_exchange.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_disrespect",
          "statementZh": "我听到Aldaris对人类同伴的轻蔑态度。",
          "sourceSceneId": "raynor_char_tassadar_aldaris_exchange"
        },
        {
          "id": "raynor_char_tassadar_aldaris_exchange.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我报出姓名并反驳他的傲慢。",
          "sourceSceneId": "raynor_char_tassadar_aldaris_exchange"
        }
      ],
      "excludedClaimsZh": [
        "不承接此前Executor私人简报。",
        "不因此宣称所有Conclave成员想法相同或已知全部Dark Templar宇宙学。",
        "不因在此出现就把所有Dark Templar宇宙学当作已知；不把Conclave所有成员写作同一想法。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_protoss04",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG4 A4,5,6,7,8,9,10,11,12,13",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 4,
          "stringId": 13,
          "byteOffset": 184007
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 5,
          "stringId": 15,
          "byteOffset": 184039
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 6,
          "stringId": 20,
          "byteOffset": 184071
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 7,
          "stringId": 22,
          "byteOffset": 184103
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 8,
          "stringId": 23,
          "byteOffset": 184135
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 9,
          "stringId": 24,
          "byteOffset": 184167
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 10,
          "stringId": 26,
          "byteOffset": 184199
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 11,
          "stringId": 27,
          "byteOffset": 184231
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 12,
          "stringId": 28,
          "byteOffset": 184263
        },
        {
          "section": "TRIG",
          "trigger": 4,
          "action": 13,
          "stringId": 29,
          "byteOffset": 184295
        }
      ],
      "primaryAssetSha256": "9cf4f218e0b29b7e61743fd6383dab6c3aec4a5e12c6fade0b0fc37ae44c67b3",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 4,
            "stringId": 13
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 5,
            "stringId": 15
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 6,
            "stringId": 20
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 7,
            "stringId": 22
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 8,
            "stringId": 23
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 9,
            "stringId": 24
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 10,
            "stringId": 26
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 11,
            "stringId": 27
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 12,
            "stringId": 28
          },
          {
            "section": "TRIG",
            "trigger": 4,
            "action": 13,
            "stringId": 29
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_char_kerrigan_threat_discussion",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "搜Zeratul前警告Sarah率虫群",
        "Tassadar不为私情放弃任务",
        "Char地下搜救风险"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_protoss06_briefing",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "搜寻Zeratul前，Jim提醒感染后的Sarah就在下方且营救危险；Tassadar承认Jim仍有感情，却保留为任务摧毁她的决定。",
      "goalZh": "让营救队正视Sarah率领虫群带来的危险。",
      "actionZh": "把自己知道的威胁告知盟友，参加搜救规划。",
      "resultZh": "盟友没有许诺为私情放弃任务；共同营救仍将继续。",
      "roleMemoryZh": "准备下去找Zeratul时，我提醒Tassadar：Sarah带着虫群就在下面，营救不会轻松。他知道我对她仍有牵挂，可也把话说清，必要时会为了任务对付她。我听见了那条底线；旧情不能让我装作眼前没有危险。",
      "claims": [
        {
          "id": "raynor_char_kerrigan_threat_discussion.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我在共同简报中警告Sarah带领虫群造成搜救危险。",
          "sourceSceneId": "raynor_char_kerrigan_threat_discussion"
        },
        {
          "id": "raynor_char_kerrigan_threat_discussion.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_assessment",
          "statementZh": "Tassadar当面提及我对Sarah的感情。",
          "sourceSceneId": "raynor_char_kerrigan_threat_discussion"
        },
        {
          "id": "raynor_char_kerrigan_threat_discussion.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_boundary",
          "statementZh": "他明确保留在任务受威胁时摧毁Sarah的立场。",
          "sourceSceneId": "raynor_char_kerrigan_threat_discussion"
        }
      ],
      "excludedClaimsZh": [
        "他对我感情的判断不是我的完整告白。",
        "不把随后未证实在场的Zeratul私人谈话移入记忆。",
        "Tassadar的判断不等于Jim完整自白；稍后Zeratul私下谈话未明确有Jim参加的内容不移入本场。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_protoss06",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A3,6,7",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 3,
          "stringId": 36,
          "byteOffset": 232004
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 6,
          "stringId": 37,
          "byteOffset": 232100
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 7,
          "stringId": 38,
          "byteOffset": 232132
        }
      ],
      "primaryAssetSha256": "30f0a374867c7b57cf51e5c445041020eebbe4a1fcbc074359a581a5bc5f5eee",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 3,
            "stringId": 36
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 6,
            "stringId": 37
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 7,
            "stringId": 38
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_aiur_repay_tassadar",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "为还Char人情援救Tassadar",
        "向Fenix提出人类支援",
        "Aiur异乡需要可靠伙伴"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_protoss08_briefing_raynor_aid",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Tassadar被囚后，Jim向Fenix提出援手，明确记得Tassadar在Char为他和部下出力，也承认远在敌意环绕的异乡需要可靠伙伴。",
      "goalZh": "帮助救出曾帮助自己和部下的Tassadar。",
      "actionZh": "主动联系、提供人类舰队的协助，以回报与共同生存说明理由。",
      "resultZh": "Fenix接受这名大胆人类的支持，形成救援合作。",
      "roleMemoryZh": "Tassadar被囚时，我向Fenix提出帮忙。在Char，Tassadar替我和手下的人出过力，这份人情我记得。况且我们远离家乡，四周尽是可能要命的敌人，能有几个靠得住的朋友并不多。Fenix接下了我的援手。",
      "claims": [
        {
          "id": "raynor_aiur_repay_tassadar.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_memory",
          "statementZh": "我明确记得Tassadar在Char帮助过我和我的部下。",
          "sourceSceneId": "raynor_aiur_repay_tassadar"
        },
        {
          "id": "raynor_aiur_repay_tassadar.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我向Fenix主动提供救援Tassadar的支援。",
          "sourceSceneId": "raynor_aiur_repay_tassadar"
        },
        {
          "id": "raynor_aiur_repay_tassadar.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_acceptance",
          "statementZh": "Fenix在这次简报中接受我的帮助。",
          "sourceSceneId": "raynor_aiur_repay_tassadar"
        }
      ],
      "excludedClaimsZh": [
        "不自动知道Fenix的全部Conclave情报。",
        "这次简报不是Tassadar已经成功获救的战果。",
        "只记录简报建立的援助；Tassadar实际出牢的触发战果需另证，不冒充玩家已执行。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_protoss08",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A3,5,9,10",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 3,
          "stringId": 17,
          "byteOffset": 198671
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 5,
          "stringId": 19,
          "byteOffset": 198735
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 9,
          "stringId": 21,
          "byteOffset": 198863
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 10,
          "stringId": 22,
          "byteOffset": 198895
        }
      ],
      "primaryAssetSha256": "4ee5b213ce8e46b5a3b1ab3e815767a91b0b1f720d503cb203548730ce0efc37",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 3,
            "stringId": 17
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 5,
            "stringId": 19
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 9,
            "stringId": 21
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 10,
            "stringId": 22
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_aiur_final_resolve",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Aiur最后进攻谈失去的人",
        "无法挽回仍选择行动",
        "主宰战前Jim决心"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_protoss10_briefing_final_resolve",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "最后进攻前，他谈失去家园、家人和朋友，选择帮助盟友行动，不再坐等结局。",
      "goalZh": "与盟友在主宰面前作最后抵抗。",
      "actionZh": "公开说明即使不能找回失去的人，仍愿投入行动。",
      "resultZh": "Tassadar接以让行动说话的决心；本段是临战承诺，不是最终胜利实况。",
      "roleMemoryZh": "在Aiur最后进攻前，我说起失去的家园、家人和朋友。再怎么打，也不能把他们带回来，可我还能决定现在做什么。我选择跟这些盟友行动，胜过坐着等一切结束。",
      "claims": [
        {
          "id": "raynor_aiur_final_resolve.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_statement",
          "statementZh": "我在临战简报中谈到失去家园、家人和朋友。",
          "sourceSceneId": "raynor_aiur_final_resolve"
        },
        {
          "id": "raynor_aiur_final_resolve.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_choice",
          "statementZh": "我在不能挽回损失的情况下选择参与最后行动。",
          "sourceSceneId": "raynor_aiur_final_resolve"
        }
      ],
      "excludedClaimsZh": [
        "绝不据此声称虫群杀死Liddy或Johnny。",
        "不把宣誓进攻当作已经获得最后胜利。",
        "这句家人损失不能推导为虫群杀死Liddy或Johnny；个人传记需另外取小说原文。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_protoss10",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A8,9,10,12,15,16",
      "approvedExactLocators": [
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 8,
          "stringId": 53,
          "byteOffset": 389250
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 9,
          "stringId": 54,
          "byteOffset": 389282
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 10,
          "stringId": 55,
          "byteOffset": 389314
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 12,
          "stringId": 56,
          "byteOffset": 389378
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 15,
          "stringId": 57,
          "byteOffset": 389474
        },
        {
          "section": "MBRF",
          "trigger": 1,
          "action": 16,
          "stringId": 58,
          "byteOffset": 389506
        }
      ],
      "primaryAssetSha256": "e8bc84347cd8810d423e76c8e739612de777f579dd287eca2ef5bc620ff4ebdd",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 8,
            "stringId": 53
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 9,
            "stringId": 54
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 10,
            "stringId": 55
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 12,
            "stringId": 56
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 15,
            "stringId": 57
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 16,
            "stringId": 58
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_aiur_need_help_and_sacrifice_order",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Conclave承认错误Jim催援",
        "Aiur战场要实际增援",
        "赞许之后仍需援军"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 30,
      "candidateEraRank": 30,
      "earliestCheckpoint": "sc1_protoss10_trig6_sacrifice_announced",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "Conclave承认先前错误时，Jim用实用的讥讽要求真正援助；后续Tassadar向联合力量宣布以Gantrithor冲击主宰的打算。",
      "goalZh": "把公开认可变成战场实际支援。",
      "actionZh": "在参与的通讯中以讥讽催援。",
      "resultZh": "表达了援助需求；本场不证明援军最终数量、Tassadar后续牺牲或影片镜头。",
      "roleMemoryZh": "Conclave那边终于承认先前看错了人。我在战场上回的话可没那么庄严：既然认可我们，就拿点实际援助来。听好话当然不坏，但眼前打仗的人更需要能派上用场的支援。",
      "claims": [
        {
          "id": "raynor_aiur_need_help_and_sacrifice_order.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_acknowledgment",
          "statementZh": "我在参与的战场通讯中听到Conclave承认先前判断错误。",
          "sourceSceneId": "raynor_aiur_need_help_and_sacrifice_order"
        },
        {
          "id": "raynor_aiur_need_help_and_sacrifice_order.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我用简短挖苦要求提供实际支援。",
          "sourceSceneId": "raynor_aiur_need_help_and_sacrifice_order"
        }
      ],
      "excludedClaimsZh": [
        "此记忆只提升TRIG2；TRIG6 Tassadar广播是否由Jim亲闻不在此强行确认。",
        "不据稍后广播写我的目击画面、反应或Tassadar内心。",
        "两段分属不同触发；不合成为同一连续对话，不编造Jim在最后冲击瞬间的未记载反应。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_direct_extraction",
      "sourceRefs": [
        "sc1_original_protoss10",
        "sc1_campaign_registration"
      ],
      "work": "StarCraft 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG2 A3,5; TRIG6 A11",
      "approvedExactLocators": [
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 3,
          "stringId": 46,
          "byteOffset": 372282
        },
        {
          "section": "TRIG",
          "trigger": 2,
          "action": 5,
          "stringId": 47,
          "byteOffset": 372346
        }
      ],
      "primaryAssetSha256": "e8bc84347cd8810d423e76c8e739612de777f579dd287eca2ef5bc620ff4ebdd",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 3,
            "stringId": 46
          },
          {
            "section": "TRIG",
            "trigger": 2,
            "action": 5,
            "stringId": 47
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_bw_moria_conditional_alliance",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Moria与Sarah有限合作",
        "Fenix同场质疑虫群联盟",
        "指责Mengsk害了Sarah"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 40,
      "candidateEraRank": 40,
      "earliestCheckpoint": "bw_expzerg03_briefing_alliance",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "面对恢复自主权的Kerrigan及其合作提议，Jim与Fenix仍不信任虫群；Jim同时指责Mengsk是Sarah命运的原因，最终接受对Moria行动的有限合作。",
      "goalZh": "评估是否用暂时合作对付共同敌人与恢复行动能力。",
      "actionZh": "质疑提议、表达对Mengsk的愤怒，在风险下与Fenix一起参与资源行动。",
      "resultZh": "建立带有怀疑的临时联盟，不是恢复亲密伴侣或无条件服从。",
      "roleMemoryZh": "Moria那次合作开始时，我和Fenix都没因为Sarah说能自主行动，就放下对虫群的戒心。我也当面指责Arcturus把她害成那样。最后我们还是围着共同目标暂时联手；那是带着怀疑的合作，不是把过去一笔勾销。",
      "claims": [
        {
          "id": "raynor_bw_moria_conditional_alliance.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_and_shared_exchange",
          "statementZh": "我和Fenix在共同简报中对Kerrigan及虫群表示不信任。",
          "sourceSceneId": "raynor_bw_moria_conditional_alliance"
        },
        {
          "id": "raynor_bw_moria_conditional_alliance.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我在该场指责Mengsk与Sarah的命运有关。",
          "sourceSceneId": "raynor_bw_moria_conditional_alliance"
        },
        {
          "id": "raynor_bw_moria_conditional_alliance.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我参与了对Moria行动的临时合作。",
          "sourceSceneId": "raynor_bw_moria_conditional_alliance"
        }
      ],
      "excludedClaimsZh": [
        "Kerrigan/Duran在MBRF1 A24/25私下意图完全排除。",
        "不把她自称恢复自主升级为我证实了她全部内心。",
        "40是保守时代下限；叙述保持当时合作，不把BW后敌对关系倒改成当前联盟。",
        "明确排除MBRF1 A24/25的私人筹划；他也没有亲历Overmind死亡后她的每一步变化。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_expzerg03",
        "sc1_campaign_registration"
      ],
      "work": "Brood War 1.15.2 enUS original campaign",
      "sourceLocator": "MBRF1 A6,7,8,9,11,12,13,14,15,16,17,18",
      "approvedExactLocators": [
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
        },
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
        }
      ],
      "primaryAssetSha256": "3d4db669c12a60a60ee7edcebcaf77ebc79fd2e30e2418dc37dcb2701efa8eb2",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 6,
            "stringId": 63
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 7,
            "stringId": 64
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 8,
            "stringId": 65
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 9,
            "stringId": 66
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 11,
            "stringId": 67
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 12,
            "stringId": 68
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 13,
            "stringId": 69
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 14,
            "stringId": 70
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 15,
            "stringId": 71
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 16,
            "stringId": 72
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 17,
            "stringId": 73
          },
          {
            "section": "MBRF",
            "trigger": 1,
            "action": 18,
            "stringId": 74
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_bw_moria_fenix_camaraderie",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Moria战场与Fenix调侃",
        "Jim与Fenix互称战友",
        "临时联盟中的伙伴玩笑"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 40,
      "candidateEraRank": 40,
      "earliestCheckpoint": "bw_expzerg03_trig19_comrades",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "资源行动中有Fenix汇报配额达成的触发，另段Jim与Fenix以轻松调侃互称战友，显示作战中的熟悉与信任。",
      "goalZh": "在共同作战中与战友保持联络。",
      "actionZh": "与Fenix相互调侃、回应彼此。",
      "resultZh": "这段对话确认互动及熟悉，未独立确认资源配额或完整关卡战果。",
      "roleMemoryZh": "Moria那段日子，我和Fenix还能在战场上互相打趣。他能接住我的玩笑，我也接得住他的。那份战友间的熟悉，不是一纸临时同盟就能代替的。",
      "claims": [
        {
          "id": "raynor_bw_moria_fenix_camaraderie.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "shared_exchange",
          "statementZh": "我与Fenix在TRIG19的直接对话中互相调侃。",
          "sourceSceneId": "raynor_bw_moria_fenix_camaraderie"
        },
        {
          "id": "raynor_bw_moria_fenix_camaraderie.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "relationship_evidence",
          "statementZh": "这段有回应的玩笑支持我们已有战友间的熟悉。",
          "sourceSceneId": "raynor_bw_moria_fenix_camaraderie"
        }
      ],
      "excludedClaimsZh": [
        "TRIG12资源配额回报与这段不同触发，不提升为我的直接目击或指令。",
        "不把修辞性的战友评价扩展为未记载共同冒险。",
        "两段不同触发不能伪装成同一聊天；不擅自把其他角色私下取矿指令当Jim本人命令。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_expzerg03",
        "sc1_campaign_registration"
      ],
      "work": "Brood War 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG12 A3; TRIG19 A4,5,6,7",
      "approvedExactLocators": [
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
      ],
      "primaryAssetSha256": "3d4db669c12a60a60ee7edcebcaf77ebc79fd2e30e2418dc37dcb2701efa8eb2",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 19,
            "action": 4,
            "stringId": 93
          },
          {
            "section": "TRIG",
            "trigger": 19,
            "action": 5,
            "stringId": 94
          },
          {
            "section": "TRIG",
            "trigger": 19,
            "action": 6,
            "stringId": 95
          },
          {
            "section": "TRIG",
            "trigger": 19,
            "action": 7,
            "stringId": 103
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    },
    {
      "sourceSceneId": "raynor_bw_true_colors_fenix_oath",
      "curatorDecision": "promote_memory",
      "readyForRoleMemory": true,
      "retrievalEnabledForRoleMemory": true,
      "keys": [
        "Fenix死后誓杀Kerrigan",
        "True Colors公开决裂",
        "Sarah反讽Jim不是杀手"
      ],
      "keysScope": "role_memory_after_gate",
      "knownFromRank": 40,
      "candidateEraRank": 40,
      "earliestCheckpoint": "bw_expzerg05_trig5_fenix_dead",
      "checkpointRequired": true,
      "knownFromRankIsSufficient": false,
      "memoryTemporalMode": "retrospective_event",
      "summaryZh": "得知Fenix被杀后，Jim直接斥责Kerrigan的背叛并立誓亲手杀她；她则用他不是杀人者的判断反讽他。",
      "goalZh": "追问杀害盟友的责任，并表明不再容忍其屠戮。",
      "actionZh": "在通讯中把Fenix之死与背叛直指Kerrigan，提出明确报复誓言。",
      "resultZh": "临时联盟破裂；誓言是当时真实表达，不因后续救赎剧情自动失效或被解释成玩笑。",
      "roleMemoryZh": "Fenix死后，我把Kerrigan的背叛当面挑明，发誓总有一天会亲手杀了她。她拿我不是那种杀人者来反讽，我可没把自己的话当玩笑。我那时恨她，Fenix也不是死了就能当没认识过的朋友。",
      "claims": [
        {
          "id": "raynor_bw_true_colors_fenix_oath.claim.1",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "known_report_then",
          "statementZh": "这段对话中，我已经知道Fenix死亡。",
          "sourceSceneId": "raynor_bw_true_colors_fenix_oath"
        },
        {
          "id": "raynor_bw_true_colors_fenix_oath.claim.2",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "self_action",
          "statementZh": "我当面谴责Kerrigan的背叛并发出杀她的誓言。",
          "sourceSceneId": "raynor_bw_true_colors_fenix_oath"
        },
        {
          "id": "raynor_bw_true_colors_fenix_oath.claim.3",
          "knowledgeOwner": "Jim Raynor",
          "epistemicStatus": "heard_response",
          "statementZh": "我听见她以我不是杀人者的判断反讽回应。",
          "sourceSceneId": "raynor_bw_true_colors_fenix_oath"
        }
      ],
      "excludedClaimsZh": [
        "不知道Kerrigan/Duran事前秘密背叛时间表。",
        "没有亲闻的Fenix另一段临终对话不可转移。",
        "历史誓言不强迫所有后续时代永远维持同一行动目标；也不得抹平当时愤怒。",
        "Fenix在TRIG23与她的另一段对话未确认Jim在场；不得当作Jim逐字亲闻。BW后四年变化须保留，不倒灌未来选择抹平誓言。 静态脚本及注册表已核验；未观察玩家实际战役运行。"
      ],
      "curatorRationaleZh": "直接正文或有准确坐标的原游戏参与场景足以支持以下有限第一人称事件。",
      "evidenceLevel": "verified_primary_game_script_shared_extraction",
      "sourceRefs": [
        "sc1_original_expzerg05",
        "sc1_campaign_registration"
      ],
      "work": "Brood War 1.15.2 enUS original campaign",
      "sourceLocator": "TRIG5 A3,4,5,6,7,8,9",
      "approvedExactLocators": [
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
      ],
      "primaryAssetSha256": "cd85a53ed3c9345dd4f8987421b5709d8bf87faa7d038fe149790151c70ac6b9",
      "canonClass": "official_campaign_registered_static",
      "promotionScope": "curated_candidate_not_installed",
      "checkpointGate": {
        "rankAloneUnlocks": false,
        "sourceCheckpointIsOnlyLocatorLabel": true,
        "requireApprovedSegmentsComplete": true,
        "approvedActionSegments": [
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 3,
            "stringId": 127
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 4,
            "stringId": 134
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 5,
            "stringId": 135
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 6,
            "stringId": 136
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 7,
            "stringId": 143
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 8,
            "stringId": 144
          },
          {
            "section": "TRIG",
            "trigger": 5,
            "action": 9,
            "stringId": 145
          }
        ],
        "completionBoundaryZh": "须已发生全部approvedActionSegments；不同触发不假定相邻或以trigger编号当时间顺序。",
        "implementationNoteZh": "检查点名称是研究定位标签，主线程须映射产品真实时序；完成映射前不因rank达到而直接注入。"
      }
    }
  ]
}
```
