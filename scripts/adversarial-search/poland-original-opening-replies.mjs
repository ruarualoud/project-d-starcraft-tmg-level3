import {formationKeys} from './poland-original-choice-key.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {registerOpeningGroup} from './poland-opening-reply-requests.mjs';
import {spatialReplyCoverage,widenOriginalReplies} from './poland-original-spatial-replies.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

const folder=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const treeFolder=new URL('../deployment-to-outcome/',folder);
const file=new URL('original-opening-replies.public.json',folder);
const read=url=>JSON.parse(fs.readFileSync(url));
const data=name=>read(new URL(name,folder));
export function signedLineEdge(r,prior){
  const {audit,journalHash,refereeSignature,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.previousJournalHash,prior.journalHash);
  assert.equal(r.preStateHash,prior.postStateHash);
  assert.equal(r.preStateRevision,prior.postStateRevision);
  assert.equal(r.postStateRevision,r.preStateRevision+1);
  assert.equal(r.postGameClock.transition,r.postStateRevision);
  assert.equal(r.roomId,prior.roomId);
  assert.equal(r.matchBindingHash,prior.matchBindingHash);
  assert.equal(hash(r.proposal),r.proposalHash);
  assert(!r.manualAdjudication);
}
export function signedEdge(r,prior){
  signedLineEdge(r,prior);assert(!r.chanceReveal);
}
export function openingReplyInput(r){
  const a=r.action;
  return hash([r.applyingSeatKey,a.actionType,a.pieceId??null,a.phase,a.executorId,a.executorVersion,
    r.proposal.kind==='finite'?a:r.proposal]);
}
export function formationReplyPrefix(prefix){
  const deploy=prefix[0],formation=formationKeys(deploy.proposal);
  if(!formation)return null;
  return {path:hash([deploy.matchBindingHash,deploy.previousJournalHash,formation.path,prefix.slice(1).map(openingReplyInput)]),shape:formation.shape};
}
function responseRow(r){
  const p=r.proposal.parameters,t=p?.path?.at(-1);
  return {journal:r.journalHash,action:r.proposalHash,after:r.postStateHash,side:r.applyingSeatKey,unit:r.action.pieceId??null,kind:r.action.actionType,
    point:t?[t.xMilliInches/1000,t.yMilliInches/1000]:null,formation:p?.placements??[],lead:p?.leadingModelId??null};
}
export function checkGroup(opening,group,direct=false){
  const [deploy,pass]=opening.receipts,parent=direct?deploy:pass;
  assert.equal(group.placement,deploy.journalHash);
  assert.equal(group.parent,parent.journalHash);
  assert.equal(group.state,parent.postStateHash);
  if(!direct){assert.equal(pass.action.actionType,'finish_activation');signedEdge(pass,deploy);}
  const replies=group.receipts.map(r=>{
    signedEdge(r,parent);
    assert(r.proposal.kind==='finite'||r.action.actionType==='deploy');
    assert.notEqual(r.applyingSeatKey,deploy.applyingSeatKey);
    assert.equal(r.applyingSeatKey,group.side);
    assert.equal(r.legalSpaceHash,group.menuHash);
    return {...responseRow(r),receipt:r};
  });
  assert.equal(new Set(replies.map(r=>r.action)).size,replies.length);
  return {parent:group.parent,state:group.state,placement:group.placement,side:group.side,prefix:direct?[deploy]:[deploy,pass],
    finite:group.finite,domains:group.domains,menuHash:group.menuHash,replies,sharedDeployments:group.sharedDeployments??[],spatial:spatialReplyCoverage(group)};
}
export function originalOpeningReplies(opening){
  if(!fs.existsSync(file))return null;
  const doc=read(file);
  assert.equal(doc.binding,opening.binding);assert.equal(doc.sourceJournal,opening.sourceJournal);
  assert.equal(doc.task,opening.task);
  const groups={};
  for(const name of ['observed','alternative'])if(doc.groups[name])groups[name]=checkGroup(opening[name],doc.groups[name]);
  return {binding:doc.binding,sourceJournal:doc.sourceJournal,groups};
}
function studySeeds(opening){
  const tree=new DatabaseSync(fileURLToPath(new URL(opening.job+'.sqlite',treeFolder)),{readOnly:true});
  try{
    const {parent}=tree.prepare('SELECT parent FROM node WHERE id=?').get(opening.studyLeaf);
    // A study can nominate a proposal. Each accepted action needs a fresh original-clock witness.
    return tree.prepare('SELECT receipt FROM edge WHERE parent=? ORDER BY rowid').all(parent)
      .map(x=>JSON.parse(x.receipt)).filter(r=>r.action.actionType==='deploy').map(r=>r.proposal);
  }finally{tree.close();}
}
async function run(limit,spatial,only){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const opening=data('score-opening-comparison.public.json'),plan=data('score-tasks-round-2.public.json');
  const s=plan.deploymentSources[1],cross=data('score-deployment-'+hash([plan.binding,plan.scoreJournal,s.journal])+'.public.json');
  assert.equal(cross.status,'signed_and_queued');assert.equal(cross.receipt.matchBindingHash,plan.binding);assert.equal(cross.score,plan.scoreJournal);assert.equal(cross.source,s.journal);
  const rootReceipt=data('steps/'+plan.deploymentSources[0].revision+'.json').receipt;
  assert.equal(rootReceipt.journalHash,opening.sourceJournal);
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const root=createEquippedReplayReader(cold).at(rootReceipt.postStateRevision);
  const study=studyFor(root,{},room);
  const saved=fs.existsSync(file)?read(file):{binding:opening.binding,sourceJournal:opening.sourceJournal,task:opening.task,groups:{}};
  assert.equal(saved.binding,root.matchBindingHash);assert.equal(saved.task,opening.task);assert.equal(saved.sourceJournal,root.journalHeadHash);
  for(const name of ['observed','alternative']){
    if(only&&only!==name)continue;
    const branch=opening[name],[deploy,pass,base]=branch.receipts;
    signedEdge(deploy,rootReceipt);signedEdge(pass,deploy);
    const checkpoint=name==='observed'?new URL('verified/positions/'+pass.postStateRevision+'.deflate',folder):
      new URL('original-score-lines/'+opening.task+'/'+pass.postStateRevision+'.deflate',folder);
    let env=readVerifiedPosition(cold.engine,root,pass,checkpoint);
    if(!env){
      const prefix=cold.engine.replay({initialEnvelope:root,journal:[deploy,pass]});
      assert(prefix.ok,JSON.stringify(prefix.error));assert.equal(prefix.appliedCount,2);
      env=prefix.envelope;
    }
    assert.equal(env.journalHeadHash,pass.journalHash);assert.equal(env.stateHash,pass.postStateHash);
    const menu=study.menu(env);
    await saveDecisionSpace(fileURLToPath(treeFolder),env,menu);
    assert.notEqual(menu.side,deploy.applyingSeatKey);
    const group=saved.groups[name]??={placement:deploy.journalHash,parent:env.journalHeadHash,state:env.stateHash,side:menu.side,
      menuHash:menu.space.legalSpaceHash,finite:menu.space.finiteActions.length,domains:menu.space.parameterDomains.length,receipts:[]};
    assert.equal(group.menuHash,menu.space.legalSpaceHash);
    function saveReplies(receipt){
      writeJson(file,saved);
      if(receipt)registerOpeningGroup(rootReceipt,[deploy,pass],group,[receipt]);
    }
    const checked=checkGroup(branch,group);
    const accepted=new Set(checked.replies.map(r=>r.action));
    const finite=menu.space.finiteActions.map(a=>({kind:'finite',actionKey:a.actionKey}));
    const candidates=new Map([base.proposal,cross.receipt.proposal,...finite,...studySeeds(branch)].map(p=>[hash(p),p]));
    for(const [key,p] of candidates){
      if(accepted.size>=limit)break;
      if(accepted.has(key))continue;
      const original=[base,cross.receipt].find(r=>r.previousJournalHash===group.parent&&r.proposalHash===key);
      let receipt=original;
      if(!receipt){
        const preview=study.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal:p});
        if(!preview.ok){
          const code=preview.error?.code??preview.reason;
          assert(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(code),JSON.stringify(preview.error??code));continue;
        }
        assert(p.kind==='finite'||preview.preview.core.action.actionType==='deploy');
        receipt=commitOriginalSample(study,env,menu,p,'original-opening-reply-'+hash([env.journalHeadHash,p]));
      }
      signedEdge(receipt,pass);assert.equal(receipt.proposalHash,key);assert.equal(receipt.applyingSeatKey,menu.side);
      const replay=cold.engine.replay({initialEnvelope:env,journal:[receipt]});
      assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
      assert.equal(replay.envelope.stateHash,receipt.postStateHash);assert.equal(replay.envelope.journalHeadHash,receipt.journalHash);
      const checkpoint=new URL('original-opening-reply-positions/'+receipt.journalHash+'.deflate',folder);
      saveVerifiedPosition(cold.engine,replay.envelope,checkpoint);
      group.receipts.push(receipt);checkGroup(branch,group);saveReplies(receipt);accepted.add(key);
      console.log(name,receipt.action.pieceId??receipt.action.actionType,responseRow(receipt).point?.join(',')??'',receipt.journalHash);
    }
    group.budgetChecked=Math.max(group.budgetChecked??0,limit);
    group.nominated=candidates.size;
    writeJson(file,saved);
    if(spatial)widenOriginalReplies({group,env,menu,native:study,cold,prior:pass,limit:spatial,
      persist:saveReplies,positions:new URL('original-opening-reply-positions/',folder),verify:signedEdge});
    registerOpeningGroup(rootReceipt,[deploy,pass],group);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);assert(args.every(v=>/^(?:--(?:per-opening|spatial)=[1-9]\d*|--opening=(?:observed|alternative))$/.test(v)));
  const value=k=>args.find(s=>s.startsWith('--'+k+'='))?.split('=')[1];
  const limit=Number(value('per-opening')??2),spatial=Number(value('spatial')??0);
  assert(Number.isSafeInteger(limit)&&Number.isSafeInteger(spatial));
  const lock=new DatabaseSync(fileURLToPath(new URL('original-opening-reply-writer.sqlite',folder)));
  try{lock.exec('PRAGMA busy_timeout=2000; BEGIN IMMEDIATE');await run(limit,spatial,value('opening'));}finally{lock.close();}
}
