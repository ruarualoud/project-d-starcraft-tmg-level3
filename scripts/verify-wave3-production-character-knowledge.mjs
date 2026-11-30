import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {readCharacterKnowledgeCorpusV1,compileCharacterKnowledgeBookV1,applyCharacterKnowledgeProfileV1,characterKnowledgeCoverageV1} from '../packages/character-agent/character-knowledge-corpus-v1.mjs';
import {readStandardCharacterCardV1,selectStandardWorldInfoV1,assembleStandardRoleplayPromptV1} from '../packages/companion-backend-module-v1/standard-roleplay-v1.mjs';
import {COMPANION_CATALOGUE_V1} from '../content/characters/companion-catalogue-v1.mjs';
const corpus=readCharacterKnowledgeCorpusV1(await readFile('content/characters/corpus/starcraft/character-knowledge-v1.json','utf8'));
const manifest=JSON.parse(await readFile('content/characters/standard-cards/manifest.json','utf8'));
const cards=new Map();
for(const row of manifest.cards){const card=readStandardCharacterCardV1(await readFile('content/characters/standard-cards/'+row.file,'utf8'));
  assert.equal(card.cardHash,row.cardHash);assert.equal(card.card.data.extensions.projectD.knowledgeCorpusRef.hash,corpus.corpusHash);
  cards.set(card.card.data.extensions.projectD.characterId+'@'+row.eraId,card);}
function card(slug,rank,variant){const characterId='starcraft.'+slug,era=COMPANION_CATALOGUE_V1.entries.find(e=>e.characterId===characterId).pack.eras.find(e=>e.knowledgeRank===rank);
  const base=cards.get(characterId+'@'+era.personaState);assert(base,'Missing '+characterId+' '+era.personaState);
  return variant?readStandardCharacterCardV1(applyCharacterKnowledgeProfileV1(base,corpus,{characterId,eraId:era.personaState,profileId:variant})):base;}
const probe=(snapshot,text)=>selectStandardWorldInfoV1({snapshot,eraRank:snapshot.card.data.extensions.projectD.eraRank,history:[{role:'user',content:text}]});
const selected=(snapshot,text)=>probe(snapshot,text).selected.map(e=>e.id);
const k=card('sarah_kerrigan',60),k20=card('sarah_kerrigan',20),k10=card('sarah_kerrigan',10);
const first=probe(k,'从你和吉姆雷诺的相遇开始吧');
assert(first.selected.some(e=>e.id==='sc1-antiga-first-meeting'));assert(first.selected.length<=4);
assert(first.selected.some(e=>/念头|读心/.test(e.content)));assert(!first.selected.some(e=>e.id==='comic-remembering-childhood'));
const overmind=probe(k,'你能如何帮助我，如同当初帮助主宰（Overmind）一样？我指的是你在星际争霸1战役里的经历，那时为主宰做过什么？');
assert(overmind.selected.some(e=>e.id==='sequence.sc1-amerigo'));
assert.deepEqual(overmind.selected.find(e=>e.id==='sequence.sc1-amerigo').entry.extensions.projectD.sourceEventIds,
  ['sc1-amerigo-plan','sc1-amerigo-hierarchy','sc1-amerigo-computer']);
assert(overmind.selected.find(e=>e.id==='sequence.sc1-amerigo').content.includes('到达后，我报告找到了需要的记录'));
const lateMemory=assembleStandardRoleplayPromptV1({snapshot:k,history:[{role:'user',content:'你在星际争霸1为主宰做过什么具体任务？'}],eraRank:60});
const memoryLayer=lateMemory.receipt.layers.find(row=>row.layer==='world_info.depth');
const latestUserLayer=lateMemory.receipt.layers.find(row=>row.layer==='chat_history'&&row.role==='user');
const postLayer=lateMemory.receipt.layers.find(row=>row.layer==='post_history_instructions');
assert(memoryLayer.messageIndex>latestUserLayer.messageIndex&&memoryLayer.messageIndex<postLayer.messageIndex,'Whole scene follows the latest user and precedes PHI');
assert(lateMemory.messages[memoryLayer.messageIndex].content.includes('我报告找到了需要的记录'));
assert(overmind.selected.length<=6);assert(overmind.selected.some(e=>e.id==='kerrigan.overmind.past'));
assert(!overmind.selected.some(e=>e.id==='kerrigan.overmind.bound'));
const fenix=probe(k,'菲尼克斯的死也是主宰控制你做的吗？如果吉姆就坐在你面前，你会怎样谈这件事？');
assert(fenix.selected.some(e=>e.id==='bw-true-colors-plan'));
assert(fenix.selected.some(e=>e.id==='bw-true-colors-accountability'));
assert(!fenix.selected.some(e=>e.id.startsWith('sc1-amerigo-')),'A Brood War responsibility question must not pull three SC1 task scenes');
assert(!fenix.selected.some(e=>e.id==='sequence.sc1-amerigo'));
assert(!fenix.selected.some(e=>e.id==='bw-true-colors-fatigue'),'The later return location is a separate scene');
assert(selected(k20,'主宰').includes('kerrigan.overmind.bound'));assert(!selected(k20,'主宰').includes('kerrigan.overmind.past'));
assert(!selected(k10,'塔桑尼斯的最后求援与命令').includes('sc1-tarsonis-loyalty-before-betrayal'));
assert.deepEqual(selected(k,'你好，今天有点累'),[]);
for(const s of cards.values()){
  assert.deepEqual(selected(s,'给我讲讲你的故事'),['story_overview.'+s.card.data.extensions.projectD.characterId]);
  assert.equal(s.card.data.character_book.recursive_scanning,false);
  for(const entry of s.card.data.character_book.entries)if(entry.extensions.projectD.profileScopeReason)assert.equal(entry.enabled,false,
    'Unavailable memories must also be disabled with the portable standard field');
  assert(s.card.data.extensions.projectD.legacyStandardCard,'Old source/card data must remain archived');
  const text=assembleStandardRoleplayPromptV1({snapshot:s,eraRank:s.card.data.extensions.projectD.eraRank,history:[{role:'user',content:'你好'}]});
  assert(!JSON.stringify(text.messages).includes('legacyStandardCard'));
}
const earlyPrimal=card('sarah_kerrigan',60,'just_after_zerus');
assert(!selected(earlyPrimal,'克哈复仇，蒙斯克的结局').includes('kerrigan_event_mengsk_defeat'));
assert(selected(k,'克哈复仇，蒙斯克的结局').includes('kerrigan_event_mengsk_defeat'));
assert(!selected(card('sarah_kerrigan',50),'营救雷诺，泽鲁斯').includes('kerrigan_event_raynor_rescue'));
assert(!selected(card('jim_raynor',20),'塔桑尼斯最后求援').includes('raynor_new_gettysburg_abandonment_radio'));
assert(selected(card('jim_raynor',30),'塔桑尼斯最后求援').includes('raynor_new_gettysburg_abandonment_radio'));
assert(selected(card('jim_raynor',60),'泰凯斯').includes('sequence.raynor-char-extraction'));
assert(selected(card('jim_raynor',60),'查尔那次，你把莎拉交给医护以后就走了吗？泰凯斯呢？').includes('sequence.raynor-char-extraction'));
assert(selected(card('jim_raynor',60),'医护接手之后，你自己呢？').includes('sequence.raynor-char-extraction'));
assert(selected(card('jim_raynor',60),'菲尼克斯').includes('raynor_bw_true_colors_fenix_oath'));
assert(!selected(card('jim_raynor',40),'查尔撤离医护泰凯斯').includes('sequence.raynor-char-extraction'));
const charSequence=card('jim_raynor',60).card.data.character_book.entries.find(e=>e.id==='sequence.raynor-char-extraction');
for(const needed of ['第二队','留在飞船外','阻击','飞船先走'])assert(charSequence.content.includes(needed),needed);
for(const eventId of ['raynor_bw_moria_fenix_camaraderie','raynor_bw_true_colors_fenix_oath','bw-true-colors-accountability']){
  const memory=corpus.corpus.events.find(e=>e.eventId===eventId).views[0].roleMemoryZh;
  assert(memory.includes('通讯')&&!memory.includes('当面'),eventId);
}
const nova=card('nova_terra',75),keep=card('nova_terra',75,'keep_completed_pre_covert_ops');
assert(!selected(nova,'Keep数据盘任务').some(id=>id.includes('.keep_')));
assert(selected(keep,'Keep数据盘任务').includes('research.nova.keep_disk_retrieval'));
assert(!selected(keep,'斯通Stone的自由选择').some(id=>id.includes('waking_dreams')));
assert(selected(nova,'斯通Stone的自由选择').some(id=>id.includes('waking_dreams')));
assert(!selected(card('artanis',50),'卡拉，泽拉图牺牲').includes('artanis.summary.aiur_escape'));
assert(selected(card('artanis',80),'战后重建').includes('research.artanis.postwar_reassessment'));
const postwar=selected(card('artanis',80),'战后有人想重造卡拉，还指责你毁了族人的灵魂。你亲自调查了全部经过吗？后来怎么面对重建？');
for(const id of ['research.artanis.postwar_delegation','research.artanis.one_people_hearing','research.artanis.postwar_reassessment'])assert(postwar.includes(id),id);
assert(selected(card('zagara',60),'你在查尔起初愿意服从凯瑞甘吗？').includes('research.zagara.char_submission'));
assert(selected(card('zagara',60),'你向女王低头是自愿的吗？').includes('research.zagara.char_submission'));
assert(selected(card('zeratul',55),'拉莎加尔').includes('zeratul.bw.reckoning'));
assert(!selected(card('zeratul',70),'最后警告').some(id=>/final-warning|final_warning/.test(id)));
for(const event of corpus.corpus.events)for(const v of event.views){
  assert(!/公开资料|来源显示|资料只说明|本研究|未核实|不能编造/.test(v.roleMemoryZh),event.eventId);
  if(v.knowledgeMode==='narrator_only')assert(!selected(k,v.retrieval.keys.join(' ')).includes(event.eventId));
}
assert.equal(corpus.corpus.coverageLedger.filter(u=>u.unitId.startsWith('catalogue:')).length,115);
assert.equal(corpus.corpus.sources.filter(s=>s.fullWorkRead&&/novel|小说/.test(s.title)).length,0);
const report={passed:true,harnessLoopUsed:true,trainingTruth:false,realProviderCalls:0,corpusHash:corpus.corpusHash,
  defaultCards:manifest.cards.length,profiles:corpus.corpus.profiles.length,firstMeetingSelected:first.selected.map(e=>e.id),
  overmindSelected:overmind.selected.map(e=>e.id),casualChatSelected:0,broadStoryIsOverview:true,
  sameEraDifferentCheckpoint:true,erasedMemoryWithheld:true,priorRelationshipMemoryRetained:true,portableEnabledFlags:true,
  sixCharacters:COMPANION_CATALOGUE_V1.entries.map(e=>{const {coverageLedger,...stats}=characterKnowledgeCoverageV1(corpus,e.characterId);return {characterId:e.characterId,...stats};}),
  limitation:'Offline corpus/retrieval proof; model roleplay quality requires separately recorded live replies. Full novels and SC2 complete mission scripts remain coverage gaps.'};
await mkdir('build/playtest-web/character-knowledge',{recursive:true});
await writeFile('build/playtest-web/character-knowledge/production-report.public.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
