import assert from 'node:assert/strict';
import {pack} from './poland-long-jobs.mjs';
import {describe} from './poland-long-policy.mjs';
import {rollKernel} from './poland-regress.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Verify outside the write transaction. Both horizontal and deep searches
// must use the same signed edge and account for the same D6 probability.
export function verifyTreeProposal(db,row,env,study,cold,decision,proposal,provenance={}){
  assert.equal(env.journalHeadHash,row.id);
  assert.equal(env.stateHash,row.state);
  if(row.owner)assert.equal(row.owner,decision.side);
  const check=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
  if(!check.ok){
    const code=check.error?.code??check.reason;
    const message=check.error?.message??check.message??code;
    if(!['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(code))throw Error(message);
    return {status:'rejected',action:hash(proposal),reason:{code,message}};
  }
  const core=check.preview.core,canonical=core.proposal,action=core.proposalHash;
  assert.equal(hash(canonical),action);
  const existing=db.prepare('SELECT child FROM edge WHERE parent=? AND action=? ORDER BY rowid LIMIT 1').get(row.id,action);
  if(existing)return {status:'existing',action,side:decision.side,child:existing.child,core};

  const next=study.commit(env,decision,canonical,'full-match-'+hash([row.id,canonical]));
  const r=next.receipt,replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(replay.ok,JSON.stringify(replay.error??replay.reason));
  assert.equal(r.previousJournalHash,row.id);
  assert.equal(r.preStateHash,row.state);
  assert.equal(r.applyingSeatKey,decision.side);
  assert.equal(r.matchBindingHash,env.matchBindingHash);
  assert.equal(r.proposalHash,action);
  assert.equal(replay.envelope.journalHeadHash,r.journalHash);
  assert.equal(replay.envelope.stateHash,next.envelope.stateHash);
  const summary={...describe(decision,canonical),...provenance};
  const history=replay.envelope.state.round===env.state.round?[...JSON.parse(row.history),{side:decision.side,round:env.state.round,
    type:summary.kind,actor:summary.unit,why:summary.kind,events:r.events.map(({type})=>({type}))}]:[];
  const kernel=rollKernel(r),[outcome]=kernel.outcomes;
  assert(kernel.total>0&&kernel.outcomes.length<=1);
  return {status:'verified',action,side:decision.side,child:r.journalHash,envelope:replay.envelope,summary,history,receipt:r,
    outcome:outcome?.id??'unknown',weight:outcome?.weight??0,total:kernel.total,core};
}

// Call under BEGIN IMMEDIATE. Competing workers may certify the same action
// and dice. Keep the first stored journal for that action and outcome.
export function saveTreeTransition(db,parent,depth,result){
  assert(result.status==='verified'||result.status==='existing');
  assert(['player1','player2'].includes(result.side));
  const anchor=db.prepare('SELECT state,depth,owner FROM node WHERE id=?').get(parent);
  assert.equal(anchor?.depth,depth);
  assert.equal(anchor.state,result.core.preStateHash);
  assert.equal(result.action,result.core.proposalHash);
  if(anchor.owner===null){
    db.prepare('UPDATE node SET owner=? WHERE id=? AND owner IS NULL').run(result.side,parent);
  }else assert.equal(anchor.owner,result.side);
  if(result.status==='existing')return result.child;
  assert.equal(result.receipt.applyingSeatKey,result.side);
  const prior=db.prepare('SELECT child FROM edge WHERE parent=? AND action=? AND outcome=?').get(parent,result.action,result.outcome);
  if(prior)return prior.child;
  const env=result.envelope,st=env.state,child=result.child;
  db.prepare('INSERT INTO node(id,parent,state,env,depth,round,scores,terminal,winner,history,step) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(child,parent,env.stateHash,pack(env),depth+1,st.round,JSON.stringify(st.scores),Number(!!st.gameOver),
      st.winner??null,JSON.stringify(result.history),JSON.stringify(result.summary));
  db.prepare('INSERT INTO edge(parent,action,outcome,child,weight,total,receipt,summary) VALUES(?,?,?,?,?,?,?,?)')
    .run(parent,result.action,result.outcome,child,result.weight,result.total,JSON.stringify(result.receipt),JSON.stringify(result.summary));
  return child;
}
