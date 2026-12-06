import fs from 'node:fs';import z from 'node:zlib';import path from 'node:path';import assert from 'node:assert/strict';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});const read=p=>JSON.parse(z.gunzipSync(fs.readFileSync(p)));
const report={checks:[],modelCalls:0,originalWrites:0};const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
try{
 const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
 const cached=read('build/systematic-repair-20261110/terminal-engineering/known-112.json.gz');let state=cached.state;
 const runtime=createOfficialCurrentProductMatchRuntimeV1({state:cached.initial.state,dataset});
 for(let rev=112;rev<=116;rev++){
  const step=read('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1/training/steps/'+String(rev).padStart(6,'0')+'.json.gz');
  const prior=step.action.appliedAction,legal=runtime.enumerate(state,{sideKey:step.actorInput.seatKey});let action;
  if(step.action.proposal.kind==='finite')action=legal.candidates.find(c=>c.actionType===prior.actionType&&c.chosenFirstActorSideKey===prior.chosenFirstActorSideKey);
  else{
   const oldDomain=step.actorInput.legalSpace.parameterDomains.find(d=>d.domainId===step.action.proposal.domainId);
   const domain=legal.parameterDomains.find(d=>d.actionType===prior.actionType&&d.pieceId===prior.pieceId
    &&(d.actionType!=='ranged_attack'||d.sourceDomain.constraints.profileKey===oldDomain.sourceDomain.constraints.profileKey));
   assert(domain,'current equivalent domain at '+rev);action=runtime.instantiate(state,domain,step.action.proposal.parameters).action;
  }
  assert(action);state=runtime.apply(state,action,{postRevision:rev+1,matchBinding:cached.initial.matchBinding,chanceReveals:step.outcome.chanceReveal?.reveals||[]}).state;
 }
 assert(state.pendingCurrentProductRangedSequence);fs.writeFileSync(out+'/after-first-weapon.json.gz',z.gzipSync(JSON.stringify(state)));
 const legal=runtime.enumerate(state,{sideKey:'player1'});report.menu=legal.parameterDomains.map(d=>({type:d.actionType,pieceId:d.pieceId}));save();
 assert(legal.parameterDomains.some(d=>d.actionType==='ranged_attack'),'remaining weapons available');
 assert(legal.parameterDomains.every(d=>d.sourceRuntimeKind==='ranged'));
 assert(legal.candidates.every(c=>c.sourceRuntimeKind==='ranged'));
 const old=read('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1/training/steps/000117.json.gz');
 const ability=old.actorInput.legalSpace.parameterDomains.find(d=>d.domainId===old.action.proposal.domainId);
 assert.throws(()=>runtime.instantiate(state,ability,old.action.proposal.parameters),/RANGED_SEQUENCE_PENDING/);
 report.checks.push('actual_first_weapon_retains_ranged_only_and_rejects_mid_action_ability');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}save();console.log(JSON.stringify(report));
