import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {COMPANION_CATALOGUE_V1} from '../content/characters/companion-catalogue-v1.mjs';
import {KERRIGAN_LORE_KNOWLEDGE_V1 as legacy} from '../content/characters/kerrigan-lore-knowledge-v1.mjs';
import {KERRIGAN_SCENE_AUTHORING_V1,KERRIGAN_ADDITIONAL_AUTHORING_V1} from '../content/characters/corpus/starcraft/scene-authoring-v1.mjs';
import {CHARACTER_PROFILE_AUTHORING_V1 as authored} from '../content/characters/corpus/starcraft/profile-authoring-v1.mjs';
import {readCharacterKnowledgeCorpusV1,characterKnowledgeCoverageV1} from '../packages/character-agent/character-knowledge-corpus-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const docs='docs/development/wave3/';
const receipts=[];
async function research(file,optional=false){
  let text;try{text=await readFile(path.join(root,docs+file),'utf8');}catch(e){if(optional&&e.code==='ENOENT')return null;throw e;}
  const blocks=[...text.matchAll(/```json\s*([\s\S]*?)```/gu)];
  if(blocks.length!==1)throw new Error('Exactly one research JSON block required: '+file);
  receipts.push({path:docs+file,sha256:createHash('sha256').update(text).digest('hex')});
  return JSON.parse(blocks[0][1]);
}
const k=await research('kerrigan-comprehensive-corpus-research-2026-11-28.zh-CN.md');
const r=await research('raynor-comprehensive-corpus-research-2026-11-28.zh-CN.md');
const o=await research('other-adjutants-corpus-research-2026-11-28.zh-CN.md');
const bibliography=await research('starcraft-character-source-catalogue-2026-11-28.zh-CN.md');
const rayCurated=await research('raynor-scene-curation-2026-11-28.zh-CN.md',true);
const otherSupplement=await research('other-adjutants-primary-supplement-2026-11-28.zh-CN.md',true);
const kSupplement=await research('kerrigan-sc2-primary-supplement-2026-11-28.zh-CN.md',true);
const sources=[],events=[],relationshipStates=[],profiles=[],coverageLedger=[];
const primaryReceipts=new Map();
for(const filename of ['sc1-primary-mission-receipts.json','raynor-primary-mission-receipts.json','raynor-tarsonis-mission-receipts.json']){
  const resourcePath='content/characters/corpus/starcraft/evidence/'+filename;
  const receipt=JSON.parse(await readFile(path.join(root,resourcePath),'utf8'));
  for(const map of receipt.maps)primaryReceipts.set(map.resource,{resourcePath,sha256:map.sha256});
}
const cid=slug=>'starcraft.'+slug;
const sourceId=(prefix,id)=>prefix+':'+id;
const sourceMap=new Map();
function addSource(prefix,row,{status='excerpt_reviewed',excerpt=false}={}){
  const id=sourceId(prefix,row.id||row.sourceId);
  if(sourceMap.has(id))return id;
  const primary=primaryReceipts.get(row.resource);
  if(primary&&row.sha256&&primary.sha256!==row.sha256)throw new Error('Primary receipt hash differs: '+id);
  const value={sourceId:id,title:row.title||row.id,publisher:row.publisher||'Blizzard Entertainment',
    ...(row.url?{url:row.url}:{resourceRef:row.resource||row.receipt||'research:'+id}),
    accessClass:status==='unavailable'?'unavailable_reference':excerpt?'official_excerpt':'public_official',
    readStatus:status,fullWorkRead:false,
    ...(primary?{publicReceiptPath:primary.resourcePath}:{}),
    originalResearch:row};
  sources.push(value);sourceMap.set(id,value);
  coverageLedger.push({unitId:'source:'+id,workId:row.workId||row.title||id,sourceId:id,
    status:status==='unavailable'?'blocked':status==='indexed'?'indexed':'reviewed',
    scopeLabel:row.readScope||row.actualAccess||row.locator||row.access||'仅来源登记，未宣称全本阅读',totalUnits:null,reviewedUnits:status==='indexed'||status==='unavailable'?0:1});
  return id;
}
for(const s of k.sources)addSource('k',s,{status:/catalog_and_toc|name_scan_only|bibliography|directory|catalog_read|catalog_summary|announcement/.test(s.access)?'indexed':'excerpt_reviewed',excerpt:/excerpt/.test(s.access)});
for(const s of r.sourceIndex)addSource('r',s,{status:/distribution_index/.test(s.kind)?'indexed':'excerpt_reviewed',excerpt:/excerpt/.test(s.kind)});
for(const s of o.sourceLedger)addSource('o',s,{status:/not_read|unavailable|blocked/.test(s.readStatus)?'indexed':'excerpt_reviewed'});
for(const s of legacy.sources)addSource('legacy',s,{status:'excerpt_reviewed'});
for(const entry of COMPANION_CATALOGUE_V1.entries)for(const s of Object.values(entry.pack.sources))addSource('pack',s,{status:'excerpt_reviewed'});
function refs(prefix,ids,locator,evidenceClass){return [...new Set(ids)].map(id=>({sourceId:sourceId(prefix,id),locator:typeof locator==='string'?locator:JSON.stringify(locator),evidenceClass}));}
function addEvent({id,title,work,canon='licensed_narrative',references,facts,scene,unknowns=[],views=[],verified=true,original}){
  const event={eventId:id,titleZh:title,workId:work,canonClass:canon,sourceRefs:references,
    facts:facts||[{claimId:id+'.claim',textZh:views[0]?.roleMemoryZh||title}],
    scene:scene||{objective:null,actions:[],outcome:null},unknowns,
    review:{factStatus:verified?'verified':'candidate',sceneDetailStatus:scene?.objective&&scene?.actions?.length&&scene?.outcome?'complete':'partial'},
    views,originalResearch:original};
  events.push(event);return event;
}
function view(slug,id,rank,memory,keys,extra={}){return {characterId:cid(slug),knownFromRank:rank,
  knowledgeMode:'experienced',memoryAvailability:'available',roleMemoryZh:memory,
  retrieval:{keys,priority:20},knownAfter:[id],...extra};}
const ka={...KERRIGAN_SCENE_AUTHORING_V1,...KERRIGAN_ADDITIONAL_AUTHORING_V1};
const amerigoContext=['亚美利哥','Amerigo','任务','具体','经历','SC1','星际争霸1','做过什么','为主宰','替主宰','帮主宰','超级计算机','训练记录','心理调制'];
for(const s of k.scenes){
  const a=ka[s.id];if(!a)throw new Error('Missing reviewed Kerrigan authoring: '+s.id);
  const allRefs=s.facts.flatMap(f=>refs('k',f.sourceIds,f.locators,f.claimType));
  addEvent({id:s.id,title:s.titleZh,work:s.work,canon:s.canonClass==='official_campaign_registered_static'?'released_game_story':/manual/.test(s.id)?'official_story_summary':'licensed_narrative',
    references:allRefs,facts:s.facts.map(f=>({claimId:f.id,textZh:f.claimZh,sourceRefs:refs('k',f.sourceIds,f.locators,f.claimType)})),
    scene:a.scene,unknowns:s.limitsZh,original:s,
    views:[view('sarah_kerrigan',s.id,s.knownFromRank,a.roleMemoryZh,a.keys,
      {...(a.knowledgeMode?{knowledgeMode:a.knowledgeMode}:{}),...(a.requiredMemoryStates?{memoryAvailability:'conditional',requiredMemoryStates:a.requiredMemoryStates}:{}),
        ...(s.id.startsWith('sc1-amerigo-')?{retrieval:{keys:({
          'sc1-amerigo-plan':['亚美利哥计划','谁提出亚美利哥','心理调制记录','幽灵训练记录'],
          'sc1-amerigo-hierarchy':['扎斯反对','扎斯争执','主宰许可亚美利哥'],
          'sc1-amerigo-computer':['达戈斯护卫','到达超级计算机','亚美利哥结果'],
        })[s.id],priority:20}}:{}),
        claimIds:s.id==='bw-true-colors-accountability'?['truecolors-admitted-use','truecolors-raynor-break']:s.facts.map(f=>f.id)})]});
}
const accountability=k.scenes.find(s=>s.id==='bw-true-colors-accountability');
const fatigue=accountability.facts.find(f=>f.id==='truecolors-fatigue');
addEvent({id:'bw-true-colors-fatigue',title:'真面目之后：返回塔桑尼斯休整',work:accountability.work,canon:'released_game_story',
  references:refs('k',fatigue.sourceIds,fatigue.locators,fatigue.claimType),facts:[{claimId:fatigue.id,textZh:fatigue.claimZh}],
  scene:{objective:'在袭击后休整',actions:['下令返回塔桑尼斯','承认对屠戮产生疲惫'],outcome:'提出休整'},
  unknowns:['返回休整不能用来推定菲尼克斯在塔桑尼斯被杀。'],original:{parentScene:accountability.id,fact:fatigue},
  views:[view('sarah_kerrigan','bw-true-colors-fatigue',30,'母巢之战的那次背叛结束后，我要求返回塔桑尼斯休整。变形以来，我第一次承认，自己也会厌倦屠戮。',
    ['厌倦屠戮','塔桑尼斯休整','屠戮疲惫'])]});
// Old brief records remain archived in each card. Only distinct reviewed SC2
// events are promoted here; commentary about another person's motives is excluded.
const legacyIds=['wol_artifact_search','char_cleansing','research_facility_escape','raynor_false_death','zagara_submission','zagara_improvement','zerus_primal','raynor_rescue','mengsk_defeat','lotv_coalition','xelnaga_ascension'];
for(const short of legacyIds){
  const s=legacy.records.find(row=>row.id==='kerrigan_event_'+short);if(!s)throw new Error('Missing legacy '+short);
  let memory=s.roleMemoryZh;
  if(short==='wol_artifact_search')memory='我派虫群到不同世界寻找神器碎片。';
  if(short==='zerus_primal')memory='我前往泽鲁斯，取得原生异虫的力量，重生为原生刀锋女王。';
  if(short==='char_cleansing')memory='吉姆在查尔使用神器，使我恢复人类形态。我仍保有灵能；失去女王的虫群分裂了。';
  addEvent({id:s.id,title:s.titleZh,work:s.sourceIds.join('+'),canon:'official_story_summary',references:refs('legacy',s.sourceIds,s.sourceLocator,
    short==='wol_artifact_search'?'curated_self_order_from_creator_report':'official_recap'),
    facts:[{claimId:s.id+'.claim',textZh:memory}],unknowns:['高层回顾，不是已取得的完整SC2任务对白。',...(short==='wol_artifact_search'?['只提升女王亲自下达的搜寻行为，不提升作者解释与未来查尔召回结果。']:[])],
    original:s,views:[view('sarah_kerrigan',s.id,s.knownFromRank,memory,
      s.keywords.filter(word=>!['雷诺','Raynor','Jim Raynor','蒙斯克','Mengsk','查尔','Char','虫群','Queen of Blades','刀锋女王','关系','女王'].includes(word)),{})]});
}

// Additional subjects reuse only explicit statements and witnessed outcomes.
const ownSummary=(id,slug,rank,text,keys,source='story-primer')=>addEvent({id,title:id,work:'StarCraft Story Primer',canon:'official_story_summary',
  references:refs('k',[source],'Part 2–6; '+id,'official_recap_curated_self_action'),
  facts:[{claimId:id+'.claim',textZh:text}],unknowns:['官方回顾；尚未取得对应完整关卡文本。'],views:[view(slug,id,rank,text,keys)]});
ownSummary('artanis.summary.shakuras','artanis',40,'我与泽拉图寻找为萨尔纳加装置供能的两块水晶。即使凯瑞甘后来背叛，我们仍启用了装置，清除了萨古拉斯的异虫。',['萨古拉斯','水晶','装置','Shakuras']);
ownSummary('artanis.summary.aiur_escape','artanis',60,'夺回艾尔的远征变成灾难：埃蒙通过卡拉控制同胞。泽拉图把我从控制中救出，自己却在战斗中死去。',['远征失败','卡拉','神经束','泽拉图牺牲','艾尔失控']);
ownSummary('artanis.summary.aiur_reclaimed','artanis',70,'我取得神器，联合不同的星灵派系，与雷诺、瓦伦里安和凯瑞甘结盟。我们重返艾尔，借助神器使族人脱离埃蒙，把他放逐回虚空。',['解放艾尔','夺回艾尔结果','神器','派系联盟']);
ownSummary('zeratul.summary.aiur_alliance','zeratul',30,'我发现黑暗圣堂武士的虚空能量可以永久摧毁脑虫。我们与雷诺、塔萨达和阿塔尼斯组成联盟，为艾尔而战。',['艾尔联盟','塔萨达','虚空能量']);
ownSummary('zeratul.summary.prophecy_raynor','zeratul',55,'我找到雷诺，告诉他萨尔纳加预言所示的毁灭威胁，也警告他，凯瑞甘是阻止那个黑暗未来的关键。',['预言','告诉雷诺','黑暗未来']);
ownSummary('zeratul.summary.zerus_warning','zeratul',55,'我找到正在重建虫群的凯瑞甘，告诉她预言指向原生异虫的重塑。她需要前往泽鲁斯。',['泽鲁斯','Zerus','指引凯瑞甘']);
ownSummary('zeratul.summary.warning_artanis','zeratul',70,'阿塔尼斯准备夺回艾尔时，我前去警告他：预言指向埃蒙的回归。',['最后警告','阿塔尼斯','埃蒙回归']);
for(const [id,sourceId,rank,memory,keys] of [
  ['zeratul.bw.beast','bw-beast-coercion',40,'凯瑞甘以拉莎加尔为要挟，要我摧毁新主宰。我完成了这件事，要求她兑现释放族长的承诺；族长却拒绝离去，女王这才暴露，她早已奴役了拉莎加尔。',['新主宰','挟持','拉莎加尔','凯瑞甘交易']],
  ['zeratul.bw.reckoning','bw-reckoning-pursuit',40,'我带着拉莎加尔试图离开，凯瑞甘派虫群追来，要把我们活捉。族长仍受她控制。我亲手结束了族长的生命；她临终感谢我给她自由。凯瑞甘最终放我离开，那不是我成功救走族长。',['拉莎加尔','族长','亲手杀死','逃亡','Reckoning']],
]){const s=events.find(row=>row.eventId===sourceId);addEvent({id,title:s.titleZh,work:s.workId,canon:s.canonClass,references:s.sourceRefs,
  facts:[{claimId:id+'.claim',textZh:memory}],scene:s.scene,unknowns:s.unknowns,views:[view('zeratul',id,rank,memory,keys)],original:{sharedEventId:sourceId,curation:'Zeratul own speech and witnessed interaction only'}});}

// Raw research is retained for indexed/candidate rows; promotion authoring is
// reviewed separately, never manufactured from a synopsis.
const rayRows=rayCurated?.sceneCurations||[];
const raySummary={
  raynor_hots_separation:[60,'我试着劝莎拉离开复仇。帝国袭击研究设施时，我们失散了。',['研究设施','劝她放下复仇','失散']],
  raynor_hots_reunion:[60,'莎拉把我救了出来。看到她又成了刀锋女王，我很痛苦；那不是重逢之后一切就恢复原状。',['被救出来','营救雷诺','重逢','再次成为刀锋女王']],
  raynor_lotv_coalition:[70,'埃蒙战争中，我与阿塔尼斯、瓦伦里安和凯瑞甘结成联盟，面对共同的威胁。',['联军','埃蒙战争','Amon']],
  raynor_lotv_epilogue_boundary:[70,'我与联军经历了对抗埃蒙的终局。莎拉升华了，联军最终战胜了埃蒙。',['升华','终局','终战']],
};
const rayKeys={
  raynor_train_job:['劫列车','货运列车','亡命搭档','Devils Due'],
  raynor_marshal_liddy:['丽迪','Liddy','旧家庭','妻子','孕妻','你的家人'],
  raynor_prisoner_limits:['囚犯','T-Bone','马杜克','Marduke'],
  raynor_scientist_detour:['救孩子','押运途中','科学家坐标'],
  raynor_redemption_bargain:['第二次机会','有条件的机会','索尔','Saul'],
  raynor_saul_release:['兑现承诺','释放索尔','Saul'],
  raynor_antiga_primary_first_meeting:['初遇','相遇','第一次见','安提加','Antiga'],
  raynor_char_primary_shock:['查尔重逢','感染后的莎拉','看见女王'],
  raynor_char_primary_release:['查尔重逢','梦中呼唤','放过你','蛹的呼唤'],
  raynor_wasteland_introduction:['治安官','玛·萨拉','玛萨拉','Mar Sara'],
  raynor_backwater_rescue_initiative:['难民','救援','等联邦','后水站'],
  raynor_backwater_arrest:['被逮捕','联邦设施','烧毁设施','杜克逮捕'],
  raynor_big_push_duke_banter:['杜克','正面突击','轨道平台'],
  raynor_big_push_emitters_objection:['灵能发射器','诱导器','反对蒙斯克','塔桑尼斯'],
  raynor_new_gettysburg_no_backup_objection:['塔桑尼斯','地面支援','孤军','新盖茨堡'],
  raynor_new_gettysburg_personal_exchange:['莎拉不欠蒙斯克','骑士','下地前'],
  raynor_new_gettysburg_abandonment_radio:['塔桑尼斯','最后通讯','遗弃','最后求援'],
  raynor_hammer_falls_break_mengsk:['决裂','离开蒙斯克','离子炮','帝国宣言'],
  raynor_hammer_falls_remorse:['后悔','反抗者变统治者','自责'],
  raynor_char_tassadar_aldaris_exchange:['奥达里斯','Aldaris','塔萨达被指责'],
  raynor_char_kerrigan_threat_discussion:['查尔营救泽拉图','塔萨达谈莎拉'],
  raynor_aiur_repay_tassadar:['塔萨达被囚','营救塔萨达','回报塔萨达'],
  raynor_aiur_final_resolve:['艾尔最后战役','家人和朋友','最后进攻'],
  raynor_aiur_need_help_and_sacrifice_order:['最高议会','催援','真正援助'],
  raynor_bw_moria_conditional_alliance:['莫瑞亚','Moria','临时同盟'],
  raynor_bw_moria_fenix_camaraderie:['莫瑞亚','Moria','菲尼克斯','Fenix'],
  raynor_bw_true_colors_fenix_oath:['菲尼克斯','Fenix','杀誓','亲手杀她','母巢之战'],
  raynor_fp_tychus:['查尔洞穴','旧友的遗体','泰凯斯开枪','泰凯斯之死'],
  raynor_fp_medic:['供氧','莎拉的身体','莉莉·普雷斯顿','Lily Preston'],
  raynor_fp_rearguard:['Fanfare','等部下','神器护卫','第二队','机外阻击'],
};
for(const s of r.scenes){
  const curated=rayRows.find(row=>row.sourceSceneId===s.id),summary=raySummary[s.id];
  const a=summary?{knownFromRank:summary[0],roleMemoryZh:summary[1],keys:summary[2],curatorDecision:'summary_only_curated_self_action'}:curated;
  const promote=Boolean(a?.roleMemoryZh&&(summary||a.curatorDecision==='promote_memory'));
  const references=refs('r',s.sourceRefs,curated?.approvedExactLocators?.length?curated.approvedExactLocators:s.locator,s.evidenceLevel);
  const facts=promote&&curated?.claims?.length?curated.claims.map(c=>({claimId:c.id,textZh:c.statementZh})):[{claimId:s.id+'.claim',textZh:summary?summary[1]:s.summaryZh}];
  addEvent({id:s.id,title:s.titleZh||s.summaryZh,work:s.work,canon:/primary_game_script/.test(s.evidenceLevel)?'released_game_story':/commentary/.test(s.evidenceLevel)&&!promote?'creator_commentary':/primary.*scene|excerpt/.test(s.evidenceLevel)?'licensed_narrative':'official_story_summary',
    references,facts,scene:promote&&!summary?{objective:a.goalZh??null,actions:a.actionZh?[a.actionZh]:[],outcome:/未知|未给出|不在这一场|尚未|只确认/.test(a.resultZh||'')?null:a.resultZh||null}:undefined,
    unknowns:[s.knowledgeBoundaryZh,...(curated?.excludedClaimsZh||[])],original:{...s,curation:curated||null},verified:Boolean(promote),
    views:promote?[view('jim_raynor',s.id,a.knownFromRank,a.roleMemoryZh,rayKeys[s.id]||a.keys,
      {...(a.knowledgeMode?{knowledgeMode:a.knowledgeMode}:{}),...(a.requiredMemoryStates?{requiredMemoryStates:a.requiredMemoryStates,memoryAvailability:'conditional'}:{})})]:[]});
}

const otherSlugs={zagara:'zagara',nova:'nova_terra',artanis:'artanis',zeratul:'zeratul'};
const otherMemory={
  'research.zagara.char_submission':[60,'我曾在查尔抵抗归来的凯瑞甘，想保住自己的虫群。她击败了我，我才服从她。',['查尔','服从','归顺','臣服','低头','败给凯瑞甘']],
  'research.zagara.flexible_thinking':[60,'凯瑞甘认为我过度依靠蛮力，命阿巴瑟改进我的思考。我因此学会更灵活地指挥。',['思维改进','阿巴瑟','蛮力','学习']],
  'research.zagara.korhal_contingency':[60,'进攻克哈时，女王嘱托我：如果她死去，我就要率领虫群准备对抗埃蒙。那是有条件的命令；当时她仍活着。',['克哈嘱托','继任命令','女王死后','埃蒙']],
};
for(const s of o.sceneSeeds){
  const a=otherMemory[s.id];
  addEvent({id:s.id,title:s.id,work:s.sourceIds.join('+'),canon:s.evidenceLevel==='creator_commentary'?'creator_commentary':'official_story_summary',
    references:refs('o',s.sourceIds,s.locator,s.evidenceLevel),facts:[{claimId:s.id+'.claim',textZh:[s.objective,...s.actions,s.outcome].filter(Boolean).join('；')||'仅边界或书目记录，尚未提升为角色记忆：'+s.id}],
    scene:{objective:s.objective,actions:s.actions,outcome:s.outcome},unknowns:s.missing,original:s,verified:Boolean(a),
    views:a?[view(otherSlugs[s.character],s.id,a[0],a[1],a[2])]:[]});
}
if(!otherSupplement)throw new Error('Reviewed other-character supplement is required');
for(const s of otherSupplement.sources)addSource('supplement',{
  ...s,url:s.primaryUrl,readScope:typeof s.readCoverage==='string'?s.readCoverage:JSON.stringify(s.readCoverage),
},{status:/未新增原文/.test(s.readCoverage||'')?'indexed':'excerpt_reviewed'});
const supplementKeys={
  'research.nova.keep_memory_policy':['Keep','记忆清除','抹除记忆','新皇帝'],
  'research.nova.keep_disk_retrieval':['Keep','数据盘','相位干扰器','Charon'],
  'research.nova.keep_counsel':['Keep','瓦伦里安毁盘','劝皇帝','公开秘密'],
  'research.nova.keep_choice_ending':['Keep','是否遗忘','任务代价','死者记忆'],
  'research.nova.waking_dreams_spare_stone':['斯通','Stone','为何不杀','Waking Dreams'],
  'research.nova.waking_dreams_free_choice':['斯通','Stone','不为帝国','害怕','自由选择'],
  'research.nova.waking_dreams_respect_departure':['斯通','Stone','植入物','离开幽灵','留位置'],
  'research.artanis.postwar_delegation':['调查','追查','死亡','现场','装置','分工','One People'],
  'research.artanis.one_people_hearing':['战后重建','Lantharis','兰萨丽丝','重造卡拉','听证'],
  'research.artanis.postwar_reassessment':['重建','制度','联结','孤独','连接','One People'],
};
for(const s of otherSupplement.scenes){
  const prior=events.findIndex(e=>e.eventId===s.id);if(prior>=0)events.splice(prior,1);
  const isKeep=s.id.includes('.keep_');
  addEvent({id:s.id,title:s.id,work:s.sourceId,canon:'licensed_narrative',
    references:refs('supplement',[s.sourceId],s.locator,s.evidence),
    facts:[{claimId:s.id+'.claim',textZh:s.roleMemoryZh}],
    scene:{objective:s.goalZh,actions:s.actionsZh,outcome:s.outcomeZh},unknowns:s.forbiddenClaims,original:s,
    views:[view(otherSlugs[s.character],s.id,s.knownFromRank,s.roleMemoryZh,supplementKeys[s.id]||s.narrowKeywords,
      {knowledgeMode:s.id.includes('hearing')?'told':'experienced',
        ...(s.id==='research.artanis.postwar_delegation'?{retrieval:{keys:supplementKeys[s.id],secondaryKeys:['亲自','卡拉','Lantharis','赛兰迪丝','异常','One People','重造','族人']}}:{}),
        ...(s.id==='research.artanis.postwar_reassessment'?{retrieval:{keys:supplementKeys[s.id],secondaryKeys:['战后','族人','达拉姆','阿塔尼斯','星灵','卡拉','One People']}}:{}),
        ...(isKeep?{memoryAvailability:'conditional',requiredMemoryStates:['nova.keep_memory_accessible']}:{}),
        checkpointEvents:s.requiresEvents})]});
}

// Explicitly curated minimal identity facts fill early profiles; old product
// framing, gameplay commander abilities and broad relationships are not promoted.
const minimal={
  'zagara.broodmother-of-char':[55,'我是在查尔率领虫群的虫巢之母扎加拉。',['查尔守巢','虫巢之母']],
  'zagara.swarm-succession':[80,'凯瑞甘离去后，我成为虫群的领导者。',['继承虫群','战后虫群','女王离去']],
  'nova.dominion-ghost':[45,'我接受过帝国幽灵的灵能与秘密行动训练，为帝国执行过任务。',['帝国幽灵','幽灵训练','你的身份']],
  'nova.covert-ops':[75,'我曾保护帝国，对抗人类保卫者的阴谋。',['人类保卫者','隐秘行动','Defenders of Man']],
  'artanis.hierarch-daelaam':[50,'我是达拉姆的大主教，承担团结族人的责任。',['达拉姆','大主教职责']],
  'zeratul.zasz':[30,'我杀死过脑虫扎斯。黑暗圣堂武士的虚空力量，能使脑虫无法再生。',['扎斯','Zasz','杀死脑虫']],
};
for(const entry of COMPANION_CATALOGUE_V1.entries){
  const slug=entry.characterId.split('.')[1];
  for(const fact of entry.pack.biography.facts){
    const a=minimal[fact.factId];if(!a)continue;
    const id=slug+'.legacy.'+fact.factId;
    // Later Zagara succession comes from an actual official Evolution premise,
    // not from the old Story Primer citation which does not mention her.
    let references=refs('pack',fact.sourceRefs,'Original presentation pack fact '+fact.factId,'official_profile_summary');
    if(fact.factId==='zagara.swarm-succession')references=refs('k',['evolution-context'],'Official Evolution background: post-Kerrigan Swarm leadership','official_premise');
    if(fact.factId==='zagara.swarm-succession')sourceMap.get(sourceId('k','evolution-context')).readStatus='excerpt_reviewed';
    addEvent({id,title:fact.factId,work:fact.factId,canon:'official_profile',references,
      facts:[{claimId:id+'.claim',textZh:a[1]}],views:[view(slug,id,a[0],a[1],a[2])],original:fact});
  }
}

// Supplement readers deliberately fail until their reviewed schema is mapped.
// This prevents newly appended research from silently changing production cards.
const supplementalResearch={raynor:rayCurated,other:otherSupplement,kerrigan:kSupplement};
const concreteExamples={
  sarah_kerrigan:{10:['manual-ghost-rescue','你为什么离开联邦？'],20:['sc1-dark-templar-warning','扎斯曾经给你什么警告？'],
    30:['bw-omega-pressure','欧米伽那次，你面对哪些压力？'],40:['teacher-thys-remote-control','你曾从查尔远距离感知虫群吗？'],
    50:['comic-testing-boundary','瓦伦里安的测试，你都接受吗？'],60:['comic-testing-boundary','瓦伦里安的测试，你都接受吗？'],
    70:['comic-testing-boundary','瓦伦里安的测试，你都接受吗？'],80:['comic-testing-boundary','瓦伦里安的测试，你都接受吗？']},
  jim_raynor:{10:['raynor_saul_release','索尔帮了你之后，你兑现承诺了吗？'],20:['raynor_backwater_arrest','杜克为什么逮捕你？'],
    30:['raynor_aiur_repay_tassadar','塔萨达被囚时，你为什么留下帮忙？'],40:['raynor_aiur_repay_tassadar','塔萨达被囚时，你为什么留下帮忙？'],
    50:['raynor_saul_release','索尔帮了你之后，你兑现承诺了吗？'],60:['raynor_saul_release','索尔帮了你之后，你兑现承诺了吗？'],70:['raynor_saul_release','索尔帮了你之后，你兑现承诺了吗？']},
  zagara:{default:['zagara.legacy.zagara.broodmother-of-char','你在哪里率领虫群？']},
  nova_terra:{default:['nova_terra.legacy.nova.dominion-ghost','你接受过什么训练？']},
  artanis:{40:['artanis.summary.shakuras','你在萨古拉斯做过什么？'],default:['artanis.legacy.artanis.hierarch-daelaam','你承担什么职责？']},
  zeratul:{default:['zeratul.summary.aiur_alliance','你曾与谁为艾尔而战？']},
};
for(const unit of bibliography.entries)coverageLedger.push({unitId:'catalogue:'+unit.id,workId:unit.id,
  status:/unavailable|blocked|403/.test(unit.access)?'blocked':'indexed',scopeLabel:unit.access,
  totalUnits:null,reviewedUnits:0,characterIds:[...(unit.relevance?.confirmed||[])].map(slug=>cid(otherSlugs[slug]||({kerrigan:'sarah_kerrigan',raynor:'jim_raynor'}[slug])||slug)),originalCatalogueEntry:unit});

function relation(id,slug,other,rank,through,text,keys,eventIds,type='current_state'){
  const evidence=eventIds.map(eventId=>events.find(e=>e.eventId===eventId));
  if(evidence.some(e=>!e))throw new Error('Missing relationship evidence '+id);
  relationshipStates.push({stateId:id,characterId:cid(slug),otherCharacterId:other,
    stateType:type,knownFromRank:rank,...(through===null?{}:{validThroughRank:through}),
    contentZh:text,keys,sourceRefs:evidence.flatMap(e=>e.sourceRefs),knownAfter:eventIds});
}
relation('kerrigan.overmind.bound','sarah_kerrigan','Overmind',20,20,'主宰现在仍束缚着我。它容许我的主动性，但那不等于我已自由。',['主宰','Overmind','束缚'],['sc1-amerigo-hierarchy']);
relation('kerrigan.overmind.past','sarah_kerrigan','Overmind',30,null,'主宰已经死了。我记得为它行动时的束缚，也记得自己争取过计划。后来我独立作出的背叛，要由我负责。',['主宰','Overmind','自由意志'],['manual-overmind-death','bw-true-colors-accountability'],'historical_memory');
relation('kerrigan.jim.first','sarah_kerrigan','Jim Raynor',10,10,'吉姆是刚在安提加认识的同僚。他有些冒失，但能把注意力放回任务。',['吉姆','雷诺','Raynor'],['sc1-antiga-first-meeting']);
relation('kerrigan.jim.char','sarah_kerrigan','Jim Raynor',20,20,'吉姆循梦来到查尔，看到改变后的我。我承认曾呼唤他，后来放他离开，警告他别再对抗虫群。',['吉姆','雷诺','Raynor'],['sc1-char-raynor-release']);
relation('kerrigan.jim.bw','sarah_kerrigan','Jim Raynor',30,40,'我背叛同盟，菲尼克斯被杀。吉姆当面对我发下杀誓，我们不是仍互相信任的盟友。',['吉姆','雷诺','Raynor','菲尼克斯'],['bw-true-colors-accountability']);
relation('kerrigan.jim.hope','sarah_kerrigan','Jim Raynor',50,50,'吉姆曾把希望交给我。设施遇袭后我们失散，我听信了蒙斯克宣称他被处决的消息。',['吉姆','雷诺','Raynor'],['comic-jim-hope-responsibility','kerrigan_event_raynor_false_death']);
relation('kerrigan.jim.missing','sarah_kerrigan','Jim Raynor',60,60,'蒙斯克宣布吉姆被处决。我此刻仍相信这条消息，要向蒙斯克复仇。',['吉姆','雷诺','Raynor'],['kerrigan_event_raynor_false_death']);
relationshipStates.at(-1).forbiddenEvents=['kerrigan_event_raynor_rescue'];
relation('kerrigan.jim.reunion','sarah_kerrigan','Jim Raynor',60,70,'我救出了吉姆。他看到我再成刀锋女王时很痛苦；我们的感情与隔阂同时存在。我不能替他说已经原谅。',['吉姆','雷诺','Raynor','原谅'],['kerrigan_event_raynor_rescue']);
relation('kerrigan.zagara.student','sarah_kerrigan','Zagara',60,70,'扎加拉是战败后服从我的部下。我要求她学习，不只是靠蛮力。',['扎加拉','Zagara'],['kerrigan_event_zagara_submission','kerrigan_event_zagara_improvement']);
relation('raynor.sarah.first','jim_raynor','Sarah Kerrigan',20,20,'我刚在安提加认识莎拉。她是有本事的幽灵，也一点没放过我脑子里的冒失念头。',['莎拉','凯瑞甘','Sarah','Kerrigan'],['raynor_antiga_primary_first_meeting']);
relation('raynor.sarah.sc1_char','jim_raynor','Sarah Kerrigan',30,30,'我在查尔看到了改变后的莎拉。她承认在蛹中呼唤过我，也放我离开，却警告我别再对抗虫群。',['莎拉','凯瑞甘','Sarah','Kerrigan'],['raynor_char_primary_release']);
relation('raynor.sarah.bw','jim_raynor','Sarah Kerrigan',40,40,'菲尼克斯被杀后，我对莎拉发誓要亲手杀她。那是我当时真实的愤怒，不能说我们仍是亲密盟友。',['莎拉','凯瑞甘','Sarah','Kerrigan'],['raynor_bw_true_colors_fenix_oath']);
relation('raynor.sarah.char','jim_raynor','Sarah Kerrigan',50,50,'我在查尔选择救莎拉，为此向泰凯斯开枪。这没有抹掉她曾做过的事，也没有抹掉其他人的代价。',['莎拉','凯瑞甘','Sarah','Kerrigan'],['raynor_fp_tychus','raynor_fp_medic']);
relation('raynor.sarah.reunion','jim_raynor','Sarah Kerrigan',60,60,'莎拉把我从帝国手中救出，可她再成刀锋女王令我痛苦。我可以承认救命之恩，而不必假装所有旧伤已经愈合。',['莎拉','凯瑞甘','Sarah','Kerrigan'],['raynor_hots_reunion']);
// Later past memories retain their original event records; only present-tense
// relationship labels expire. No default profile can silently inherit forgiveness.

// Construct explicit default checkpoints. Every memory also requires its event
// id; a coarse rank alone never supplies mission completion or recovered memory.
for(const entry of COMPANION_CATALOGUE_V1.entries){
  const slug=entry.characterId.split('.')[1],a=authored[slug];
  for(const era of entry.pack.eras){
    const p=a.eras[era.knowledgeRank];if(!p)throw new Error('Missing profile '+slug+' '+era.knowledgeRank);
    const example=concreteExamples[slug][era.knowledgeRank]||concreteExamples[slug].default;
    const completed=events.filter(e=>e.review.factStatus==='verified'&&e.views.some(v=>v.characterId===entry.characterId&&v.knownFromRank<=era.knowledgeRank&&v.knowledgeMode!=='narrator_only')).map(e=>e.eventId)
      .filter(id=>!(slug==='sarah_kerrigan'&&era.knowledgeRank===10&&id==='sc1-tarsonis-loyalty-before-betrayal'))
      .filter(id=>!(slug==='jim_raynor'&&era.knowledgeRank===20&&[
        'raynor_big_push_duke_banter','raynor_big_push_emitters_objection','raynor_new_gettysburg_no_backup_objection',
        'raynor_new_gettysburg_personal_exchange','raynor_new_gettysburg_abandonment_radio'].includes(id)));
    const memoryStateIds=slug==='sarah_kerrigan'?[...(era.knowledgeRank>=50?['kerrigan.lost_memories_returned']:[]),...(era.knowledgeRank>=60?['kerrigan.blind_devil_experienced']:[])]:[];
    profiles.push({characterId:entry.characterId,eraId:era.personaState,knowledgeRank:era.knowledgeRank,
      completedEventIds:completed,knowledgeAcquisitionEvents:[],memoryStateIds,branchChoices:{},
      descriptionZh:p[0],personalityZh:a.personality,scenarioZh:p[1]+'\n{{char}}正在与{{user}}通讯。可以谈生活与往事；当前战局只有公开、实际提供的状态才是事实。',
      firstMessageZh:a.firstMessage,examplesOriginal:a.examples,exampleSceneId:example[0],exampleQuestionZh:example[1],storyOverview:{contentZh:p[2],sourceEventIds:p[3]}});
  }
}
const primal=profiles.find(p=>p.characterId===cid('sarah_kerrigan')&&p.knowledgeRank===60);
profiles.push({...structuredClone(primal),profileId:'just_after_zerus',defaultForEra:false,
  completedEventIds:primal.completedEventIds.filter(id=>!['kerrigan_event_raynor_rescue','kerrigan_event_mengsk_defeat'].includes(id)&&!id.startsWith('blind-devil-')),
  memoryStateIds:['kerrigan.lost_memories_returned'],
  descriptionZh:'我是刚在泽鲁斯重生的原生刀锋女王。克哈复仇尚未完成；此时我仍相信蒙斯克宣称吉姆已死的消息。',
  scenarioZh:'明确截点：查尔归服与泽鲁斯重生之后，得知吉姆仍活着及营救之前，蒙斯克仍活着。',
  storyOverview:{contentZh:'主宰、独立女王和查尔净化都是我的过去。我听信了吉姆被处决的消息，为重建力量来到泽鲁斯；现在我再次成为刀锋女王，但复仇尚未完成。',
    sourceEventIds:['manual-overmind-death','kerrigan_event_char_cleansing','kerrigan_event_raynor_false_death','kerrigan_event_zerus_primal']}});
const nova=profiles.find(p=>p.characterId===cid('nova_terra')&&p.knowledgeRank===75);
profiles.push({...structuredClone(nova),profileId:'keep_completed_pre_covert_ops',defaultForEra:false,
  completedEventIds:nova.completedEventIds.filter(id=>!id.includes('waking_dreams')&&!id.endsWith('nova.covert-ops')&&!id.includes('covert_awakening')),
  memoryStateIds:['nova.keep_memory_accessible'],
  descriptionZh:'我是刚完成Keep数据盘任务的诺娃。瓦伦里安已经是皇帝，记忆清除开始成为我可以面对的选择。',
  scenarioZh:'明确截点：Legacy of the Void之后、Nova Covert Ops之前，Keep结尾反思之后、未发生下一次记忆清除。前次已清洗的相位干扰器获取行动仍不可回忆。',
  storyOverview:{contentZh:'我为新皇帝潜入Keep，带回数据盘，也劝他别再用销毁秘密来逃避过去。任务结束，我又面对自己该不该遗忘的问题。',
    sourceEventIds:['research.nova.keep_disk_retrieval','research.nova.keep_counsel','research.nova.keep_choice_ending']}});
// This intermediate authoring output may be inspected before the production
// gate. Publication is atomic and only happens after full schema validation.
// Original curation's 当面 means a direct exchange over communications, not physical co-location.
const fenixOath=events.find(event=>event.eventId==='raynor_bw_true_colors_fenix_oath');
fenixOath.facts=fenixOath.facts.map(fact=>({...fact,textZh:fact.textZh.replaceAll('当面','在通讯中')}));
for(const perspective of fenixOath.views)perspective.roleMemoryZh=perspective.roleMemoryZh.replaceAll('当面','在通讯中');
fenixOath.unknowns.push('通讯中的直接追责不证明雷诺在菲尼克斯临终现场，也不提供亲自枪杀的事实。');
for(const [eventId,boundary] of [
  ['raynor_bw_moria_fenix_camaraderie','那段调侃发生在作战通讯中；它不是我最后一次与菲尼克斯实体见面的记录，也不是他的遗言。'],
  ['raynor_bw_true_colors_fenix_oath','我是在通讯中追责，并非在这里回忆自己目击他的死亡；我不能从那段通讯补出他的临终动作或具体死法。'],
])for(const perspective of events.find(event=>event.eventId===eventId).views)perspective.roleMemoryZh+=' '+boundary;
const corpus={schemaVersion:'project_d.character_knowledge_corpus_v1',corpusId:'starcraft.character-scene-corpus',version:'1.0.7',
  sources,events,relationshipStates,profiles,coverageLedger,researchReceipts:receipts,supplementalResearch,
  sceneSequences:[{sequenceId:'sequence.sc1-amerigo',characterId:cid('sarah_kerrigan'),titleZh:'主宰时期的亚美利哥行动：提案、许可、执行与结果',
    eventIds:['sc1-amerigo-plan','sc1-amerigo-hierarchy','sc1-amerigo-computer'],keys:['主宰','Overmind','亚美利哥','Amerigo'],secondaryKeys:amerigoContext,
    roleMemoryZh:'有一次，是我自己提出去亚美利哥号，寻找幽灵计划的心理调制记录；我认为记录能帮助释放仍受限制的潜力。出发前，扎斯指责我把个人目标放在使命之前。我威胁他别再干涉，主宰随后批准了计划，同时强调我仍与它紧密相连。行动开始，达戈斯提供虫群护卫；我要求脑虫保护我，活着抵达超级计算机。到达后，我报告找到了需要的记录。计划由我提出，主宰许可，护卫由达戈斯提供；找到记录是那次行动的结果。'},
  {sequenceId:'sequence.raynor-char-extraction',characterId:cid('jim_raynor'),titleZh:'查尔净化后的撤离：泰凯斯、医护与未归队的部下',
    eventIds:['raynor_fp_tychus','raynor_fp_medic','raynor_fp_rearguard'],keys:['查尔','Char','泰凯斯','Tychus','医护','医生','撤离'],secondaryKeys:['医护','医生','撤离','走了吗','就走','泰凯斯','Tychus'],
    roleMemoryZh:'在查尔洞穴里，泰凯斯想杀莎拉，我开枪阻止了他；离开时我没有带走他的遗体。莎拉呼吸困难，我叫医护接手，让莉莉做她的工作，并联系霍纳安排撤离。莎拉上了Fanfare，但守着神器的第二队还没回来。我没有跟着走：我留在飞船外等那些还活着的部下，拿起枪阻击追来的敌人，并允许情况危急时飞船先走，把我留下。救莎拉不等于可以丢下其他人。那一段经历说到我开始阻击为止，不能据此断言当时大家已经全部安全撤走。'}],
  scopeNote:'六角色标准文件；仅已核验场景进入运行。全本小说、完整SC2任务与其他未取得内容明确保留缺口；不是全星际文本全集。',
  originalResearchArchives:{kerriganUnknowns:k.unknownTopics,raynorUnknowns:r.unknowns,bibliography}};
const snapshot=readCharacterKnowledgeCorpusV1(corpus);
await writeFile(path.join(root,'content/characters/corpus/starcraft/character-knowledge-v1.json'),JSON.stringify(snapshot.corpus,null,2)+'\n');
console.log(JSON.stringify({passed:true,corpusHash:snapshot.corpusHash,profiles:profiles.length,
  characters:COMPANION_CATALOGUE_V1.entries.map(entry=>{const {coverageLedger,...counts}=characterKnowledgeCoverageV1(snapshot,entry.characterId);return {id:entry.characterId,...counts};})},null,2));
