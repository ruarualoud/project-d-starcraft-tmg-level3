import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {openingSupportProof} from './poland-opening-support-evidence.mjs';
import {folder,openQueue,unpack,solverVersion} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {valueReport} from './poland-long-value.mjs';
import {requestContinuation,searchReceipt} from './poland-search-receipt.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const proof=openingSupportProof(verifiedEquippedStep(3).receipt);
assert(proof);const queue=openQueue(),lines=[];
try{
  const opening=queue.prepare('select r.envelope from job j join root r on r.id=j.root where j.id=? and j.version=?').get(proof.rows[0].openingJob,solverVersion());
  const env=unpack(opening.envelope),study=studyFor(env),cold=studyFor(env,{reuse:false});
  assert.equal(env.stateHash,proof.source);assert.equal(env.journalHeadHash,proof.studyJournal);
  for(const move of proof.rows){
    const id=move.openingJob,dbPath=path.join(folder,id+'.sqlite');
    const job=queue.prepare('select * from job where id=? and version=? and pre=?').get(id,solverVersion(),proof.source);
    assert(job&&job.action===move.openingAction);assert(requestContinuation(queue,id));
    while(!fs.existsSync(dbPath))await wait(5000);
    const db=new DatabaseSync(dbPath);
    try{
      db.exec('pragma busy_timeout=20000');
      let current=env;
      for(const journal of [move.openingReceipt,move.castReceipt]){
        const source=proof.receipts.find(r=>r.journalHash===journal);
        assert.equal(source.preStateHash,current.stateHash);
        const parent=db.prepare('select * from node where id=?').get(current.journalHeadHash);assert(parent);
        const d=study.menu(current);
        const result=verifyTreeProposal(db,parent,current,study,cold,d,source.proposal,
          journal===move.castReceipt?{ability:'Griffin Support',supportPoint:move.supportPoint}:{});
        assert(['verified','existing'].includes(result.status));
        db.exec('begin immediate');let child;
        try{child=saveTreeTransition(db,parent.id,parent.depth,result);db.exec('commit');}
        catch(error){if(db.isTransaction)db.exec('rollback');throw error;}
        const signed=searchReceipt(folder,id,child);assert(signed);assert.equal(hash(signed.action),hash(source.action));
        const checked=cold.engine.replay({initialEnvelope:current,journal:[signed]});
        assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.envelope.stateHash,source.postStateHash);
        assert.equal(checked.envelope.journalHeadHash,child);current=checked.envelope;
      }
      assert(requestContinuation(queue,id,current.journalHeadHash));
      db.exec('begin');let report;
      try{report=valueReport(db,env.journalHeadHash,JSON.parse(job.description));}finally{db.exec('commit');}
      queue.prepare("update job set report=? where id=? and status<>'repairing' and coalesce(json_extract(report,'$.edges'),0)<=?")
        .run(JSON.stringify(report),id,report.edges);
      const line={openingJob:id,receipt:current.journalHeadHash,state:current.stateHash,depth:2,point:move.point,supportPoint:move.supportPoint};
      lines.push(line);console.log('Queued from the opening tree',id,line.receipt,line.point,line.supportPoint);

    }finally{db.close();}
  }
  assert.equal(lines.length,proof.rows.length);
  await atomicWrite(fileURLToPath(new URL('equipped-match/opening-support-lines.public.json',directory)),JSON.stringify({
    source:proof.source,studyJournal:proof.studyJournal,lines,trainingTruth:false}));
}finally{queue.close();}
