import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {compareOriginalReplyLines} from './poland-opening-reply-requests.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {occupiedFormationGrid} from './poland-occupied-deployment-grid.mjs';
import {occupiedFormationFile,occupiedFormationEvidence} from './poland-occupied-formation-evidence.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {signedEdge} from './poland-original-opening-replies.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {translateEntry} from './poland-deployment-grid.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';

const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const read=f=>JSON.parse(fs.readFileSync(f));
async function run(root,tasks,hand){
  const g=originalGraph(),c=compareOriginalReplyLines({root,tasks});
  assert(c?.difference?.comparable&&c.difference.hand===hand);assert.equal(g.data.root,root);
  const file=occupiedFormationFile(root,tasks,hand);
  if(fs.existsSync(file)){
    const saved=occupiedFormationEvidence(c);
    if(saved?.complete)return saved;
  }
  const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room,rows=[];
  for(const [i,t] of tasks.entries()){
    const line=new URL('original-score-lines/'+t+'/',match),r=read(new URL(hand+'.json',line)).receipt;
    const prior=read(new URL((hand-1)+'.json',line)).receipt;
    assert.equal(r.journalHash,c.difference.actions[i].journal);signedEdge(r,prior);
    const env=readVerifiedPosition(room.engine,room.initial,prior,new URL((hand-1)+'.deflate',line));
    assert(env);const study=studyFor(env,{},room),menu=study.menu(env);
    assert.equal(menu.side,r.applyingSeatKey);assert.equal(menu.space.legalSpaceHash,r.legalSpaceHash);
    await saveDecisionSpace(spaces,env,menu);
    const grid=occupiedFormationGrid(env.state,menu.space,r);assert(grid,'This deployment does not have a rigid-translation certificate');
    const domain=menu.space.parameterDomains.find(d=>d.domainId===r.proposal.domainId);
    const edge=domain.constraints.entrySegments.find(e=>e.segmentId===grid.entry);
    rows.push({task:t,prior,r,env,menu,domain,edge,study,grid});
  }
  const [a,b]=rows,depth=a.grid.window.anchorDepth;assert.equal(depth,b.grid.window.anchorDepth);
  for(const [here,other] of [[a,b],[b,a]])assert.deepEqual(translateEntry(here.r.proposal,here.domain,here.edge,
    {along:other.grid.window.anchorAlong,depth}),other.r.proposal,'The two inputs are not rigid translations of one another');
  const common=[];
  for(const [lo,hi] of a.grid.slice.open)for(const [left,right] of b.grid.slice.open){
    const first=Math.max(lo,left),last=Math.min(hi,right);if(first<=last)common.push([first,last]);
  }
  const candidates=new Set();
  for(const row of rows){
    const x=row.grid.window.anchorAlong;
    if(common.some(([lo,hi])=>lo<=x&&x<=hi))continue;
    const left=common.filter(([,hi])=>hi<x).at(-1),right=common.find(([lo])=>lo>x);
    for(const span of [left,right].filter(Boolean))candidates.add(x>span[1]?span[1]:span[0]);
  }
  assert(candidates.size,'No observed deployment lies inside an exclusion on the other board');
  fs.mkdirSync(new URL('.',file),{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL(file.href+'.sqlite')));
  try{
    lock.exec('PRAGMA busy_timeout=1000; BEGIN IMMEDIATE');
    const report={root,binding:c.binding,hand,depth,lines:rows.map(row=>({task:row.task,grid:row.grid})),common,probes:[],complete:false};
    const publish=()=>writeJson(file,{...report,digest:hash(report)},{flush:true});
    const old=fs.existsSync(file)?occupiedFormationEvidence(c):null;
    if(old?.complete)return old;
    if(old){
      const {digest,...saved}=read(file);assert.equal(digest,hash(saved));
      assert.deepEqual(saved.lines.map(x=>x.grid.digest).sort(),report.lines.map(x=>x.grid.digest).sort());
      assert.deepEqual(saved.common,common);report.probes=saved.probes;
    }
    publish();console.log('Checked formation grids',JSON.stringify(rows.map(x=>[x.grid.window.total,x.grid.boardExcluded,x.grid.collisionExcluded,x.grid.remaining,x.grid.slice])));
    for(const along of candidates){
      let probe=report.probes.find(p=>p.along===along&&p.depth===depth);
      if(!probe){probe={along,depth,results:[]};report.probes.push(probe);}
      for(const row of rows){
        if(probe.results.some(x=>x.source===row.task))continue;
        const {prior,r,env,menu,study}=row,proposal=translateEntry(r.proposal,row.domain,row.edge,{along,depth});
        const args={envelope:env,seatAuthority:study.auth[menu.side],proposal,expectedStateHash:env.stateHash,
          expectedMatchBindingHash:c.binding,expectedStateRevision:hand-1,expectedLegalSpaceHash:menu.space.legalSpaceHash};
        const preview=study.engine.preview(args),result={source:row.task,action:hash(proposal)};
        if(!preview.ok){
          const second=studyFor(env,{},cold);assert.equal(second.menu(env).space.legalSpaceHash,menu.space.legalSpaceHash);
          const again=second.engine.preview({...args,seatAuthority:second.auth[menu.side]});
          assert(!again.ok);assert.deepEqual(again.error??again.reason,preview.error??preview.reason);
          const reason=preview.error?.code??preview.reason;assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(reason));
          let detail;try{study.preflight(env.state,row.domain,proposal.parameters);}catch(e){detail=e.message;}
          Object.assign(result,{status:'rejected',reason,...(detail?{detail}:{}),independentlyChecked:true});
        }else{
          const core=preview.preview.core;assert(!core.result.chancePending);assert.deepEqual(core.proposal,proposal);
          const signed=commitOriginalSample(study,env,menu,proposal,'occupied-formation-'+hash([prior.journalHash,proposal]),preview.preview);
          signedEdge(signed,prior);assert.equal(signed.proposalHash,result.action);assert.equal(signed.postStateHash,core.result.postStateHash);
          const replay=cold.engine.replay({initialEnvelope:env,journal:[signed]});assert(replay.ok);assert.equal(replay.appliedCount,1);
          assert.equal(replay.envelope.journalHeadHash,signed.journalHash);assert.equal(replay.envelope.stateHash,signed.postStateHash);
          saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+signed.journalHash+'.deflate',match));
          const checkpoint=checkedEndingCheckpoint(signed);assert(checkpoint);
          const job=saveOriginalChoice(g,signed);
          Object.assign(result,{status:'verified',receipt:signed.journalHash,state:signed.postStateHash,checkpoint:checkpoint.checkpoint,task:job.task});
        }
        probe.results.push(result);publish();console.log('Original formation at',along,depth,row.task,result.status,result.receipt??result.detail);
      }
    }
    report.complete=true;publish();return occupiedFormationEvidence(c);
  }finally{lock.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [root,first,second,hand]=process.argv.slice(2);
  assert(root&&first&&second&&first!==second&&/^\d+$/.test(hand));
  await run(root,[first,second],Number(hand));
}
