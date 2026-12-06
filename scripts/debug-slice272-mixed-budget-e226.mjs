import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {queryRosterBudgetBranchesV1} from '../packages/roster-strategist/roster-budget-branch-query-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const env=await read(c.base+'/product-environment.json'),draft=await read(dir+'/artifacts/'+c.draftRef+'.json'),prior=(await read(dir+'/artifacts/'+c.previousBranches+'.json')).receipt;
const source=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:env.fixtureRoot});
const port=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:source.dataset})});
if(process.argv.includes('--red')){
 assert(!prior.branches.some(x=>x.exactBudget));assert.equal(prior.generationPolicy,'breadth_first_v3');assert.equal(prior.nextPage,null);
 const witness=structuredClone(draft.candidateInput);for(const u of witness.units.filter(u=>u.recordKey==='army_units:marine').slice(0,2))u.compositionKind='small';
 witness.units.push({unitInstanceId:'offline-e226-marauder',recordKey:'army_units:marauder',compositionKind:'large',upgrades:[{upgradeName:'Kinetic Foam'},{upgradeName:'Laser Targeting Systems'}]});
 const audit=port.evaluateRosterCandidate(witness);assert.equal(audit.status,'legal');assert.equal(audit.summary.mineralSpent,2000);
 await fs.writeFile(out+'/red.json',JSON.stringify({status:'reproduced',gap:'existing advertised mutation families cannot be combined with size reductions and new-unit upgrades',savedV3ExactBranches:0,witnessOnlyNotAdopted:true,witness,audit,modelCalls:0,productionWrites:0},null,2));console.log(JSON.stringify({red:'reproduced',nativeWitnessSpent:audit.summary.mineralSpent}));
}else{
 const before=JSON.stringify(draft.candidateInput),start=performance.now(),r=queryRosterBudgetBranchesV1({armyBuilderPort:port,candidateInput:draft.candidateInput,generationPolicy:'mixed_breadth_first_v4',maximumEvaluations:24,maximumMutationDepth:5});
 assert.equal(JSON.stringify(draft.candidateInput),before);assert(r.branches.some(b=>b.exactBudget),'first bounded page should find a full-cost legal candidate for actual B2');
 assert(r.branches.some(b=>b.exactBudget&&b.steps.some(s=>s.mutationKind==='change_composition')&&b.steps.some(s=>s.mutationKind==='add_upgrade')));
 assert.equal(r.exactBudgetImpossibilityClaimed,false);assert.equal(r.strategyRankingPerformed,false);assert.equal(r.searchScope.compoundOperations,'size_changes_and_dependent_additions');
 for(const b of r.branches)assert.deepEqual(b.candidateInput.tacticalCardRecordKeys,draft.candidateInput.tacticalCardRecordKeys);
 assert(!r.branches.flatMap(b=>b.steps).some(s=>['remove_upgrade','remove_unit','replace_tactical_card'].includes(s.mutationKind)));
 const exact=r.branches.filter(b=>b.exactBudget);await fs.writeFile(out+'/native.json',JSON.stringify({status:'passed',elapsedMs:performance.now()-start,checks:['actual B2 first page contains independently Native-audited exact candidates','size changes and new-unit upgrades actually combine','source/card selection unchanged; excluded edit families absent','finite scope and no strategy ranking preserved'],result:r,modelCalls:0,productionWrites:0},null,2));console.log(JSON.stringify({status:'passed',exact:exact.length,evaluated:r.evaluatedMutationCount,elapsedMs:performance.now()-start}));
}
