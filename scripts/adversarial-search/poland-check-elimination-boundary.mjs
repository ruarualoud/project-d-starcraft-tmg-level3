import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createOfficialScoringFinalizationRulesDataBundleV1 as bind} from '../../packages/source-data/official-scoring-finalization-rules-data-bundle-v1.mjs';
import {resolveOfficialArmyEliminationV1 as resolve} from '../../packages/rule-atoms/official-scoring-finalization-rules-kernel-v1.mjs';
import {OFFICIAL_DEVELOPMENT_TRANCHE_DATASET_HASH as kernelDataset,OFFICIAL_DEVELOPMENT_TRANCHE_SNAPSHOT_HASH as kernelSnapshot} from '../../packages/source-data/official-development-tranche-source-lock-v1.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {writeJson} from './poland-budget-root.mjs';

const base=new URL('../../',import.meta.url),release=new URL('build/fixed-match-budget-v2/',base);
const read=u=>JSON.parse(fs.readFileSync(u));
const manifest=read(new URL('equipped-release/manifest.json',release));
const dataset=read(new URL(manifest.source.datasetRef,base));
assert.equal(dataset.datasetHash,manifest.source.datasetHash);assert.equal(dataset.sourceSnapshotHash,manifest.source.snapshotHash);
const initial=read(new URL('equipped-match/initial.json',release)),state=initial.state;
const r=read(new URL('equipped-match/steps/1.json',release)).receipt;
const {journalHash,refereeSignature,audit,...body}=r;
assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
assert.equal(r.previousJournalHash,initial.journalHeadHash);assert.equal(r.matchBindingHash,initial.matchBindingHash);
assert.equal(hash(state),r.preStateHash);assert.equal(state.officialGameplayDataBundle.normalizedDatasetHash,dataset.datasetHash);
const mission=state.officialMissionEffectCatalogue.missions.find(m=>m.missionEffectIrHash===state.officialMissionRuntimeState.missionEffectIrHash);
assert.equal(mission.terminal.armyEliminationRuleOwner,'core_rules');
const evidence={scope:'direct_core_binding_probe',binding:initial.matchBindingHash,sourceReceipt:journalHash,sourceState:r.preStateHash,
  mission:mission.missionEffectIrHash,ruleOwner:mission.terminal.armyEliminationRuleOwner,
  sourceDataset:dataset.datasetHash,sourceSnapshot:dataset.sourceSnapshotHash,kernelDataset,kernelSnapshot,cases:[],
  integratedTriggerProved:false,reachableFromOpeningProved:false,trainingTruth:false};
let bundle;
try{bundle=bind({dataset,gameplayDataBundle:state.officialGameplayDataBundle,reserveLifecycleDataBundle:state.officialReserveLifecycleDataBundle,
  battlefieldTokenMarkerRulesDataBundle:state.officialBattlefieldTokenMarkerRulesDataBundle});}
catch(e){
  assert.equal(e.message,'SCORING_FINALIZATION_DATASET_INVALID');
  assert(dataset.datasetHash!==kernelDataset||dataset.sourceSnapshotHash!==kernelSnapshot);
  evidence.directBinding='source_version_mismatch';evidence.diagnostic=e.message;
}
if(bundle){
  evidence.directBinding='bound';evidence.bundle=bundle.bundleHash;
  for(const eliminated of [[],['player1'],['player2'],['player1','player2']]){
    const input={state:{...state,pieces:state.pieces.filter(p=>!eliminated.includes(p.sideKey))},scoringFinalizationRulesDataBundle:bundle};
    if(eliminated.length===2){
      assert.throws(()=>resolve(input),/ARMY_ELIMINATION_SIMULTANEOUS_OUTCOME_UNRESOLVED/);
      evidence.cases.push({eliminated,adjudication:'unknown'});continue;
    }
    const result=resolve(input);assert.deepEqual(result.eliminatedSideKeys,eliminated);
    assert.equal(result.terminal,eliminated.length===1);
    evidence.cases.push({eliminated,terminal:result.terminal,survivingSide:result.survivingSideKey,resultingScores:result.resultingScores});
  }
}
writeJson(new URL('equipped-match/elimination-binding.public.json',release),evidence);
console.log(evidence.directBinding,evidence.diagnostic??evidence.cases.length);
