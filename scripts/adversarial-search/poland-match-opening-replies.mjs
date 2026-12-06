import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {openingReplyRoots} from './poland-original-spatial-budget.mjs';
import {formationReplyPrefix,openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {originalReplyProgress,replyTask,requestOriginalReply} from './poland-opening-reply-requests.mjs';
import {deepestOriginalDescendants,originalGraph} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader} from './poland-equipped-history.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';

const match=new URL('equipped-match/',directory);
const read=file=>JSON.parse(fs.readFileSync(file));
const packetFor=t=>new URL(t.route==='table'?'original-table-deployment/'+t.action+'.replies.json':'original-opening-replies.public.json',match);
const deploys=t=>new Map(t.group.receipts.filter(r=>r.action.actionType==='deploy').map(r=>[openingReplyInput(r),r]));

export function nextSharedDeployment(roots=openingReplyRoots(),graph=originalGraph()?.data,skip=new Set()){
  if(!graph)return null;
  const lines=new Map(Object.values(graph.openingReplyMenus??{}).flat().flatMap(m=>m.replies.map(r=>[r.receipt,r.line])));
  const byRoot=new Map(roots.map(t=>[t.parent,deploys(t)])),proposals=[];
  for(const target of roots){
    if(skip.has(target.parent))continue;
    assert.equal(target.binding,graph.binding);assert.equal(target.root,graph.root);
    const trials=target.group.sharedDeployments??[];
    const unfinished=trials.find(t=>t.status==='verified'&&!t.tasks);
    if(unfinished)return {target,unfinished};
    const seen=new Set(trials.map(t=>t.input)),here=byRoot.get(target.parent),options=new Map();
    for(const source of roots){
      const inputs=byRoot.get(source.parent);
      if(source.action===target.action||source.group.side!==target.group.side)continue;
      const common=[...here.keys()].filter(k=>inputs.has(k)).length;
      for(const [input,receipt] of inputs){
        if(here.has(input)||seen.has(input)||!lines.has(receipt.journalHash))continue;
        const line=lines.get(receipt.journalHash);
        let option=options.get(input);
        if(option&&common>option.common)continue;
        if(!option||common<option.common)option={target,input,common,gain:0,terminal:false,hand:0};
        option.gain++;
        if(!option.source||Number(Boolean(line?.terminal))>Number(option.terminal)||
          Boolean(line?.terminal)===option.terminal&&(line?.hand??0)>option.hand){
          Object.assign(option,{source,receipt,terminal:Boolean(line?.terminal),hand:line?.hand??0});
        }
        options.set(input,option);
      }
    }
    proposals.push(...options.values());
  }
  proposals.sort((a,b)=>a.common-b.common||b.gain-a.gain||Number(b.terminal)-Number(a.terminal)||b.hand-a.hand||
    a.target.action.localeCompare(b.target.action)||a.input.localeCompare(b.input));
  return proposals[0]??null;
}

export function nextMatchedReplyLine(roots=openingReplyRoots()){
  const states=new Map(),lines=[];
  const state=task=>{
    if(!states.has(task))states.set(task,originalReplyProgress(task));
    return states.get(task);
  };
  for(const target of roots)for(const t of target.group.sharedDeployments??[]){
    if(!t.tasks)continue;
    assert.equal(t.tasks.target,replyTask(target.binding,target.root,target.placement,t.reply));
    assert.equal(t.tasks.source,replyTask(target.binding,target.root,t.sourcePlacement,t.sourceReply));
    const a=state(t.tasks.target),b=state(t.tasks.source);
    for(const [own,peer] of [[a,b],[b,a]]){
      if(!['queued','waiting_for_budget'].includes(own.status))continue;
      lines.push({task:own.task,peerTerminal:peer.status==='terminal',ownHand:own.revision??0,peerHand:peer.revision??0});
    }
  }
  lines.sort((a,b)=>Number(b.peerTerminal)-Number(a.peerTerminal)||b.peerHand-a.peerHand||a.ownHand-b.ownHand||a.task.localeCompare(b.task));
  return lines[0]??null;
}
// A reply task keeps its original receipt chain. A gap may have a different,
// signed descendant in the published graph that the worker can deepen.
export function formationReplyContinuation(root,reply){
  const task=replyTask(root.binding,root.root,root.placement,reply.journalHash);
  let state=originalReplyProgress(task),kind='reply';
  if(state.recovery?.latestReceipt>state.recovery?.verifiedThrough){
    const graph=originalGraph();
    graph.deepestHeads??=deepestOriginalDescendants(graph.data);
    const head=graph.deepestHeads.get(reply.journalHash),link=graph.parents.get(head?.journal);
    const ref=/^original-score-lines\/([a-f0-9]{64})\/\d+\.json$/.exec(link?.edge.ref??'');
    if(head?.hand>state.revision&&ref&&fs.existsSync(new URL('original-graph-requests/'+ref[1]+'.json',match))){
      const req=originalChoiceRequest(ref[1]);assert.equal(req.root,root.root);
      let ancestor=req.receipt.journalHash;
      while(ancestor&&ancestor!==reply.journalHash)ancestor=graph.parents.get(ancestor)?.p.journal;
      if(ancestor){state=originalChoiceStatus(req);kind='choice';}
    }
  }
  return {root:root.root,placement:root.placement,reply:reply.journalHash,task,runTask:state.task,kind,status:state.status,
    gap:state.recovery?.latestReceipt>state.recovery?.verifiedThrough,hand:state.revision??reply.postStateRevision};
}

// Choose the shallower side of a controlled formation comparison. Both replies
// must already have their own native receipts under their respective openings.
export function nextFormationReplyLine(roots=openingReplyRoots(),budget='depth'){
  assert(['coverage','depth'].includes(budget));
  const paths=new Map(),options=[],progress=new Map();
  for(const root of roots){
    const keys=formationReplyPrefix(root.prefix);if(!keys)continue;
    const key=keys.path+'/'+root.group.side;
    if(!paths.has(key))paths.set(key,[]);
    paths.get(key).push({root,shape:keys.shape});
  }
  function candidate(root,reply){
    if(!progress.has(reply.journalHash))progress.set(reply.journalHash,formationReplyContinuation(root,reply));
    return progress.get(reply.journalHash);
  }
  for(const placements of paths.values()){
    if(new Set(placements.map(p=>p.shape)).size<2)continue;
    const inputs=new Map();
    for(const {root,shape} of placements){
      for(const reply of root.group.receipts){
        const input=openingReplyInput(reply);
        if(!inputs.has(input))inputs.set(input,[]);
        inputs.get(input).push({root,shape,reply});
      }
    }
    for(const [input,peers] of inputs)for(const a of peers)for(const b of peers){
      if(a.shape===b.shape)continue;
      const own=candidate(a.root,a.reply),peer=candidate(b.root,b.reply);
      if(own.gap||!['queued','waiting_for_budget'].includes(own.status)||['referee_rejected','terminal_pending_ruling'].includes(peer.status))continue;
      if(['running','initializing'].includes(peer.status)&&own.hand>=peer.hand)continue;
      options.push({own,peer,input,deploy:a.reply.action.actionType==='deploy'});
    }
  }
  // Give unstarted replies a turn even while a deeper pair keeps advancing.
  options.sort((a,b)=>(budget==='coverage'?a.own.hand-b.own.hand:0)||Number(b.peer.status==='terminal')-Number(a.peer.status==='terminal')||
    Math.max(b.own.hand,b.peer.hand)-Math.max(a.own.hand,a.peer.hand)||
    a.own.hand-b.own.hand||Number(b.deploy)-Number(a.deploy)||a.own.task.localeCompare(b.own.task));
  const pair=options[0];
  if(!pair)return null;
  for(const branch of [pair.own,pair.peer]){
    assert.equal(requestOriginalReply(branch)?.task,branch.task);
  }
  return {task:pair.own.runTask,kind:pair.own.kind,peer:pair.peer.runTask,peerKind:pair.peer.gap?null:pair.peer.kind,hand:pair.own.hand,peerHand:pair.peer.hand,
    input:pair.input,placement:pair.own.placement,peerPlacement:pair.peer.placement,budget};
}

function register(target,trial,save){
  const task=(placement,reply)=>{
    const result=requestOriginalReply({root:target.root,placement,reply});
    assert(result?.task);return result.task;
  };
  trial.tasks={source:task(trial.sourcePlacement,trial.sourceReply),target:task(target.placement,trial.reply)};
  save();
}
function applyCandidate(plan,group,save,rooms){
  const {target,source,receipt,input}=plan;
  assert.equal(group.parent,target.parent);
  const prior=target.prefix.at(-1);
  signedEdge(receipt,source.prefix.at(-1));assert.equal(openingReplyInput(receipt),input);
  assert.equal(target.binding,source.binding);assert.equal(target.root,source.root);assert.notEqual(target.placement,source.placement);
  rooms.native??=restoreEquippedPolandRoom().room;
  rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
  rooms.root??=createEquippedReplayReader(rooms.cold).at(target.prefix[0].preStateRevision);
  const root=rooms.root;assert.equal(root.journalHeadHash,target.root);
  const prefix=rooms.cold.engine.replay({initialEnvelope:root,journal:target.prefix});
  assert(prefix.ok,JSON.stringify(prefix.error));assert.equal(prefix.appliedCount,target.prefix.length);
  const env=prefix.envelope;assert.equal(env.journalHeadHash,target.parent);assert.equal(env.stateHash,prior.postStateHash);
  rooms.study??=studyFor(root,{},rooms.native);
  const study=rooms.study,menu=study.menu(env);
  assert.equal(menu.side,group.side);assert.equal(menu.space.legalSpaceHash,group.menuHash);
  const trial={input,sourcePlacement:source.placement,sourceParent:source.parent,sourceReply:receipt.journalHash,
    sourceAction:source.action,scannedGain:plan.common===0?plan.gain:0,previouslyShared:plan.common,pairsAtThatCount:plan.gain};
  const proposal=receipt.proposal;
  if(!menu.space.parameterDomains.some(d=>d.domainId===proposal.domainId&&d.actionType==='deploy'&&d.pieceId===receipt.action.pieceId)){
    Object.assign(trial,{status:'unavailable',reason:'domain_missing'});
  }else{
    const v=study.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal});
    if(!v.ok){
      const reason=v.error?.code??v.reason;
      assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(reason),JSON.stringify(v.error));
      Object.assign(trial,{status:'rejected',reason});
    }else if(v.preview.core.result.chancePending)trial.status='chance_pending';
    else{
      const r=commitOriginalSample(study,env,menu,proposal,'shared-opening-'+target.parent+'-'+input,v.preview);
      signedEdge(r,prior);assert.equal(r.legalSpaceHash,group.menuHash);assert.equal(openingReplyInput(r),input);
      assert.deepEqual(r.proposal,receipt.proposal);assert.equal(r.postStateHash,v.preview.core.result.postStateHash);
      const cold=rooms.cold.engine.replay({initialEnvelope:env,journal:[r]});
      assert(cold.ok,JSON.stringify(cold.error));assert.equal(cold.appliedCount,1);
      assert.equal(cold.envelope.journalHeadHash,r.journalHash);assert.equal(cold.envelope.stateHash,r.postStateHash);
      saveVerifiedPosition(rooms.cold.engine,cold.envelope,new URL('original-opening-reply-positions/'+r.journalHash+'.deflate',match));
      assert(!group.receipts.some(old=>openingReplyInput(old)===input));
      group.receipts.push(r);Object.assign(trial,{status:'verified',reply:r.journalHash});
    }
  }
  (group.sharedDeployments??=[]).push(trial);save();
  if(trial.status==='verified')register(target,trial,save);
  return trial;
}

async function run(budget){
  const rooms={},busy=new Set();
  for(let n=0;n<budget;){
    const first=nextSharedDeployment(undefined,undefined,busy);if(!first)break;
    const t=first.target,table=t.route==='table';
    const lock=new DatabaseSync(fileURLToPath(new URL(table?'original-table-deployment/reply-writer.sqlite':'original-opening-reply-writer.sqlite',match)));
    try{
      try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)!==5)throw e;busy.add(t.parent);continue;}
      // The table writer or another budget worker may have filled this gap before we obtained its lock.
      const roots=openingReplyRoots(),skip=new Set(roots.filter(s=>s.parent!==t.parent).map(s=>s.parent));
      const active=nextSharedDeployment(roots,undefined,skip);if(!active){busy.add(t.parent);continue;}
      const file=packetFor(t),doc=read(file),group=table?doc.group:doc.groups[t.route],save=()=>writeJson(file,doc,{flush:true});
      assert.equal(group.parent,t.parent);assert.equal(group.placement,t.placement);
      if(active.unfinished){
        const trial=group.sharedDeployments.find(s=>s.input===active.unfinished.input);
        register(t,trial,save);
      }else{
        const trial=applyCandidate(active,group,save,rooms);
        console.log('matched opening input',t.action,trial.input,trial.status,trial.reply??trial.reason??'');
      }
      n++;
    }finally{lock.close();}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const args=process.argv.slice(2);assert(args.length===1&&/^--budget=[1-9]\d*$/.test(args[0]));
  const budget=Number(args[0].slice(9));assert(Number.isSafeInteger(budget));await run(budget);
}
