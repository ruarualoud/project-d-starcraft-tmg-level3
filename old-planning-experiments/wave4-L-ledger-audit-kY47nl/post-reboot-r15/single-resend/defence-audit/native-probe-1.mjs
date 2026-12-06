import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';
export async function run({R,env,engine,grant,local,unpack}){
 const {resolveStarcraftTmgDeterministicSingletonActionV1:auto}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
 const out=path.join(R,'defence-audit'),res={};const save=()=>fs.writeFile(path.join(out,'branches.public.json'),JSON.stringify(res,null,2));
 const entries=m=>[...m.finiteActions.map(x=>({kind:'finite',id:x.actionKey,action:x.action,proposal:{kind:'finite',actionKey:x.actionKey}})),...m.parameterDomains.map(x=>({kind:'parameterized',id:x.domainId,action:x}))];
 const describe=m=>entries(m).map(e=>({action:e.action.actionType,params:e.action.parameterSchema}));
 const info=s=>{const p=s.pendingOfficialRangedPrecisionChoice;return {stage:p?.stage??null,active:s.activeSideKey,forge:s.cardResources.player2.find(c=>c.officialCardRecordKey==='tactical_cards:forge').readiness,tough:p?.toughValue,hitRolls:p?.hitRolls,failedHit:p?.failedHitDieIndices,armourRolls:p?.armourRolls,armourFacts:p?.armourFacts}};
 function apply(e,s,proposal){const seatAuthority=grant(s),p=engine.preview({envelope:e,seatAuthority,proposal});assert.ok(p.ok,p.reason);const c=engine.confirmPreview({envelope:e,seatAuthority,preview:p.preview});assert.ok(c.ok,c.reason);
 const controlLease=engine.issueControlLease({seatAuthority,sessionId:'L-offline-defence-'+s,leaseFence:1,issuedAtRoomRevision:e.stateRevision});
 const a=engine.apply({envelope:e,expectedStateRevision:e.stateRevision,seatAuthority,controlLease,preview:p.preview,confirmation:c.confirmation,idempotencyKey:'L-offline-defence-'+p.preview.previewId});assert.ok(a.ok,a.reason);return a;}
 for(const [arm,f] of [['pass','provider-fork/accepted.private.gz'],['groundArmor','verified-predecessor-tests/scoped_forecast.private.gz']]){
 const sample=await unpack(path.join(R,f));const a0=sample.applied??sample;const verified=engine.replay({initialEnvelope:env,journal:[a0.receipt]});assert.ok(verified.ok,verified.reason);let e=verified.envelope;assert.equal(e.stateHash,a0.envelope.stateHash);const steps=[];res[arm]={r16Hash:e.stateHash,initial:info(e.state),steps};await save();
 for(let i=0;i<3;i++){const s=e.state.activeSideKey,m=engine.legalSpace(e,{seatAuthority:grant(s)}),forced=auto(entries(m));const step={revision:e.stateRevision,side:s,menu:describe(m),forced:!!forced};steps.push(step);await save();
 if(!forced||!/^resolve_ranged_attack_(defence|evade)(_pool)?$/.test(forced.selected.action.actionType))break;
 const a=apply(e,s,forced.proposal),replay=engine.replay({initialEnvelope:e,journal:[a.receipt]});assert.ok(replay.ok,replay.reason);assert.equal(replay.envelope.stateHash,a.envelope.stateHash);
 Object.assign(step,{postRevision:a.envelope.stateRevision,receiptHash:a.receipt.journalHash,replayHash:replay.envelope.stateHash,after:info(a.envelope.state),events:a.receipt.events.map(row=>Object.fromEntries(Object.entries(row).filter(([k,v])=>!k.endsWith('Hash')&&k!=='trainingTruth'&&JSON.stringify(v).length<950)))});await save();console.log(arm,step.revision,step.after.stage);e=a.envelope;
 }}
 console.log('native comparison complete');return 'done';}
