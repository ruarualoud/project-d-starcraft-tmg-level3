import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {openQueue,unpack,register,solverVersion} from './poland-long-jobs.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {endingTreeEvidence} from './poland-ending-tree-evidence.mjs';
import {paymentEvidence} from './poland-payment-evidence.mjs';
import {describe} from './poland-long-policy.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';

const follow=process.argv.includes('--follow');
const original=verifiedEquippedStep(291).receipt,queue=openQueue();
try {
  const room='poland-r1-equipped-e290',roots=queue.prepare('SELECT DISTINCT root FROM job WHERE room=? AND pre=? AND version=?').all(room,original.preStateHash,solverVersion());
  assert.equal(roots.length,1,'Open step 290 on the original player table first');
  const root=unpack(queue.prepare('select envelope from root where id=?').get(roots[0].root).envelope);
  assert.equal(root.stateRevision,0);assert.equal(hash(root.state),original.preStateHash);
  const study=studyFor(root),d=study.menu(root);
  assert.equal(d.side,original.applyingSeatKey);
  const added=new Set();
  do{
    const report=paymentEvidence(original);
    const trees=endingTreeEvidence(original);
    const choices=[...(report?.cases??[]).map(c=>({...c,unit:report.unit,ability:report.ability})),
      ...(trees?.cases??[]).filter(c=>c.ability).map(c=>({...c,exact:c.bounds.player1[0]===c.bounds.player1[1]&&c.bounds.player2[0]===c.bounds.player2[1]}))];
    for(const proof of choices){
      if(added.has(proof.action))continue;
      const domains=d.space.parameterDomains.filter(x=>x.pieceId===proof.unit&&x.abilityName===proof.ability);
      assert.equal(domains.length,1);const [domain]=domains;
      const proposal={kind:'parameterized',domainId:domain.domainId,parameters:{activeUnitId:domain.pieceId,paymentCardInstanceIds:proof.payment}};
      const check=study.engine.preview({envelope:root,seatAuthority:study.auth[d.side],proposal});
      assert(check.ok,JSON.stringify(check.error));const core=check.preview.core;
      assert.equal(hash(core.action),proof.ruleAction,'Study room resolves a different native action');
      const desc={...describe(d,core.proposal),ability:domain.abilityName,payment:proof.payment,ruleActionHash:proof.ruleAction};
      const job=register(queue,root,core.proposal,desc);
      const record=queue.prepare('select description from job where id=?').get(job),display=JSON.parse(record.description);
      if(!display.ruleActionHash)queue.prepare('update job set description=? where id=? and description=?').run(JSON.stringify({...display,...desc}),job,record.description);
      else assert.equal(display.ruleActionHash,proof.ruleAction);
      if(!proof.exact)assert(requestContinuation(queue,job));
      added.add(proof.action);console.log('Available on board',proof.payment.length,proof.exact?'proved':'open',proof.action,job);
    }
    if(!follow||trees&&added.size===trees.total-1)break;
    await wait(10000);
  }while(true);
}finally{queue.close();}
