import fs from 'node:fs';
import assert from 'node:assert/strict';
import {context,out as originalOut,frame} from './poland-runtime.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {writeJson,directory} from './poland-budget-root.mjs';
import {select} from './poland-policy.mjs';
import {resolvedCombatEvents} from './poland-combat-events.mjs';
const equipped=process.argv.includes('--equipped');
const out=equipped?new URL('equipped-match/',directory):originalOut;
const ctx=equipped?restoreEquippedPolandRoom().room:context(),{initial}=ctx;
const read=name=>JSON.parse(fs.readFileSync(new URL(name,out)));
const save=(name,data)=>writeJson(new URL(name,out),data);
fs.mkdirSync(new URL('steps/',out),{recursive:true});
const exists=name=>fs.existsSync(new URL(name,out));
if(!exists('initial.json'))save('initial.json',initial);
assert.equal(read('initial.json').stateHash,initial.stateHash);
assert.equal(read('initial.json').matchBindingHash,initial.matchBindingHash);
let env=exists('head.json')?read('head.json'):initial;
const trace=[];
for(let r=1;r<=env.stateRevision;r++)trace.push(read('steps/'+r+'.json').public);
// Recover a receipt durably published just before interruption of the head write.
while(exists('steps/'+(env.stateRevision+1)+'.json')){
 const step=read('steps/'+(env.stateRevision+1)+'.json');
 const verified=ctx.engine.replay({initialEnvelope:env,journal:[step.receipt]});
 assert.ok(verified.ok,JSON.stringify(verified.error));
 env=verified.envelope;assert.equal(env.stateHash,step.frame.hash);
 trace.push(step.public);save('head.json',env);
}
const until=Number(process.argv.find(arg=>arg.startsWith('--until='))?.slice(8)??Infinity);
while(!env.state.gameOver&&env.stateRevision<until){
 assert.ok(env.stateRevision<380,'Decision limit');
 const started=performance.now(),decision=ctx.menu(env),menuDone=performance.now();
 const proposal=select(ctx,env,decision,trace),chosen=performance.now();
 const {space,side}=decision;
 const item=proposal.kind==='finite'?space.finiteActions.find(x=>x.actionKey===proposal.actionKey).action:space.parameterDomains.find(x=>x.domainId===proposal.domainId);
 const type=item.actionType, rev=env.stateRevision+1;
 const files={deploy:'deployment-key',ranged_attack:'attack-key'};
 const key=files[type];
 if(key&&!exists(key+'.json'))save(key+'.json',{env,proposal,side});
 if(env.state.round===5 && env.state.phase==='combat' && type==='pass'){
   save('late-pass-'+side+'.json',{env,proposal,side});
 }
 if(env.state.round===5 && type==='choose_first_actor' && env.state.phase==='combat'&&!exists('ending-key.json'))save('ending-key.json',{env,proposal,side});
 const a=ctx.commit(env,decision,proposal,'poland-r1-'+rev);
 const applied=performance.now();
 const row={rev,side,type,executedType:a.receipt.action.actionType,actor:item.pieceId??null,weapon:item.weaponName??null,target:proposal.parameters?.targetUnitId??null,round:env.state.round,phase:env.state.phase,
 events:a.receipt.events,rolls:a.receipt.chanceReveal?.reveals?.map(r=>r.outcome)??[]};
 const file='steps/'+rev+'.json';
 if(exists(file)){const old=read(file);assert.equal(old.receipt.postStateHash,a.receipt.postStateHash);}
 save(file,{public:row,receipt:a.receipt,frame:frame(a.envelope)});save('head.json',a.envelope);
 env=a.envelope;trace.push(row);console.log(rev,env.state.round,side,type,row.actor||'',row.events.map(e=>e.type).join('/'));
 if(process.env.POLAND_TIMINGS)console.log('seconds menu/select/apply/write',...[menuDone-started,chosen-menuDone,applied-chosen,performance.now()-applied].map(ms=>(ms/1000).toFixed(1)));
}
if(env.state.gameOver){
 const hits=trace.flatMap(x=>resolvedCombatEvents(x.events));
 assert.ok(hits.length,'Match must include resolved combat');
 const summary={steps:trace.length,round:env.state.round,winner:env.state.winner,reason:env.state.terminalReason,scores:env.state.scores,combat:hits.length,initialHash:initial.stateHash,finalHash:env.stateHash,modelCalls:0,trainingTruth:false};
 save('match.public.json',summary);console.log(summary);
}else{
 console.log('Saved revision',env.stateRevision);
}
