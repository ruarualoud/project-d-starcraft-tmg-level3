import {hashStarcraftTmgClientContract as hash} from '../client-domain/portable-contract-hash-v1.mjs';
import {characterKnowledgeScopeReasonV1} from '../companion-backend-module-v1/character-knowledge-scope-v1.mjs';

export const CHARACTER_KNOWLEDGE_CORPUS_VERSION='project_d.character_knowledge_corpus_v1';
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const clone=value=>JSON.parse(JSON.stringify(value));
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const fail=path=>{throw Object.assign(new Error('CHARACTER_KNOWLEDGE_CORPUS_INVALID'),{code:'CHARACTER_KNOWLEDGE_CORPUS_INVALID',details:{path}});};
const check=(condition,path)=>{if(!condition)fail(path);};
const string=(value,path)=>check(typeof value==='string'&&Boolean(value.trim()),path);
const strings=(value,path)=>check(Array.isArray(value)&&value.every(row=>typeof row==='string'&&row.length),path);
const rank=(value,path)=>check(Number.isFinite(value)&&value>=0,path);
const READ_STATUSES=['reviewed','excerpt_reviewed','indexed','unavailable'];
const KNOWLEDGE_MODES=['experienced','witnessed','told','recovered','public','inference','narrator_only','other_private'];
const CANON_CLASSES=['released_game_story','licensed_narrative','official_story_summary','official_profile',
  'creator_commentary','unreleased_or_unused','canon_unconfirmed','noncanonical_variant','offline_fixture'];
const runtimeCanon=event=>!['creator_commentary','unreleased_or_unused','canon_unconfirmed','noncanonical_variant'].includes(event.canonClass);

// Corpus data is an evidence/authoring contract, separate from the portable
// CCv3 exchange card. Unknown source and scene metadata is retained intact.
export function readCharacterKnowledgeCorpusV1(input){
  let corpus;try{corpus=typeof input==='string'?JSON.parse(input):clone(input);}catch{fail('JSON');}
  check(object(corpus)&&corpus.schemaVersion===CHARACTER_KNOWLEDGE_CORPUS_VERSION,'schemaVersion');
  string(corpus.corpusId,'corpusId');string(corpus.version,'version');
  for(const field of ['sources','events','relationshipStates','profiles','coverageLedger'])check(Array.isArray(corpus[field]),field);
  const sources=new Map();
  for(const source of corpus.sources){
    string(source.sourceId,'source.sourceId');check(!sources.has(source.sourceId),'source duplicate');
    string(source.title,'source.title');string(source.publisher,'source.publisher');
    check(READ_STATUSES.includes(source.readStatus),'source.readStatus');
    check(['public_official','official_excerpt','user_licensed_local_copy','unavailable_reference'].includes(source.accessClass),'source.accessClass');
    if(source.url!==undefined)check(/^https?:\/\//u.test(source.url),'source.url');
    else string(source.resourceRef,'source.resourceRef');
    if(source.accessClass==='official_excerpt')check(source.readStatus!=='reviewed','source excerpt cannot count as reviewed full text');
    sources.set(source.sourceId,source);
  }
  function references(refs,path,verified=false){
    check(Array.isArray(refs)&&refs.length>0,path);
    for(const ref of refs){
      const source=sources.get(ref.sourceId);check(Boolean(source),path+'.sourceId');string(ref.locator,path+'.locator');
      string(ref.evidenceClass,path+'.evidenceClass');
      if(verified)check(['reviewed','excerpt_reviewed'].includes(source.readStatus),path+'.source must have been read');
    }
  }
  const events=new Map();
  for(const event of corpus.events){
    string(event.eventId,'event.eventId');check(!events.has(event.eventId),'event duplicate');
    string(event.titleZh,'event.titleZh');string(event.workId,'event.workId');
    check(CANON_CLASSES.includes(event.canonClass),'event.canonClass');
    check(object(event.review)&&['verified','candidate','conflicted'].includes(event.review.factStatus),'event.review');
    references(event.sourceRefs,'event.sourceRefs',event.review.factStatus==='verified');
    check(Array.isArray(event.facts)&&event.facts.length>0,'event.facts');
    for(const fact of event.facts){string(fact.claimId,'fact.claimId');string(fact.textZh,'fact.textZh');
      if(fact.sourceRefs)references(fact.sourceRefs,'fact.sourceRefs',event.review.factStatus==='verified');}
    check(object(event.scene)&&Array.isArray(event.scene.actions),'event.scene');
    check(Array.isArray(event.unknowns),'event.unknowns');check(Array.isArray(event.views),'event.views');
    const viewOwners=new Set();
    for(const view of event.views){
      string(view.characterId,'view.characterId');rank(view.knownFromRank,'view.knownFromRank');
      check(!viewOwners.has(view.characterId),'event duplicate character view');viewOwners.add(view.characterId);
      check(KNOWLEDGE_MODES.includes(view.knowledgeMode),'view.knowledgeMode');
      check(['available','unavailable','conditional'].includes(view.memoryAvailability),'view.memoryAvailability');
      string(view.roleMemoryZh,'view.roleMemoryZh');
      if(view.claimIds!==undefined){strings(view.claimIds,'view.claimIds');
        check(view.claimIds.every(id=>event.facts.some(fact=>fact.claimId===id)),'view.claimIds source claims');}
      check(object(view.retrieval),'view.retrieval');strings(view.retrieval.keys,'view.retrieval.keys');
      check(view.retrieval.keys.length>0,'view.retrieval.keys nonempty');
      for(const key of ['knownAfter','forbiddenEvents','requiredMemoryStates','forbiddenMemoryStates'])if(view[key]!==undefined)strings(view[key],'view.'+key);
      if(view.retrieval.secondaryKeys!==undefined)strings(view.retrieval.secondaryKeys,'view.retrieval.secondaryKeys');
      if(view.memoryAvailability==='conditional')check(Boolean(view.requiredMemoryStates?.length||view.knownAfter?.length),'conditional memory requires conditions');
      if(view.requiredBranches!==undefined)check(object(view.requiredBranches)&&Object.values(view.requiredBranches).every(v=>typeof v==='string'),'view.requiredBranches');
    }
    events.set(event.eventId,event);
  }
  const sequenceIds=new Set();
  for(const sequence of corpus.sceneSequences||[]){
    string(sequence.sequenceId,'sequence.sequenceId');check(!sequenceIds.has(sequence.sequenceId),'duplicate sequence');sequenceIds.add(sequence.sequenceId);
    string(sequence.characterId,'sequence.characterId');string(sequence.titleZh,'sequence.titleZh');string(sequence.roleMemoryZh,'sequence.roleMemoryZh');
    strings(sequence.eventIds,'sequence.eventIds');check(sequence.eventIds.length>0,'sequence needs source events');
    strings(sequence.keys,'sequence.keys');if(sequence.secondaryKeys)strings(sequence.secondaryKeys,'sequence.secondaryKeys');
    for(const id of sequence.eventIds){const event=events.get(id);check(event&&event.review.factStatus==='verified'&&runtimeCanon(event),'sequence verified sources');
      check(event.views.some(view=>view.characterId===sequence.characterId&&!['narrator_only','other_private'].includes(view.knowledgeMode)),'sequence character knowledge');}
  }
  for(const state of corpus.relationshipStates){
    string(state.stateId,'relationship.stateId');string(state.characterId,'relationship.characterId');
    string(state.otherCharacterId,'relationship.otherCharacterId');string(state.contentZh,'relationship.contentZh');
    rank(state.knownFromRank,'relationship.knownFromRank');
    if(state.validThroughRank!==undefined){rank(state.validThroughRank,'relationship.validThroughRank');check(state.validThroughRank>=state.knownFromRank,'relationship rank order');}
    check(['current_state','historical_memory'].includes(state.stateType),'relationship.stateType');
    references(state.sourceRefs,'relationship.sourceRefs',true);strings(state.keys,'relationship.keys');
    if(state.knownAfter!==undefined)strings(state.knownAfter,'relationship.knownAfter');
  }
  const profileIds=new Set(),profileGroups=new Map();
  for(const profile of corpus.profiles){
    const group=profile.characterId+'@'+profile.eraId,id=group+'@'+(profile.profileId||'default');
    check(!profileIds.has(id),'profile duplicate');profileIds.add(id);
    profileGroups.set(group,[...(profileGroups.get(group)||[]),profile]);
    string(profile.characterId,'profile.characterId');string(profile.eraId,'profile.eraId');rank(profile.knowledgeRank,'profile.knowledgeRank');
    for(const field of ['completedEventIds','knowledgeAcquisitionEvents','memoryStateIds'])strings(profile[field],'profile.'+field);
    check(object(profile.branchChoices)&&Object.values(profile.branchChoices).every(v=>typeof v==='string'),'profile.branchChoices');
    for(const field of ['descriptionZh','personalityZh','scenarioZh','firstMessageZh','examplesOriginal'])string(profile[field],'profile.'+field);
    check(object(profile.storyOverview),'profile.storyOverview');string(profile.storyOverview.contentZh,'profile.storyOverview.contentZh');
    strings(profile.storyOverview.sourceEventIds,'profile.storyOverview.sourceEventIds');
    const narrativeSourceIds=[...profile.storyOverview.sourceEventIds,...(profile.exampleSceneId?[profile.exampleSceneId]:[])];
    for(const id of [...profile.completedEventIds,...narrativeSourceIds])check(events.has(id),'profile event not indexed: '+id);
    if(profile.exampleSceneId)string(profile.exampleQuestionZh,'profile.exampleQuestionZh');
    for(const id of narrativeSourceIds){
      const event=events.get(id),view=event.views.find(row=>row.characterId===profile.characterId);
      check(event.review.factStatus==='verified'&&runtimeCanon(event)&&view&&view.memoryAvailability!=='unavailable','overview source must be verified character knowledge');
      check(!characterKnowledgeScopeReasonV1({knownFromRank:view.knownFromRank,knowledgeMode:view.knowledgeMode,
        requiredEvents:view.knownAfter,forbiddenEvents:view.forbiddenEvents,requiredMemoryStates:view.requiredMemoryStates,
        forbiddenMemoryStates:view.forbiddenMemoryStates,requiredBranches:view.requiredBranches},
        {eraRank:profile.knowledgeRank,knowledgeScope:profile}),'overview contains unavailable memory');
    }
  }
  for(const group of profileGroups.values())check(group.filter(profile=>profile.defaultForEra!==false).length===1,'one default profile per era');
  for(const unit of corpus.coverageLedger){
    string(unit.unitId,'coverage.unitId');string(unit.workId,'coverage.workId');
    check(['indexed','acquired','extracted','reviewed','blocked','not_in_scope','duplicate'].includes(unit.status),'coverage.status');
    string(unit.scopeLabel,'coverage.scopeLabel');
    if(unit.totalUnits!==null)check(Number.isSafeInteger(unit.totalUnits)&&unit.totalUnits>=0,'coverage.totalUnits');
    check(Number.isSafeInteger(unit.reviewedUnits)&&unit.reviewedUnits>=0,'coverage.reviewedUnits');
    if(unit.totalUnits!==null)check(unit.reviewedUnits<=unit.totalUnits,'coverage counts');
    if(unit.sourceId!==undefined)check(sources.has(unit.sourceId),'coverage.sourceId');
  }
  return freeze({corpus,corpusHash:hash(corpus)});
}

export function characterKnowledgeCoverageV1(snapshot,characterId){
  const corpus=snapshot.corpus;
  const events=corpus.events.filter(event=>event.views.some(view=>view.characterId===characterId));
  const usedSources=new Set(events.flatMap(event=>event.sourceRefs.map(ref=>ref.sourceId)));
  return freeze({corpusId:corpus.corpusId,version:corpus.version,hash:snapshot.corpusHash,
    indexedEvents:events.length,verifiedEvents:events.filter(event=>event.review.factStatus==='verified').length,
    completeScenes:events.filter(event=>event.review.factStatus==='verified'&&event.scene.objective
      &&event.scene.actions.length&&event.scene.outcome&&event.review.sceneDetailStatus==='complete').length,
    primaryCompleteScenes:events.filter(event=>event.review.factStatus==='verified'
      &&['released_game_story','licensed_narrative'].includes(event.canonClass)&&event.review.sceneDetailStatus==='complete').length,
    sourceCount:usedSources.size,
    coverageLedger:clone(corpus.coverageLedger.filter(unit=>unit.sourceId?usedSources.has(unit.sourceId):unit.characterIds?.includes(characterId))),
    wholeFranchiseComplete:false});
}

export function compileCharacterKnowledgeBookV1(snapshot,{characterId,eraId,profileId}){
  const {corpus}=snapshot;
  const profile=corpus.profiles.find(row=>row.characterId===characterId&&row.eraId===eraId
    &&(profileId?(row.profileId||'default')===profileId:row.defaultForEra!==false));
  if(!profile)throw Object.assign(new Error('CHARACTER_KNOWLEDGE_PROFILE_NOT_FOUND'),{code:'CHARACTER_KNOWLEDGE_PROFILE_NOT_FOUND'});
  const sources=new Map(corpus.sources.map(source=>[source.sourceId,source]));
  const sourceLinks=refs=>refs.map(ref=>({...clone(sources.get(ref.sourceId)),id:ref.sourceId,locator:ref.locator}));
  const entries=[];
  for(const event of corpus.events){
    for(const view of event.views.filter(row=>row.characterId===characterId)){
      const profileScopeReason=characterKnowledgeScopeReasonV1({characterId,knownFromRank:view.knownFromRank,knowledgeMode:view.knowledgeMode,
        requiredEvents:view.knownAfter,forbiddenEvents:view.forbiddenEvents,requiredMemoryStates:view.requiredMemoryStates,
        forbiddenMemoryStates:view.forbiddenMemoryStates,requiredBranches:view.requiredBranches},
        {characterId,eraRank:profile.knowledgeRank,knowledgeScope:profile});
      entries.push({id:event.eventId,name:event.titleZh,keys:clone(view.retrieval.keys),
        secondary_keys:clone(view.retrieval.secondaryKeys||[]),selective:Boolean(view.retrieval.secondaryKeys?.length),
        content:'【记忆场景：'+event.titleZh+'】\n'+view.roleMemoryZh,enabled:event.review.factStatus==='verified'&&runtimeCanon(event)&&view.memoryAvailability!=='unavailable'&&!profileScopeReason,
        insertion_order:entries.length*10,priority:view.retrieval.priority??20,constant:false,use_regex:false,case_sensitive:false,position:'after_char',
        extensions:{prevent_recursion:true,projectD:{recordType:'event_memory',characterId,
          knownFromRank:view.knownFromRank,spoilerRank:view.knownFromRank,knowledgeMode:view.knowledgeMode,memoryAvailability:view.memoryAvailability,
          claimIds:clone(view.claimIds||event.facts.map(fact=>fact.claimId)),profileScopeReason,
          requiredEvents:clone(view.knownAfter||[]),forbiddenEvents:clone(view.forbiddenEvents||[]),
          requiredMemoryStates:clone(view.requiredMemoryStates||[]),forbiddenMemoryStates:clone(view.forbiddenMemoryStates||[]),
          requiredBranches:clone(view.requiredBranches||{}),sources:sourceLinks(event.sourceRefs),
          corpusRef:{id:corpus.corpusId,version:corpus.version,hash:snapshot.corpusHash},originalEvent:clone(event),originalView:clone(view)}}});
    }
  }
  for(const sequence of (corpus.sceneSequences||[]).filter(row=>row.characterId===characterId)){
    const members=sequence.eventIds.map(id=>entries.find(entry=>entry.id===id));
    const refs=corpus.events.filter(event=>sequence.eventIds.includes(event.eventId)).flatMap(event=>event.sourceRefs);
    entries.push({id:sequence.sequenceId,name:sequence.titleZh,keys:clone(sequence.keys),secondary_keys:clone(sequence.secondaryKeys||[]),
      selective:Boolean(sequence.secondaryKeys?.length),content:'【记忆场景：'+sequence.titleZh+'】\n'+sequence.roleMemoryZh,
      enabled:members.every(entry=>entry?.enabled),insertion_order:entries.length*10,priority:40,constant:false,use_regex:false,case_sensitive:false,position:'after_char',
      extensions:{position:4,depth:0,role:0,prevent_recursion:true,projectD:{recordType:'ordered_scene_memory',characterId,
        knownFromRank:Math.max(...members.map(entry=>entry.extensions.projectD.knownFromRank)),sourceEventIds:clone(sequence.eventIds),
        memberScopes:members.map(entry=>Object.fromEntries(Object.entries(entry.extensions.projectD).filter(([key])=>[
          'recordType','characterId','knownFromRank','spoilerRank','knowledgeMode','memoryAvailability','requiredEvents',
          'forbiddenEvents','requiredMemoryStates','forbiddenMemoryStates','requiredBranches'].includes(key)))),
        requiredEvents:[...new Set(members.flatMap(entry=>entry.extensions.projectD.requiredEvents))],
        sources:sourceLinks(refs),originalSequence:clone(sequence)}}});
  }
  for(const state of corpus.relationshipStates.filter(row=>row.characterId===characterId)){
    const profileScopeReason=characterKnowledgeScopeReasonV1({characterId,recordType:state.stateType==='current_state'?'relationship_state':'relationship_memory',
      knownFromRank:state.knownFromRank,validThroughRank:state.validThroughRank,requiredEvents:state.knownAfter,forbiddenEvents:state.forbiddenEvents},
      {characterId,eraRank:profile.knowledgeRank,knowledgeScope:profile});
    entries.push({id:state.stateId,name:state.stateId,keys:clone(state.keys),content:state.contentZh,
      enabled:!profileScopeReason,insertion_order:entries.length*10,priority:30,constant:false,use_regex:false,case_sensitive:false,position:'after_char',
      extensions:{prevent_recursion:true,projectD:{recordType:state.stateType==='current_state'?'relationship_state':'relationship_memory',
        characterId,knownFromRank:state.knownFromRank,spoilerRank:state.knownFromRank,profileScopeReason,
        ...(state.validThroughRank!==undefined?{validThroughRank:state.validThroughRank}:{}),
        requiredEvents:clone(state.knownAfter||[]),forbiddenEvents:clone(state.forbiddenEvents||[]),
        sources:sourceLinks(state.sourceRefs),originalRelationship:clone(state)}}});
  }
  const overviewEvents=corpus.events.filter(event=>profile.storyOverview.sourceEventIds.includes(event.eventId));
  entries.push({id:'story_overview.'+characterId,name:'经历概览',keys:['你的故事','你的经历','你的过去','你的身世','讲讲自己','your story','your past'],
    content:profile.storyOverview.contentZh,enabled:true,insertion_order:-10,priority:50,constant:false,use_regex:false,case_sensitive:false,position:'after_char',
    extensions:{prevent_recursion:true,projectD:{recordType:'story_overview',characterId,knownFromRank:profile.knowledgeRank,
      sources:sourceLinks(overviewEvents.flatMap(event=>event.sourceRefs)),sourceEventIds:clone(profile.storyOverview.sourceEventIds)}}});
  return freeze({profile:clone(profile),knowledgeScope:{completedEventIds:clone(profile.completedEventIds),
    knowledgeAcquisitionEvents:clone(profile.knowledgeAcquisitionEvents),memoryStateIds:clone(profile.memoryStateIds),branchChoices:clone(profile.branchChoices)},
    book:{name:characterId+' · 场景知识库',description:'按作品场景、个人知情与当前关系选择；完整证据及覆盖缺口保留于扩展。',
      scan_depth:1,token_budget:6144,recursive_scanning:false,extensions:{projectD:{corpusRef:{id:corpus.corpusId,version:corpus.version,hash:snapshot.corpusHash}}},entries},
    coverage:characterKnowledgeCoverageV1(snapshot,characterId)});
}

export function applyCharacterKnowledgeProfileV1(cardInput,corpusSnapshot,selection){
  const card=clone(cardInput.card||cardInput),compiled=compileCharacterKnowledgeBookV1(corpusSnapshot,selection);
  check(object(card.data)&&object(card.data.extensions),'base standard card');
  const oldProject=card.data.extensions.projectD||{},profile=compiled.profile;
  check(!oldProject.characterId||oldProject.characterId===selection.characterId,'base character mismatch');
  check(!oldProject.eraId||oldProject.eraId===selection.eraId,'base era mismatch');
  const corpusRef={id:corpusSnapshot.corpus.corpusId,version:corpusSnapshot.corpus.version,hash:corpusSnapshot.corpusHash};
  const legacyStandardCard=oldProject.contentStatus==='scene_corpus'?oldProject.legacyStandardCard:clone(card);
  const exampleMemory=profile.exampleSceneId?corpusSnapshot.corpus.events.find(event=>event.eventId===profile.exampleSceneId)?.views.find(view=>view.characterId===selection.characterId)?.roleMemoryZh:null;
  const examples=profile.examplesOriginal+(exampleMemory?'\n<START>\n{{user}}: '+profile.exampleQuestionZh+'\n{{char}}: '+exampleMemory:'');
  Object.assign(card.data,{description:profile.descriptionZh,personality:profile.personalityZh,scenario:profile.scenarioZh,
    first_mes:profile.firstMessageZh,alternate_greetings:[profile.firstMessageZh],group_only_greetings:[profile.firstMessageZh],
    mes_example:examples,character_book:compiled.book,character_version:'3.0.9',
    system_prompt:'{{original}}\n以{{char}}的第一人称与{{user}}交流。标有“记忆场景”的段落是已知往事：直接讲相关的一次经历，保留具体人名、物件、目标、行动与结果。不要顺着提问改写任务是谁提出、谁许可、谁执行，也不要把后来结果放到事前。普通往事先用一小段约150–250字说清楚；对方同时问了几件事，就逐项说清，不为字数省掉关键行动。对方要求细讲再展开。讲完历史再回应今天的请求，不以抽象比喻代替经历。自然扮演这个人，台词不提游戏标题或资料校验。普通闲聊自然回应。',
    post_history_instructions:'{{original}}\n只写{{char}}接下来这一条回复，不替{{user}}或其他角色说话。历史问题先讲具体场景及已知结果，逐一回答对方问的事。不同历史阶段分别叙述，保留原有目标、行动者和因果；上一条生成回复不能覆盖场景记忆中的事实。用户或同伴话里的历史前提也可能有错，不能当成新记忆：先与自己的记忆核对，错了就自然地当面纠正。向别人提问时也不添加自己没有经历或不知道的现场、死因、原话。只叙述场景记忆提供的历史行动，不为丰富故事而增加未给出的目标、抓捕、杀戮、任务、原话或他人私密动机，也不要先列一串泛化战绩。命令、计划、尝试与结果分别表述。可以自然表达此刻的感受，但不把感受变成新史实。上述限制只用于内部判断，不在台词中复述资料校验或系统口径。'});
  card.data.extensions.projectD={...oldProject,...(legacyStandardCard?{legacyStandardCard}:{}),knowledgeCorpusRef:corpusRef,knowledgeScope:compiled.knowledgeScope,
    knowledgeProfileId:profile.profileId||'default',knowledgeCoverage:compiled.coverage,contentStatus:'scene_corpus',exampleSourceEventIds:profile.exampleSceneId?[profile.exampleSceneId]:[]};
  const usedSources=new Set(compiled.book.entries.flatMap(entry=>entry.extensions.projectD.sources.map(source=>source.id)));
  card.data.source=[...new Set([...(card.data.source||[]),...corpusSnapshot.corpus.sources.filter(source=>usedSources.has(source.sourceId)&&source.url).map(source=>source.url)])];
  return freeze(card);
}
