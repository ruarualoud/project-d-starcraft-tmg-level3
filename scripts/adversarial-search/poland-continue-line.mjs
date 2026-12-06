import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {folder,openQueue,solverVersion,unpack} from './poland-long-jobs.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {publishLineProgress} from './poland-line-progress.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {select} from './poland-policy.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {certifyOnlyAction} from './poland-only-action.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const file=id=>path.join(folder,id+'.sqlite');
function nextRequest(queue,focus){
  const rows=queue.prepare(`SELECT l.*,j.id,j.root,j.pre,j.proposal,j.description FROM line_request l JOIN job j ON j.id=l.job
    WHERE j.version=? AND l.status IN ('queued','running') AND j.status IN ('queued','running','needs_coverage')
      AND j.report IS NOT NULL ORDER BY l.updated,l.job,l.start`).all(solverVersion());
  if(!focus)return rows.find(row=>fs.existsSync(file(row.job)));
  return rows.filter(row=>focus.has(row.job+'/'+row.start)&&fs.existsSync(file(row.job)))
    .sort((a,b)=>(a.depth??0)-(b.depth??0)||a.updated-b.updated)[0];
}

async function advanceLine(request){
  const tree=new DatabaseSync(file(request.job));
  try{
    tree.exec('PRAGMA busy_timeout=12000');
    const start=tree.prepare('SELECT id,state FROM node WHERE parent IS NULL').get();
    assert.equal(start.state,request.pre);
    const parent=request.head||request.start||start.id;
    const row=tree.prepare('SELECT * FROM node WHERE id=?').get(parent);
    assert(row);
    let child=row;
    if(!row.terminal){
      const env=unpack(row.env),study=studyFor(env),cold=studyFor(env,{reuse:false}),decision=study.menu(env);
      assert.equal(env.journalHeadHash,parent);
      assert.equal(env.stateHash,row.state);
      assert.equal(hash([env.matchBindingHash,start.state,start.id]),request.root);
      assert.equal(hash(env.state),env.stateHash);
      if(row.depth>0)await saveDecisionSpace(folder,env,decision);
      const proposal=row.depth===0?JSON.parse(request.proposal):select(study,env,decision,JSON.parse(row.history));
      const result=verifyTreeProposal(tree,row,env,study,cold,decision,proposal);
      if(result.status==='rejected')throw Error(result.reason.code+' '+result.reason.message);
      const forced=row.plan===null&&row.depth>0?certifyOnlyAction(study,env,decision,result.core):null;
      tree.exec('BEGIN IMMEDIATE');
      try{
        const current=tree.prepare('SELECT owner,plan FROM node WHERE id=?').get(parent);
        if(current.owner)assert.equal(current.owner,decision.side);
        tree.prepare('UPDATE node SET owner=? WHERE id=? AND owner IS NULL').run(decision.side,parent);
        const id=saveTreeTransition(tree,parent,row.depth,result);
        if(current.plan===null&&(row.depth===0||forced)){
          tree.prepare("UPDATE node SET plan=?,count=1,cursor=1,complete=1,gaps='[]' WHERE id=?")
            .run(JSON.stringify([result.core.proposal]),parent);
        }
        child=tree.prepare('SELECT id,depth,round,terminal,winner FROM node WHERE id=? AND parent=?').get(id,parent);
        assert.equal(child.depth,row.depth+1);
        tree.exec('COMMIT');
      }catch(error){if(tree.isTransaction)tree.exec('ROLLBACK');throw error;}
    }
    tree.exec('BEGIN');
    let report;
    try{report=valueReport(tree,start.id,JSON.parse(request.description));}
    finally{tree.exec('COMMIT');}
    const updated=publishLineProgress(path.join(folder,'queue.sqlite'),request,child,report);
    if(updated)console.log(request.job.slice(0,10),'line',child.depth,'round',child.round,child.terminal?'terminal':'open',child.id);
  }finally{tree.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode,arg,start]=process.argv.slice(2),queue=openQueue();
  try{
    if(mode==='--request'){
      const result=requestContinuation(queue,arg,start);
      assert(result,'Expected an equipped search job and a verified starting receipt');console.log(result);
    }else{
      let focus;
      const focusArgs=mode==='--focus'?process.argv.slice(3):[];
      const stepArgs=focusArgs.filter(s=>s.startsWith('--steps='));
      assert(stepArgs.length<=1);
      const maxFocusedSteps=stepArgs.length?Number(stepArgs[0].slice(8)):Infinity;
      if(stepArgs.length)assert(Number.isSafeInteger(maxFocusedSteps)&&maxFocusedSteps>0);
      if(mode==='--focus'){
        const keys=focusArgs.filter(s=>!s.startsWith('--steps='));
        assert(keys.length&&keys.every(key=>/^[a-f0-9]{64}\/[a-f0-9]{64}$/.test(key)),'Pass job/receipt pairs');
        focus=new Set(keys);
        for(const key of focus){
          const [job,receipt]=key.split('/');
          assert(requestContinuation(queue,job,receipt),'Unverified position for this search job');
        }
      }
      if(mode==='--opening-pair'){
        const saved=JSON.parse(fs.readFileSync(path.join(folder,'../equipped-match/opening-support-lines.public.json')));
        assert(saved.lines.length>=2);
        focus=new Set(saved.lines.map(line=>{
          const row=queue.prepare("SELECT l.status,j.version,j.pre FROM line_request l JOIN job j ON j.id=l.job WHERE l.job=? AND l.start=?").get(line.openingJob,line.receipt);
          assert.equal(row?.version,solverVersion());assert.equal(row.pre,saved.source);
          return line.openingJob+'/'+line.receipt;
        }));
        assert.equal(focus.size,saved.lines.length);
      }
      const limit=mode==='--focus'?1:Number(arg??1);
      assert(['--work','--batch','--opening-pair','--focus'].includes(mode)&&Number.isSafeInteger(limit)&&limit>0);
      for(let steps=0;(mode!=='--batch'||steps<limit)&&steps<maxFocusedSteps;){
        const req=nextRequest(queue,focus);
        if(!req){
          if(mode==='--batch')break;
          if(focus){
            const read=queue.prepare('SELECT status,error FROM line_request WHERE job=? AND start=?');
            const saved=[...focus].map(key=>read.get(...key.split('/')));
            if(saved.every(line=>line?.status==='terminal'))break;
            const failed=saved.find(line=>line?.status==='error');
            if(failed)throw Error('Focused continuation failed: '+failed.error);
          }
          await delay(3000);continue;
        }
        try{await advanceLine(req);steps++;}
        catch(error){
          if(error.errcode===5){await delay(1000);continue;}
          queue.prepare("UPDATE line_request SET status='error',error=? WHERE job=? AND start=? AND head IS ?")
            .run(error.message.slice(0,500),req.job,req.start,req.head);
          console.error(req.job,error.stack);if(mode==='--batch')throw error;
        }
      }
    }
  }finally{queue.close();}
}
