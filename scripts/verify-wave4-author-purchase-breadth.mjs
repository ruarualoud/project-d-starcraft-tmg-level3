import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {prepareRosterAuthorPurchaseLibraryV1,expandRosterAuthorPurchaseReadsV1,unreadRosterPurchaseRulesV1,rosterMatchupChoiceFormV1,unpackRosterMatchupChoiceV1} from '../packages/roster-strategist/roster-author-purchase-library-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgOutputContractV1,outputContractRefStarcraftTmgV1} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {wave4RosterSimulationProfile} from './support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from './support/wave4-development-keychain.mjs';

const [trial, seat, destination, mode, savedReadLog, savedChoiceLog] = process.argv.slice(2);
assert.ok(trial && destination && ['player1','player2'].includes(seat));
assert.ok(['--live','--offline','--guidance','--replay'].includes(mode));
const json = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const index = (await json(path.join(trial,'workflows.public.json'))).seats;
const dir = path.join(trial,'workspace/decision-workflows',index[seat]);
const get = ref => json(path.join(dir,'artifacts',ref+'.json'));
const state = await json(path.join(dir,'workflow.json'));
const originalDraft = state.draftRef;
const author = state.work.filter(row => row.role === 'roster_workflow_strategy_decision' && row.operationState?.calls?.length).at(-1);
const retained = await get(author.operationState.calls[0].requestRef);
const draft = await get(originalDraft);
const consumer = savedChoiceLog ? path.basename(savedChoiceLog,'.jsonl').slice(seat.length+1) : 'read-only-breadth-'+randomUUID();
if(savedChoiceLog)assert.ok(path.basename(savedChoiceLog).startsWith(seat+'-read-only-breadth-'));
// The real reader and audience filter see the seat's frozen state. Checkpoints are private to this probe.
const workflow = await createRosterDecisionWorkflowV1({store:{load:async()=>structuredClone(state),get,save:async()=>{}},blindOpponent:true});
const directory = (await workflow.inspectReadOnly(consumer)).evidence.map((e,i)=>({...e,number:i+1}));
const template = {roundKind: retained.roundKind, promptNodes:[],contextHash:hash([consumer,'input'])};
const project = editable => prepareRosterAuthorPurchaseLibraryV1({request:template,directory,readArtifact:get,editable});
assert.equal(await project(false),template);
const library = (await project(draft.mode === 'editable')).promptNodes[0];
const menu = await get(directory.find(e=>e.id==='product:builder-menu').artifactRef);
const wrapped = await prepareRosterAuthorPurchaseLibraryV1({request:retained,directory,readArtifact:get,editable:true});
assert.ok(wrapped.purchaseChoiceForm);
const topic = library.skills.find(layer=>layer.layer==='matchup').topics[0];
const originalWire = (await get(author.operationState.calls[0].replyRef)).output;
const readWire = {publicReason:'read',command:{action:'read',reads:[{evidenceNumber:topic.evidenceNumber,pointer:topic.pointer}]}};
assert.deepEqual(unpackRosterMatchupChoiceV1(wrapped,readWire).output,readWire);
const addedWire = {publicReason:'fixture',command:{action:'finish',decisions:[],matchupUse:{topic:topic.title,impact:'Explicit validation fixture'}}};
const projected = unpackRosterMatchupChoiceV1(wrapped,addedWire);
assert.deepEqual(projected.request.responseFormat,retained.responseFormat);
assert.equal(projected.choice.source.pointer,topic.pointer);
assert.equal(projected.output.command.matchupUse,undefined);
assert.equal(unpackRosterMatchupChoiceV1(retained,originalWire).output,originalWire);
assert.equal(library.menuTruncated,false);
assert.deepEqual(library.units.map(r=>r.recordKey),menu.unitCandidates.map(r=>r.recordKey));
assert.deepEqual(library.cards.map(r=>r.recordKey),menu.tacticalCandidates.map(r=>r.recordKey));
assert.deepEqual(library.skills.map(s=>s.layer).sort(),['faction','general','matchup']);
const productRead = (reader,row) => workflow.dispatch({type:'read_evidence',consumer:reader,
  evidenceId:directory[row.evidenceNumber-1].id,pointer:row.pointer});
for(const item of [...library.units,...library.cards]){
  for(const handle of [item.menuRead,item.rulesRead]){
    assert.ok(handle);const result=await productRead(consumer+'-offline',handle);
    assert.equal(result.status,'read');
    if(handle===item.menuRead)assert.equal(result.value.recordKey,item.recordKey);
  }
}
for(const topic of library.skills.flatMap(layer=>layer.topics)){
  assert.equal((await productRead(consumer+'-offline',topic)).value.title,topic.title);
}
assert.equal((await workflow.readDependencies(consumer)).length,0);
const summary={seat,units:library.units.length,cards:library.cards.length,topics:library.skills.find(s=>s.layer==='matchup').topics.length,
  imported:library.importedExperience.length,currentExperiments:library.currentExperiments.length};
console.log(JSON.stringify({offline:summary}));
if(mode==='--offline')process.exit(0);

const requestDirectory=path.join(trial,'requests');
const projections=await Promise.all((await fs.readdir(requestDirectory)).filter(name=>/^[a-f0-9]{64}\.json$/u.test(name)).map(name=>json(path.join(requestDirectory,name))));
const strategy=projections.find(item=>item.seatKey===seat);
assert.ok(strategy);
const missionSource=directory.find(e=>e.id==='tool:discovery:r2:scoring');
assert.ok(missionSource);
const mission=(await get(missionSource.artifactRef)).receipt.missionScoringProfile;
const context = {kind:'frozen_planning_case',mission,draftUnits:draft.candidateInput.units,
  draftCards:draft.candidateInput.tacticalCardRecordKeys,mineralBudget:menu.mineralBudget,gasBudget:menu.vespeneLimitForBudget};
const logFile=path.join(destination,seat+'-'+consumer+'.jsonl');
const append = object => fs.appendFile(logFile,JSON.stringify(object)+'\n');
const secure=mode==='--replay'?null:await createRosterPlanningSecureDeliberationFactoryV1({profile:wave4RosterSimulationProfile,
  readCredential:async()=>({credentialBytes:await readWave4DevelopmentCredential()})});
const port=await secure?.factory.createForRun({sessionId:consumer,runKind:'roster_author_readonly_probe',seatStrategy:strategy,
  onEvent:async event=>{if(event.dispatch)await append({event:event.type,id:event.dispatch.requestId,status:event.dispatch.status,
    cost:event.dispatch.costStatus,skillLayers:event.dispatch.skillLayers,contextHash:event.dispatch.contextHash});}});
const obj=props=>({type:'object',properties:props,required:Object.keys(props),additionalProperties:false});
const string={type:'string',minLength:1,maxLength:6000};
function format(suffix,schema){
  const id='roster.breadth_probe_'+suffix;
  const component={id,version:'1.0.0',hash:hash([id,'readonly'])};
  const contract=createStarcraftTmgOutputContractV1({id,version:'1.0.0',schemaName:'roster_breadth_'+suffix,
    providerSchema:schema,modelOwnedFields:Object.keys(schema.properties),hostOwnedFields:[],
    mapperRef:component,semanticValidatorRef:component,description:'Read-only author purchase-library regression.'});
  return {kind:'provider_strict_json_schema',schemaName:contract.schemaName,outputContractRef:outputContractRefStarcraftTmgV1(contract),schema};
}
async function call(index,nodes,message,responseFormat){
  const request={...template,sessionId:consumer,roundIndex:index,promptPack:retained.promptPack,promptNodes:nodes,
    userMessage:message,responseContract:retained.responseContract,responseFormat,maxOutputUnits:3300,
    contextHash:hash([consumer,index,nodes,message,responseFormat])};
  if(savedChoiceLog && index===2){
    const rows=(await fs.readFile(savedChoiceLog,'utf8')).trim().split('\n').map(JSON.parse);
    const previous=rows.findLast(r=>r.event==='provider_dispatch');
    assert.equal(previous.status,'ambiguous');assert.equal(previous.contextHash,request.contextHash);
    assert.equal(process.argv[8],'--retry-ambiguous='+previous.id);
    await fs.writeFile(savedChoiceLog+'.single-retry',JSON.stringify({priorRequest:previous.id,contextHash:request.contextHash}),{flag:'wx'});
  }
  const reply=await port.deliberate(request);
  await append({index,output:reply.output,receipt:reply.receipt});
  assert.equal(reply.receipt.providerSchemaValid,true);
  return reply;
}
try{
  const prodRead=retained.responseFormat.schema.properties.command.anyOf.find(c=>c.properties?.action?.enum?.includes('read'));
  const readSchema=obj({publicReason:string,command:prodRead});
  let previous;
  if(savedReadLog){
    assert.ok(path.basename(savedReadLog).startsWith(seat+'-read-only-breadth-'));
    const rows=(await fs.readFile(savedReadLog,'utf8')).trim().split('\n').map(JSON.parse);
    previous=rows.find(row=>row.index===1);
    assert.equal(previous.receipt.outputHash,hash(previous.output));
    assert.equal(previous.receipt.providerSchemaValid,true);
    await append({retainedReadReceipt:previous.receipt.receiptHash});
  }
  const first=previous??await call(1,[context,library],
    '只读写表对照。请围绕这场任务自主构思两种不同的打法，然后用正常 read 命令一次批量选择你要核实的己方单位、卡牌、对抗指导或经验。读哪些原文、哪些条目由你决定。用简短中文说明读它们想分辨什么。此步不选军表。',
    format('read',readSchema));
  const reads=[];
  const requested=first.output.command.reads;
  const handles=expandRosterAuthorPurchaseReadsV1(library,requested);
  const missing=[];
  for(const [index,handle] of handles.entries()){
    const entry=directory[handle.evidenceNumber-1];assert.ok(entry?.artifactRef);
    const result=await productRead(consumer,handle);
    if(result.status!=='read'){missing.push({...handle,id:entry.id,status:result.status});continue;}
    reads.push({...handle,id:entry.id,pairedSource:index>=requested.length,value:result.value});
  }
  await append({missing,requested,readReceipts:reads.map(({value,...r})=>({...r,valueHash:hash(value)}))});
  console.log(JSON.stringify({seat,actualReads:reads.map(({id,pointer})=>[id.split(':').slice(0,3).join(':'),pointer])}));
  const knownChoice = savedChoiceLog ? (await fs.readFile(savedChoiceLog,'utf8')).trim().split('\n').map(JSON.parse) : [];
  if (mode === '--guidance' || mode === '--replay') {
    const last = knownChoice.findLast(row=>row.index===3 || row.index===2);
    assert.equal(last.receipt.outputHash,hash(last.output));
    const prior = knownChoice.find(row=>row.index===2);
    const extra = knownChoice.find(row=>row.selectedPurchaseFollowup)?.selectedPurchaseFollowup ?? [];
    for(const r of extra){
      const result=await productRead(consumer,r);
      assert.equal(hash(result.value),r.valueHash);
      reads.push({...r,id:result.evidenceId,value:result.value});
    }
    for(const option of [last.output.preferred,last.output.alternative]){
      for(const key of option.purchases){
        const row=[...library.units,...library.cards].find(x=>x.recordKey===key);
        assert.ok(reads.some(r=>r.evidenceNumber===row?.rulesRead?.evidenceNumber && option.citedReads.includes(r.evidenceNumber)),key);
      }
    }
    const form=rosterMatchupChoiceFormV1(library);
    const readTopics=reads.filter(r=>r.id.startsWith('skill-source:matchup:'));
    const accepted=knownChoice.find(r=>r.index===4);
    if(mode==='--replay')assert.ok(accepted && accepted.receipt.outputHash===hash(accepted.output));
    const lock=path.join(destination,seat+'-'+last.receipt.outputHash+'.guidance-dispatch');
    if(!accepted)await fs.writeFile(lock,JSON.stringify({comparison:last.receipt.outputHash}),{flag:'wx'});
    const confirmed=accepted ?? await call(4,[context,{kind:'previous_author_choice',value:last.output},
      {kind:'matchup_topics_actually_read',topics:readTopics.map(r=>({evidenceNumber:r.evidenceNumber,pointer:r.pointer,value:r.value}))}],
      '只补录你上次选择的依据。保持原有采购清单。请在正式作者的 matchupUse 表单中指出，当时哪一条对抗指导具体影响哪项取舍，并说明适用条件。如果当时靠的是单位、卡牌或通用指导，选“本次选择未采用对抗条目”，如实说明。不要事后编造使用记录。',
      format('guidance',obj({matchupUse:form.schema})));
    const report=unpackRosterMatchupChoiceV1(wrapped,{command:{action:'finish',decisions:[],matchupUse:confirmed.output.matchupUse}});
    assert.ok(report.choice && !report.invalid);
    if(report.choice.source)assert.ok(readTopics.some(r=>r.evidenceNumber===report.choice.source.evidenceNumber
      && (r.pointer===report.choice.source.pointer || r.pointer==='/guidance')));
    assert.equal((await json(path.join(dir,'workflow.json'))).draftRef,originalDraft);
    console.log(JSON.stringify({seat,summary,authorConfirmedGuidance:report.choice,finalPurchases:last.output,
      choiceChanged:prior.receipt.outputHash!==last.receipt.outputHash,formalDraft:originalDraft}));
  } else {
  const known=Array.from(new Set(reads.map(r=>r.evidenceNumber)));
  const items={type:'array',minItems:1,items:{...string,enum:[...library.units,...library.cards].map(r=>r.recordKey)}};
  const route=obj({idea:string,purchases:items,publicTradeoff:string,citedReads:{type:'array',minItems:1,items:{type:'integer',minimum:1,maximum:1000000,enum:known}}});
  const matchupForm=rosterMatchupChoiceFormV1(library);
  const comparison=obj({preferred:route,alternative:route,switchIf:string,matchupLesson:string,matchupUse:matchupForm.schema});
  const savedChoice=savedChoiceLog ? (await fs.readFile(savedChoiceLog,'utf8')).trim().split('\n').map(JSON.parse).find(row=>row.index===2) : null;
  if(savedChoice)assert.equal(savedChoice.receipt.outputHash,hash(savedChoice.output));
  const second=savedChoice??await call(2,[context,library,{kind:'author_requested_evidence',reads,missing}],
    '基于你自己刚读到的原文，为这次任务比较两种有实际战术区别的采购思路。自主选首选、备选和改选条件，用简短中文说明取舍和采用或拒绝了哪条对抗经验。每条思路仅提名读过原文的核心单位和卡，用 citedReads 列出使用过的证据。不宣称已完成预算、验证胜率或签署军表。',
    format('choice',comparison));
  let choice=second.output;
  let finalOutputHash=second.receipt.outputHash;
  const nominated=[...choice.preferred.purchases,...choice.alternative.purchases];
  const hasRead=h=>reads.some(r=>r.evidenceNumber===h.evidenceNumber && (r.pointer===h.pointer || r.pointer===''));
  const outstanding=unreadRosterPurchaseRulesV1(library,nominated,hasRead);
  if(outstanding.length){
    const supplied=[];
    for(const {recordKey,...handle} of outstanding){
      const result=await productRead(consumer,handle);
      assert.equal(result.status,'read');
      const row={...handle,id:result.evidenceId,value:result.value,recordKey};
      reads.push(row);
      supplied.push({...handle,recordKey,valueHash:hash(result.value)});
    }
    await append({selectedPurchaseFollowup:supplied,previousOutputHash:second.receipt.outputHash});
    const map=[...library.units,...library.cards].filter(x=>hasRead(x.rulesRead)).map(x=>({recordKey:x.recordKey,...x.rulesRead}));
    const permittedReads=Array.from(new Set(reads.map(r=>r.evidenceNumber)));
    const correctedRoute=obj({...route.properties,citedReads:{type:'array',minItems:1,items:{type:'integer',minimum:1,maximum:1000000,enum:permittedReads}}});
    const correctedSchema=obj({preferred:correctedRoute,alternative:correctedRoute,switchIf:string,matchupLesson:string,matchupUse:matchupForm.schema});
    const confirmation=await call(3,[context,library,{kind:'original_author_comparison',value:choice},
      {kind:'actual_source_receipts',reads,missing,unitAndCardSources:map}],
      '你原本提名的采购品有尚未核实的原文，现已按你的选择补读。核对后可以维持、替换或撤回原构思，不要求保留原卡。对每条实际使用过的采购品，用 unitAndCardSources 的确切编号归属引用。若用对抗指导支持该路线，把对应编号列入该路线并具体说明何时适用；若不适用，说明理由。只提交你自己确认的采购方向。',
      format('confirm',correctedSchema));
    choice=confirmation.output; finalOutputHash=confirmation.receipt.outputHash;
  }
  for(const option of [choice.preferred,choice.alternative]){
    assert.ok(option.purchases.length>0 && option.citedReads.length>0);
    for(const key of option.purchases){
      const item=[...library.units,...library.cards].find(p=>p.recordKey===key);
      assert.ok(reads.some(r=>r.evidenceNumber===item.rulesRead.evidenceNumber && option.citedReads.includes(r.evidenceNumber)),key);
    }
  }
  assert.notDeepEqual([...new Set(choice.preferred.purchases)].sort(),[...new Set(choice.alternative.purchases)].sort());
  assert.ok(reads.some(r=>r.id.startsWith('unit-source:'))&&reads.some(r=>r.id.startsWith('support-source:')));
  const matchupReads=reads.filter(r=>r.id.startsWith('skill-source:matchup:'));
  const attribution=unpackRosterMatchupChoiceV1(wrapped,{command:{action:'finish',decisions:[],matchupUse:choice.matchupUse}}).choice;
  assert.ok(attribution);
  if(attribution.source)assert.ok(matchupReads.some(r=>r.evidenceNumber===attribution.source.evidenceNumber &&
    (r.pointer===attribution.source.pointer || r.pointer==='/guidance')));
  assert.equal((await json(path.join(dir,'workflow.json'))).draftRef,originalDraft);
  console.log(JSON.stringify({seat,summary,choice,outputHashes:[first.receipt.outputHash,finalOutputHash],formalDraft:originalDraft}));
  }
}finally{await secure?.close()}
