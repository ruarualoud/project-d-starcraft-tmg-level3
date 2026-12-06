// Specific C r13 failure: an eligibility/slot menu was treated as complete
// card effects. Use the saved Plan/menu/full source, never a model mock fact.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as builder from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'build/slice272-menu-source-coverage-c27-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const bytes=await fs.readFile(source+'/workflow.json','utf8'),saved=JSON.parse(bytes);
  const get=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
  const menu=await get('0b46d7cb2bc8dec9e9bb66ddf4ccbe1af7d8ffbe4f6e2e75a54a506ae58a0b36');
  const dropship=await get('8193a4e722eb180bac7d9025753e587256fce429274b4aa8906f40a10df1efd8');
  const old=menu.tacticalCandidates.find(c=>c.recordKey===dropship.recordKey);
  assert.equal(old.vespeneGasCost,40);assert.equal(old.abilities,undefined);
  assert.equal(dropship.rule.boosts.length,2);
  report.counterexample={menu:old,sourceRecordHash:dropship.sourceRecordHash,
    actualEffects:dropship.rule.boosts,claim:'C r13: every affordable gas option is only unused slot capacity'};
  assert.equal(typeof builder.projectArmyBuilderMenuSourceCoverageV1,'function',
    'No same-source projection boundary/full-rule navigation accompanies the partial menu');
  const directory=saved.evidence.map((e,i)=>({...e,number:i+1}));
  const assignment={workId:'c27-menu-source-delivery',role:'roster_workflow_strategy_decision',scope:saved.scope,
    inputs:{},evidenceDirectory:directory};
  const coverage=builder.projectArmyBuilderMenuSourceCoverageV1(directory);
  assert.equal(coverage.completeGameplayRules,false);
  assert(coverage.omittedRuleDimensions.includes('card_abilities_and_payment'));
  const link=coverage.ruleSources.find(s=>s.recordKey===dropship.recordKey);
  assert.equal(link.artifactRef,'8193a4e722eb180bac7d9025753e587256fce429274b4aa8906f40a10df1efd8');
  assert.equal(link.pointer,'/rule');assert.equal(link.bodyRead,false);
  assert.equal(link.sourceRecordHash,dropship.sourceRecordHash);
  assert.equal(builder.projectArmyBuilderMenuSourceCoverageV1(directory.filter(e=>e.id!=='product:builder-menu')),null);
  report.checks.push('Actual partial menu links exact frozen card rule without changing the original receipt or inventing read evidence');
  const memory=new Map();let request;
  const store={load:async()=>saved,get:async ref=>memory.has(ref)?memory.get(ref):get(ref),
    put:async value=>{const ref='c27-memory-'+memory.size;memory.set(ref,value);return ref;}};
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'c27-menu-source',
    deliberation:{deliberate(){assert.fail('Provider must not be called');}},
    onRequest:async q=>{request=q;throw Error('C27_CAPTURED');}});
  await assert.rejects(()=>execute(assignment,{checkpointOperation:async()=>{},
    readEvidence:async()=>{throw Error('UNEXPECTED_SOURCE_READ');}}),/C27_CAPTURED/);
  assert.deepEqual(request.promptNodes.find(n=>n.kind==='builder_menu_source_coverage'),coverage);
  assert.equal(await fs.readFile(source+'/workflow.json','utf8'),bytes);
  await fs.writeFile(out+'/request.json',JSON.stringify(request,null,2));
  report.checks.push('Actual role outgoing request carries the same coverage and navigable full sources; no implicit source read');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
