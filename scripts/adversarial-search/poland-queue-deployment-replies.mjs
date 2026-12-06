import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {folder,openQueue,solverVersion} from './poland-long-jobs.mjs';
import {requestContinuation,searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

const [job,parent,mode]=process.argv.slice(2);
assert([job,parent].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)));
assert(mode===undefined||mode==='--follow');
const queue=openQueue(),name='units-'+job+'-'+parent;
const sourceFile=path.join(folder,name+'.public.json'),output=path.join(folder,name+'-lines.public.json');
const seen=new Map();
try{
  const task=queue.prepare('SELECT version,description FROM job WHERE id=?').get(job);
  assert.equal(task?.version,solverVersion());
  const anchor=searchReceipt(folder,job,parent);
  assert(anchor);
  let legalSpace,lastInput;
  for(;;){
    if(fs.existsSync(sourceFile)){
      const raw=fs.readFileSync(sourceFile,'utf8');
      if(raw===lastInput){await wait(8000);continue;}
      const input=JSON.parse(raw);
      assert.equal(input.job,job);assert.equal(input.parent,parent);assert.equal(input.source,anchor.postStateHash);
      assert.notEqual(input.side,JSON.parse(task.description).side);
      assert(Number.isSafeInteger(input.offered)&&input.offered>=input.units.length);
      assert.equal(new Set(input.units.map(r=>r.domain)).size,input.units.length);
      for(const u of input.units){
        if(!u.receipt)continue;
        if(seen.has(u.domain)){assert.equal(seen.get(u.domain).receipt,u.receipt);continue;}
        const r=searchReceipt(folder,job,u.receipt);assert(r);
        const {journalHash,refereeSignature,audit,...content}=r;
        assert(verifyPolandReceipt(content,refereeSignature));
        assert.equal(r.matchBindingHash,anchor.matchBindingHash);assert.equal(r.preStateHash,input.source);
        assert.equal(r.previousJournalHash,parent);assert.equal(r.applyingSeatKey,input.side);
        assert.equal(r.action.actionType,'deploy');assert.equal(r.action.pieceId,u.unit);
        assert.equal(r.proposal.domainId,u.domain);assert(!r.chanceReveal&&!r.manualAdjudication);
        legalSpace??=r.legalSpaceHash;assert.equal(r.legalSpaceHash,legalSpace);
        const end=r.proposal.parameters.path.at(-1);
        assert.deepEqual(u.point,[end.xMilliInches/1000,end.yMilliInches/1000]);
        const progress=requestContinuation(queue,job,journalHash);assert(progress);
        seen.set(u.domain,{unit:u.unit,domain:u.domain,receipt:journalHash,state:r.postStateHash,
          point:u.point,leadingModel:r.proposal.parameters.leadingModelId,placements:r.proposal.parameters.placements??[],models:1+(r.proposal.parameters.placements?.length??0)});
        console.log('Queued verified deployment',u.unit,journalHash);
      }
      await atomicWrite(output,JSON.stringify({job,parent,state:input.source,binding:anchor.matchBindingHash,side:input.side,
        legalSpace,offered:input.offered,checkedDomains:input.units.length,lines:[...seen.values()],trainingTruth:false},null,2)+'\n');
      lastInput=raw;
      if(!mode||input.units.length===input.offered)break;
    }else if(!mode)throw Error('First run poland-widen-replies.mjs --units for this decision');
    await wait(8000);
  }
}finally{queue.close();}
