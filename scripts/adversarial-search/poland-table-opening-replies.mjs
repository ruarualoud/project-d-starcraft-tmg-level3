import {replyMenuCoverage} from './poland-opening-entry-coverage.mjs';
import {deploymentFamilies,evaluateAutomaticPlacement,nextDeploymentSequence} from './poland-native-deployment-proposals.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {ensureTerminalReplyPair,reconcileOpeningReplyRequests,registerOpeningGroup,replyTask} from './poland-opening-reply-requests.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {spatialReplyCoverage,widenOriginalReplies} from './poland-original-spatial-replies.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {saveDecisionSpace,savedDecisionSpace} from './poland-decision-space.mjs';
import {checkGroup,openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {originalTableDeployments} from './poland-original-table-deployment.mjs';

const match=new URL('equipped-match/',directory),store=new URL('original-table-deployment/',match);
const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const read=url=>JSON.parse(fs.readFileSync(url));
const ref=key=>'original-table-deployment/'+key+'.replies.json';
const pathFor=key=>new URL(ref(key),match);
const packetFor=key=>fs.existsSync(pathFor(key))?read(pathFor(key)):null;
function verifyMenu(journal,state,binding,description){
  const saved=savedDecisionSpace(spaces,journal);
  assert(saved&&saved.state===state);
  const space=saved.space;
  assert.equal(space.matchBindingHash,binding);assert.equal(space.sideKey,description.side);
  assert.equal(space.legalSpaceHash,description.menuHash);
  assert.equal(space.finiteActions.length,description.finite);assert.equal(space.parameterDomains.length,description.domains);
  return space;
}
export function tableOpeningReplies(binding,root,entries,{entryCoverage=false}={}){
  const results=[];
  for(const {receipt:deploy} of entries){
    const file=ref(deploy.proposalHash),doc=packetFor(deploy.proposalHash);
    if(!doc)continue;
    assert.equal(doc.binding,binding);assert.equal(doc.root,root);assert.equal(doc.placement,deploy.journalHash);
    assert.equal(deploy.previousJournalHash,root);assert.equal(doc.action,deploy.proposalHash);
    const space=verifyMenu(deploy.journalHash,deploy.postStateHash,binding,doc.own);
    const own={...doc.own,hand:deploy.postStateRevision+1,actions:[
      ...space.finiteActions.map(x=>({key:x.actionKey,kind:x.action.actionType,unit:x.action.pieceId,fields:[]})),
      ...space.parameterDomains.map(d=>({key:d.domainId,kind:d.actionType,ability:d.abilityName,unit:d.pieceId,
        sourceInstance:d.sourceInstanceId,fields:d.parameterSchema?.required??[]}))
    ]};
    const finish=doc.finish;
    if(finish){
      signedEdge(finish,deploy);assert.equal(finish.action.actionType,'finish_activation');
      assert.equal(finish.action.pieceId,deploy.action.pieceId);assert.equal(finish.applyingSeatKey,deploy.applyingSeatKey);
      assert.equal(finish.legalSpaceHash,own.menuHash);
    }
    let group=null;
    if(doc.group){
      const parent=finish??deploy;
      if(!finish)assert.notEqual(own.side,deploy.applyingSeatKey);
      const opponentSpace=verifyMenu(parent.journalHash,parent.postStateHash,binding,doc.group);
      group=checkGroup({receipts:[deploy,finish]},doc.group,!finish);
      if(entryCoverage)group.entryCoverage=replyMenuCoverage(opponentSpace,group.replies,doc.group.automatic,group.parent);
    }
    if(doc.ownContinuation){
      const h=doc.ownContinuation,at=finish??deploy,req=originalChoiceRequest(h.task);
      assert.equal(h.menuParent,at.journalHash);assert.equal(h.menu.side,deploy.applyingSeatKey);
      verifyMenu(h.menuParent,at.postStateHash,binding,h.menu);
      assert.equal(req.root,root);assert.equal(req.receipt.matchBindingHash,binding);assert.equal(req.receipt.journalHash,h.source);
      assert([deploy.journalHash,at.journalHash].includes(h.source));
    }
    results.push({action:doc.action,own,finish,group,file,...(doc.ownContinuation?{ownContinuation:doc.ownContinuation}:{})});
  }
  return results;
}

export function queueJointReplyPairs(onlyAction=null){
  const index=read(new URL('index.public.json',store)),groups=new Map();
  for(const sample of index.autonomous?.attempts??[]){
    if(!sample.jointGrid||!sample.receipt||index.actions[sample.action]?.journal!==sample.receipt)continue;
    const key=JSON.stringify([sample.jointGrid.base,...sample.jointGrid.members]);
    const values=groups.get(key)??[];
    if(!values.some(a=>a.receipt===sample.receipt))values.push(sample);
    groups.set(key,values);
  }
  const results=[];
  for(const rows of groups.values()){
    if(rows.length<2||onlyAction&&!rows.some(s=>s.action===onlyAction))continue;
    const [anchor,...alternatives]=rows,first=packetFor(anchor.action)?.group;if(!first)continue;
    assert.equal(first.placement,anchor.receipt);
    const inputs=new Map(first.receipts.map(r=>[openingReplyInput(r),r]));
    for(const other of alternatives){
      if(onlyAction&&onlyAction!==anchor.action&&onlyAction!==other.action)continue;
      const menu=packetFor(other.action)?.group;if(!menu)continue;
      assert.equal(menu.placement,other.receipt);
      for(const r of menu.receipts){
        const a=inputs.get(openingReplyInput(r));if(!a||a.postStateRevision!==r.postStateRevision||hash(a.postGameClock)!==hash(r.postGameClock))continue;
        const tasks=[replyTask(index.binding,index.parent,anchor.receipt,a.journalHash),replyTask(index.binding,index.parent,other.receipt,r.journalHash)];
        if(!tasks.every(task=>fs.existsSync(new URL('original-reply-requests/'+task+'.json',match))))continue;
        assert(ensureTerminalReplyPair({root:index.parent,binding:index.binding,tasks}));
        results.push({tasks,input:openingReplyInput(r),hand:r.postStateRevision});
      }
    }
  }
  return results;
}

const describeMenu=menu=>({side:menu.side,menuHash:menu.space.legalSpaceHash,finite:menu.space.finiteActions.length,domains:menu.space.parameterDomains.length});
function finishOptions(menu,unit){
  const finite=menu.space.finiteActions.filter(a=>a.action.actionType==='finish_activation'&&a.action.pieceId===unit)
    .map(a=>({kind:'finite',actionKey:a.actionKey}));
  const domains=menu.space.parameterDomains.filter(d=>d.actionType==='finish_activation'&&d.pieceId===unit&&
    d.parameterKind==='official_selected_roster_finish_activation_v1'&&d.parameterSchema?.required?.length===0)
    .map(d=>({kind:'parameterized',domainId:d.domainId,parameters:{}}));
  return [...finite,...domains];
}
function replyOptions(menu,examples){
  const proposals=menu.space.finiteActions.map(a=>({kind:'finite',actionKey:a.actionKey}));
  for(const r of examples){
    if(r.action.actionType!=='deploy')continue;
    const ds=menu.space.parameterDomains.filter(d=>d.actionType==='deploy'&&d.pieceId===r.action.pieceId);
    const d=ds.find(d=>d.domainId===r.proposal.domainId)??(ds.length===1?ds[0]:null);
    if(d)proposals.push({kind:'parameterized',domainId:d.domainId,parameters:r.proposal.parameters});
  }
  return new Map(proposals.map(p=>[hash(p),p]));
}
function commitAndVerify(native,cold,env,decision,proposal,prior){
  const id=hash([env.journalHeadHash,proposal]);
  const receipt=commitOriginalSample(native,env,decision,proposal,'original-opening-reply-'+id);
  signedEdge(receipt,prior);assert.equal(receipt.legalSpaceHash,decision.space.legalSpaceHash);
  const checked=cold.engine.replay({initialEnvelope:env,journal:[receipt]});
  assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.appliedCount,1);
  assert.equal(checked.envelope.stateHash,receipt.postStateHash);assert.equal(checked.envelope.journalHeadHash,receipt.journalHash);
  return {receipt,env:checked.envelope};
}
// Freeze the signed placement identifiers so a restarted budget can use the same roster of inputs.
export function openingReplyBatch(id){
  const index=read(new URL('index.public.json',store)),folder=new URL('reply-batches/',store);
  const makeId=b=>hash(['poland-first-reply-budget-v1',b.binding,b.root,b.placements]);
  let batch;
  if(id){
    assert(/^[a-f0-9]{64}$/.test(id));batch=read(new URL(id+'.json',folder));assert.equal(makeId(batch),id);
  }else{
    const placements=Object.entries(index.actions).sort(([a],[b])=>a.localeCompare(b)).map(([action,meta])=>({action,journal:meta.journal}));
    batch={binding:index.binding,root:index.parent,placements};id=makeId(batch);
    fs.mkdirSync(folder,{recursive:true});const f=new URL(id+'.json',folder);
    if(fs.existsSync(f))assert.deepEqual(read(f),batch);else writeJson(f,batch,{flush:true});
  }
  assert.equal(batch.binding,index.binding);assert.equal(batch.root,index.parent);
  for(const p of batch.placements){assert(/^[a-f0-9]{64}$/.test(p.action)&&/^[a-f0-9]{64}$/.test(p.journal));assert.equal(index.actions[p.action]?.journal,p.journal);}
  return {id,...batch};
}
export function unopenedReplyPlacement(preferFormations=false,allowed){
  const index=new URL('index.public.json',store);if(!fs.existsSync(index))return null;
  const saved=read(index),opening=read(new URL('score-opening-comparison.public.json',match));
  assert.equal(saved.parent,opening.sourceJournal);assert.equal(saved.binding,opening.binding);
  const legacy=new Set([opening.observed.receipts[0].journalHash,opening.alternative.receipts[0].journalHash]);
  const counts=new Map(),pending=[];
  for(const [action,meta] of Object.entries(saved.actions)){
    if(legacy.has(meta.journal)){counts.set(meta.unit,(counts.get(meta.unit)??0)+1);continue;}
    const p=packetFor(action);
    if(p?.group||p?.status==='open'||(['own_followup_open','same_seat_continues'].includes(p?.status)&&p.ownContinuation)){
      if(p?.group)counts.set(meta.unit,(counts.get(meta.unit)??0)+1);
      if(p?.status!=='searching')continue;
    }
    if(!allowed||allowed.has(action))pending.push({action,unit:meta.unit});
  }
  pending.sort((a,b)=>(counts.get(a.unit)??0)-(counts.get(b.unit)??0)||a.action.localeCompare(b.action));
  if(preferFormations&&pending.length){
    const catalog=new URL('original-deployment-coverage.public.json',match);
    if(fs.existsSync(catalog)){
      const coverage=read(catalog);assert.equal(coverage.root,saved.parent);assert.equal(coverage.binding,saved.binding);
      const waiting=new Set(pending.map(r=>r.action)),candidates=[];
      const probePairs=new Map();
      for(const r of saved.autonomous?.attempts??[]){
        if(!r.pairedGrid||!r.receipt||saved.actions[r.action]?.journal!==r.receipt)continue;
        const {bases,index,along,depth}=r.pairedGrid,key=bases.join('/')+'/'+along+'/'+depth;
        const actions=probePairs.get(key)??[];
        actions[index%2]=r.action;probePairs.set(key,actions);
      }
      // Preserve the two waypoint/leader clocks and the conditional follower
      // coordinates as distinct parents when allocating matching enemy replies.
      const controlled=new Map();
      for(const a of saved.autonomous?.attempts??[]){
        if(!a.receipt||saved.actions[a.action]?.journal!==a.receipt)continue;
        const m=a.memberGrid,e=a.endpointGrid,j=a.jointGrid;
        if(!j&&!m&&(!e||e.index>1))continue;
        const key=j?JSON.stringify([j.base,...j.members]):m?'member/'+m.region:'leader/'+e.base;
        const values=controlled.get(key)??[];
        if(!values.includes(a.action))values.push(a.action);controlled.set(key,values);
      }
      const pairs=[...(coverage.formationPairs??[]).map(p=>[p.selected,p.reference]),...probePairs.values()];
      for(const values of controlled.values())for(const action of values.slice(1))pairs.push([values[0],action]);
      for(const [first,second] of pairs){
        if(!first||!second||first===second)continue;
        for(const [action,other] of [[first,second],[second,first]]){
          if(!waiting.has(action)||!saved.actions[other])continue;
          const otherReady=Boolean(packetFor(other)?.group);
          if(otherReady||waiting.has(other))candidates.push({action,otherReady});
        }
      }
      candidates.sort((a,b)=>Number(b.otherReady)-Number(a.otherReady)||a.action.localeCompare(b.action));
      if(candidates.length)return candidates[0].action;
    }
  }
  return pending[0]?.action??null;
}
const pendingOwn=doc=>doc&&!doc.ownContinuation&&['own_followup_open','same_seat_continues'].includes(doc.status);
function keepOwnFollowup(doc,root,deploy,at,menu,limit,status){
  const graph=originalGraph();
  assert.equal(graph.data.root,root);assert.equal(graph.data.binding,deploy.matchBindingHash);
  const source=graph.rows.has(at.previousJournalHash)?at:deploy,req=saveOriginalChoice(graph,source);
  doc.budgetChecked=Math.max(doc.budgetChecked??0,limit);doc.status=status;
  doc.ownContinuation={task:req.task,source:source.journalHash,menuParent:at.journalHash,menu};
  writeJson(pathFor(deploy.proposalHash),doc);
}
async function run(key,limit,spatial,autoOnly,rooms={},fresh=false){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const opening=read(new URL('score-opening-comparison.public.json',match));
  const entries=originalTableDeployments(opening.binding,opening.sourceJournal);
  const legacy=new Set([opening.observed.receipts[0].journalHash,opening.alternative.receipts[0].journalHash]);
  const entry=entries.find(e=>(!autoOnly||e.autonomous)&&(!key||e.receipt.proposalHash===key)&&(e.autonomous||!legacy.has(e.receipt.journalHash))&&
    (fresh||pendingOwn(packetFor(e.receipt.proposalHash))||(packetFor(e.receipt.proposalHash)?.budgetChecked??0)<limit||
      (e.autonomous&&packetFor(e.receipt.proposalHash)?.group&&(packetFor(e.receipt.proposalHash).group.automatic?.attempts.length??0)<limit)||
      spatial>(packetFor(e.receipt.proposalHash)?.group?.spatialWidening?.attempts?.length??0)));
  if(!entry)return;
  const deploy=entry.receipt;key=deploy.proposalHash;
  const parent=read(new URL('steps/'+deploy.preStateRevision+'.json',match)).receipt;
  signedEdge(deploy,parent);assert.equal(parent.journalHash,opening.sourceJournal);
  const existing=packetFor(key);
  if(pendingOwn(existing)){
    assert.equal(existing.binding,deploy.matchBindingHash);assert.equal(existing.root,parent.journalHash);assert.equal(existing.placement,deploy.journalHash);
    const at=existing.finish??deploy;if(existing.finish)signedEdge(at,deploy);
    const packet=savedDecisionSpace(spaces,at.journalHash),space=packet?.space;
    assert(space&&packet.state===at.postStateHash&&space.matchBindingHash===deploy.matchBindingHash&&space.sideKey===deploy.applyingSeatKey);
    keepOwnFollowup(existing,parent.journalHash,deploy,at,describeMenu({side:space.sideKey,space}),limit,existing.status);return;
  }
  const room=rooms.native??=restoreEquippedPolandRoom().room,cold=rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
  const afterDeploy=readVerifiedPosition(cold.engine,cold.initial,deploy,new URL(key+'.deflate',store))??
    readVerifiedPosition(cold.engine,cold.initial,deploy,new URL('ending-tree/positions/'+deploy.journalHash+'.deflate',match));
  assert(afterDeploy);
  const native=studyFor(afterDeploy,{},room),own=native.menu(afterDeploy);
  await saveDecisionSpace(spaces,afterDeploy,own);
  const doc=packetFor(key)??{binding:deploy.matchBindingHash,root:parent.journalHash,action:key,placement:deploy.journalHash,own:describeMenu(own),trainingTruth:false};
  assert.deepEqual(doc.own,describeMenu(own));assert.equal(doc.placement,deploy.journalHash);
  if(!fs.existsSync(pathFor(key)))writeJson(pathFor(key),doc);
  let env=afterDeploy,menu=own;
  if(own.side===deploy.applyingSeatKey){
    const options=finishOptions(own,deploy.action.pieceId);
    if(options.length!==1){keepOwnFollowup(doc,parent.journalHash,deploy,deploy,describeMenu(own),limit,'own_followup_open');return;}
    const checkpoint=new URL(key+'.finish.deflate',store);
    env=doc.finish?readVerifiedPosition(cold.engine,cold.initial,doc.finish,checkpoint):null;
    if(!env){
      if(doc.finish){
        signedEdge(doc.finish,deploy);assert.equal(doc.finish.legalSpaceHash,own.space.legalSpaceHash);
        const replay=cold.engine.replay({initialEnvelope:afterDeploy,journal:[doc.finish]});
        assert(replay.ok);assert.equal(replay.appliedCount,1);env=replay.envelope;
        assert.equal(env.journalHeadHash,doc.finish.journalHash);assert.equal(env.stateHash,doc.finish.postStateHash);
      }else{
        const restored=commitAndVerify(native,cold,afterDeploy,own,options[0],deploy);
        doc.finish=restored.receipt;env=restored.env;
      }
      saveVerifiedPosition(cold.engine,env,checkpoint);
    }
    assert.equal(doc.finish.proposalHash,hash(options[0]));
    menu=native.menu(env);await saveDecisionSpace(spaces,env,menu);
    if(menu.side===own.side){keepOwnFollowup(doc,parent.journalHash,deploy,doc.finish,describeMenu(menu),limit,'same_seat_continues');return;}
  }
  const g=doc.group??={...describeMenu(menu),placement:deploy.journalHash,parent:env.journalHeadHash,state:env.stateHash,receipts:[]};
  assert.equal(g.parent,env.journalHeadHash);assert.equal(g.menuHash,menu.space.legalSpaceHash);
  const prefix=doc.finish?[deploy,doc.finish]:[deploy];
  function saveReplies(receipt){
    writeJson(pathFor(key),doc);
    if(receipt){
      registerOpeningGroup(parent,prefix,g,[receipt]);
      if(entry.autonomous)queueJointReplyPairs(key);
    }
  }
  doc.status='searching';saveReplies();
  const previously=checkGroup({receipts:[deploy,doc.finish]},g,!doc.finish).replies;
  const accepted=new Set(previously.map(r=>r.action));
  const old=new URL('original-opening-replies.public.json',match);
  const samples=[opening.observed.receipts[2],opening.alternative.receipts[2],...(fs.existsSync(old)?Object.values(read(old).groups).flatMap(x=>x.receipts):[])];
  const candidates=replyOptions(menu,entry.autonomous?[]:samples);
  for(const [id,p] of candidates){
    if(accepted.size>=limit)break;
    if(accepted.has(id))continue;
    const checked=native.engine.preview({envelope:env,seatAuthority:native.auth[menu.side],proposal:p});
    if(!checked.ok){
      assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(checked.error?.code??checked.reason),JSON.stringify(checked.error));continue;
    }
    if(checked.preview.core.result.chancePending)continue;
    const r=commitAndVerify(native,cold,env,menu,checked.preview.core.proposal,doc.finish??deploy);
    assert.equal(r.receipt.proposalHash,id);
    saveVerifiedPosition(cold.engine,r.env,new URL('original-opening-reply-positions/'+r.receipt.journalHash+'.deflate',match));
    g.receipts.push(r.receipt);accepted.add(id);saveReplies(r.receipt);
    console.log(deploy.action.pieceId,key.slice(0,12),r.receipt.postStateRevision,r.receipt.action.actionType,r.receipt.journalHash);
  }
  if(entry.autonomous){
    const {families,openDomains}=deploymentFamilies(menu.space);
    const familiesHash=hash(families.map(({domain,edge})=>[domain.domainId,edge.segmentId]));
    const batch=g.automatic??={version:1,parent:env.journalHeadHash,menu:menu.space.legalSpaceHash,familiesHash,openDomains,attempts:[]};
    assert.equal(batch.version,1);assert.equal(batch.parent,env.journalHeadHash);
    assert.equal(batch.menu,menu.space.legalSpaceHash);assert.equal(batch.familiesHash,familiesHash);
    while(families.length&&batch.attempts.length<limit){
      const {row,receipt:r}=evaluateAutomaticPlacement({families,ordinal:batch.attempts.length,sequence:nextDeploymentSequence(batch.attempts),native,cold,env,menu,
        checkpoints:new URL('original-opening-reply-positions/',match)});
      if(r){
        signedEdge(r,doc.finish??deploy);
        if(!g.receipts.some(known=>known.journalHash===r.journalHash))g.receipts.push(r);
      }
      batch.attempts.push(row);saveReplies(r);
    }
  }
  doc.budgetChecked=Math.max(doc.budgetChecked??0,limit);doc.nominated=candidates.size;doc.status='open';writeJson(pathFor(key),doc);
  if(spatial)widenOriginalReplies({group:g,env,menu,native,cold,prior:doc.finish??deploy,limit:spatial,
    persist:saveReplies,positions:new URL('original-opening-reply-positions/',match),verify:signedEdge});
  registerOpeningGroup(parent,prefix,g);
  if(entry.autonomous)queueJointReplyPairs(key);
  tableOpeningReplies(opening.binding,opening.sourceJournal,[entry]);
}

const entryRequests=new URL('entry-coverage-requests/',store);
function entryLine(action,head){
  const index=read(new URL('index.public.json',store));
  const source=index.actions[action];assert(source?.autonomous);assert.equal(index.parent,head.journalHash);assert.equal(index.binding,head.matchBindingHash);
  const deploy=read(new URL(action+'.json',store));signedEdge(deploy,head);assert.equal(deploy.journalHash,source.journal);
  const [line]=tableOpeningReplies(index.binding,index.parent,[{receipt:deploy}],{entryCoverage:true});
  assert(line?.group,'The original opponent menu is required');
  const {parent,menuHash,entryCoverage}=line.group;
  return {action,placement:deploy.journalHash,parent,menu:menuHash,coverage:entryCoverage};
}
function entryTarget(line){
  return {action:line.action,placement:line.placement,parent:line.parent,menu:line.menu,families:line.coverage.generatedEntries};
}
export function registerEntryCoverage(actions,rounds){
  assert(Number.isSafeInteger(rounds)&&rounds>0&&actions.length>0&&actions.length<=2&&new Set(actions).size===actions.length);
  assert(actions.every(a=>/^[a-f0-9]{64}$/.test(a)));
  const head=read(new URL('steps/2.json',match)).receipt;
  const targets=[...actions].sort().map(a=>entryTarget(entryLine(a,head)));
  const request={version:1,root:head.journalHash,binding:head.matchBindingHash,rounds,targets};
  const id=hash(request),file=new URL(id+'.json',entryRequests);
  fs.mkdirSync(entryRequests,{recursive:true});
  if(fs.existsSync(file))assert.deepEqual(read(file),request);else writeJson(file,request,{flush:true});
  return id;
}
export function entryCoverageProgress(id){
  assert(/^[a-f0-9]{64}$/.test(id));
  const request=read(new URL(id+'.json',entryRequests)),head=read(new URL('steps/2.json',match)).receipt;
  assert.equal(hash(request),id);assert.equal(request.version,1);
  assert.equal(request.root,head.journalHash);assert.equal(request.binding,head.matchBindingHash);
  const lines=request.targets.map(target=>{
    const line=entryLine(target.action,head);assert.deepEqual(entryTarget(line),target);
    const c=line.coverage,limit=request.rounds*target.families;assert(Number.isSafeInteger(limit));
    const status=c.totalEntries>0&&c.witnessedEntries===c.totalEntries?'entries_witnessed':
      !target.families?'no_generated_entries':c.attempts>=limit?'budget_exhausted':'pending';
    return {...line,limit,status};
  });
  return {id,root:request.root,binding:request.binding,lines};
}
function pendingEntryLine(progress,throughBudget=false){
  return progress.lines.filter(line=>line.status==='pending'||(throughBudget&&line.status==='entries_witnessed'&&
    line.coverage.attempts<line.limit&&line.coverage.generatedEntries>0)).sort((a,b)=>a.coverage.attempts-b.coverage.attempts||
    a.coverage.witnessedEntries-b.coverage.witnessedEntries||a.action.localeCompare(b.action))[0];
}
function entryGoalIds(){
  if(!fs.existsSync(entryRequests))return [];
  return fs.readdirSync(entryRequests).filter(f=>/^[a-f0-9]{64}\.json$/.test(f)).sort().map(f=>f.slice(0,64));
}
export function entryCoverageBudgets(){
  return entryGoalIds().map(id=>{
    const {lines}=entryCoverageProgress(id);
    return {id,lines:lines.map(({action,parent,limit,status,coverage:c})=>({action,parent,limit,status,
      units:c.witnessedDeployDomains,totalUnits:c.totalDeployDomains,entries:c.witnessedEntries,totalEntries:c.totalEntries,attempts:c.attempts,
      rejected:c.domains.flatMap(d=>d.edges).reduce((total,e)=>total+e.rejected,0),positionCoverageComplete:c.positionCoverageComplete}))};
  });
}
export function nextEntryCoverageJob(){
  for(const id of entryGoalIds()){
    if(pendingEntryLine(entryCoverageProgress(id)))return id;
  }
  return null;
}
async function advanceEntryCoverage(id,steps=Infinity,throughBudget=false){
  const rooms={};
  let reconciled=false;
  while(steps>0){
    const lock=new DatabaseSync(fileURLToPath(new URL('reply-writer.sqlite',store)));
    try{
      try{lock.exec('BEGIN IMMEDIATE');}catch(e){
        if((e.errcode&255)!==5)throw e;await new Promise(resolve=>setTimeout(resolve,2000));continue;
      }
      const progress=entryCoverageProgress(id);
      if(!reconciled){
        // The attempt ledger can reach disk before its continuation request.
        const recovered=reconcileOpeningReplyRequests(new Set(progress.lines.map(line=>line.placement)));
        if(recovered.created.length)console.log(JSON.stringify({id,recovered:recovered.created}));
        for(const line of progress.lines)queueJointReplyPairs(line.action);
        reconciled=true;
      }
      const line=pendingEntryLine(progress,throughBudget);
      if(!line)return progress;
      const before=line.coverage.attempts,through=Math.min(line.limit,before+2,before+steps);
      // Let any other writer resume the same native cursor between these small paired batches.
      await run(line.action,through,0,true,rooms,false);
      const done=packetFor(line.action).group.automatic.attempts.length;assert(done>before,'Entry pass did not advance the native sampler');
      steps-=done-before;
      console.log(JSON.stringify({id,placement:line.placement,attempts:done,through}));
    }finally{lock.close();}
  }
  return entryCoverageProgress(id);
}

async function runEntryCommand(entryArgs){
  let id,steps=Infinity,throughBudget=false;
  if(entryArgs[0].startsWith('--entry-rounds=')){
    assert(/^--entry-rounds=[1-9]\d*$/.test(entryArgs[0])&&entryArgs.slice(1).every(v=>/^--placement=[a-f0-9]{64}$/.test(v)));
    id=registerEntryCoverage(entryArgs.slice(1).map(s=>s.slice(12)),Number(entryArgs[0].slice(15)));
  }else{
    assert(/^--entry-goal=[a-f0-9]{64}$/.test(entryArgs[0]));
    const options=entryArgs.slice(1),limits=options.filter(v=>/^--entry-steps=[1-9]\d*$/.test(v));
    assert(new Set(options).size===options.length&&limits.length<=1);
    assert(options.every(v=>v==='--through-budget'||limits.includes(v)));
    if(limits[0]){steps=Number(limits[0].slice(14));assert(Number.isSafeInteger(steps));}
    throughBudget=options.includes('--through-budget');
    id=entryArgs[0].slice(13);
  }
  console.log('Original opponent entry coverage',id);
  const done=await advanceEntryCoverage(id,steps,throughBudget);
  console.log(JSON.stringify(done.lines.map(l=>({parent:l.parent,witnessed:l.coverage.witnessedEntries,total:l.coverage.totalEntries,
    attempts:l.coverage.attempts,status:l.status}))));
}
async function runReplyCommand(args){
  if(args.length===1&&args[0]==='--joint-pairs'){
    console.log(JSON.stringify({pairs:queueJointReplyPairs()}));return;
  }
  const targets=[...new Set(args.filter(v=>v.startsWith('--placement=')).map(v=>v.slice(12)))];
  const budget=args.find(v=>v.startsWith('--replies='))?.slice(10)??'2';
  const spatial=Number(args.find(v=>v.startsWith('--spatial='))?.slice(10)??0);
  const fresh=Number(args.find(v=>v.startsWith('--unopened='))?.slice(11)??0);
  const allCurrent=args.includes('--all-current'),savedBatch=args.filter(s=>s.startsWith('--opening-set='));
  assert(savedBatch.length<=1&&!(allCurrent&&savedBatch.length));
  assert(args.every(x=>x==='--auto-only'||x==='--all-current'||/^(--(?:placement|opening-set)=[a-f0-9]{64}|--(?:replies|spatial|unopened)=[1-9]\d*)$/.test(x)));
  assert(Number.isSafeInteger(Number(budget))&&Number.isSafeInteger(spatial)&&Number.isSafeInteger(fresh));
  const frozen=allCurrent||savedBatch.length>0;
  assert(!frozen||!fresh);assert(!(fresh||frozen)||!targets.length&&!spatial&&!args.includes('--auto-only'));
  const batch=frozen?openingReplyBatch(savedBatch[0]?.slice('--opening-set='.length)):null;
  const allowed=batch?new Set(batch.placements.map(p=>p.action)):null;
  const rooms={},available=allowed?.size??(fresh||targets.length||1);
  if(batch)console.log('Opening reply batch',batch.id,'registered placements',available);
  // Keep a slow spatial sweep at comparable depths on the selected original placements.
  const rotations=spatial>0&&targets.length>1?new Set(targets):null;
  const tried=key=>packetFor(key)?.group?.spatialWidening?.attempts.length??0;
  for(let i=0;rotations?rotations.size>0:i<available;){
    const lock=new DatabaseSync(fileURLToPath(new URL('reply-writer.sqlite',store)));
    try{
      try{lock.exec('BEGIN IMMEDIATE');}catch(e){
        if((e.errcode&255)!==5)throw e;if(!batch&&!targets.length)break;
        await new Promise(resolve=>setTimeout(resolve,2500));continue;
      }
      let key=fresh||batch?unopenedReplyPlacement(i%3!==2,allowed):targets[i],through=spatial;
      if(rotations){
        const ranked=[...rotations].map(key=>({key,count:tried(key)})).sort((a,b)=>a.count-b.count);
        key=ranked[0].key;through=Math.min(spatial,ranked[0].count+4);
      }
      if((fresh||batch)&&!key)break;
      await run(key,Number(budget),through,args.includes('--auto-only'),rooms,Boolean(fresh||batch));
      if(batch){allowed.delete(key);const packet=packetFor(key);console.log('First reply',key,packet?.status,packet?.group?.receipts.length??0);}
      if(rotations){
        const count=tried(key);
        if(count<through||count>=spatial)rotations.delete(key);
      }else i++;
    }finally{lock.close();}
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args[0]?.startsWith('--entry-rounds=')||args[0]?.startsWith('--entry-goal='))await runEntryCommand(args);
  else await runReplyCommand(args);
}
