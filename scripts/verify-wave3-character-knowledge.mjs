import assert from 'node:assert/strict';
import {characterKnowledgeScopeReasonV1} from '../packages/companion-backend-module-v1/character-knowledge-scope-v1.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {readCharacterKnowledgeCorpusV1,compileCharacterKnowledgeBookV1} from '../packages/character-agent/character-knowledge-corpus-v1.mjs';
import {readStandardCharacterCardV1,assembleStandardRoleplayPromptV1} from '../packages/companion-backend-module-v1/standard-roleplay-v1.mjs';

// Synthetic facts only: these are contract/selection tests, never game canon.
const ref={sourceId:'offline-source',locator:'synthetic scene',evidenceClass:'offline_fixture'};
const view=(id,knownFromRank,text,keys,changes={})=>({characterId:id,knownFromRank,knowledgeMode:'experienced',
  memoryAvailability:'available',roleMemoryZh:text,retrieval:{keys},...changes});
const event=(id,views)=>({eventId:id,titleZh:id,workId:'offline-fixture',canonClass:'offline_fixture',sourceRefs:[ref],
  facts:[{claimId:id+'.claim',textZh:'合成事实，绝不晋升为游戏资料'}],scene:{objective:'合成目标',actions:['合成行动'],outcome:'合成结果'},
  unknowns:[],views,review:{factStatus:'verified',sceneDetailStatus:'complete'},futureMetadata:{tail:'preserved'}});
const events=[
  event('meeting',[view('kerrigan',10,'我在合成地点遇到了雷诺。',['初遇','雷诺'],{knownAfter:['meeting']}),
    view('raynor',20,'我在合成地点认识了莎拉。',['初遇','莎拉'],{knownAfter:['meeting']})]),
  event('mission',[view('kerrigan',20,'完整经过'.repeat(1000)+' MISSION_END_SENTINEL',['任务'],{knownAfter:['mission']})]),
  event('private_motive',[view('kerrigan',10,'PRIVATE_MOTIVE_MUST_NOT_BE_NARRATED',['动机'],{knowledgeMode:'other_private'})]),
  event('childhood',[view('kerrigan',10,'RECOVERED_MEMORY',['童年'],{memoryAvailability:'conditional',requiredMemoryStates:['recovered']})]),
  event('korhal',[view('kerrigan',60,'KORHAL_FUTURE_RESULT',['克哈'],{knownAfter:['korhal']})]),
  event('branch',[view('kerrigan',20,'BRANCH_A_ONLY',['分支'],{requiredBranches:{fixture_choice:'A'}})]),
];
const profile=(id,era,rank,changes={})=>({characterId:id,eraId:era,knowledgeRank:rank,completedEventIds:['meeting','mission'],
  knowledgeAcquisitionEvents:[],memoryStateIds:[],branchChoices:{},descriptionZh:'合成角色',personalityZh:'合成性格',scenarioZh:'合成场景',
  firstMessageZh:'我在听。',examplesOriginal:'<START>\n{{user}}: 你好。\n{{char}}: 我在听。',
  storyOverview:{contentZh:'合成经历概览。',sourceEventIds:['meeting']},...changes});
const corpus={schemaVersion:'project_d.character_knowledge_corpus_v1',corpusId:'offline-corpus',version:'1.0.0',
  sources:[{sourceId:'offline-source',title:'Offline fixture',publisher:'Offline verifier',url:'https://example.invalid/fixture',
    accessClass:'public_official',readStatus:'reviewed'}],events,
  relationshipStates:[
    {stateId:'old_current',characterId:'kerrigan',otherCharacterId:'raynor',stateType:'current_state',knownFromRank:10,validThroughRank:30,keys:['雷诺'],contentZh:'OLD_CURRENT_STATE',sourceRefs:[ref]},
    {stateId:'new_current',characterId:'kerrigan',otherCharacterId:'raynor',stateType:'current_state',knownFromRank:40,keys:['雷诺'],contentZh:'NEW_CURRENT_STATE',sourceRefs:[ref]},
    {stateId:'old_memory',characterId:'kerrigan',otherCharacterId:'raynor',stateType:'historical_memory',knownFromRank:10,validThroughRank:30,keys:['雷诺'],contentZh:'HISTORICAL_RELATIONSHIP_MEMORY',sourceRefs:[ref]},
  ],profiles:[profile('kerrigan','early',20),profile('kerrigan','late',60,{memoryStateIds:['recovered'],branchChoices:{fixture_choice:'A'}}),
    profile('raynor','late',50,{completedEventIds:['meeting']})],
  coverageLedger:[{unitId:'fixture-unit',workId:'offline-fixture',sourceId:'offline-source',status:'reviewed',scopeLabel:'Synthetic contract only',totalUnits:6,reviewedUnits:6}],
  unknownCorpusField:{deep:['whole','original']}};
const snapshot=readCharacterKnowledgeCorpusV1(JSON.stringify(corpus));
assert.deepEqual(snapshot.corpus,corpus,'Full unknown corpus data retained');
const build=(characterId,eraId)=>{
  const compiled=compileCharacterKnowledgeBookV1(snapshot,{characterId,eraId});
  const card=readStandardCharacterCardV1({spec:'chara_card_v3',spec_version:'3.0',data:{name:characterId,
    description:compiled.profile.descriptionZh,personality:compiled.profile.personalityZh,scenario:compiled.profile.scenarioZh,
    first_mes:compiled.profile.firstMessageZh,mes_example:compiled.profile.examplesOriginal,creator_notes:'Not prompt content',
    system_prompt:'',post_history_instructions:'',alternate_greetings:[],group_only_greetings:[],tags:[],creator:'Offline verifier',character_version:'1.0.0',
    character_book:compiled.book,extensions:{projectD:{characterId,knowledgeScope:compiled.knowledgeScope}}}});
  return {compiled,card};
};
const late=build('kerrigan','late'),early=build('kerrigan','early');
const ask=(built,text)=>assembleStandardRoleplayPromptV1({snapshot:built.card,eraRank:built.compiled.profile.knowledgeRank,history:[{role:'user',content:text}]});
const selected=result=>result.worldInfo.selected.map(row=>row.id);
assert.deepEqual(selected(ask(late,'雷诺')),['meeting','new_current','old_memory'],
  'An expired current relationship must not erase the historical relationship memory');
assert.deepEqual(selected(ask(early,'童年')),[],'Erased/unavailable memory must not pass on era rank alone');
assert.deepEqual(selected(ask(late,'童年')),['childhood']);
assert.deepEqual(selected(ask(late,'动机')),[],'Other private motives stay out of a character prompt');
const beforeKorhal=ask(late,'克哈');assert.deepEqual(selected(beforeKorhal),[],'Same era does not imply a future task completed');
assert(beforeKorhal.worldInfo.omissions.some(row=>row.id==='korhal'&&row.reason==='disabled'));
assert.equal(late.card.card.data.character_book.entries.find(row=>row.id==='korhal').extensions.projectD.profileScopeReason,'event_not_known');
const manuallyEnabled=structuredClone(late.card.card);manuallyEnabled.data.character_book.entries.find(row=>row.id==='korhal').enabled=true;
assert(ask({...late,card:readStandardCharacterCardV1(manuallyEnabled)},'克哈').worldInfo.omissions.some(row=>row.id==='korhal'&&row.reason==='event_not_known'),
  'The runtime scope guard also rejects an unavailable event if an imported card manually enables it');
assert.deepEqual(selected(ask(early,'分支')),[]);assert.deepEqual(selected(ask(late,'分支')),['branch']);
assert(JSON.stringify(ask(late,'任务').messages).includes('MISSION_END_SENTINEL'),'Whole scene reaches actual prompt');
assert.equal(late.compiled.book.entries.find(row=>row.id==='mission').extensions.projectD.originalEvent.futureMetadata.tail,'preserved');
assert.deepEqual(selected(ask(late,'你的故事')),['story_overview.kerrigan'],'A broad story gets an authored overview, not every scene');
assert.deepEqual(selected(ask(late,'你好')),[],'Casual chat does not fetch a whole biography');
assert(!JSON.stringify(ask(build('raynor','late'),'初遇').messages).includes('我在合成地点遇到了雷诺'));
const indexed=structuredClone(corpus);indexed.sources[0].readStatus='indexed';
assert.throws(()=>readCharacterKnowledgeCorpusV1(indexed),{code:'CHARACTER_KNOWLEDGE_CORPUS_INVALID'});
const omniscient=structuredClone(corpus);omniscient.profiles[0].storyOverview.sourceEventIds=['private_motive'];
assert.throws(()=>readCharacterKnowledgeCorpusV1(omniscient),{code:'CHARACTER_KNOWLEDGE_CORPUS_INVALID'});
const future=structuredClone(corpus);future.profiles[1].storyOverview.sourceEventIds=['korhal'];
assert.throws(()=>readCharacterKnowledgeCorpusV1(future),{code:'CHARACTER_KNOWLEDGE_CORPUS_INVALID'});
const unused=structuredClone(corpus);unused.events.find(event=>event.eventId==='korhal').canonClass='unreleased_or_unused';
const unusedBook=compileCharacterKnowledgeBookV1(readCharacterKnowledgeCorpusV1(unused),{characterId:'kerrigan',eraId:'late'});
assert.equal(unusedBook.book.entries.find(entry=>entry.id==='korhal').enabled,false,'An official unused asset is not automatically released-story canon');
const sequenceCorpus=structuredClone(corpus);
sequenceCorpus.sceneSequences=[{sequenceId:'ordered_fixture',characterId:'kerrigan',titleZh:'Synthetic ordered recollection',
  roleMemoryZh:'SYNTHETIC_SEQUENCE_END',eventIds:['meeting','childhood'],keys:['合并回忆']}];
const sequenceSnapshot=readCharacterKnowledgeCorpusV1(sequenceCorpus);
const sequenceEarly=compileCharacterKnowledgeBookV1(sequenceSnapshot,{characterId:'kerrigan',eraId:'early'});
const sequenceLate=compileCharacterKnowledgeBookV1(sequenceSnapshot,{characterId:'kerrigan',eraId:'late'});
const earlyEntry=sequenceEarly.book.entries.find(entry=>entry.id==='ordered_fixture');
assert.equal(earlyEntry.enabled,false,'Combining scenes must not unlock an erased member memory');
assert.equal(characterKnowledgeScopeReasonV1(earlyEntry.extensions.projectD,{characterId:'kerrigan',eraRank:20,knowledgeScope:sequenceEarly.knowledgeScope}),
  'memory_unavailable','Runtime member gates remain effective even if the combined entry is manually enabled');
assert.equal(sequenceLate.book.entries.find(entry=>entry.id==='ordered_fixture').enabled,true);
const report={passed:true,harnessLoopUsed:true,syntheticOnly:true,realProviderCalls:0,wholeScenePreserved:true,
  sourceReadGate:true,eventAndMemoryGate:true,privateMotivesWithheld:true,currentAndHistoricalRelationships:true,
  branchGate:true,broadOverviewOnly:true,noRecursiveBiographyFlood:true,trainingTruth:false};
await mkdir('build/playtest-web/character-knowledge',{recursive:true});
await writeFile('build/playtest-web/character-knowledge/contract-report.public.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
