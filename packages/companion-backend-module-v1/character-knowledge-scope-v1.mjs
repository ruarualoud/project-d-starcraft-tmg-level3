const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const fail=field=>{throw Object.assign(new Error('STANDARD_CHARACTER_KNOWLEDGE_SCOPE_INVALID'),{code:'STANDARD_CHARACTER_KNOWLEDGE_SCOPE_INVALID',details:{field}});};
const stringList=(value,field)=>{if(!Array.isArray(value)||value.some(v=>typeof v!=='string'))fail(field);return value;};

// Project D extension policy, not a Character Card standard field. An event
// can remain a past memory while its relationship state has expired.
export function characterKnowledgeScopeReasonV1(scope={},context={}){
  if(scope.memberScopes!==undefined){
    if(!Array.isArray(scope.memberScopes)||scope.memberScopes.length>32||scope.memberScopes.some(member=>!object(member)||member.memberScopes!==undefined))fail('memberScopes');
    for(const member of scope.memberScopes){const reason=characterKnowledgeScopeReasonV1(member,context);if(reason)return reason;}
  }
  if(scope.memoryAvailability!==undefined){
    if(!['available','unavailable','conditional'].includes(scope.memoryAvailability))fail('memoryAvailability');
    if(scope.memoryAvailability==='unavailable')return 'memory_unavailable';
  }
  const eraRank=context.eraRank??Infinity;
  for(const key of ['knownFromRank','spoilerRank'])if(scope[key]!==undefined
    &&(!Number.isFinite(Number(scope[key]))||Number(scope[key])<0))fail(key);
  if(Number(scope.knownFromRank??0)>eraRank||Number(scope.spoilerRank??0)>eraRank)return 'era';
  if(scope.recordType==='relationship_state'&&scope.validThroughRank!==undefined){
    if(!Number.isFinite(Number(scope.validThroughRank))||Number(scope.validThroughRank)<0)fail('validThroughRank');
    if(eraRank>Number(scope.validThroughRank))return 'relationship_state_expired';
  }
  if(['narrator_only','other_private'].includes(scope.knowledgeMode))return 'not_character_knowledge';
  if(scope.characterId&&context.characterId&&scope.characterId!==context.characterId)return 'different_character';
  const state=context.knowledgeScope??{};
  if(!object(state))fail('knowledgeScope');
  const events=[...stringList(state.completedEventIds??[],'completedEventIds'),
    ...stringList(state.knowledgeAcquisitionEvents??[],'knowledgeAcquisitionEvents')];
  const memories=stringList(state.memoryStateIds??[],'memoryStateIds');
  for(const field of ['requiredEvents','forbiddenEvents','requiredMemoryStates','forbiddenMemoryStates'])
    if(scope[field]!==undefined)stringList(scope[field],field);
  if(scope.requiredEvents?.some(id=>!events.includes(id)))return 'event_not_known';
  if(scope.forbiddenEvents?.some(id=>events.includes(id)))return 'state_superseded';
  if(scope.requiredMemoryStates?.some(id=>!memories.includes(id)))return 'memory_unavailable';
  if(scope.forbiddenMemoryStates?.some(id=>memories.includes(id)))return 'memory_unavailable';
  if(scope.requiredBranches!==undefined){
    if(!object(scope.requiredBranches)||!Object.values(scope.requiredBranches).every(v=>typeof v==='string'))fail('requiredBranches');
    const choices=state.branchChoices??{};if(!object(choices))fail('branchChoices');
    if(Object.entries(scope.requiredBranches).some(([key,value])=>choices[key]!==value))return 'different_or_unknown_branch';
  }
  return null;
}
