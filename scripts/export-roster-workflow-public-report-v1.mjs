// Read-only export of an accepted workflow or an explicitly requested stopped checkpoint.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { createRosterPublicReportSanitizerV1 } from './lib/roster-report-sanitization-v1.mjs';
import { rosterWorkflowAcceptanceMatchesDraftV1 } from '../packages/roster-planning-workspace/roster-workflow-acceptance-v1.mjs';

const W = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [baseArgument, runId, outputArgument, ...flags] = process.argv.slice(2);
const checkpoint = flags.length === 1 && flags[0] === '--checkpoint';
if (!baseArgument || !runId || !outputArgument || (flags.length && !checkpoint))
  throw new Error('Usage: node export-roster-workflow-public-report-v1.mjs BASE WORKFLOW OUTPUT [--checkpoint]');
const D=path.resolve(baseArgument);
if(!D.startsWith(W+path.sep))throw new Error('Source must be in this workspace');
const root = path.join(D, 'workspace/decision-workflows', runId);
const journey = path.join(D, 'workspace/decision-product-journeys', runId);
const out=path.resolve(outputArgument);
if(!out.startsWith(W+path.sep))throw new Error('Output must be in this workspace');
const json = p => fs.readFile(p, 'utf8').then(JSON.parse);
async function readOptional(file){
  try{return await fs.readFile(file);}catch(error){if(error.code!=='ENOENT')throw error;return null;}
}
const parseLines = bytes => (bytes?.toString('utf8')??'').split('\n').filter(line=>line.trim()).map(JSON.parse);
const workflowFile=path.join(root,'workflow.json'),traceFile=path.join(journey,'trace.jsonl');
const acceptanceFile=path.join(journey,'acceptance.json'),journeyFile=path.join(journey,'journey.json');
const providerFile=path.join(root,'provider-dispatches.jsonl');
const [sourceWorkflowBytes,sourceTraceBytes,acceptanceBytes,journeyBytes,providerBytes]=await Promise.all([
  fs.readFile(workflowFile),fs.readFile(traceFile),readOptional(acceptanceFile),
  checkpoint?fs.readFile(journeyFile):null,readOptional(providerFile)]);
const w=JSON.parse(sourceWorkflowBytes),acceptance=acceptanceBytes?JSON.parse(acceptanceBytes):null;
const stoppedJourney=journeyBytes?JSON.parse(journeyBytes):null;
if (w.work.some(x => x.status === 'running' || x.operationState?.pending)) throw new Error('Run has in-flight work');
if(checkpoint){
  if(acceptance||w.acceptanceGranted||stoppedJourney.workflowId!==runId||stoppedJourney.status!=='paused'
    ||stoppedJourney.progress?.draftRevision!==w.draftRevision)
    throw new Error('Checkpoint export requires an unaccepted paused journey at the stored draft');
}else if(!acceptance||acceptance.workflowId!==runId||acceptance.draftRef!==w.draftRef||acceptance.draftRevision!==w.draftRevision){
  throw new Error('Formal report requires acceptance of this exact draft');
}
const trace=parseLines(sourceTraceBytes);
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
if (!checkpoint && !rosterWorkflowAcceptanceMatchesDraftV1(acceptance, w, await reportArtifact(w.draftRef), { workflowId:runId }))
  throw new Error('Formal report requires acceptance of this exact workflow scope');
const {scrub,redact,stats:reportSanitizationStats}=createRosterPublicReportSanitizerV1();
const packSanitized = value => {
  const raw=JSON.stringify(value);
  const gz=gzipSync(raw,{level:6});
  if(gunzipSync(gz).toString()!==raw)throw new Error('Export roundtrip mismatch');
  return {data:gz.toString('base64'),sha256:hash(raw),bytes:Buffer.byteLength(raw)};
};
const pack = value => packSanitized(scrub(value));
const calls = new Map();
function findCalls(x,workId){
  if(!x||typeof x!=='object')return;
  if(x.requestRef&&x.replyRef&&x.receipt){
    const key=x.requestRef+':'+x.replyRef;
    if(!calls.has(key))calls.set(key,{...x,workId});
  }
  if(Array.isArray(x))for(const v of x)findCalls(v,workId);
  else for(const [k,v]of Object.entries(x))if(k!=='inputs'&&k!=='receipt'&&k!=='bindings')findCalls(v,workId);
}
for(const work of w.work)findCalls(work,work.id);
const byContext=new Map();
for(const c of calls.values()){
  const key=c.receipt.contextHash;
  if(!byContext.has(key))byContext.set(key,[]);
  byContext.get(key).push(c);
}
const records=[], requestsByContext=new Map(), replies=[];
const dispatchOwners=new Map(), completedByReceipt=new Map(), providerContexts=new Set();
for(const event of trace){
  if(event.kind==='request'){
    const row={index:records.length+1,event,replyEvent:null,reply:null,dispatchEvents:[],replyLineage:null};
    records.push(row);
    if(!requestsByContext.has(event.contextHash))requestsByContext.set(event.contextHash,[]);
    requestsByContext.get(event.contextHash).push(row);
  }else if(event.kind==='reply')replies.push({event,lastRequestIndex:records.length});
  if(event.kind!=='provider_event')continue;
  const value=event.value,wire=value?.dispatch;
  if(wire?.contextHash){
    providerContexts.add(wire.contextHash);
    if(wire.requestId&&!dispatchOwners.has(wire.requestId)&&['reserved','sending','sent'].includes(wire.status)){
      const owner=requestsByContext.get(wire.contextHash)?.at(-1);
      if(owner)dispatchOwners.set(wire.requestId,owner);
    }
    const owner=dispatchOwners.get(wire.requestId);
    if(owner?.event.contextHash===wire.contextHash)owner.dispatchEvents.push({at:event.at,...wire});
  }
  if(value?.type==='round_completed'&&value.receiptHash&&value.dispatchRequestId){
    const previous=completedByReceipt.get(value.receiptHash)??[];
    previous.push({requestId:value.dispatchRequestId,contextHash:value.sanitizedOutputRecord?.contextHash??null});
    completedByReceipt.set(value.receiptHash,previous);
  }
}
const orphanReplies=[];
for(const {event,lastRequestIndex} of replies){
  const eligible=(requestsByContext.get(event.contextHash)??[]).filter(row=>row.index<=lastRequestIndex);
  if(eligible.length===1&&!eligible[0].replyEvent){
    eligible[0].replyEvent=event;eligible[0].replyLineage='unique_context';
    continue;
  }
  const reply=await json(path.join(journey,event.traceId+'.json')),receipt=reply.receipt;
  const completed=(completedByReceipt.get(receipt?.receiptHash)??[])
    .filter(item=>item.contextHash===event.contextHash);
  const physicalIds=[...new Set(completed.map(item=>item.requestId))];
  const row=physicalIds.length===1?dispatchOwners.get(physicalIds[0]):null;
  if(receipt?.contextHash===event.contextHash&&eligible.includes(row)&&!row.replyEvent){
    row.replyEvent=event;row.reply=reply;
    row.replyLineage='provider_dispatch_receipt';row.replyDispatchId=physicalIds[0];
  }else orphanReplies.push({event,reply,reason:'no_unique_original_dispatch'});
}
for(const e of parseLines(providerBytes))if(e.dispatch?.contextHash)providerContexts.add(e.dispatch.contextHash);
for(const work of w.work)if(work.failure?.providerDispatch?.contextHash)providerContexts.add(work.failure.providerDispatch.contextHash);

async function preparedRequestEvidence({workId,request}){
  const contextHash=request.contextHash;
  if(!checkpoint||!workId||requestsByContext.get(contextHash)?.length!==1||providerContexts.has(contextHash))return null;
  const events=workEvents.get(workId)??[];
  const resume=events.findLast(e=>e.type==='prepared_read_request_resumed'&&e.contextHash===contextHash
    &&e.reason==='durable_pre_provider_phase'&&e.providerReplayed===false);
  if(!resume||!(/^[a-f0-9]{64}$/u).test(resume.requestRef))return null;
  const pause=events.findLast(e=>e.type==='work_paused_before_external_dispatch'&&e.sequence<resume.sequence
    &&e.providerDispatched===false&&e.detail?.providerEntered===false&&e.detail.contextHash===contextHash);
  if(!pause)return null;
  const saved=await readOptional(path.join(root,'artifacts',resume.requestRef+'.json'));
  if(!saved||!isDeepStrictEqual(JSON.parse(saved),request))return null;
  return {requestRef:resume.requestRef,pauseSequence:pause.sequence,recoverySequence:resume.sequence};
}
const workEvents=new Map();
for(const e of w.events){const id=e.workId??e.consumer;if(id){if(!workEvents.has(id))workEvents.set(id,[]);workEvents.get(id).push(e);}}
const draftEvents=w.events.filter(e=>e.type==='draft_committed');
const drafts=[];
for(const e of draftEvents){const value=await json(path.join(root,'artifacts',e.draftRef+'.json'));drafts.push({...e,value});}
const roleNames={roster_workflow_strategy_decision:'战略／军表与 Plan',roster_workflow_experiment_planner:'实验设计／工具输入修复',roster_workflow_local_teach:'局部 Teach',roster_workflow_fact_summary:'事实汇总',roster_workflow_final_review:'来源／覆盖审核'};
const roleStats={}, revisionStats={}, errors={}, payloads=[];
const usage={inputUnits:0,outputUnits:0,totalUnits:0,inputCacheHitUnits:0,inputCacheMissUnits:0};
const seenReceipts=new Set();
let latencyMs=0, recovered=0, exact=0, rawBytes=0;
function countUsage(reply){
  if(!reply?.receipt)return;
  const receipt=reply.receipt,key=receipt.receiptHash??hash(JSON.stringify(reply));
  if(seenReceipts.has(key))return;
  seenReceipts.add(key);
  for(const name of Object.keys(usage))usage[name]+=Number(receipt.usage?.[name]??0);
  latencyMs+=Number(receipt.latencyMs??0);
}
for(const item of orphanReplies)countUsage(item.reply);
function collectErrors(x,result=[]){
  if(!x||typeof x!=='object')return result;
  if(Array.isArray(x)){for(const a of x)collectErrors(a,result);return result;}
  if(x.code&&typeof x.code==='string')result.push(x.code);
  for(const [k,v]of Object.entries(x))if(k==='errors'||k==='issues'||k==='correction'||k==='failure')collectErrors(v,result);
  return result;
}
for(const row of records){
  const req=await json(path.join(journey,row.event.traceId+'.json'));
  const request=req.request??req;
  const nodes=request.promptNodes??[];
  const assignment=nodes.find(x=>x.kind==='workflow_role_assignment')??{};
  const candidates=byContext.get(row.event.contextHash)??[];
  let reply=row.reply??(row.replyEvent?await json(path.join(journey,row.replyEvent.traceId+'.json')):null);
  const matchingCalls=reply?candidates.filter(x=>reply.receipt?.receiptHash
    ?x.receipt.receiptHash===reply.receipt.receiptHash
    :reply.receipt?.outputHash&&x.receipt.outputHash===reply.receipt.outputHash):[];
  let call=matchingCalls.length===1?matchingCalls[0]:null;
  let replyOrigin=reply?'journey_trace':'missing';
  if(!reply&&candidates.length===1&&requestsByContext.get(row.event.contextHash).length===1){
    call=candidates[0];reply=await json(path.join(root,'artifacts',call.replyRef+'.json'));replyOrigin='workflow_artifact';recovered++;
  }
  const workId=assignment.workId??call?.workId??null;
  const prepared=reply||request.contextHash!==row.event.contextHash?null:await preparedRequestEvidence({workId,request});
  if(prepared)replyOrigin='prepared_not_sent';
  const output=reply?.output??null;
  const correctionNodes=nodes.filter(x=>x.kind==='local_contract_feedback'||Array.isArray(x.errors)&&x.errors.length>0||/correction|repair_feedback|feedback_repair/.test(x.kind??''));
  const corrections=correctionNodes.flatMap(x=>collectErrors(x));
  const stage=w.work.find(x=>x.id===workId)?.draftRevision;
  const matchingDraft=[...draftEvents].reverse().find(e=>e.scope?.army===assignment.scope?.army&&e.scope?.plan===assignment.scope?.plan);
  const revision=matchingDraft?.revision??assignment.draftRevision??stage??null;
  const receipt=reply?.receipt;
  countUsage(reply);
  const action=output?.action??output?.kind??(prepared?'已准备，尚未发送':'暂无可配对回复');
  const summary=output?.publicReason??output?.reason??output?.summary??output?.value?.publicReason??'';
  const stat=roleStats[row.event.role]??={label:roleNames[row.event.role]??row.event.role,requests:0,replies:0,corrections:0,units:0};
  stat.requests++;if(reply)stat.replies++;if(correctionNodes.length)stat.corrections++;stat.units+=receipt?.usage?.totalUnits??0;
  const rev=revisionStats[String(revision)]??={requests:0,corrections:0};rev.requests++;if(correctionNodes.length)rev.corrections++;
  for(const code of corrections)errors[code]=(errors[code]??0)+1;
  const chain=records.filter(x=>x.meta?.workId===workId);
  const meta={n:row.index,stepId:`request:${row.event.traceId}`,at:row.event.at,replyAt:row.replyEvent?.at??null,role:row.event.role,roleLabel:roleNames[row.event.role]??row.event.role,workId,revision,action,summary:typeof summary==='string'?summary:JSON.stringify(summary),correction:correctionNodes.length>0,errorCodes:[...new Set(corrections)],requestTraceId:row.event.traceId,replyTraceId:row.replyEvent?.traceId??null,requestRef:call?.requestRef??prepared?.requestRef??null,replyRef:call?.replyRef??null,contextHash:row.event.contextHash,replyOrigin,replyLineage:row.replyLineage,replyDispatchId:row.replyDispatchId??null,preDispatchEvidence:prepared,exactPrompt:req.isExactPromptContent===true,inputCharacters:row.event.inputCharacters,latencyMs:receipt?.latencyMs??null,usage:receipt?.usage??null,model:receipt?.modelVersion??null,previousSameWork:chain.at(-1)?.index??null,nodeKinds:nodes.map(x=>x.kind)};
  row.meta=meta;
  if(meta.previousSameWork)records[meta.previousSameWork-1].meta.nextSameWork=row.index;
  if(meta.exactPrompt)exact++;
  const detail={meta,providerInstructions:req.providerInstructions??null,encodedProviderInput:req.encodedProviderInput??null,request,reply,correctionNodes,providerDispatch:row.dispatchEvents,workflowEvents:workEvents.get(workId)??[]};
  const packed=pack(detail);rawBytes+=packed.bytes;payloads.push(packed);
  if(row.index%100===0)console.log(JSON.stringify({exported:row.index,total:records.length}));
}
const coveredContext=new Set(records.map(x=>x.event.contextHash));
const untracedCalls=[];
for(const call of calls.values())if(!coveredContext.has(call.receipt.contextHash)){
  untracedCalls.push({...call,request:await json(path.join(root,'artifacts',call.requestRef+'.json')),reply:await json(path.join(root,'artifacts',call.replyRef+'.json'))});
}
const failureEvents=w.events.filter(x=>x.type==='work_failed');
const controlEvents=w.events.filter(x=>!['evidence_read','dispatch','result_saved','evidence_published','work_enqueued','continued','receipt_view_resolved'].includes(x.type));
const audit={schema:'roster_production_public_report_v1',formalPlanAccepted:!checkpoint,acceptedAt:acceptance?.sessionReceipt.acceptedAt??null,strategyImprovementProven:acceptance?.sessionReceipt.strategyImprovementProven??false,sourceReadOnly:true,providerCallsDuringExport:0,nativeCallsDuringExport:0,generatedAt:new Date().toISOString(),runId,scope:checkpoint?'Only this paused workflow, from creation through the saved checkpoint.':'Only this accepted workflow, from creation through current stored event.',paused:checkpoint,acceptanceGranted:w.acceptanceGranted,draftRevision:w.draftRevision,firstAt:records[0]?.event.at??trace[0]?.at??null,lastAt:records.at(-1)?.event.at??trace.at(-1)?.at??null,requestTraceCount:records.length,replyTraceCount:trace.filter(x=>x.kind==='reply').length,recoveredWorkflowReplies:recovered,unpairedRequestCount:records.filter(x=>x.meta.replyOrigin==='missing').length,preparedUnsentCount:records.filter(x=>x.meta.replyOrigin==='prepared_not_sent').length,orphanReplies:orphanReplies.length,physicalDispatchReplyCount:records.filter(x=>x.replyLineage==='provider_dispatch_receipt').length,untracedCalls:untracedCalls.length,exactPromptCount:exact,workflowCallPairs:calls.size,uniqueReceiptCount:seenReceipts.size,usage,latencyMs,roleStats,revisionStats,errorCodes:errors,failureEventCount:failureEvents.length,workflowEventCount:w.events.length,rawPayloadBytes:rawBytes,sourceWorkflowSha256:hash(sourceWorkflowBytes),sourceTraceSha256:hash(sourceTraceBytes),missingReplies:records.filter(x=>x.meta.replyOrigin==='missing').map(x=>x.meta),artifactNotes:['Request trace counts are not automatically paid HTTP counts.','Usage totals deduplicate receipts; unknown or missing costs remain unknown.','Prompt content is exact when marked, before public redaction; encoded JSON is scrubbed independently. The authenticated HTTP envelope is excluded.','Public reasons are model outputs, not verified facts or private chain of thought.','Work events are grouped by workId, not assumed to correspond one-to-one to each call.','Diagram folds repeated stages; call ledger does not omit them.']};
const artifact = ref => json(path.join(root, 'artifacts', ref + '.json'));
const evidenceById = Map.groupBy(w.evidence ?? [], entry => entry.id);
const readsByEvidence = Map.groupBy(w.events.filter(event => event.type === 'evidence_read'), event => event.evidenceId);
const toolResults = [];
const toolPayloads = [];
for (const work of w.work.filter(entry => entry.role === 'roster_workflow_tool')) {
  const number = toolResults.length + 1;
  const events = workEvents.get(work.id) ?? [];
  const request = work.inputs?.request?.value ?? work.inputs;
  const result = work.resultRef ? await artifact(work.resultRef) : null;
  const dispatch = events.findLast(event => event.type === 'dispatch' && event.dispatchKey === work.dispatchKey);
  const saved = events.findLast(event => event.type === 'result_saved' && event.resultRef === work.resultRef
    && event.dispatchKey === dispatch?.dispatchKey && event.sequence > dispatch?.sequence);
  const sourceId = 'tool:' + work.id;
  const viewId = 'tool-view:' + work.id;
  const sources = evidenceById.get(sourceId) ?? [];
  let registeredEvidence = null;
  if (saved && sources.length === 1 && sources[0].kind === 'tool_receipt'
    && /^[0-9a-f]{64}$/u.test(sources[0].artifactRef) && isDeepStrictEqual(sources[0].bindings, work.bindings)) {
    const nativeBytes = await fs.readFile(path.join(root, 'artifacts', sources[0].artifactRef + '.json')).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (nativeBytes && hash(nativeBytes) === sources[0].artifactRef) {
      const native = JSON.parse(nativeBytes);
      if (result?.kind === 'tool_receipt' && native.operation === request?.operation
        && native.experimentOrigin?.sourceWorkId === work.id && Object.hasOwn(native, 'receipt')
        && isDeepStrictEqual(native, result.value)) {
        const views = evidenceById.get(viewId) ?? [];
        const view = views.length === 1 && views[0].kind === 'tool_receipt'
          && isDeepStrictEqual(views[0].bindings, sources[0].bindings) ? views[0] : null;
        registeredEvidence = { id: sourceId, artifactRef: sources[0].artifactRef, viewId: view?.id ?? null,
          viewRef: view?.artifactRef ?? null };
      }
    }
  }
  const reads = registeredEvidence ? [registeredEvidence.id, registeredEvidence.viewId].filter(Boolean)
    .flatMap(id => readsByEvidence.get(id) ?? []).sort((left, right) => left.sequence - right.sequence) : [];
  const revision = dispatch ? draftEvents.findLast(event => event.sequence < dispatch.sequence)?.revision ?? null : null;
  const index = {number, workId: work.id, operation: request?.operation ?? null, status: work.status,
    resultStatus: result?.value?.status ?? null, revisionAtDispatch: revision, dispatchSequence: dispatch?.sequence ?? null,
    savedSequence: saved?.sequence ?? null, resultRef: work.resultRef ?? null, registeredEvidence,
    readEventCount: reads.length, failureCode: work.failure?.code ?? null };
  toolResults.push({...index,request,failure:work.failure??null});
  toolPayloads.push(pack({...index, request, result, reads, events, failure:work.failure??null,
    failureHistory:work.failureHistory??[], experimentOwnerId:work.experimentOwnerId??null}));
}
const planSections=['scoreRoute','lossResourceBudget','componentPurposes','deploymentConcept','opponentHypotheses',
  'counterResponses','invalidationTriggers','comparisons','toolReceiptReferences','budgetAcceptance','publicSummaryText'];
const tracesByPair = new Map(records.filter(row => row.meta.requestRef && row.meta.replyRef)
  .map(row => [`${row.meta.requestRef}:${row.meta.replyRef}`, row.meta]));
const callsByReply = Map.groupBy(calls.values(), call => call.replyRef);
const toolByWorkId = new Map(toolResults.map(entry => [entry.workId, entry]));
const citedToolEvidence = new Map();

async function linkCitedTool(ref) {
  if (typeof ref?.id !== 'string' || !ref.id.startsWith('tool-view:') || !/^[0-9a-f]{64}$/u.test(ref.artifactRef)) return null;
  const views = (evidenceById.get(ref.id) ?? []).filter(entry => entry.artifactRef === ref.artifactRef);
  if (views.length !== 1 || views[0].kind !== 'tool_receipt') return null;
  const toolWorkId = ref.id.slice('tool-view:'.length);
  const work = toolByWorkId.get(toolWorkId);
  if (!work?.resultRef) return null;
  const matching = evidenceById.get('tool:' + toolWorkId) ?? [];
  if (matching.length !== 1 || matching[0].kind !== 'tool_receipt'
    || !/^[0-9a-f]{64}$/u.test(matching[0].artifactRef)
    || !isDeepStrictEqual(matching[0].bindings, views[0].bindings)) return null;
  const originalRef = matching[0].artifactRef;
  const [view, original] = await Promise.all([artifact(ref.artifactRef), artifact(originalRef)]).catch(error => {
    if (error.code === 'ENOENT') return [null, null];
    throw error;
  });
  if (!view || !original) return null;
  if (view.schema !== 'roster_workflow_receipt_view_v1' || view.evidenceId !== matching[0].id
    || view.operation !== original.operation || view.operation !== work.request?.operation
    || !Object.hasOwn(original, 'receipt')) return null;
  const link = { viewRef: ref.artifactRef, nativeRef: originalRef, toolWorkId, operation: view.operation };
  citedToolEvidence.set(link.viewRef, { ...link, view, original });
  return link;
}

async function reportArtifact(ref) {
  if (!/^[0-9a-f]{64}$/u.test(ref ?? '')) return null;
  const bytes = await readOptional(path.join(root, 'artifacts', ref + '.json'));
  return bytes && hash(bytes) === ref ? JSON.parse(bytes) : null;
}

async function readFinalStrategyRole(workId, resultRef) {
  const work = w.work.find(entry => entry.id === workId && entry.resultRef === resultRef);
  if (work?.status !== 'evidence_ready' || !resultRef) return null;
  const result = await reportArtifact(resultRef);
  if (result?.kind !== 'proposal' || typeof result.value?.originalReplyRef !== 'string') return null;
  const events = workEvents.get(workId) ?? [];
  const saved = events.findLast(event => event.type === 'result_saved'
    && event.resultRef === resultRef && event.providerReplyRef === result.value?.originalReplyRef);
  if (!saved) return null;
  const dispatch = events.findLast(event => event.type === 'dispatch' && event.dispatchKey === saved.dispatchKey
    && event.sequence < saved.sequence);
  const matchingCalls = (callsByReply.get(saved.providerReplyRef) ?? []).filter(call => call.workId === workId);
  const call = matchingCalls.length === 1 ? matchingCalls[0] : null;
  const prompt = call ? tracesByPair.get(call.requestRef + ':' + call.replyRef) : null;
  return { workId, resultRef, savedSequence:saved.sequence, requestNumber:prompt?.n ?? null,
    requestRef:prompt ? call.requestRef : null, dispatchSequence:dispatch?.sequence ?? null, value:result.value };
}

async function linkFinalStrategy(receipt) {
  if (!receipt) return null;
  const owner = w.work.find(entry => entry.id === receipt.strategyOwnerWorkId);
  const outcomeEvent = (workEvents.get(receipt.strategyOwnerWorkId) ?? []).findLast(event => event.type === 'draft_outcome'
    && event.receiptRef === receipt.strategyOutcomeRef);
  const [outcome, author, review] = await Promise.all([
    reportArtifact(receipt.strategyOutcomeRef),
    readFinalStrategyRole(receipt.strategyOwnerWorkId, owner?.resultRef),
    readFinalStrategyRole(receipt.comparisonReviewWorkId, receipt.comparisonReviewResultRef),
  ]);
  const completeDecision = outcomeEvent && author && outcome?.decision && outcomeEvent.sequence > author.savedSequence
    && author.value.decisions?.some(decision => isDeepStrictEqual(decision, outcome.decision));
  const decision = completeDecision ? outcome.decision : null;
  const evidenceId = 'role:' + receipt.strategyOwnerWorkId;
  const registered = evidenceById.get(evidenceId) ?? [];
  let reviewedAuthorReadSequence = null;
  if (author && review?.requestRef && review.dispatchSequence && registered.length === 1 && registered[0].kind === 'proposal') {
    const [evidence, request] = await Promise.all([
      reportArtifact(registered[0].artifactRef), reportArtifact(review.requestRef),
    ]);
    const assignment = request?.promptNodes?.find(node => node.kind === 'workflow_role_assignment' && node.workId === review.workId);
    const input = Object.values(assignment?.inputs ?? {}).find(entry => entry.source === 'evidence' && entry.status === 'read'
      && entry.evidenceId === evidenceId && entry.pointer === '' && isDeepStrictEqual(entry.value, evidence));
    if (input && isDeepStrictEqual(evidence, author.value)) {
      reviewedAuthorReadSequence = (readsByEvidence.get(evidenceId) ?? []).findLast(event => event.consumer === review.workId
        && event.pointer === '' && event.artifactRef === registered[0].artifactRef
        && event.sequence > author.savedSequence && event.sequence < review.dispatchSequence)?.sequence ?? null;
    }
  }
  const sources = [];
  for (const ref of decision?.evidenceRefs ?? []) {
    const entries = (evidenceById.get(ref.id) ?? []).filter(entry => entry.artifactRef === ref.artifactRef);
    if (entries.length !== 1 || !await reportArtifact(ref.artifactRef)) continue;
    const citedTool = await linkCitedTool(ref);
    const work = ref.id.startsWith('tool:') ? toolByWorkId.get(ref.id.slice('tool:'.length)) : null;
    const toolNumber = work?.registeredEvidence?.artifactRef === ref.artifactRef ? work.number : null;
    sources.push({ id:ref.id, title:entries[0].title, artifactRef:ref.artifactRef, toolNumber, toolViewRef:citedTool?.viewRef ?? null });
  }
  return {
    resolutionKind:receipt.comparisonResolutionKind, strategyImprovementProven:receipt.strategyImprovementProven,
    outcomeRef:receipt.strategyOutcomeRef, outcomeSequence:decision ? outcomeEvent.sequence : null,
    draftUnchanged:decision ? outcome.draftUnchanged : null, disposition:decision?.disposition ?? null,
    publicReason:decision?.publicReason ?? null, alternatives:decision?.alternatives ?? [],
    optionalQuestions:(decision?.optionalData ?? []).map(({question, publicReason}) => ({question, publicReason})),
    evidenceReferences:sources, unresolvedCitationCount:(decision?.evidenceRefs?.length ?? 0) - sources.length,
    author:author ? { workId:author.workId, resultRef:author.resultRef, savedSequence:author.savedSequence, requestNumber:author.requestNumber } : null,
    review:review ? { workId:review.workId, resultRef:review.resultRef, savedSequence:review.savedSequence,
      requestNumber:review.requestNumber, reviewedAuthorReadSequence, publicReason:review.value.publicReason,
      checks:(review.value.checks ?? []).map(({checkId, verdict, publicReason}) => ({checkId, verdict, publicReason})) } : null,
  };
}

// Link only proposals actually delivered to this committing author. Similar
// text, an earlier Teach in the same round, or a literal digest is insufficient.
async function linkDeliveredTeach({call,resultEvent}) {
  if (!call || !resultEvent) return [];
  const authorDispatch = (workEvents.get(call.workId) ?? []).findLast(event => event.type === 'dispatch'
    && event.sequence < resultEvent.sequence && event.dispatchKey === resultEvent.dispatchKey);
  if (!authorDispatch) return [];
  const request = await reportArtifact(call.requestRef);
  const role = request?.promptNodes?.find(node => node.kind === 'workflow_role_assignment');
  if (role?.role !== 'roster_workflow_strategy_decision' || role.workId !== call.workId
    || request.contextHash !== call.receipt.contextHash) return [];
  const links = new Map();
  for (const [inputName,input] of Object.entries(role.inputs ?? {})) {
    if (input?.source !== 'evidence' || input.status !== 'read' || input.pointer !== ''
      || !input.evidenceId?.startsWith('role:') || !Array.isArray(input.value?.proposals)) continue;
    const evidenceId = input.evidenceId, workId = evidenceId.slice('role:'.length);
    if (w.work.find(work => work.id === workId)?.role !== 'roster_workflow_local_teach') continue;
    const registered = evidenceById.get(evidenceId) ?? [];
    if (registered.length !== 1 || registered[0].kind !== 'proposal') continue;
    const read = (readsByEvidence.get(evidenceId) ?? []).findLast(event => event.consumer === call.workId
      && event.pointer === '' && event.artifactRef === registered[0].artifactRef && event.sequence < authorDispatch.sequence);
    if (!read) continue;
    const published = await reportArtifact(registered[0].artifactRef);
    if (!published || !isDeepStrictEqual(published,input.value)) continue;
    const saved = (workEvents.get(workId) ?? []).findLast(event => event.type === 'result_saved' && event.kind === 'proposal'
      && event.sequence < read.sequence && event.providerReplyRef === published.originalReplyRef);
    const result = saved ? await reportArtifact(saved.resultRef) : null;
    if (result?.kind !== 'proposal' || !isDeepStrictEqual(result.value,published)) continue;
    const previous = links.get(saved.resultRef);
    if (previous) { previous.authorInputNames.push(inputName); continue; }
    const teachCalls = callsByReply.get(saved.providerReplyRef) ?? [];
    const teachCall = teachCalls.length === 1 && teachCalls[0].workId === workId ? teachCalls[0] : null;
    const prompt = teachCall ? tracesByPair.get(teachCall.requestRef + ':' + teachCall.replyRef) : null;
    links.set(saved.resultRef, {
      sourceWorkId:workId, sourceResultRef:saved.resultRef, sourceEventSequence:saved.sequence, evidenceId,
      evidenceArtifactRef:registered[0].artifactRef, authorReadEventSequence:read.sequence, authorInputNames:[inputName],
      validity:input.validity ?? null, requestStepId:prompt?.stepId ?? null, requestNumber:prompt?.n ?? null,
      proposals:published.proposals.map(proposal => ({disposition:proposal.disposition, publicReason:proposal.publicReason,
        claimPaths:proposal.claimPaths, evidenceNumbers:proposal.evidenceNumbers})),
    });
  }
  return [...links.values()];
}
function rosterDelta(before, after) {
  const beforeUnits = new Map((before?.units ?? []).map(unit => [unit.unitInstanceId, unit]));
  const afterUnits = new Map((after?.units ?? []).map(unit => [unit.unitInstanceId, unit]));
  const units = [];
  const changedFields = ['recordKey', 'compositionKind', 'upgrades'];
  for (const unitInstanceId of new Set([...beforeUnits.keys(), ...afterUnits.keys()])) {
    const previous = beforeUnits.get(unitInstanceId) ?? null;
    const current = afterUnits.get(unitInstanceId) ?? null;
    if (isDeepStrictEqual(previous, current)) continue;
    units.push({ unitInstanceId, change: !previous ? 'added' : !current ? 'removed' : 'changed',
      before: previous, after: current,
      changedFields: previous && current ? changedFields.filter(field => !isDeepStrictEqual(previous[field], current[field])) : [] });
  }
  const cardsBefore = before?.tacticalCardRecordKeys ?? [];
  const cardsAfter = after?.tacticalCardRecordKeys ?? [];
  return { units, tacticalCards: isDeepStrictEqual(cardsBefore, cardsAfter) ? null : {
    before: cardsBefore, after: cardsAfter,
    added: cardsAfter.filter(key => !cardsBefore.includes(key)),
    removed: cardsBefore.filter(key => !cardsAfter.includes(key)),
  } };
}
function receiptSpend(receipt) {
  return { minerals: receipt?.mineralSpent ?? null, vespene: receipt?.vespeneSpent ?? null };
}
const draftChanges=[];
let previousReceipt = null;
for(let i=1;i<drafts.length;i++) {
  const before=drafts[i-1], after=drafts[i];
  const receipt = after.receiptRef ? await artifact(after.receiptRef) : null;
  if (receipt && (receipt.beforeRevision !== before.revision || receipt.afterRevision !== after.revision
    || receipt.planBeforeHash !== (before.value.plan?.planHash ?? null)
    || receipt.planAfterHash !== (after.value.plan?.planHash ?? null))) {
    throw Error(`Draft commit receipt mismatch at event ${after.sequence}`);
  }
  const resultEvent = (workEvents.get(after.workId) ?? []).findLast(event => event.type === 'result_saved'
    && event.sequence > before.sequence && event.sequence < after.sequence && event.resultRef);
  const result = resultEvent ? await artifact(resultEvent.resultRef) : null;
  const replyRef = result?.value?.originalReplyRef ?? null;
  const matchingCalls = replyRef ? [...calls.values()].filter(call =>
    call.workId === after.workId && call.replyRef === replyRef) : [];
  const call = matchingCalls.length === 1 ? matchingCalls[0] : null;
  const traceStep = call ? tracesByPair.get(`${call.requestRef}:${call.replyRef}`) : null;
  const linkedTeachInputs = await linkDeliveredTeach({call,resultEvent});
  const planChanges = planSections.filter(key => !isDeepStrictEqual(before.value.plan?.[key], after.value.plan?.[key]))
    .map(key => ({ section: key, before: before.value.plan?.[key] ?? null, after: after.value.plan?.[key] ?? null }));
  if (!isDeepStrictEqual(before.value.openingDeploymentSchedule, after.value.openingDeploymentSchedule)) {
    planChanges.push({ section: 'openingDeploymentSchedule', before: before.value.openingDeploymentSchedule ?? null,
      after: after.value.openingDeploymentSchedule ?? null });
  }
  const linkedToolEvidence = [];
  for (const ref of receipt?.evidenceRefs ?? []) {
    const link = await linkCitedTool(ref);
    if (link && !linkedToolEvidence.some(entry => entry.viewRef === link.viewRef)) linkedToolEvidence.push(link);
  }
  draftChanges.push({
    stepId: `commit:${runId}:${after.sequence}`,
    revision: after.revision, beforeRevision: before.revision, eventSequence: after.sequence, workId: after.workId,
    beforeDraftRef: before.draftRef, afterDraftRef: after.draftRef, commitReceiptRef: after.receiptRef ?? null,
    resultRef: resultEvent?.resultRef ?? null, requestRef: call?.requestRef ?? null, replyRef,
    requestStepId: traceStep?.stepId ?? null, requestNumber: traceStep?.n ?? null,
    rosterChanged: !isDeepStrictEqual(before.value.candidateInput, after.value.candidateInput),
    rosterChanges: rosterDelta(before.value.candidateInput, after.value.candidateInput),
    spendBefore: receiptSpend(previousReceipt), spendAfter: receiptSpend(receipt),
    publicReason: receipt?.publicReason ?? null, evidenceRefs: receipt?.evidenceRefs ?? [], linkedToolEvidence, linkedTeachInputs,
    retainedSectionReasons: receipt?.retainedSectionReasons ?? [],
    builderVerdictHash: receipt?.builderVerdictHash ?? null, rosterSelectionSource: receipt?.rosterSelectionSource ?? null,
    planChanges,
  });
  previousReceipt = receipt;
}
const finalStrategy = await linkFinalStrategy(acceptance?.sessionReceipt);
audit.linkedCitedToolViews=citedToolEvidence.size;
audit.commitsWithCitedTools=draftChanges.filter(row=>row.linkedToolEvidence.length>0).length;
audit.commitsWithDeliveredTeach=draftChanges.filter(row=>row.linkedTeachInputs.length>0).length;
audit.toolWorkOrderCount=toolResults.length;
audit.verifiedOriginalToolCount=toolResults.filter(entry=>entry.registeredEvidence).length;
const toolSummaries=toolResults.map(({request,failure,...summary})=>summary);
const bundle=scrub({toolResults:toolSummaries,draftChanges,finalStrategy,citedToolEvidence:[...citedToolEvidence.values()],audit,acceptance,records:records.map(x=>x.meta),controlEvents,failureEvents,drafts,allEvents:w.events,traceEvents:trace,untracedCalls,orphanReplies});
const publicToolIndex=scrub(toolResults);
const roleTable=Object.values(roleStats).map(x=>`| ${x.label} | ${x.requests} | ${x.corrections} |`).join('\n');
const doc=`# 军表与 Plan：实际生产全记录

[打开交互报告](index.html)

本报告只读取工作流 ${runId}，从 ${audit.firstAt} 到 ${audit.lastAt}。${checkpoint?'当前是暂停的 r'+w.draftRevision+' 快照，尚无正式验收。':'正式接受 r'+acceptance.draftRevision+'，接受时间 '+audit.acceptedAt+'。'}初始候选与各次实际修改见草稿页；是否从空表生成以 r0 原件为准。

- 保存请求 ${audit.requestTraceCount} 条，回复轨迹 ${audit.replyTraceCount} 条；完整保存的 Prompt ${exact} 条，确认尚未发送 ${audit.preparedUnsentCount} 条，另有 ${audit.unpairedRequestCount} 条未能配对。
- ${w.events.length} 个真实流程事件；${failureEvents.length} 个 work_failed 事件。不是所有格式错误的总数。
- 回执去重用量 ${usage.totalUnits.toLocaleString('en-US')} units；不把未知费用记成零。费用另见实验矩阵 generation-usage.json。
- 工具页逐条显示 ${audit.toolWorkOrderCount} 条工具工作单，其中 ${audit.verifiedOriginalToolCount} 条与登记原件、同工作单回执和保存事件精确核对。
- 有 ${audit.commitsWithDeliveredTeach} 次提交可核对作者实际读到的 Teach 提案。提交页可跳至已配对的 Teach 原请求。
- 正式接受的报告总览列出终轮策略取舍、备选、保留的待查问题和已有独立复审，可查看已配对的实际 Prompt。
- 保留全部提交、模型公开理由、实际 prompt、纠错输入与工具／交接事件。遮蔽凭据和私有推理字段。编码正文是 JSON 时同时检查内层字段，干净正文保留原字节。无法解析的编码正文单独标记，原件留在受限存档。
- 工程干预与恢复须结合本组运行记录判断，不能仅凭准出推断完全无人干预。正式准出不等于策略更强，strategyImprovementProven=${audit.strategyImprovementProven}。

| 角色 | 请求数 | 显式纠错请求 |
|---|---:|---:|
${roleTable}

逐条请求支持上一／下一同任务定位；草稿页保留 r0 到当前版本；事件页可查原生工具和反馈。只读导出，没有启动模型、实验或修改原状态。完整对局另见五组对局记录，本报告不冒充对局验收。
`;
const publicDoc=redact(doc);
Object.assign(bundle.audit,reportSanitizationStats());
const bundlePack=packSanitized(bundle);
const template=await fs.readFile(path.join(W,'scripts/roster-workflow-public-report-template.html'),'utf8');
const html=template.replace('/*__DATA__*/',`const BUNDLE=${JSON.stringify(bundlePack.data)};const PAYLOADS=${JSON.stringify(payloads.map(x=>x.data))};const TOOL_PAYLOADS=${JSON.stringify(toolPayloads.map(x=>x.data))};`);
const filesAtStart=[[workflowFile,sourceWorkflowBytes],[traceFile,sourceTraceBytes],
  [providerFile,providerBytes],[acceptanceFile,acceptanceBytes],...(checkpoint?[[journeyFile,journeyBytes]]:[])];
for(const [file,original] of filesAtStart){
  const current=await readOptional(file);
  if(original?!current?.equals(original):current!==null)throw new Error('Source changed during export: '+path.basename(file));
}
await fs.mkdir(out,{recursive:true});
await fs.writeFile(path.join(out,'index.html'),html);
await fs.writeFile(path.join(out,'audit.json'),JSON.stringify(bundle.audit,null,2)+'\n');
await fs.writeFile(path.join(out,'request-index.json'),JSON.stringify(bundle.records,null,2)+'\n');
await fs.writeFile(path.join(out,'payload-integrity.json'),JSON.stringify(payloads.map((x,i)=>({request:i+1,sha256:x.sha256,uncompressedBytes:x.bytes})),null,2)+'\n');
await fs.writeFile(path.join(out,'README.md'),publicDoc);
await fs.writeFile(path.join(out,'revision-differences.json'),JSON.stringify(bundle.draftChanges,null,2));
await fs.writeFile(path.join(out,'tool-index.json'),JSON.stringify(publicToolIndex,null,2));
await fs.writeFile(path.join(out,'tool-payload-integrity.json'),JSON.stringify(toolPayloads.map((entry,i)=>({number:i+1,sha256:entry.sha256,uncompressedBytes:entry.bytes})),null,2)+'\n');
console.log(JSON.stringify({out,requestCount:audit.requestTraceCount,replyCount:audit.replyTraceCount,missing:audit.unpairedRequestCount,units:usage.totalUnits,formalPlanAccepted:audit.formalPlanAccepted,strategyImprovementProven:audit.strategyImprovementProven,htmlBytes:Buffer.byteLength(html),sourceUnchanged:true}));
