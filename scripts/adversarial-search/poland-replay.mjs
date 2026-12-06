import fs from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {context,out as originalOut,frame} from './poland-runtime.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {saveStepBackup} from './poland-step-backup.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

const equipped=process.argv.includes('--equipped');
const cutoff=process.argv.find(arg=>arg.startsWith('--until='));
const until=cutoff?Number(cutoff.slice(8)):Infinity;
assert(!cutoff||(Number.isSafeInteger(until)&&until>=0),'Invalid replay revision');
const out=equipped?new URL('equipped-match/',directory):originalOut;
const read=name=>JSON.parse(fs.readFileSync(new URL(name,out)));
const save=(name,value)=>writeJson(new URL(name,out),value);
const ctx=equipped?restoreEquippedPolandRoom({reuse:false}).room:context({reuse:false});
let env = ctx.initial;
const initialHash = env.stateHash;
assert.equal(initialHash, read('initial.json').stateHash);
assert.equal(env.matchBindingHash,read('initial.json').matchBindingHash);
if(equipped)fs.mkdirSync(new URL('verified/',out),{recursive:true});
let rolls = 0;
const publishedFile=new URL('verified-head.public.json',out);
const published=equipped&&fs.existsSync(publishedFile)?read('verified-head.public.json'):null;
if(published&&process.argv.includes('--resume-verified')){
  assert.equal(published.initialHash,initialHash);
  assert.equal(published.binding,env.matchBindingHash);
  const lastStep='steps/'+published.revision+'.json';
  const exact=published.revision>0&&fs.existsSync(new URL(lastStep,out))
    ?readVerifiedPosition(ctx.engine,ctx.initial,read(lastStep).receipt):null;
  const fallback=published.terminal?published.revision:Math.floor(published.revision/10)*10;
  const anchor=exact?.stateRevision??fallback;
  if(anchor){
    env=exact??read('verified/'+anchor+'.json');
    const receipt=read('steps/'+anchor+'.json').receipt;
    assert.equal(env.stateRevision,anchor);
    assert.equal(env.matchBindingHash,published.binding);
    assert.equal(hash(env.state),env.stateHash);
    assert.equal(env.stateHash,receipt.postStateHash);
    assert.equal(env.journalHeadHash,receipt.journalHash);
  }
  rolls=published.rolls;
  for(let r=anchor+1;r<=published.revision;r++)rolls-=read('steps/'+r+'.json').public.rolls.length;
  console.log('Resuming independent replay from verified checkpoint',anchor);
}
function checkPublished(){
  if(published?.revision===env.stateRevision){
    assert.equal(published.stateHash,env.stateHash);
    assert.equal(published.journal,env.journalHeadHash);
    assert.equal(published.rolls,rolls);
  }
}
checkPublished();
while (!env.state.gameOver) {
  if(env.stateRevision>=until){
    console.log('Independent replay reached budget',env.stateRevision);break;
  }
  const name = 'steps/' + (env.stateRevision + 1) + '.json';
  if (!fs.existsSync(new URL(name, out))) {
    if (!process.argv.includes('--follow')) throw Error('Missing receipt ' + name);
    await wait(1200);
    continue;
  }
  const step = read(name);
  if (step.receipt.action.actionType !== step.public.type) {
    const decision=ctx.menu(env), proposal=step.receipt.proposal;
    const entry=proposal.kind==='parameterized'
      ? decision.space.parameterDomains.find(d=>d.domainId===proposal.domainId)
      : decision.space.finiteActions.find(r=>r.actionKey===proposal.actionKey)?.action;
    assert.equal(entry?.actionType,step.public.type);
  }
  if(step.public.executedType)assert.equal(step.receipt.action.actionType,step.public.executedType);
  const result = ctx.engine.replay({initialEnvelope: env, journal: [step.receipt]});
  assert.equal(result.ok, true, JSON.stringify(result.error));
  assert.equal(result.appliedCount, 1);
  env = result.envelope;
  assert.deepEqual(JSON.parse(JSON.stringify(frame(env))), step.frame);
  assert.deepEqual(step.receipt.events, step.public.events);
  assert.deepEqual(step.receipt.chanceReveal?.reveals?.map(r => r.outcome) ?? [], step.public.rolls);
  assert.equal(step.receipt.postStateRevision, step.public.rev);
  assert.equal(step.receipt.applyingSeatKey, step.public.side);
  rolls += step.public.rolls.length;
  checkPublished();
  if(equipped){
    saveVerifiedPosition(ctx.engine,env);
    saveStepBackup(step,env.stateRevision,env.matchBindingHash);
    if(env.stateRevision%10===0||env.state.gameOver)save('verified/'+env.stateRevision+'.json',env);
    if(env.stateRevision>(published?.revision??0))save('verified-head.public.json',{revision:env.stateRevision,binding:env.matchBindingHash,initialHash,
      stateHash:env.stateHash,journal:env.journalHeadHash,rolls,round:env.state.round,terminal:!!env.state.gameOver});
  }
  if (env.stateRevision % 20 === 0) console.log('Cold replay verified', env.stateRevision);
}
const summary = {verified: env.stateRevision, initialHash, finalHash: env.stateHash, scores: env.state.scores, winner: env.state.winner, rolls};
if(env.state.gameOver){save('replay.public.json', summary);console.log(summary);}
if(equipped&&process.env.POLAND_SEARCH_RELEASE==='v2'){
  const {writeFixedPairProgress}=await import('./poland-fixed-pair-progress.mjs');
  const {runScoreTrial}=await import('./poland-score-task-runner.mjs');
  await writeFixedPairProgress();
  try{
    if(env.state.gameOver){
      await import('./poland-check-score-endings.mjs');
      const {certifyVerifiedEnding}=await import('./poland-certify-only-actions.mjs');
      await certifyVerifiedEnding(ctx);
    }
    await runScoreTrial({coldRoom:ctx});
  }finally{await writeFixedPairProgress();}
}
