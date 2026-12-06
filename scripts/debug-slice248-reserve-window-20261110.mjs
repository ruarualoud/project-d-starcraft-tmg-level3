import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsV1} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const out=path.resolve(process.argv[2]); fs.mkdirSync(out,{recursive:true});
const source='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1';
const report={source,checks:[],modelCalls:0,originalWrites:0};
const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
try {
  const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
  const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
  const seedPrivate=JSON.parse(fs.readFileSync(source+'/runner-private.json','utf8'));
  const seedDb=new DatabaseSync(source+'/room.sqlite',{readOnly:true});
  const seedRow=seedDb.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();seedDb.close();
  const seedCodec=createStarcraftTmgPrivatePayloadCodec({key:seedPrivate.storeEncryptionKeyBase64,keyId:JSON.parse(seedRow.initial_envelope_cipher).keyId,cacheAggregatePayloads:false});
  const runtimeSeed=seedCodec.decode(seedRow.initial_envelope_cipher,`room:${seedRow.room_id}:initial-envelope`).state;
  const cached=process.argv[3]; let state,matchBinding;
  if(cached) ({state,matchBinding}=JSON.parse(zlib.gunzipSync(fs.readFileSync(cached))));
  else {
    const priv=JSON.parse(fs.readFileSync(source+'/runner-private.json','utf8'));
    const db=new DatabaseSync(source+'/room.sqlite',{readOnly:true});
    const row=db.prepare('select * from sc_checkpoints where state_revision=72').get();
    const room=db.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();db.close();
    const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.checkpoint_cipher).keyId,cacheAggregatePayloads:false});
    state=codec.decode(row.checkpoint_cipher,`room:${row.room_id}:checkpoint:72`).state;
    matchBinding=codec.decode(room.initial_envelope_cipher,`room:${row.room_id}:initial-envelope`).matchBinding;
    const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({state:runtimeSeed,dataset})});
    for(let rev=72;rev<74;rev++){
      const step=JSON.parse(zlib.gunzipSync(fs.readFileSync(source+'/training/steps/'+String(rev).padStart(6,'0')+'.json.gz')));
      const prior=step.action.appliedAction;
      // Reconstruct the same finite lifecycle choices in the isolated state;
      // do not submit an old signed pre-state hash as a new proposal.
      const fresh=runtime.enumerate(state,{sideKey:step.actorInput.seatKey,matchBinding}).candidates
        .find(c=>c.actionType===prior.actionType&&c.pieceId===prior.pieceId);
      state=runtime.apply(state,fresh||prior,{postRevision:rev+1,matchBinding,chanceReveals:step.outcome.chanceReveal||[]}).state;
    }
    fs.writeFileSync(out+'/before-round-end.json.gz',zlib.gzipSync(JSON.stringify({state,matchBinding})));
  }
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({state:runtimeSeed,dataset})});
  if(process.argv[4]) {
    state=JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[4])));
    report.reusedPassedEvidence=path.dirname(process.argv[4])+'/result.json';
  } else {
  const end=runtime.enumerate(state,{sideKey:state.firstPlayerSideKey}).candidates.find(c=>c.actionType==='resolve_current_product_end_of_round_effects');
  assert(end,'native round-end boundary');
  const opened=runtime.apply(state,end,{postRevision:75});
  state=opened.state;
  report.pending=state.pendingBattlefieldAssetOpportunities;save();
  assert(report.pending.some(x=>/reserve/i.test(x.opportunityKind)),'historical native reserve opportunity');
  const side=report.pending[0].sideKey;
  const legal=runtime.enumerate(state,{sideKey:side});
  report.actions=legal.candidates.map(x=>x.actionType);
  report.domains=legal.parameterDomains.map(x=>({id:x.domainId,kind:x.sourceDomain?.effectKind}));save();
  assert(legal.parameterDomains.some(x=>x.sourceDomain?.effectKind==='reserve_indicator_deploy'),'Shade must reach the owning player through the product legal space');
  report.checks.push('historical_shade_opportunity_reaches_owner');
  assert.equal(state.activeSideKey,side);
  assert.equal(runtime.enumerate(state,{sideKey:side==='player1'?'player2':'player1'}).candidates.length,0);
  assert(!legal.candidates.some(x=>x.actionType==='resolve_current_product_cleanup_refresh'));
  report.checks.push('owner_priority_and_no_cleanup_bypass');save();
  }
  // Persist exactly the unresolved product state, then instantiate its native
  // parameter domain after cold JSON recovery, without a model or old intent.
  fs.writeFileSync(out+'/opened.json.gz',zlib.gzipSync(JSON.stringify(state)));
  state=JSON.parse(zlib.gunzipSync(fs.readFileSync(out+'/opened.json.gz')));
  const side=state.activeSideKey;
  const domain=runtime.enumerate(state,{sideKey:side}).parameterDomains.find(x=>x.sourceDomain?.effectKind==='reserve_indicator_deploy');
  const result=searchStarcraftTmgLegalFormationOptionsV1({state,domain,
    request:{maximumOptions:1,maximumCandidateAttempts:64},
    instantiate:(s,d,p)=>runtime.instantiate(s,d,p,{matchBinding})});
  report.search={options:result.optionCount,reason:result.reason,failureCounts:result.failureCounts};save();
  assert(result.formationOptions?.length,'native legal Shade formation');
  const applied=runtime.apply(state,runtime.instantiate(state,domain,result.formationOptions[0].canonicalParameters,{matchBinding}).action,{postRevision:76,matchBinding});
  assert(applied.events.some(x=>x.type==='reserve_deployed_via_special_entry'));
  assert.equal(applied.state.pendingBattlefieldAssetOpportunities.length,state.pendingBattlefieldAssetOpportunities.length-1);
  report.checks.push('cold_native_shade_placement_consumes_one_opportunity');
  state=applied.state;
  while(state.pendingBattlefieldAssetOpportunities.length){
    const choices=runtime.enumerate(state,{sideKey:state.activeSideKey});
    const decline=choices.candidates.find(x=>x.actionType==='decline_current_product_round_end_opportunity');
    assert(decline);state=runtime.apply(state,decline).state;
  }
  const cleanup=runtime.enumerate(state,{sideKey:state.firstPlayerSideKey}).candidates.find(x=>x.actionType==='resolve_current_product_cleanup_refresh');
  assert(cleanup,'cleanup opens only after all choices');
  const clean=runtime.apply(state,cleanup);
  assert.equal(clean.state.currentProductMatchLifecycle.step,'determine_initiative');
  assert.equal(clean.state.pendingBattlefieldAssetOpportunities.length,0);
  report.checks.push('explicit_decline_all_remaining_then_cleanup_successor');
  // A current, otherwise correctly hashed cleanup action still cannot erase
  // outstanding choices; this is an execution guard, not just UI filtering.
  const pending=JSON.parse(zlib.gunzipSync(fs.readFileSync(out+'/opened.json.gz')));
  const forged=structuredClone(cleanup);forged.sourceAction.preStateHash=hash(pending);
  const {actionHash:old,...body}=forged.sourceAction;forged.sourceAction.actionHash=hash(body);forged.sourceActionHash=hash(forged.sourceAction);
  assert.throws(()=>runtime.apply(pending,forged),/ROUND_END_CHOICES_PENDING/);
  report.checks.push('direct_cleanup_rejected_while_pending');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
save();console.log(JSON.stringify(report));
