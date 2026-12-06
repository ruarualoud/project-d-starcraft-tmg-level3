import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {keepActionSpec,persistedActionLabels,isPlayerAction,pendingPlayerActions} from './poland-revised-action-inputs.mjs';
import {revisedSearchTree} from './poland-revised-search-values.mjs';
import {certifyRevisedMenu,publishRevisedValuesIfIdle} from './poland-revised-search-menus.mjs';
import {select} from './poland-policy.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {saveVerifiedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {restorePhotonRevisionRoom} from './poland-equipped-room.mjs';
import {isRequestedOpening} from './poland-release-profile.mjs';
import {archiveFirstReply,archivedFirstReply,photonFolder,photonSourceAt,photonRevisionScene,photonRevisionAnchor,photonRevisionReceipt,photonContinuationStatus,openingReplySpec} from './poland-photon-source-evidence.mjs';

const folder=new URL('paired-continuations/',photonFolder);
const file=(label,path)=>new URL(label+'/'+path,folder);
const json=file=>JSON.parse(fs.readFileSync(file));
const scene=(label,hand)=>photonRevisionScene('q'+(label??'')+hand);
function roster(){
  const all=fs.readdirSync(folder);
  const source=['ownentry',...all.filter(isRequestedOpening).sort()].flatMap(label=>{
    const h=photonContinuationStatus(label);if(!h)return [];
    for(let hand=4;hand<=h.hand;hand++){
      const ref=photonRevisionReceipt(hand,label);
      if(ref.applyingSeatKey==='player2')return [{label,ref,opening:photonRevisionReceipt(3,label)}];
    }
    return [];
  });
  const forks=persistedActionLabels().map(label=>({spec:openingReplySpec(label),head:photonContinuationStatus(label)}));
  return {source,forks};
}
function candidates(menu,original,index){
  if(menu.proposals)return menu.proposals.map(p=>p.proposal);
  const p=original.proposal,geom=p.parameters;
  if(original.action.actionType!=='deploy'||!geom?.path?.length)return [];
  // Translate the complete formation. The original referee resolves table side, entry and range.
  const proposals=[],distance=2000*(1+Math.floor(index/4));
  for(const sign of [1,-1])for(const axis of ['xMilliInches','yMilliInches'])for(const along of [sign,-sign,0]){
    const shift=v=>({...v,[axis]:v[axis]+sign*distance});
    proposals.push({...p,parameters:{...geom,entryAlongEdgeMilliInches:geom.entryAlongEdgeMilliInches+along*distance,
      path:geom.path.map(shift),placements:(geom.placements??[]).map(shift)}});
  }
  return proposals;
}
function propose(room,src,existing){
  const at=src.ref.preStateRevision,env=photonRevisionAnchor(room,scene(src.label,at));
  assert.equal(env.journalHeadHash,src.ref.previousJournalHash);
  const study=studyFor(env,{},room),d=study.menu(env),menu=endingMenu(study,env,d);
  assert.equal(d.side,'player2');assert.equal(d.space.legalSpaceHash,src.ref.legalSpaceHash);
  if(!menu.menu.covered)return null;
  const used=new Set([src.ref.proposalHash,...existing.map(f=>f.spec.action)]);
  for(const p of candidates(menu,src.ref,existing.length)){
    const preview=study.engine.preview({envelope:env,seatAuthority:study.auth.player2,proposal:p});
    if(!preview.ok)continue;
    const core=preview.preview.core,action=core.proposalHash;
    if(used.has(action))continue;
    const label='r'+hash([env.matchBindingHash,env.journalHeadHash,action])+'x';
    const spec={label,sourceLabel:src.label,at,parent:env.journalHeadHash,state:env.stateHash,binding:env.matchBindingHash,
      opening:src.opening.journalHash,rank:existing.length+1,side:d.side,kind:core.action.actionType,unit:core.action.pieceId??null,
      legalSpace:d.space.legalSpaceHash,action,ruleAction:hash(core.action),proposal:core.proposal,trainingTruth:false};
    return keepActionSpec(spec);
  }
  return null;
}

function advance(room,cold,spec){
  const label=spec.label,status=photonContinuationStatus(label),hand=status?.hand??spec.at;
  const currentLabel=status?label:spec.sourceLabel;
  const env=photonRevisionAnchor(cold,scene(currentLabel,hand));
  if(env.state.gameOver)return false;
  const study=studyFor(env,{},room),d=study.menu(env),trace=[];
  for(let i=1;i<=hand;i++){
    const r=photonRevisionReceipt(i,currentLabel);
    trace.push({round:r.preGameClock.round,side:r.applyingSeatKey,type:r.action.actionType,events:r.events});
  }
  const step=file(label,'steps/'+(hand+1)+'.json');
  let r;
  if(fs.existsSync(step))r=json(step);
  else{
    const p=status?select(study,env,d,trace):spec.proposal;
    r=study.commit(env,d,p,'opening-opponent-'+env.journalHeadHash+'-'+hash(p)).receipt;
  }
  if(!status){
    assert.equal(r.proposalHash,spec.action);assert.deepEqual(r.proposal,spec.proposal);
    assert.equal(hash(r.action),spec.ruleAction);assert.equal(r.legalSpaceHash,spec.legalSpace);assert.equal(r.applyingSeatKey,spec.side);
    if(spec.chancePending!==undefined)assert.equal(!!r.chanceReveal,spec.chancePending);
    if(spec.after)assert.equal(r.postStateHash,spec.after);
  }
  assert.equal(r.previousJournalHash,env.journalHeadHash);assert.equal(r.matchBindingHash,spec.binding);
  assert.equal(r.preStateHash,env.stateHash);assert.equal(r.postStateRevision,hand+1);assert(!r.manualAdjudication);
  const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
  const next=replay.envelope;assert.equal(next.stateHash,r.postStateHash);assert.equal(next.journalHeadHash,r.journalHash);
  if(!status)archiveFirstReply(r);
  if(!fs.existsSync(step))writeJson(step,r,{flush:true});
  saveVerifiedPosition(cold.engine,next,file(label,'positions/'+(hand+1)+'.deflate'));
  const s=next.state,terminal=!!s.gameOver;
  writeJson(file(label,'status.public.json'),{label,binding:spec.binding,sharedParent:spec.parent,choice:status?.choice??r.journalHash,
    hand:hand+1,journal:r.journalHash,state:r.postStateHash,round:s.round,phase:s.phase,scores:s.scores,terminal,
    winner:terminal?terminalOutcome({terminal,winner:s.winner,scores:s.scores},r.events):null,
    independentlyReplayed:true,optimalPlayProved:false,trainingTruth:false},{flush:true});
  assert.equal(photonRevisionReceipt(hand+1,label).journalHash,r.journalHash);
  console.log(label.slice(0,12),hand+1,r.applyingSeatKey,r.action.actionType,r.journalHash.slice(0,12));
  return true;
}

// A lost first-step confirmation cannot be regenerated with its old random id.
// Preserve the old metadata and re-attest only a leaf with the identical state.
function recoverFirstReply(room,cold,spec){
  const status=json(file(spec.label,'status.public.json')),first=spec.at+1;
  assert.equal(status.label,spec.label);assert.equal(status.binding,spec.binding);assert.equal(status.sharedParent,spec.parent);
  assert(status.hand>=first&&status.independentlyReplayed&&/^[a-f0-9]{64}$/.test(status.choice));
  const env=photonRevisionAnchor(cold,scene(spec.sourceLabel,spec.at));
  assert.equal(env.journalHeadHash,spec.parent);assert.equal(env.stateHash,spec.state);assert.equal(env.matchBindingHash,spec.binding);
  const study=studyFor(env,{},room),d=study.menu(env);
  assert.equal(d.space.legalSpaceHash,spec.legalSpace);assert.equal(d.side,spec.side);
  const step=file(spec.label,'steps/'+first+'.json'),position=file(spec.label,'positions/'+first+'.deflate');
  const recovery=file(spec.label,'first-reissue.public.json'),pending=fs.existsSync(recovery)?json(recovery):null;
  if(pending){const {digest,...v}=pending;assert.equal(hash(v),digest);assert.equal(v.label,spec.label);}
  const existing=fs.existsSync(step)?json(step):null;
  const r=existing??pending?.receipt??archivedFirstReply(status.choice)??study.commit(env,d,spec.proposal,'opening-opponent-'+spec.parent+'-'+spec.action).receipt;
  const historical=pending?.historical??status,changed=r.journalHash!==historical.choice;
  if(changed){
    assert(historical.choice===historical.journal&&historical.hand===first&&!r.chanceReveal);
    assert.equal(historical.state,r.postStateHash);
    assert(status.choice===historical.choice||status.choice===r.journalHash);
    if(!pending||status.choice===historical.choice){
      assert(!existing||pending?.receipt.journalHash===r.journalHash);
      assert.equal(status.hand,first);
      assert(!fs.readdirSync(file(spec.label,'steps/')).some(n=>/^[0-9]+\.json$/.test(n)&&Number(n.split('.')[0])>first));
      for(const label of persistedActionLabels()){
        const child=openingReplySpec(label);
        assert(child.sourceLabel!==spec.label&&child.parent!==historical.journal,'Cannot replace a parent of a signed or requested descendant');
      }
    }
    if(pending)assert.equal(pending.receipt.journalHash,r.journalHash);
  }else assert.equal(r.journalHash,status.choice);
  assert.equal(r.postStateRevision,first);assert.equal(r.previousJournalHash,spec.parent);
  assert.equal(r.proposalHash,spec.action);assert.equal(hash(r.action),spec.ruleAction);assert.deepEqual(r.proposal,spec.proposal);
  if(spec.after)assert.equal(r.postStateHash,spec.after);
  if(status.hand===first){assert.equal(status.journal,status.choice);assert.equal(status.state,r.postStateHash);}
  const check=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(check.ok,JSON.stringify(check.error));
  assert.equal(check.appliedCount,1);assert.equal(check.envelope.journalHeadHash,r.journalHash);assert.equal(check.envelope.stateHash,r.postStateHash);
  if(changed&&!pending){
    const v={label:spec.label,reason:'previous_receipt_unavailable',historical:status,receipt:r,trainingTruth:false};
    writeJson(recovery,{...v,digest:hash(v)},{flush:true});
  }
  let prior;
  try{prior=readVerifiedPosition(cold.engine,cold.initial,r,position);}
  catch(error){
    if(!['Z_DATA_ERROR','Z_BUF_ERROR'].includes(error.code)&&!(error instanceof SyntaxError))throw error;
    const bytes=fs.readFileSync(position),digest=createHash('sha256').update(bytes).digest('hex');
    const backup=new URL(position.href+'.unreadable-'+digest);
    if(!fs.existsSync(backup))fs.writeFileSync(backup,bytes,{flag:'wx',flush:true});
    assert(fs.readFileSync(backup).equals(bytes));
  }
  if(!prior){
    const replacement=new URL(position.href+'.replayed-'+randomUUID());
    saveVerifiedPosition(cold.engine,check.envelope,replacement);
    assert(readVerifiedPosition(cold.engine,cold.initial,r,replacement));fs.renameSync(replacement,position);
  }
  if(!fs.existsSync(step))writeJson(step,r,{flush:true});
  archiveFirstReply(r);
  assert.equal(json(step).journalHash,r.journalHash);assert(readVerifiedPosition(cold.engine,cold.initial,r,position));
  if(changed&&status.choice!==r.journalHash){
    writeJson(file(spec.label,'status.public.json'),{...status,choice:r.journalHash,journal:r.journalHash,
      unavailablePriorReceipt:historical.journal},{flush:true});
  }
  assert.equal(photonRevisionReceipt(first,spec.label).journalHash,r.journalHash);
  console.log('Verified first reply and checkpoint',spec.label,first,r.journalHash,changed?'re-attested from '+historical.choice:'original');
}
export function advanceRevisedReplyThrough(room,cold,spec,through){
  assert(Number.isSafeInteger(through)&&through>spec.at);
  const lock=new DatabaseSync(fileURLToPath(new URL('opening-replies-writer.sqlite',folder)));
  let advanced=false;
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(error){if((error.errcode&255)===5)return false;throw error;}
    for(;;){
      const status=photonContinuationStatus(spec.label);
      if(status?.hand>=through||status?.terminal)break;
      assert(advance(room,cold,spec),'The continuation checkpoint and referee disagree on whether the game is over');
      advanced=true;
    }
  }finally{lock.close();}
  if(advanced)publishRevisedValuesIfIdle(0);
  return true;
}

// Expand every concrete input licensed by the native menu, up to this batch's budget.
async function expandRevisedMenus(scenes,budget,waitForWriter){
  assert(Number.isSafeInteger(budget)&&budget>0&&scenes.length);
  const room=restorePhotonRevisionRoom();
  let cold,remaining=budget;
  for(const name of scenes){
    const position=photonRevisionScene(name);assert(position?.revision>=3);
    const sourceLabel=photonSourceAt(position.label,position.revision);
    const parent=photonRevisionReceipt(position.revision,sourceLabel);
    const tree=revisedSearchTree(),node=tree.nodes.get(parent.journalHash);
    assert(node);if(node.terminal)continue;
    const {env,study,decision,proposals,checked}=certifyRevisedMenu(room,node,tree.binding);
    console.log('native menu',name,'before hand',node.hand+1,'known',node.actions.size,'legal',checked.concrete);
    if(!proposals)continue;
    const untried=proposals.filter(option=>!node.actions.has(hash(option.proposal)));
    for(const option of untried){
      if(!remaining)break;
      const preview=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal:option.proposal});
      if(!preview.ok){console.log('referee rejected',name,option.kind,preview.error?.code??preview.reason);continue;}
      const core=preview.preview.core,action=core.proposalHash;assert.equal(action,hash(option.proposal));
      const spec=keepActionSpec({label:'r'+hash([env.matchBindingHash,node.id,action])+'x',binding:env.matchBindingHash,
        sourceLabel,parent:node.id,state:env.stateHash,at:node.hand,opening:photonRevisionReceipt(3,sourceLabel).journalHash,
        side:decision.side,kind:core.action.actionType,unit:core.action.pieceId??null,legalSpace:decision.space.legalSpaceHash,
        action,ruleAction:hash(core.action),proposal:core.proposal,chancePending:!!core.result.chancePending,
        after:core.result.chancePending?null:core.result.postStateHash??null,trainingTruth:false});
      cold??=restorePhotonRevisionRoom(false);
      let publishedWhileWaiting=false;
      while(!advanceRevisedReplyThrough(room,cold,spec,node.hand+1)){
        if(!publishedWhileWaiting)publishedWhileWaiting=publishRevisedValuesIfIdle(0);
        if(!waitForWriter)return;
        await new Promise(resolve=>setTimeout(resolve,3000));
      }
      const r=photonRevisionReceipt(node.hand+1,spec.label);
      assert.equal(r.previousJournalHash,node.id);assert.equal(r.legalSpaceHash,decision.space.legalSpaceHash);
      assert.equal(r.proposalHash,action);remaining--;
    }
  }
  publishRevisedValuesIfIdle(0);
}

export function runOpeningReplies(budget,requestedOnly=false){
  assert(Number.isSafeInteger(budget)&&budget>0);
  const lock=new DatabaseSync(fileURLToPath(new URL('opening-replies-writer.sqlite',folder)));
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(error){if((error.errcode&255)===5)return;throw error;}
    if(requestedOnly&&!pendingPlayerActions().length)return;
    const room=restorePhotonRevisionRoom(),cold=restorePhotonRevisionRoom(false);
    for(let i=0;i<budget;i++){
      const requests=pendingPlayerActions().map(label=>({spec:openingReplySpec(label),started:!!photonContinuationStatus(label)}));
      if(requests.length){
        requests.sort((a,b)=>Number(a.started)-Number(b.started)||a.spec.at-b.spec.at||a.spec.label.localeCompare(b.spec.label));
        assert(advance(room,cold,requests[0].spec));publishRevisedValuesIfIdle(0);
        continue;
      }
      if(requestedOnly)break;
      const {source,forks}=roster(),unfinished=forks.filter(f=>!f.head?.terminal);
      const steps=forks.reduce((n,f)=>n+Math.max(0,(f.head?.hand??f.spec.at)-f.spec.at),0);
      const per=s=>forks.filter(f=>f.spec.parent===s.ref.previousJournalHash);
      const common=s=>source.filter(v=>v.opening.action.pieceId===s.opening.action.pieceId&&
        hash(v.opening.proposal.parameters.path)===hash(s.opening.proposal.parameters.path)).length;
      source.sort((a,b)=>per(a).length-per(b).length||common(b)-common(a)||a.label.localeCompare(b.label));
      let next;
      if(steps%4===1){
        const depth=f=>f.head.hand-f.spec.at;
        next=unfinished.filter(f=>f.head&&isPlayerAction(f.spec.label))
          .sort((a,b)=>depth(a)-depth(b)||a.spec.label.localeCompare(b.spec.label))[0]?.spec;
      }
      next??=unfinished.find(f=>!f.head)?.spec;
      if(!next&&(!unfinished.length||source.some(s=>!per(s).length)||steps%4===0)){
        for(const s of source){next=propose(room,s,per(s));if(next)break;}
      }
      if(!next){
        // Give the first counterfactual at every opening a persistent route to a terminal.
        // A growing number of shallow siblings must not absorb the entire deepening budget.
        const shallow=(a,b)=>a.head.hand-b.head.hand||a.spec.label.localeCompare(b.spec.label);
        const principal=unfinished.filter(f=>(f.spec.rank??1)===1).sort(shallow);
        if(steps%4>=2)next=principal[0]?.spec??unfinished.sort((a,b)=>b.head.hand-a.head.hand||shallow(a,b))[0]?.spec;
        else next=unfinished.sort(shallow)[0]?.spec;
      }
      if(!next)break;
      advance(room,cold,next);
      if(isPlayerAction(next.label)&&photonContinuationStatus(next.label)?.terminal)publishRevisedValuesIfIdle(0);
    }
  }finally{lock.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const budget=Number(process.argv[2]??4),focus=process.argv[3];
  if(focus?.startsWith('--recover-first=')){
    const spec=openingReplySpec(focus.slice('--recover-first='.length));
    const lock=new DatabaseSync(fileURLToPath(new URL('opening-replies-writer.sqlite',folder)));
    try{
      lock.exec('PRAGMA busy_timeout=30000; BEGIN IMMEDIATE');
      recoverFirstReply(restorePhotonRevisionRoom(),restorePhotonRevisionRoom(false),spec);
    }finally{lock.close();}
    publishRevisedValuesIfIdle(0);
  }else if(focus?.startsWith('--finite=')){
    const scenes=process.argv.slice(3).filter(a=>a.startsWith('--finite=')).map(a=>a.slice(9));
    await expandRevisedMenus(scenes,budget,process.argv.includes('--wait-for-writer'));
  }else if(focus?.startsWith('--line=')){
    assert(Number.isSafeInteger(budget)&&budget>0);
    const spec=openingReplySpec(focus.slice(7)),h=photonContinuationStatus(spec.label);
    if(!h?.terminal){
      const through=(h?.hand??spec.at)+budget,room=restorePhotonRevisionRoom(),cold=restorePhotonRevisionRoom(false);
      while(!advanceRevisedReplyThrough(room,cold,spec,through)){
        if(!process.argv.includes('--wait-for-writer'))break;
        await new Promise(resolve=>setTimeout(resolve,3000));
      }
    }
  }else runOpeningReplies(budget,process.argv.includes('--requested'));
}
