import {normalizeProviderJsonDocumentV1} from '../secure-provider-runtime/provider-response-outcome-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
const need=(v,code)=>{if(!v)throw new Error(code);};
const copy=v=>structuredClone(v);
export function normalizeActiveSandboxReplyV1(output,{onRecovery}={}){
  need(output&&typeof output==='object'&&!Array.isArray(output),'SANDBOX_CHANNEL_OBJECT_REQUIRED');
  // Reuse the Provider parser on complete invalid-JSON responses. Only a fully
  // parsed document followed by redundant closing delimiters is admitted here;
  // never complete a truncated answer or alter model-owned text/scalars.
  const turn=output.providerTurn;
  if(Object.keys(output).length===1&&turn?.kind==='invalid_json'
    &&turn.issue==='response_json_invalid'&&typeof turn.content==='string'){
    const recovered=normalizeProviderJsonDocumentV1(turn.content);
    const prefix=recovered.text?.trimEnd();
    const suffix=typeof prefix==='string'&&turn.content.startsWith(prefix)?turn.content.slice(prefix.length):null;
    if(['single_unmatched_closing_delimiter_v1','redundant_trailing_container_closers_v2'].includes(recovered.kind)
      &&suffix&&/^[}\]\s]+$/.test(suffix)){
      output=JSON.parse(recovered.text);
      onRecovery?.({kind:recovered.kind,evidence:copy(recovered.evidence),
        originalProviderResultPreserved:true,newModelCalls:0});
    }
  }
  const keys=Object.keys(output);
  // Shared JSON-channel transport requests named channels at the document
  // root. The first sandbox fixture used a redundant `channels` wrapper;
  // retain its explicit legacy form without asking a model to reformat text.
  let reply;
  if(keys.length===1&&keys[0]==='sandbox')reply=output.sandbox;
  else if(keys.length===1&&keys[0]==='channels'&&output.channels
    &&Object.keys(output.channels).length===1)reply=output.channels.sandbox;
  // The observation's former responseFields listed the inner decision fields,
  // while the Provider contract showed an outer `decision` key. A saved bare
  // decision is unambiguous: wrap it, preserving every semantic value. Mixed
  // operations or non-empty unknown fields still fail rather than being dropped.
  if(reply&&typeof reply==='object'&&!Array.isArray(reply)
    &&typeof reply.choice==='string'&&typeof reply.purpose==='string'
    &&typeof reply.expectedConsequence==='string'
    &&Object.keys(reply).every(k=>['choice','parameters','purpose','expectedConsequence'].includes(k))) {
    reply={decision:reply};
  }
  // A design draft plus a read request is an ordered, non-mutating operation:
  // retain the proposal, read, then return to its author for explicit submission.
  // Never drop the query or silently treat the preliminary draft as approved.
  if(reply&&Object.keys(reply).length===2&&reply.hypothesis&&reply.query
    &&typeof reply.hypothesis==='object'&&typeof reply.query==='object'){
    reply={provisionalDesignQuery:{hypothesis:reply.hypothesis,query:reply.query}};
  }
  need(reply&&typeof reply==='object'&&!Array.isArray(reply)
    &&Object.keys(reply).length===1,'SANDBOX_ONE_SEMANTIC_OPERATION_REQUIRED');
  return reply;
}

// Single Host. Each public step advances exactly one saved model operation.
// It is safe to stop between steps. Ambiguous network outcomes never auto-retry.
export function createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat,onSavedReply}){
  async function write(record,change){
    const next={...record,...change,revision:record.revision+1,updatedAt:new Date().toISOString()};
    const result=await store.commit(record.reviewId,record.revision,next);need(result.ok,result.reason);return next;
  }
  async function create(id,body){
    const record={...body,reviewId:id,revision:0,updatedAt:new Date().toISOString()};
    const result=await store.commit(id,null,record);need(result.ok,result.reason);return record;
  }
  async function step(id){
    let cursor=await store.load(id+':driver');
    if(!cursor)cursor=await create(id+':driver',{schemaVersion:'active_sandbox_driver_v1',pending:null,completed:[]});
    let op;
    if(cursor.pending)op=await store.load(cursor.pending);
    else{
      const state=await sandbox.read(id);
      if(state.status==='complete')return {status:'complete',candidateMemories:state.candidateMemories};
      const observation=await sandbox.modelObservation(id);
      const key='sandbox-op:'+hash({id,turn:observation.turnId,role:observation.role,queries:observation.queryCount||0,
        ...(observation.rejectionCount?{rejections:observation.rejectionCount}:{})});
      op=await store.load(key);
      if(!op)op=await create(key,{schemaVersion:'active_sandbox_model_operation_v1',status:'prepared',
        observation,seat:observation.seat,role:observation.role,trialIndex:observation.trialIndex,trainingTruth:false});
      cursor=await write(cursor,{pending:key});
    }
    need(op,'SANDBOX_OPERATION_MISSING');
    if(op.status==='sending')throw new Error('SANDBOX_PROVIDER_OUTCOME_UNKNOWN_NO_AUTO_RETRY');
    if(op.status==='failed')throw new Error(op.failure||'SANDBOX_PROVIDER_FAILED');
    if(op.status==='prepared'){
      const session=await sessionForSeat(op.seat,op.trialIndex);
      const artifact=session.compile(op.observation);
      op=await write(op,{status:'sending',artifact,providerProfile:session.profile});
      let result;
      try{result=await session.send(artifact);}catch(error){
        await write(op,{status:'failed',failure:error.code||error.message,outcomeMayBeUnknown:true});throw error;
      }
      op=await write(op,{status:result?.ok?'replied':'failed',providerResult:copy(result),
        ...(!result?.ok?{failure:result?.reason||'SANDBOX_PROVIDER_FAILED'}:{})});
      need(result?.ok,op.failure);
      await onSavedReply?.(copy(op));
    }
    if(op.status==='replied'){
      let syntaxRecovery;
      const reply=normalizeActiveSandboxReplyV1(op.providerResult.output,{onRecovery:r=>{syntaxRecovery=r;}});
      if(syntaxRecovery&&!op.syntaxRecovery)op=await write(op,{syntaxRecovery});
      let consumed;
      if(reply.query?.kind==='read_trial_evidence'){
        const delivered=JSON.parse(op.observation.content[0].text).deliveredTrialEvidence||[];
        need(!delivered.some(r=>hash(r.request)===hash(reply.query)),'SANDBOX_REPEATED_DELIVERED_QUERY');
        consumed=await sandbox.readTrialEvidence(id,op.observation.turnId,reply.query);
      }else if(reply.provisionalDesignQuery){
        need(op.role==='design','SANDBOX_DRAFT_QUERY_ROLE_INVALID');
        const {hypothesis,query}=reply.provisionalDesignQuery;
        const payload=JSON.parse(op.observation.content[0].text);
        const delivered=query.kind==='read_experience'?payload.deliveredExperiences||[]:payload.deliveredFacts||[];
        need(!delivered.some(r=>hash(r.request)===hash(query)),'SANDBOX_REPEATED_DELIVERED_QUERY');
        await sandbox.saveDesignDraft(id,op.trialIndex,op.reviewId,hypothesis);
        const result=query.kind==='read_experience'
          ?await sandbox.readExperience(id,op.observation.turnId,query)
          :await sandbox.readFacts(id,op.observation.turnId,query);
        consumed={draftStatus:'provisional_not_committed',query:copy(query),result};
      }else if(reply.query?.kind==='read_experience'&&op.role!=='reflection'){
        const delivered=JSON.parse(op.observation.content[0].text).deliveredExperiences||[];
        need(!delivered.some(r=>hash(r.request)===hash(reply.query)),'SANDBOX_REPEATED_DELIVERED_QUERY');
        consumed=await sandbox.readExperience(id,op.observation.turnId,reply.query);
      }else if(op.role==='design'&&reply.query){
        const delivered=JSON.parse(op.observation.content[0].text).deliveredFacts||[];
        need(!delivered.some(r=>hash(r.request)===hash(reply.query)),'SANDBOX_REPEATED_DELIVERED_QUERY');
        consumed=await sandbox.readFacts(id,op.observation.turnId,reply.query);
      }else if(op.role==='design'){
        need(reply.hypothesis,'SANDBOX_HYPOTHESIS_REPLY_REQUIRED');
        consumed=await sandbox.propose(id,op.trialIndex,reply.hypothesis);
      }else if(op.role==='reflection'){
        need(reply.reflection,'SANDBOX_REFLECTION_REPLY_REQUIRED');
        const state=await sandbox.read(id);
        if(state.trialIndex>op.trialIndex){
          const seat=state.branches[op.trialIndex].learnerSeat;
          const candidate=state.candidateMemories[seat].at(-1);
          need(candidate&&['condition','lesson','limitations'].every(k=>candidate[k]===reply.reflection[k]),'SANDBOX_REFLECTION_CONFLICT');
          consumed={candidate,idempotentReplay:true};
        }else consumed=await sandbox.reflect(id,reply.reflection);
      }else if(reply.query){
        const state=await sandbox.read(id);
        // A second paid reply requesting an already-delivered query is no
        // progress. An unconsumed reply after a crash may reuse its exact read.
        const delivered=JSON.parse(op.observation.content[0].text).deliveredFacts||[];
        need(!delivered.some(r=>hash(r.request)===hash(reply.query)),'SANDBOX_REPEATED_DELIVERED_QUERY');
        consumed=await sandbox.readFacts(id,op.observation.turnId,reply.query);
      }else{
        need(reply.decision,'SANDBOX_DECISION_REPLY_REQUIRED');
        consumed=await sandbox.act(id,op.observation.turnId,reply.decision,{operationId:op.reviewId});
      }
      op=await write(op,{status:'consumed',consumed:copy(consumed)});
    }
    need(op.status==='consumed','SANDBOX_OPERATION_NOT_CONSUMED');
    cursor=await write(cursor,{pending:null,completed:[...cursor.completed,op.reviewId]});
    const state=await sandbox.read(id);
    return {status:state.status,role:op.role,seat:op.seat,trialIndex:op.trialIndex,
      operationId:op.reviewId,result:copy(op.consumed),completedModelOperations:cursor.completed.length};
  }
  return Object.freeze({step,read:async id=>store.load(id+':driver')});
}
