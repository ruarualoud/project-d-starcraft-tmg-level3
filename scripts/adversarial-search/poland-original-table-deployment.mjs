import {auditJointMemberGrid,pendingJointMemberAudit} from './poland-audit-joint-member-grid.mjs';
import {deploymentFamilies,evaluateAutomaticPlacement,evaluateDeploymentInput,nextDeploymentSequence} from './poland-native-deployment-proposals.mjs';
import {nextScoreGuidedInput} from './poland-score-guided-deployment.mjs';
import {nextCertifiedGrid,nextPairedGrid,nextEndpointBudget,nextMemberGrid,nextJointMemberGrid} from './poland-certified-deployment-grid.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {choiceDeskDrafts,playerOpeningRequests,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {openQueue,unpack,solverVersion} from './poland-long-jobs.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader} from './poland-equipped-history.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {mapChoiceToMenu} from './poland-recorded-choice.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';

const match=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const directory=new URL('original-table-deployment/',match),index=new URL('index.public.json',directory);
const read=url=>JSON.parse(fs.readFileSync(url));
const data=name=>read(new URL(name,match));
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function openingQueueVersion(state){
  const opening=data('opening-segments.public.json');
  assert.equal(opening.source,state);assert(validHash(opening.version));return opening.version;
}
function requests(queue,start,version){
  const roles=/^poland-r1-equipped-(?:study|e2(?:-[a-f0-9]{12})?)$/;
  const selected=new DatabaseSync(fileURLToPath(new URL('../player-room/analysis.sqlite',match)),{readOnly:true});
  try{
    const priority=new Set(selected.prepare('SELECT room,action FROM selection WHERE pre=?').all(start.state).map(x=>x.room+'/'+x.action));
    const jobs=queue.prepare("SELECT id,version,room,root,action,json_extract(description,'$.unit') AS unit,json_extract(proposal,'$.parameters.entrySegmentId') AS entry FROM job WHERE version IN (?,?) AND pre=? AND json_extract(description,'$.kind')='deploy' ORDER BY rowid")
      .all(version,solverVersion(),start.state).filter(j=>roles.test(j.room));
    return jobs.map(job=>({...job,selected:priority.has(job.room+'/'+job.action)}));
  }finally{selected.close();}
}
export function originalTableIntake(queue,source,version,binding){
  const jobs=requests(queue,source,version),saved=fs.existsSync(index)?read(index):null;
  if(saved){
    assert.equal(saved.binding,binding);assert.equal(saved.parent,source.journal);assert.equal(saved.state,source.state);assert.equal(saved.version,version);
  }
  const status={};
  for(const j of jobs){
    const name=saved?.requests[j.id]?.status??'pending';
    status[name]=(status[name]??0)+1;
  }
  return {registered:jobs.length,distinctStudyProposals:new Set(jobs.map(j=>j.action)).size,byStatus:status,
    originalActions:new Set(Object.values(saved?.requests??{}).filter(r=>r.status==='verified').map(r=>r.originalProposal)).size};
}
export function originalTableDeployments(binding,source){
  if(!fs.existsSync(index))return [];
  const saved=read(index);assert.equal(saved.binding,binding);assert.equal(saved.parent,source);
  return Object.entries(saved.actions).map(([key,record])=>{
    assert(validHash(key));const ref='original-table-deployment/'+key+'.json',r=data(ref);
    assert.equal(r.matchBindingHash,binding);assert.equal(r.previousJournalHash,source);
    assert.equal(r.proposalHash,key);assert.equal(hash(r.proposal),key);
    assert.equal(r.journalHash,record.journal);assert.equal(r.postStateHash,record.state);assert.equal(r.action.actionType,'deploy');
    const jobs=Object.entries(saved.requests).filter(([,q])=>q.originalProposal===key).map(([job,q])=>{
      assert.equal(job,hash([q.version??saved.version,q.sourceRoot,q.sourceProposal]));
      return {job,proposal:q.sourceProposal};
    });
    return {ref,receipt:r,jobs,autonomous:record.autonomous===true};
  });
}
async function run(budget,queue){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const plan=data('score-tasks-round-2.public.json'),start=plan.deploymentSources[0],version=openingQueueVersion(start.state);
  assert.equal(start.revision,2);
  const saved=fs.existsSync(index)?read(index):{binding:plan.binding,parent:start.journal,state:start.state,version,requests:{},actions:{}};
  assert.equal(saved.version,version);assert.equal(saved.binding,plan.binding);assert.equal(saved.parent,start.journal);assert.equal(saved.state,start.state);
  const pending=()=>requests(queue,start,version).filter(j=>!saved.requests[j.id]);
  const eligible=requests(queue,start,version).filter(j=>{
    const old=saved.requests[j.id];return !old||old.status==='verified'&&!old.playerTask;
  }).sort((a,b)=>Number(!!saved.requests[a.id])-Number(!!saved.requests[b.id]));
  if(!eligible.length)return;
  let remaining=budget;
  const submitted=playerOpeningRequests(plan.binding,start.journal);
  for(const job of eligible){
    if(!remaining)break;
    const matches=d=>d.proposal&&d.room===job.room&&d.deskProposal===job.action&&
      job.root===hash([d.deskBinding,d.deskState,d.deskJournal]);
    const req=submitted.find(x=>choiceDeskDrafts(x).some(matches));
    if(!req)continue;
    const draft=choiceDeskDrafts(req).find(matches),r=req.receipt,key=r.proposalHash;
    assert.equal(draft.deskRevision,0);assert.equal(draft.deskState,start.state);
    assert.equal(job.root,hash([draft.deskBinding,draft.deskState,draft.deskJournal]));
    assert.equal(job.id,hash([job.version,job.root,job.action]));
    assert.equal(r.preStateHash,start.state);assert.equal(r.preStateRevision,start.revision);
    assert.equal(r.postStateRevision,start.actionRevision);assert.equal(r.applyingSeatKey,start.side);
    assert.equal(r.action.pieceId,job.unit);assert.equal(r.proposal.parameters.entrySegmentId,job.entry);
    assert(!r.chanceReveal&&!r.manualAdjudication);
    const verified=checkedEndingCheckpoint(r);assert.equal(verified?.checkpoint,draft.checkpoint);
    const file=new URL(key+'.json',directory);
    if(fs.existsSync(file))assert.equal(read(file).journalHash,r.journalHash);
    else writeJson(file,r);
    if(saved.actions[key])assert.equal(saved.actions[key].journal,r.journalHash);
    saved.actions[key]={...saved.actions[key],journal:r.journalHash,state:r.postStateHash,unit:r.action.pieceId};
    const prior=saved.requests[job.id];
    if(prior)assert.equal(prior.originalProposal,key);
    saved.requests[job.id]={...prior,version:job.version,study:job.room,sourceRoot:job.root,sourceProposal:job.action,
      status:'verified',originalProposal:key,playerTask:req.task};
    writeJson(index,saved);remaining--;
    console.log('Player deployment',r.action.pieceId,key,r.journalHash);
  }
  if(!remaining||!pending().length)return;
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const anchor=createEquippedReplayReader(cold).at(start.revision),native=studyFor(anchor,{},room),menu=native.menu(anchor);
  assert.equal(anchor.stateHash,start.state);assert.equal(anchor.journalHeadHash,start.journal);assert.equal(anchor.matchBindingHash,plan.binding);
  assert.equal(menu.side,start.side);
  const pair=data('score-opening-comparison.public.json'),references=new Map([pair.observed,pair.alternative].map(p=>[p.receipts[0].proposalHash,p.receipts[0]]));
  await saveDecisionSpace(fileURLToPath(new URL('../deployment-to-outcome/',match)),anchor,menu);
  const units=new Set(),entries=new Set();
  function mark(receipt){
    const unit=receipt.action.pieceId,entry=receipt.proposal.parameters.entrySegmentId;
    units.add(unit);entries.add(unit+'/'+entry);
  }
  for(const receipt of references.values())mark(receipt);
  for(const action of Object.keys(saved.actions))mark(read(new URL(action+'.json',directory)));
  let previous=null,sourceEnv,source,offered;
  for(let i=0;i<remaining;i++){
    // Re-read explicit table selections between native calls. Otherwise admit an
    // unseen roster unit, then an unseen entry segment, before more formations.
    const jobs=pending();
    const job=jobs.find(j=>j.selected)??jobs.find(j=>!units.has(j.unit))??
      jobs.find(j=>!entries.has(j.unit+'/'+j.entry))??jobs[0];
    if(!job)break;
    assert.equal(job.id,hash([job.version,job.root,job.action]));
    if(previous!==job.root){
      sourceEnv=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(job.root).envelope);
      assert.equal(hash([sourceEnv.matchBindingHash,sourceEnv.stateHash,sourceEnv.journalHeadHash]),job.root);
      assert.equal(sourceEnv.roomId,job.room);assert.equal(sourceEnv.stateRevision,0);assert.equal(sourceEnv.stateHash,start.state);
      source=studyFor(sourceEnv,{},room);offered=source.menu(sourceEnv);previous=job.root;
    }
    const p=JSON.parse(queue.prepare('SELECT proposal FROM job WHERE id=?').get(job.id).proposal);
    assert.equal(hash(p),job.action);assert.equal(offered.side,menu.side);
    const studyPreview=source.engine.preview({envelope:sourceEnv,seatAuthority:source.auth[offered.side],proposal:p});
    assert(studyPreview.ok,JSON.stringify(studyPreview.error));
    const sourceCore=studyPreview.preview.core;assert.equal(sourceCore.action.actionType,'deploy');
    const request={version:job.version,study:job.room,sourceRoot:job.root,sourceProposal:job.action};
    let mapped;
    if(menu.space.parameterDomains.some(d=>d.domainId===p.domainId))mapped=p;
    else{
      try{mapped=mapChoiceToMenu(offered.space,p,menu.space);}
      catch(error){
        if(!/confirmation identity|equivalent parameter domain/.test(error.message))throw error;
        saved.requests[job.id]={...request,status:'unmapped',reason:error.message};writeJson(index,saved);continue;
      }
    }
    assert.deepEqual(mapped.parameters,p.parameters);
    const preview=native.engine.preview({envelope:anchor,seatAuthority:native.auth[menu.side],proposal:mapped});
    if(!preview.ok){
      const code=preview.error?.code??preview.reason;
      assert(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(code),JSON.stringify(preview.error));
      saved.requests[job.id]={...request,status:'rejected_at_original',reason:code};writeJson(index,saved);continue;
    }
    const core=preview.preview.core,key=core.proposalHash;
    assert.equal(hash(core.proposal),key);assert.equal(hash(sourceCore.action),hash(core.action));assert.equal(core.preStateHash,start.state);
    assert(!core.result.chancePending);
    const file=new URL(key+'.json',directory),existing=fs.existsSync(file)?read(file):references.get(key);
    const r=existing??commitOriginalSample(native,anchor,menu,core.proposal,'original-table-deployment-'+hash([start.journal,key]));
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.previousJournalHash,start.journal);assert.equal(r.preStateHash,start.state);assert.equal(r.matchBindingHash,plan.binding);
    assert.equal(r.preStateRevision,start.revision);assert.equal(r.postStateRevision,start.actionRevision);
    assert.equal(r.legalSpaceHash,menu.space.legalSpaceHash);assert.equal(r.applyingSeatKey,menu.side);
    assert.equal(r.proposalHash,key);assert.equal(r.postStateHash,core.result.postStateHash);assert.equal(hash(r.action),hash(core.action));
    assert(!r.chanceReveal&&!r.manualAdjudication);
    const replay=cold.engine.replay({initialEnvelope:anchor,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));
    assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.journalHeadHash,r.journalHash);assert.equal(replay.envelope.stateHash,r.postStateHash);
    saveVerifiedPosition(cold.engine,replay.envelope,new URL(key+'.deflate',directory));
    if(!fs.existsSync(file))writeJson(file,r);
    assert.equal(r.action.pieceId,job.unit);assert.equal(r.proposal.parameters.entrySegmentId,job.entry);
    mark(r);saved.actions[key]={...saved.actions[key],journal:r.journalHash,state:r.postStateHash,unit:r.action.pieceId};
    saved.requests[job.id]={...request,status:'verified',originalProposal:key};
    writeJson(index,saved);console.log(job.room,r.action.pieceId,JSON.stringify(core.proposal.parameters.path.at(-1)),journalHash);
  }
}
async function expandAutonomousOpenings(budget,mode){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const graph=originalGraph(),parent=data('steps/2.json').receipt,version=openingQueueVersion(parent.postStateHash);
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const env=createEquippedReplayReader(cold).at(2);
  assert.equal(env.journalHeadHash,parent.journalHash);assert.equal(env.journalHeadHash,graph.data.root);
  assert.equal(env.stateHash,graph.data.rootState);assert.equal(env.matchBindingHash,graph.data.binding);
  const native=studyFor(env,{},room),menu=native.menu(env);
  await saveDecisionSpace(fileURLToPath(new URL('../deployment-to-outcome/',match)),env,menu);
  const saved=fs.existsSync(index)?read(index):{binding:env.matchBindingHash,parent:env.journalHeadHash,state:env.stateHash,version,requests:{},actions:{}};
  assert.equal(saved.parent,env.journalHeadHash);assert.equal(saved.state,env.stateHash);
  assert.equal(saved.binding,env.matchBindingHash);assert.equal(saved.version,version);
  const {families,openDomains}=deploymentFamilies(menu.space);
  const familiesHash=hash(families.map(({domain,edge})=>[domain.domainId,edge.segmentId]));
  const batch=saved.autonomous??={version:1,parent:saved.parent,menu:menu.space.legalSpaceHash,familiesHash,openDomains,attempts:[]};
  assert.equal(batch.version,1);assert.equal(batch.menu,menu.space.legalSpaceHash);assert.equal(batch.familiesHash,familiesHash);
  const missed=pendingJointMemberAudit(saved);
  if(missed)auditJointMemberGrid(missed.base,missed.members,{cold,env});
  for(let i=0;i<budget&&families.length;i++){
    const context={native,cold,env,menu,checkpoints:new URL('ending-tree/positions/',match)},ordinal=batch.attempts.length;
    let input;
    if(mode==='bounded-grid'){
      const turn=batch.attempts.filter(a=>[3,5,7,8].includes(a.sampler)).length%8;
      if(turn===3)input=nextMemberGrid(graph.data.root,env.state,menu.space,batch.attempts);
      if(turn===7)input=nextJointMemberGrid(graph.data.root,env.state,menu.space,batch.attempts);
    }
    if(!input&&(mode==='paired-grid'||mode==='bounded-grid')){
      const last=batch.attempts.findLast(a=>a.sampler===3||a.sampler===5);
      if(mode==='paired-grid'||last?.sampler===3||last?.pairedGrid?.index%2===0)
        input=nextPairedGrid(graph.data.root,env.state,menu.space,batch.attempts);
      if(!input&&mode==='bounded-grid')input=nextCertifiedGrid(graph.data.root,env.state,menu.space,batch.attempts);
    }
    if(mode==='joint-grid')input=nextJointMemberGrid(graph.data.root,env.state,menu.space,batch.attempts);
    if(mode==='member-grid')input=nextMemberGrid(graph.data.root,env.state,menu.space,batch.attempts);
    if(mode==='endpoint-grid')input=nextEndpointBudget(graph.data.root,env.state,menu.space,batch.attempts);
    if(mode==='score-guided')input=nextScoreGuidedInput(graph,env.state,menu.space,batch.attempts);
    if(mode!=='autonomous'&&!input)break;
    const {row,receipt:r}=input?evaluateDeploymentInput(input,{ordinal,sampler:input.jointGrid?8:input.memberGrid?7:input.endpointGrid?6:input.pairedGrid?5:mode==='score-guided'?4:3},context):
      evaluateAutomaticPlacement({families,ordinal,sequence:nextDeploymentSequence(batch.attempts),...context});
    if(row.jointGrid&&row.jointGrid.verdict!=='needs_referee')assert.equal(row.status,'rejected','Referee accepted excluded joint placement');
    if(row.pairedGrid?.retained===false)assert.equal(row.status,'rejected','Original referee accepted a point excluded by the certified boundary');
    if(r){
      const file=new URL(row.action+'.json',directory);
      if(fs.existsSync(file))assert.equal(read(file).journalHash,r.journalHash);else writeJson(file,r);
      if(saved.actions[row.action])assert.equal(saved.actions[row.action].journal,r.journalHash);
      saved.actions[row.action]={...saved.actions[row.action],journal:r.journalHash,state:r.postStateHash,unit:row.unit,autonomous:true};
      row.line=saveOriginalChoice(graph,r).task;
    }
    batch.attempts.push(row);writeJson(index,saved);
    if(row.jointGrid)auditJointMemberGrid(row.jointGrid.base,row.jointGrid.members,{cold,env});
    console.log('Automatic opening',row.ordinal,row.unit,row.method,row.status,row.action);
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=process.argv[2]??'--requests=1';assert(/^--(?:requests|autonomous|bounded-grid|paired-grid|score-guided|endpoint-grid|member-grid|joint-grid)=[1-9]\d*$/.test(arg));
  fs.mkdirSync(directory,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',directory)));
  try{
    let acquired=true;
    try{lock.exec('PRAGMA busy_timeout=2000; BEGIN IMMEDIATE');}
    catch(error){if((error.errcode&255)!==5)throw error;acquired=false;}
    if(acquired){
      const limit=Number(arg.split('=')[1]);assert(Number.isSafeInteger(limit));
      if(!arg.startsWith('--requests='))await expandAutonomousOpenings(limit,arg.slice(2,arg.indexOf('=')));
      else{const queue=openQueue();try{await run(limit,queue);}finally{queue.close();}}
    }
    else console.log('Original deployment intake already active');
  }
  finally{lock.close();}
}
