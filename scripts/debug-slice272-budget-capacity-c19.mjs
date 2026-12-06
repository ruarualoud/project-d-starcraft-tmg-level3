// Regression: actual D r7 had zero Hero/Elite usage. The capacity query
// omitted their card directions because undefined + slots became NaN.
// Replay only exact saved Builder receipts; never synthesize legality.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {queryRosterBudgetBranchesV1} from '../packages/roster-strategist/roster-budget-branch-query-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const out=await fs.mkdtemp(root+'build/slice272-budget-capacity-c19-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,receiptReplayOnly:true};
try{
  const draft=await read('53e78bc1d1033f6854631a65b2ff56809fe7b89d3bd33bef86548e6f5596a94c');
  const before=JSON.stringify(draft);
  const baseline=await read('51864ef10cad3a4ec9f205a99be12f613496644a1c9cb2b4a43ddc27dc42bc4b');
  const menu=await read('0b46d7cb2bc8dec9e9bb66ddf4ccbe1af7d8ffbe4f6e2e75a54a506ae58a0b36');
  const saved=(await read('6836922cac0ede9058dc7d8f4e4ec5153e70e105e0c91ef02cf10fe04135cb29')).receipt;
  const after=await read('94edc7c9c186b5759eb0538d3dfa28be86926b636e47647f077c5debc9824025');
  const afterAudit=await read('89e9e3e62ed9c75a96769b5e201a4ad7ef304ed2a39935017d62b924e180c5a8');
  const sourceHash=hash(draft.candidateInput),afterHash=hash(after.candidateInput);
  assert.equal(sourceHash,saved.sourceCandidateHash);
  assert.equal(afterHash,saved.branches[0].candidateHash);
  let evaluations=0;
  const port={enumerateArmyBuildingChoices:()=>structuredClone(menu),evaluateRosterCandidate(candidate){
    evaluations++;
    const key=hash(candidate);
    if(key===sourceHash)return structuredClone(baseline);
    if(key===afterHash)return structuredClone(afterAudit);
    throw Error('UNRECORDED_CANDIDATE_NOT_A_NATIVE_VERDICT:'+key);
  }};
  const result=queryRosterBudgetBranchesV1({armyBuilderPort:port,candidateInput:draft.candidateInput,
    generationPolicy:'breadth_first_v3',maximumMutationDepth:5,maximumEvaluations:1,startOffset:0});
  assert.equal(evaluations,2);
  assert.deepEqual(result.branches[0],saved.branches[0]);
  report.checks.push('exact old branch and Native receipts retained; no new Rules result, population or cursor inferred');
  const hero=result.capacityDirections.find(d=>d.tacticalCardRecordKey==='tactical_cards:supply_depot'
    &&d.replacedCardRecordKey===null&&d.newlyFittingUnits.some(u=>u.recordKey==='army_units:jim_raynor'));
  assert.ok(hero,'zero-used Hero is omitted: Supply Depot must expose the Raynor slot direction, not a legal-army verdict');
  const elite=result.capacityDirections.find(d=>d.tacticalCardRecordKey==='tactical_cards:factory'
    &&d.replacedCardRecordKey===null&&d.newlyFittingUnits.some(u=>u.recordKey==='army_units:goliath'));
  assert.ok(elite,'zero-used Elite is omitted: Factory must expose the Goliath slot direction');
  assert.equal(hero.legal,'not_rules_audited');assert.equal(elite.legal,'not_rules_audited');
  for(const previous of saved.capacityDirections)assert.ok(result.capacityDirections.some(d=>
    d.tacticalCardRecordKey===previous.tacticalCardRecordKey&&d.replacedCardRecordKey===previous.replacedCardRecordKey
    &&previous.newlyFittingUnits.every(u=>d.newlyFittingUnits.some(v=>v.recordKey===u.recordKey&&v.compositionKind===u.compositionKind))));
  assert.equal(result.strategyRankingPerformed,false);
  assert.equal(result.exactBudgetImpossibilityClaimed,false);
  assert.equal(JSON.stringify(draft),before);
  report.checks.push('unused-slot directions restored; prior directions retained; advisory-only/no selection/no source mutation');
  report.directions={hero,elite};report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
