// Regression for the three concrete failures in the 2026-11-09 battle reports.
// Original rooms/Provider stores are read-only. No network or model calls.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import * as melee from '../packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs';
import * as spatial from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import * as abilities from '../packages/product-composition/official-selected-roster-ability-runtime-v1.mjs';
import * as passing from '../packages/rule-atoms/official-activation-pass-executor-v1.mjs';
import * as ledger from '../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import {createOfficialMissionRuntimeV2} from '../packages/rule-atoms/official-standard-mission-runtime-v1.mjs';
import * as live from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {solveStarcraftTmgHypotheticalFormationV1} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {projectFormationMetricsForDecisionV1} from '../packages/online-agent-session/formation-decision-facts-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'build/systematic-repair-20261109/score-supply-formation');
const base=path.join(root,'build/ticket-23-slice-248-standard-2000-aa-live-v1');
const rooms=[path.join(base,'t27-eb698f5991e2d1a7e64c4b3c0540e8b0-r2'),path.join(base,'e260-r1-known-enemy-1794009070199')];
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const remaining=process.argv.includes('--remaining');
const report=remaining?await read(path.join(out,'green-result.json')):{status:'running',modelCalls:0,originalWrites:0,checks:[],trainingTruth:false};
if(remaining){report.previousFailure=report.error;delete report.error;report.status='running';}
const save=()=>fs.writeFile(path.join(out,'green-result.json'),JSON.stringify(report,null,2));
async function source(index,revision=null) {
  const dir=rooms[index],priv=await read(dir+'/runner-private.json');
  const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});
  const row=revision===null?db.prepare('SELECT * FROM sc_rooms').get():db.prepare('SELECT * FROM sc_checkpoints WHERE state_revision=?').get(revision);
  db.close();assert(row,'Saved native source missing');
  const payload=revision===null?row.aggregate_cipher:row.checkpoint_cipher;
  const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(payload).keyId,cacheAggregatePayloads:false});
  return codec.decode(payload,`room:${row.room_id}:${revision===null?'aggregate':`checkpoint:${revision}`}`);
}
async function liveRecord(index,side) {
  const db=new DatabaseSync(rooms[index]+'/seats/'+side+'/provider/live-decisions.sqlite',{readOnly:true});
  const row=db.prepare('SELECT record_json FROM sc_live_decision_records').get();db.close();
  const value=JSON.parse(row.record_json);
  return value.encoding==='gzip-base64'?JSON.parse(gunzipSync(Buffer.from(value.payload,'base64')).toString()):value;
}

try {
  if(!remaining) {
  // Real pending damage has already rolled. Native rebinds the same defender choice.
  const [checkpoint,aggregate]=await Promise.all([source(0,232),source(0)]);
  const state=checkpoint.state,originalHash=hash(state);
  const historical=aggregate.envelope.state.log.find(row=>row.action?.resolutionStage==='defender_casualty_selection'&&row.events?.some(e=>e.type==='impact_damage'));
  const domain=melee.enumerateOfficialSelectedRosterMeleeActionsV1(state,{sideKey:'player1'}).parameterDomains[0];
  const action=melee.instantiateOfficialSelectedRosterMeleeActionV1(state,domain,{casualtySelectionHash:historical.action.casualtySelectionHash}).action;
  const after=melee.applyOfficialSelectedRosterMeleeActionV1(state,action);
  const lost=after.events.find(e=>e.type==='supply_loss_recorded');
  assert.equal(lost.scoreable,true);assert.equal(lost.supplyDelta,1);
  assert.equal(after.state.supplyLossLedger.entries.at(-1).causalSideKey,'player2');
  assert.equal(after.state.supplyLossLedger.scoreableLossCreditedToSide.player2-state.supplyLossLedger.scoreableLossCreditedToSide.player2,1);
  assert.deepEqual(after.events.filter(e=>e.type==='impact_damage'),historical.events.filter(e=>e.type==='impact_damage'));
  assert.equal(hash(state),originalHash);
  report.checks.push('Native defender casualty selection retains exact rolled damage/removals; credits attacker player2 +1 Supply VP; original unchanged');await save();

  // Scoring isolation: use the saved R3 control receipt, not a fabricated control verdict.
  // It proves ledger -> mission scoring only, not a newly played remainder of the match.
  const scoreState=structuredClone(after.state);scoreState.phase='cleanup';
  const controlLog=aggregate.envelope.state.log.find(row=>row.round===3&&row.events?.some(e=>e.type==='mission_marker_control_determined'));
  const control=controlLog.events.find(e=>e.type==='mission_marker_control_determined');
  scoreState.log.push(structuredClone(controlLog));
  for(const marker of scoreState.board.missionMarkers) {
    const result=control.markerResults.find(r=>r.markerId===marker.id);
    marker.controlSideKey=result.nextControlSideKey;marker.factionIndicatorSideKey=result.factionIndicatorSideKey;
    marker.controlDeterminedAt={round:3,controlResolutionHash:control.controlResolutionHash};
  }
  const mission=createOfficialMissionRuntimeV2({missionEffectCatalogue:scoreState.officialMissionEffectCatalogue});
  const score=mission.prepareScore({state:scoreState});
  assert.equal(score.payload.resolution.breakdowns.player2.destroyedEnemySupplyVp,scoreState.supplyLossLedger.scoreableLossCreditedToSide.player2);
  const scored=mission.apply({state:scoreState,action:score});
  assert.equal(scored.state.scores.player2-scoreState.scores.player2,score.payload.resolution.breakdowns.player2.roundVp);
  report.checks.push('Native mission prepareScore -> apply consumes corrected ledger; saved-control scoring fixture, not a replayed full match');await save();

  // Direct-impact and defender-choice events share the same classifier. No action-owner inference.
  const all=[aggregate,await source(1)];report.impactEvents=[];
  for(const [i,a] of all.entries()) for(const row of a.envelope.state.log) for(const event of row.events||[]) {
    if(event.type!=='impact_damage'||!event.casualtyModelIds?.length||event.currentSupplyBefore<=event.currentSupplyAfter)continue;
    const piece=a.envelope.state.pieces.find(p=>p.id===event.targetId);
    const before={round:row.round,phase:row.phase,pieces:[{...piece,currentSupply:event.currentSupplyBefore,currentModels:piece.currentModels+event.casualtyModelIds.length}],supplyLossLedger:ledger.createOfficialSupplyLossLedgerV1({round:row.round,rulesRuntimeHash:'a'.repeat(64)})};
    const post={...before,pieces:[{...before.pieces[0],currentSupply:event.currentSupplyAfter,currentModels:piece.currentModels}]};
    const result=ledger.recordOfficialSupplyLossesV1({stateBefore:before,stateAfter:post,action:row.action,events:[event],rulesRuntimeHash:'a'.repeat(64)});
    assert.equal(result.ledger.scoreableLossCreditedToSide.player2,event.currentSupplyBefore-event.currentSupplyAfter);
    // Explicit anomaly injections: no attacker casualties, own removals, and unrelated target do not award VP.
    for(const negative of [{...event,casualtyModelIds:[]},{...event,sideKey:piece.sideKey},{...event,targetId:'different-unit'},{...event,type:'coherency_casualty',pieceId:piece.id}]) {
      const rejected=ledger.recordOfficialSupplyLossesV1({stateBefore:before,stateAfter:post,action:row.action,events:[negative],rulesRuntimeHash:'a'.repeat(64)});
      assert.equal(rejected.ledger.scoreableLossCreditedToSide.player2,0);
    }
    report.impactEvents.push({report:i+1,unitId:piece.id,supplyDelta:event.currentSupplyBefore-event.currentSupplyAfter});
  }
  assert.equal(report.impactEvents.length,3);report.checks.push('All three saved Impact events credit 1/2/2; each of four negative attribution cases remains unscoreable');await save();

  }
  // Same Native window completion/pass, never bypass timing to obtain a deploy domain.
  const saved=await source(1,80);let deployState=saved.state;
  const finish=abilities.enumerateOfficialSelectedRosterAbilityActionsV1(deployState,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='finish_activation');
  assert(finish,'Saved r80 has finishing window');
  const finishAction=abilities.instantiateOfficialSelectedRosterAbilityActionV1(deployState,finish,{}).action;
  deployState=abilities.applyOfficialSelectedRosterAbilityActionV1(deployState,finishAction).state;
  if(deployState.activeSideKey!=='player1') {
    const candidate=passing.enumerateOfficialActivationPassActionsV1(deployState,{sideKey:deployState.activeSideKey})[0];assert(candidate);
    const {isEnabled,disabledReason,score,details,...pass}=candidate;
    deployState=passing.applyOfficialActivationPassV1(deployState,pass).state;
  }
  const menu=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(deployState,{sideKey:'player1',includeDisabled:true});
  const deploy=menu.parameterDomains.filter(d=>d.actionType==='deploy');assert.equal(deploy.length,3);
  for(const d of deploy) {
    assert.equal(d.constraints.supply.available,0);assert.equal(d.constraints.supply.requestedSupply,0);
    assert.equal(d.constraints.supply.poolRequirementSatisfied,true);assert.equal(d.constraints.supply.unitSupply.baseSupply,1);
    assert(d.constraints.supply.unitSupply.applicableDefinitionIds.length);
  }
  const planner=live.projectStarcraftTmgPlanningActionSpaceForPromptV1({parameterDomains:deploy,finiteActions:[]});
  for(const d of planner.parameterDomains)assert.deepEqual(d.supply,deploy.find(x=>x.domainId===d.domainId).constraints.supply);
  const normal=structuredClone(deployState);for(const p of normal.pieces.filter(p=>deploy.some(d=>d.pieceId===p.id))) {
    p.selectedUpgradeNames=p.selectedUpgradeNames.filter(n=>n!=='Advanced Medic Facilities');
    p.equipment=p.equipment.filter(e=>e.equipmentName!=='Advanced Medic Facilities');
  }
  const normalMenu=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(normal,{sideKey:'player1',includeDisabled:true});
  assert.equal(normalMenu.parameterDomains.filter(d=>d.actionType==='deploy').length,0);
  assert(normalMenu.candidates.some(c=>c.disabledReason==='SELECTED_SPATIAL_DEPLOY_SUPPLY_UNAVAILABLE'));
  report.deployment=deploy.map(d=>({pieceId:d.pieceId,supply:d.constraints.supply}));
  report.checks.push('Native finish/pass -> three Medic deploy domains at available0/requested0; Planner receives same cost/source; removing actual pool-cost upgrade blocks nonzero-cost deployment');await save();

  const record=await liveRecord(0,'player2'),choice=Object.values(record.decisions).find(d=>d.authority.stateRevision===29),receipt=choice.queryReceipts.find(r=>r.queryKind==='space.solve_formation');
  const receiptHash=hash(receipt),projected=live.compactQueryReceiptForPrompt(receipt);
  assert(!JSON.stringify(projected).includes('solverScore'));assert(!Object.hasOwn(projected.result,'paretoDiversity'));
  for(const option of projected.result.formationOptions) {
    const original=receipt.result.formationOptions.find(o=>o.formationOptionId===option.formationOptionId);
    assert.deepEqual(option.anchor,original.anchor);
    assert.deepEqual(option.tacticalMetrics,projectFormationMetricsForDecisionV1(original.tacticalMetrics));
    assert.deepEqual(option.slots.map(s=>s.position),original.slots.map(s=>s.position));
  }
  assert.equal(hash(receipt),receiptHash);assert.equal(projected.result.formationOptions.length,6);
  report.checks.push('Saved Raptor six-option receipt: score/ranking withheld; IDs, all coordinates and measured metrics preserved; raw receipt unchanged');await save();

  // Compare the actual shared packing algorithm before/after with a small real unit.
  const baselinePath=path.join(out,'legal-formation-search-v1.mjs.before');
  const baselineText=(await fs.readFile(baselinePath,'utf8')).replace(/from\s+(["'])(\.\.?\/[^"']+)\1/g,(_,q,p)=>`from ${q}${pathToFileURL(path.resolve(root,'packages/online-agent-session',p)).href}${q}`);
  const oldSolver=await import('data:text/javascript;base64,'+Buffer.from(baselineText).toString('base64'));
  let success=0;
  for(const anchor of [{xMilliInches:50000,yMilliInches:34000},{xMilliInches:30000,yMilliInches:34000}]) {
    const input={state:deployState,pieceId:'medic_1',anchor,formationObjectives:[{kind:'compact',weight:3,targetIds:[]}]};
    const old=oldSolver.solveStarcraftTmgHypotheticalFormationV1(input),current=solveStarcraftTmgHypotheticalFormationV1(input);
    if(!old){assert.equal(current,null);continue;}
    success++;assert.deepEqual(current.rows,old.rows);assert.deepEqual(current.metrics,projectFormationMetricsForDecisionV1(old.metrics));
  }
  assert(success>0);report.checks.push('Shared live/pregame placement generator before/after produces identical complete model positions; only exposed heuristic/ranking removed');
  await fs.writeFile(path.join(out,'request-fixture.json'),JSON.stringify({deployment:planner,formation:projected},null,2));
  const cold=await read(path.join(out,'request-fixture.json'));assert.deepEqual(cold,{deployment:planner,formation:projected});
  report.checks.push('New request facts survive file cold read; source rooms and original paid records are read-only');
  report.status='passed';await save();console.log(JSON.stringify(report));
}catch(error){report.status='failed';report.error={name:error.name,message:error.message,stack:error.stack};await save();console.error(error);process.exitCode=1;}
