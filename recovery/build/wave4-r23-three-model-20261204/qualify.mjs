import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';
import {deploymentPairOptions} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/deployment-pair-submission-v2.mjs';
import {currentDeploymentProbe} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/deployment-probe-reading-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {assertSameStrategy} from './same-strategy.mjs';
const d=import.meta.dirname, form=path.resolve(d,'../wave4-offline-resume-20261204/planner-checkpoint');
const read=async n=>JSON.parse(await fs.readFile(path.join(d,n)));
assert((await read('wire.public.json')).ok);
const src=await fs.readdir(path.join(d,'before'),{recursive:true});
const product={};
for(const f of src.filter(f=>f.endsWith('.mjs'))) product[f]=createHash('sha256').update(await fs.readFile(path.join(form,f))).digest('hex');
const cells={},all=[];
for(const arm of ['Gate','Far']){
 const rows=[];
 for(const model of ['mini','luna','sol']){
  const r=await read(arm+'-'+model+'/preflight/checked.json');rows.push(r);
  cells[arm+'-'+model]=r.seatPayloadHash;all.push(r);
 }
 assert.equal(new Set(rows.map(r=>r.seatPayloadHash)).size,1);
}
assert.equal(new Set(all.map(r=>r.history)).size,1);
assert.equal(new Set(all.map(r=>r.placementParametersHash)).size,1);assert.equal(new Set(all.map(r=>r.board)).size,2);
const f=await read('far-proof.public.json');
const setup=JSON.parse(gunzipSync(await fs.readFile(path.join(d,'state/Far-complete-input.gz'))));
const gate=JSON.parse(gunzipSync(await fs.readFile(path.resolve(d,'../wave4-r23-deployment-reachability-20261204/state/Gate-complete-input.gz'))));
assertSameStrategy(gate,setup);
const a=setup.input.spatialActionSpace.authority,v=setup.input.spatialObservation,rs=setup.rows;
function reseal(probe){const {evidenceRef,...body}=probe;return {...body,evidenceRef:hash(body)};}
const check=probe=>currentDeploymentProbe(reseal(probe),rs,a,v);
assert.equal(check(f.probe).finding,'opponent_cannot_engage_our_target_after_either');
const missing=structuredClone(f.probe);missing.outcomes[0].excludedLeaders-=1;assert.equal(check(missing),null);
const unknown=structuredClone(f.probe);unknown.outcomes[0].status='unknown';assert.equal(check(unknown),null);
const stale=structuredClone(f.probe);stale.authority.stateHash='0'.repeat(64);assert.equal(check(stale),null);
const equalPositive=structuredClone(f.probe);
equalPositive.outcomes.forEach(o=>{o.status='reachable';o.completeFormationApplied=true;});assert.equal(check(equalPositive).finding,'opponent_can_engage_our_target_after_both');
const table={observation:{...f.probe,observedFactRef:f.probe.evidenceRef},placements:rs.map((r,i)=>({...r,unitName:r.unitId,modelCount:i===0?3:2,remainingSupply:i===0?0:1}))};
for(const badHash of ['0'.repeat(64),table.observation.outcomes[1].actionHash]){
 const bad=structuredClone(table);bad.observation.outcomes[0].actionHash=badHash;assert.equal(deploymentPairOptions(bad),null);
}
for(const reversed of [false,true]){
 const pair=deploymentPairOptions({...table,placements:reversed?[...table.placements].reverse():table.placements});assert.equal(pair.length,2);assert(pair.every(o=>!('deny_tested_contact' in o.benefits)));
}
const result={ok:true,product,cells,originalStateHash:all[0].board,farStateHash:f.board,lockedPlanAndHistoryAndDeployments:true,profiles:'Responses low, 4096, no retry, one first planning submission per cell',grading:'Read only original model-owned choice and text; separately check first signature, exact action, explicit marginal contact direction and resource/body counterweight. A retained choice can be warranted. A referee-inserted fact or an enum rendered invalid by the tool does not by itself count as tactical reasoning. Both arms have identical display order to avoid confounding the intervention.',boundaries:'No match actions. Six requests total. One sample per cell; no head-to-head outcome.'};
const output=path.join(d,'qualified.public.json');
const existing=await fs.readFile(output,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
if(existing) assert.deepEqual(result,JSON.parse(existing),'An existing frozen qualification may not be replaced.');
else await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log('6 cells qualified; equal evidence and negative controls passed');
