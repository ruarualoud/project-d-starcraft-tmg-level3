// Experimental memory uses the existing durable review store. A candidate can
// inform another exploration without being promoted to a rule or accepted Skill.
import {projectActiveSandboxAssetManifestV1} from './active-sandbox-evidence-v1.mjs';
const copy=structuredClone;
const need=(v,code)=>{if(!v)throw new Error(code);};
const schema='active_sandbox_frozen_experience_collection_v1';
const seats=['player1','player2'];

export async function freezeActiveSandboxExperiencesV1({store,sourceState,sourceRef,generationId}){
  need(sourceState?.schemaVersion==='starcraft_active_sandbox_v1'&&sourceState.status==='complete'
    &&sourceRef&&generationId,'COMPLETED_EXPERIENCE_SOURCE_REQUIRED');
  const bindings={};
  for(const seat of seats){
    const id=`${generationId}:experiences:${seat}`;
    const body={schemaVersion:schema,ownerSeat:seat,sourceRef,
      sourceReviewId:sourceState.reviewId,sourceRevision:sourceState.revision,
      source:copy(sourceState.source),parentAssets:projectActiveSandboxAssetManifestV1(sourceState.bundlesBySeat[seat]),
      entries:(sourceState.candidateMemories[seat]||[]).map((candidate,index)=>{
        need(candidate.status==='unvalidated_candidate'&&candidate.canAffectLiveStrategy===false
          &&candidate.canAffectRules===false,'EXPERIENCE_CANDIDATE_SCOPE_REQUIRED');
        return {memoryId:`${seat}-experience-${index+1}`,candidate:copy(candidate)};
      }),trainingTruth:false,automaticPromotion:false};
    const prior=await store.load(id);
    if(prior){const {reviewId,revision,updatedAt,...saved}=prior;
      need(JSON.stringify(saved)===JSON.stringify(body),'FROZEN_EXPERIENCE_CONFLICT');
    }else{
      const result=await store.commit(id,null,{...body,reviewId:id,revision:0,updatedAt:new Date().toISOString()});
      need(result.ok,result.reason);
    }
    bindings[seat]={collectionId:id,version:1,sourceReviewId:sourceState.reviewId,ownerSeat:seat};
  }
  return bindings;
}

async function collection(store,binding,seat){
  need(binding?.ownerSeat===seat&&binding.version===1,'EXPERIENCE_OWNER_MISMATCH');
  const saved=await store.load(binding.collectionId);
  need(saved?.schemaVersion===schema&&saved.ownerSeat===seat
    &&saved.sourceReviewId===binding.sourceReviewId,'EXPERIENCE_COLLECTION_MISSING_OR_MISMATCH');
  return saved;
}
export async function catalogueActiveSandboxExperiencesV1({store,binding,seat}){
  if(!binding)return [];
  const saved=await collection(store,binding,seat);
  return saved.entries.map(({memoryId,candidate:c})=>({memoryId,status:c.status,
    condition:c.condition,limitations:c.limitations,sourceReviewId:saved.sourceReviewId,
    authority:'historical_conditional_observation_and_unverified_interpretation',
    availableParts:['summary','evidence'],applicabilityToCurrentScene:'not_assessed'}));
}
function pickPath(value,path){
  need(typeof path==='string'&&path.startsWith('/'),'EXPERIENCE_EVIDENCE_PATH_REQUIRED');
  for(const raw of path.slice(1).split('/')){
    const key=raw.replace(/~1/g,'/').replace(/~0/g,'~');
    need(value!==null&&typeof value==='object'&&Object.hasOwn(value,key),'EXPERIENCE_EVIDENCE_PATH_NOT_FOUND');
    value=value[key];
  }
  return copy(value);
}
export async function readActiveSandboxExperienceV1({store,binding,seat,request}){
  need(request?.kind==='read_experience'&&typeof request.memoryId==='string'
    &&['summary','evidence'].includes(request.part||'summary')
    &&Object.keys(request).every(k=>['kind','memoryId','part','path'].includes(k)), 'EXPERIENCE_QUERY_INVALID');
  const saved=await collection(store,binding,seat),entry=saved.entries.find(e=>e.memoryId===request.memoryId);
  need(entry,'EXPERIENCE_NOT_IN_OWN_FROZEN_COLLECTION');
  const c=entry.candidate,evidence={observations:c.observationLedger,study:c.experiment||null,boundary:c.trialBoundary};
  const part=request.part||'summary';
  need(part==='evidence'||request.path===undefined,'EXPERIENCE_SUMMARY_HAS_NO_PATH');
  const nativeSummary={
    actions:(evidence.observations?.actions||[]).map((a,index)=>({seat:a.seat,action:copy(a.action),
      beforeRevision:a.beforeRevision,afterRevision:a.afterRevision,realizedStateChange:copy(a.realizedStateChange),
      evidencePath:`/observations/actions/${index}`})),
    measurements:(evidence.study?.measurements||[]).map((m,index)=>({timing:m.timing,query:copy(m.query),
      status:m.result?.receipt?.status??m.result?.status??'not_classified',reason:m.result?.receipt?.reason??null,
      evidencePath:`/study/measurements/${index}`})),
    coverage:copy(evidence.observations?.coverage),boundary:copy(evidence.boundary),
  };
  return {memoryId:entry.memoryId,part,authority:'historical_conditional_experience',ownerSeat:seat,
    source:{ref:saved.sourceRef,reviewId:saved.sourceReviewId,revision:saved.sourceRevision,prefix:copy(saved.source)},
    parentAssets:copy(saved.parentAssets),status:c.status,applicabilityToCurrentScene:'not_assessed',
    usableAsEstablishedFact:false,canAffectRules:false,canAffectLiveStrategy:false,trainingTruth:false,
    ...(part==='summary'?{interpretation:copy(c.interpretation),nativeObservationSummary:nativeSummary,
      evidenceRoots:Object.keys(evidence).map(key=>'/'+key)}:{path:request.path,evidence:pickPath(evidence,request.path)}),
  };
}
