import {jointMemberInput} from './poland-joint-member-grid.mjs';
import {memberGridInput} from './poland-deployment-member-grid.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {deploymentFamilies,automaticDeploymentAt} from './poland-native-deployment-proposals.mjs';
import {openingReplyInput} from './poland-original-opening-replies.mjs';
import {originalChoiceRequest} from './poland-original-choice-requests.mjs';
import {originalReplyRequest,originalReplyProgress,replyTask} from './poland-opening-reply-requests.mjs';
import {certifiedGridLane,certifiedGridInput,checkedGridRootState,pairedGridInput,endpointBudgetInput} from './poland-certified-deployment-grid.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {checkedDeploymentGoal,scoreGuidedInput} from './poland-score-guided-deployment.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const read=f=>JSON.parse(fs.readFileSync(new URL(f,match)));

function checkedAttempts(batch,root,binding,side,receiptFor,checkpointFor){
  assert.equal(batch.version,1);
  const stored=savedDecisionSpace(spaces,batch.parent);assert(stored);
  const {space}=stored;
  assert.equal(space.legalSpaceHash,batch.menu);assert.equal(space.matchBindingHash,binding);assert.equal(space.sideKey,side);
  const {families,openDomains}=deploymentFamilies(space);
  assert.equal(hash(families.map(({domain,edge})=>[domain.domainId,edge.segmentId])),batch.familiesHash);
  assert.deepEqual(batch.openDomains,openDomains);
  let sequence=0,state;const lanes=new Map();
  return batch.attempts.map((row,i)=>{
    assert.equal(row.ordinal,i);
    let q;
    if(row.sampler===8){
      assert.equal(batch.parent,root);state??=checkedGridRootState(root,space);
      const info=row.jointGrid,key=JSON.stringify([info.base,...info.members]),n=lanes.get(key)??0;
      assert.equal(info.index,n);lanes.set(key,n+1);
      if(!lanes.has(info.base+'/joint'))lanes.set(info.base+'/joint',certifiedGridLane(root,state,space,info.base));
      q=jointMemberInput(lanes.get(info.base+'/joint'),info.members,n);
      assert(q);assert.deepEqual(q.jointGrid,info);
      if(info.verdict!=='needs_referee')assert.equal(row.status,'rejected');
    }else if(row.sampler===7){
      assert.equal(batch.parent,root);state??=checkedGridRootState(root,space);
      const info=row.memberGrid,key='member/'+info.base+'/'+info.member,n=lanes.get(key)??0;
      assert.equal(info.rank,n);lanes.set(key,n+1);
      const source='member-base/'+info.base;
      if(!lanes.has(source))lanes.set(source,certifiedGridLane(root,state,space,info.base));
      q=memberGridInput(lanes.get(source),info.member,n);assert(q);assert.deepEqual(q.memberGrid,info);
    }else if(row.sampler===6){
      assert.equal(batch.parent,root);state??=checkedGridRootState(root,space);
      const info=row.endpointGrid,key='endpoints/'+row.unit+'/'+row.entry;
      const cursor=lanes.get(key)??{lane:certifiedGridLane(root,state,space,info.base),index:0};
      assert.equal(cursor.lane.proof.action,info.base);assert.equal(info.index,cursor.index++);
      lanes.set(key,cursor);q=endpointBudgetInput(cursor.lane,info.index);
      assert(q);assert.deepEqual(q.endpointGrid,info);
    }else if(row.sampler===5){
      assert.equal(batch.parent,root);state??=checkedGridRootState(root,space);
      const p=row.pairedGrid;assert.deepEqual(p.bases,[...p.bases].sort());assert.equal(p.bases.length,2);
      const key=p.bases.join('/'),n=lanes.get(key)??0;assert.equal(p.index,n);lanes.set(key,n+1);
      const sources=p.bases.map(id=>{
        const k='formation/'+id;
        if(!lanes.has(k))lanes.set(k,certifiedGridLane(root,state,space,id));
        return lanes.get(k);
      });
      q=pairedGridInput(sources,n);assert(q);assert.deepEqual(q.pairedGrid,p);
      if(!p.retained)assert.equal(row.status,'rejected');
    }else if(row.sampler===4){
      assert.equal(batch.parent,root);state??=checkedGridRootState(root,space);
      const o=row.objective,graph=originalGraph();checkedDeploymentGoal(graph,o.goal);
      const key=o.goal.move+'/'+row.entry;
      assert.equal(o.rank,lanes.get(key)??0);lanes.set(key,o.rank+1);
      q=scoreGuidedInput(graph,state,space,o.goal,o.baseReceipt,o.rank);
      assert(q);assert.deepEqual(q.objective,o);
    }else if(row.sampler===3){
      assert.equal(batch.parent,root);
      const base=row.bounded.base;state??=checkedGridRootState(root,space);
      if(!lanes.has(base))lanes.set(base,{lane:certifiedGridLane(root,state,space,base),next:1});
      const cursor=lanes.get(base);assert.equal(row.bounded.rank,cursor.next++);
      q=certifiedGridInput(cursor.lane,row.bounded.rank);assert.deepEqual(q.bounded,row.bounded);
    }else{
      if(row.sampler!==undefined){assert.equal(row.sampler,2);assert.equal(row.sequence,sequence++);}
      q=automaticDeploymentAt(families,i,row.sequence);
    }
    assert.deepEqual(q.grid,row.grid);
    for(const k of ['method','unit','entry','leader'])assert.equal(q[k],row[k]);
    assert.equal(hash(q.proposal),row.action);
    if(row.status==='rejected'||row.status==='chance_pending'){
      if(row.status==='rejected')assert(row.reason);
      return {...row,parameters:q.proposal.parameters};
    }
    assert(['new','already_signed'].includes(row.status));
    const r=receiptFor(row);assert(r);
    assert.equal(r.previousJournalHash,batch.parent);assert.equal(r.matchBindingHash,binding);
    assert.equal(r.preStateHash,stored.state);assert.equal(r.legalSpaceHash,batch.menu);
    assert.equal(r.applyingSeatKey,side);assert.equal(r.action.pieceId,row.unit);assert.equal(r.journalHash,row.receipt);
    assert.equal(r.proposalHash,row.action);assert.deepEqual(q.proposal,r.proposal);
    const cp=checkedEndingCheckpoint(r,checkpointFor(r));assert(cp);
    if(row.line){const task=originalChoiceRequest(row.line);assert.equal(task.root,root);assert.equal(task.receipt.journalHash,row.receipt);}
    return {...row,parameters:r.proposal.parameters,checkpoint:cp.checkpoint};
  });
}

function fixedFormationGrids(attempts){
  const grids=new Map();
  for(const row of attempts){
    if(!row.grid)continue;
    const {base,total,ordinal}=row.grid;
    const g=grids.get(base)??{base,total,unit:row.unit,entry:row.entry,attempted:0,accepted:0,rejected:0,pendingChance:0};
    assert.equal(g.total,total);assert.equal(g.unit,row.unit);assert.equal(g.entry,row.entry);
    assert.equal(ordinal,g.attempted);g.attempted++;assert(g.attempted<=total);
    if(row.receipt)g.accepted++;else if(row.status==='rejected')g.rejected++;else g.pendingChance++;
    grids.set(base,g);
  }
  return [...grids.values()];
}

export function autonomousOpeningEvidence(graph){
  const file=new URL('original-table-deployment/index.public.json',match);
  if(!fs.existsSync(file))return null;
  const index=JSON.parse(fs.readFileSync(file)),batch=index.autonomous;
  if(!batch)return null;
  assert.equal(index.binding,graph.binding);assert.equal(batch.parent,graph.root);
  const root=graph.root,binding=graph.binding;
  const rows=checkedAttempts(batch,root,binding,'player1',a=>read('original-table-deployment/'+a.action+'.json'),
    r=>new URL('ending-tree/positions/'+r.journalHash+'.deflate',match));
  const replies=[];
  for(const a of rows){
    if(!a.receipt||replies.some(item=>item.placement===a.receipt))continue;
    const f='original-table-deployment/'+a.action+'.replies.json';if(!fs.existsSync(new URL(f,match)))continue;
    const doc=read(f),g=doc.group;
    if(!g?.automatic)continue;
    assert.equal(doc.root,root);assert.equal(doc.binding,binding);assert.equal(doc.placement,a.receipt);
    assert.equal(g.placement,a.receipt);assert.equal(g.parent,doc.finish?.journalHash??a.receipt);
    assert.equal(g.automatic.parent,g.parent);assert.equal(g.automatic.menu,g.menuHash);assert.equal(g.side,'player2');
    const choices=checkedAttempts(g.automatic,root,binding,'player2',x=>g.receipts.find(r=>r.journalHash===x.receipt),
      r=>new URL('original-opening-reply-positions/'+r.journalHash+'.deflate',match));
    const publishedMenu=graph.openingReplyMenus?.[a.action]?.find(m=>m.parent===g.parent&&m.placement===a.receipt);
    const continuations=[];
    for(const r of g.receipts){
      const task=replyTask(binding,root,a.receipt,r.journalHash);
      if(!fs.existsSync(new URL('original-reply-requests/'+task+'.json',match)))continue;
      const requested=originalReplyRequest(task);assert.equal(requested.reply,r.journalHash);
      const signed=requested.seed.at(-1),input=openingReplyInput(signed),end=signed.proposal.parameters?.path?.at(-1);
      assert.equal(signed.previousJournalHash,g.parent);assert.equal(signed.legalSpaceHash,g.menuHash);
      const choice=publishedMenu?.replies.find(c=>c.receipt===signed.journalHash);
      if(choice){assert.equal(choice.input,input);assert.equal(choice.action,signed.proposalHash);}
      const progress=originalReplyProgress(task,requested);
      continuations.push({action:signed.proposalHash,journal:signed.journalHash,kind:signed.action.actionType,task,input,
        unit:signed.action.pieceId??null,point:end?[end.xMilliInches/1000,end.yMilliInches/1000]:null,
        bounds:choice?{player1:choice.player1,player2:choice.player2}:null,bestFor:choice?.bestFor??[],
        status:progress.status,revision:progress.revision??null,round:progress.round??null,
        advancedBeyondReply:(progress.revision??0)>r.postStateRevision,terminal:progress.status==='terminal',
        winner:progress.status==='terminal'?progress.winner:null});
    }
    const stored=savedDecisionSpace(spaces,g.parent).space;
    assert.equal(stored.legalSpaceHash,g.menuHash);assert.equal(stored.stateHash,g.state);
    replies.push({placement:a.receipt,parent:g.parent,menu:g.menuHash,finish:doc.finish?.journalHash??null,
      side:stored.sideKey,hand:stored.stateRevision+1,finite:stored.finiteActions.length,
      domains:stored.parameterDomains.length,choices,grids:fixedFormationGrids(choices),continuations});
  }
  const journals=new Set(graph.coverage.map(p=>p.journal));
  const accepted=[...new Set(rows.filter(r=>r.receipt).map(r=>r.receipt))];
  return {root,binding,menu:batch.menu,source:'native_legal_space',attempted:rows.length,
    newActions:rows.filter(r=>r.status==='new').length,reused:rows.filter(r=>r.status==='already_signed').length,
    rejected:rows.filter(r=>r.status==='rejected').length,pendingChance:rows.filter(r=>r.status==='chance_pending').length,
    published:accepted.filter(id=>journals.has(id)).length,rows,grids:fixedFormationGrids(rows),replies,positionCoverageComplete:false,trainingTruth:false};
}
