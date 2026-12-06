import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {inspectStarcraftTmgSelectedActionIdentityClaimsV1 as inspect} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const folder=path.resolve(import.meta.dirname,'../build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch');const a=JSON.parse(await fs.readFile(path.join(folder,'r20-pass-strategy-audit.public.json'),'utf8'));const id=a.selectedIdentity.candidateId;const space={finiteActions:[{candidateId:id,action:{actionType:'pass',sideKey:'player2'}}]};
for(const [stage,value] of [['action',{selectedReason:a.selectedReason,intent:{currentGoal:a.modelGoal}}],['planning',{plan:{currentGoal:a.modelGoal}}]]){const v=inspect({spatialActionSpace:space,candidateId:id,stage,value});assert.equal(v.status,'contradicted','Original phase Pass was falsely explained as a unit activation finish');assert.equal(v.selectedIdentity.actionBoundary.scope,'current_phase_for_side');assert.ok(v.correctionIssues.length);}
for(const text of ['Pass this phase and forfeit remaining movement opportunities to take the initiative tradeoff.','This is a phase Pass, not finish_activation.',"Do not finish the unit's activation; pass the phase instead.",'The unit already finished its activation earlier. This action passes the phase.'])assert.equal(inspect({spatialActionSpace:space,candidateId:id,stage:'action',value:{selectedReason:text}}).status,'consistent',text);
for (const [stage, value] of [
  ['planning', {publicPlanSummary: {plan: 'Keep the current rear-anchor plan; close Roach’s activation now.'}}],
  ['action', {publicDecisionSummary: {plan: 'Keep the current rear-anchor plan; close Roach’s activation now.'}}],
  ['action', {selectedReason: "Finish the Reaver's movement activation."}],
]) {
  assert.equal(inspect({spatialActionSpace:space, candidateId:id, stage, value}).status, 'contradicted');
}
for (const selectedReason of [
  'We already closed Roach’s activation. Pass movement.',
  'Do not close Roach’s activation. Pass the phase.',
  "Pass the phase and end this side's activation.",
]) {
  assert.equal(inspect({spatialActionSpace:space, candidateId:id, stage:'action', value:{selectedReason}}).status, 'consistent');
}
const mixed = {...space, parameterDomains: [
  {domainId:'deploy-id', actionType:'deploy'}, {domainId:'move-id', actionType:'move'},
]};
for (const stage of ['planning','action']) {
  const assess = (text, actionSpace=mixed) => inspect({
    candidateId:id, stage, spatialActionSpace:actionSpace,
    value:stage==='planning' ? {publicPlanSummary:{visibleFacts:[text]}} : {publicDecisionSummary:{visibleFacts:[text]}},
  });
  for (const text of [
    'Current legal space shows only the finite choose_first_actor continuation.',
    'The live action index shows only the finite initiative choice.',
    'The current menu offers no competing current non-Pass action.',
    '当前菜单只有跳过。',
  ]) assert.equal(assess(text).status,'contradicted',text);
  for (const text of [
    'Pass is the only finite option. I have considered the move and deploy domains.',
    'We already chose who acts first. Pass now for next phase priority.',
    'The previous menu shows only the finite initiative choice. This menu also offers deployment.',
    'Do not choose the finite initiative option. Pass movement after weighing deployment.',
    'Use the first-passer marker to improve initiative next phase.',
  ]) assert.equal(assess(text).status,'consistent',text);
  assert.equal(assess('The current menu exposes only Pass.',space).status,'consistent');
  const choice=assess('The current menu exposes only Pass.');
  assert.equal(choice.correctionIssues[0].currentMenu.totalCurrentOptions,3);
  assert.deepEqual(choice.correctionIssues[0].currentMenu.parameterizedOptionCounts,{deploy:1,move:1});
}
const finishSpace={finiteActions:[{candidateId:'finish',action:{actionType:'finish_activation',pieceId:'unit'}}]};assert.notEqual(inspect({spatialActionSpace:finishSpace,candidateId:'finish',stage:'action',value:{selectedReason:"Finish the unit's movement activation."}}).status,'contradicted');
const output={passed:true,actualR20FalseActionMeaningRejected:true,modelMayStillChoosePhasePass:true,negatedAndHistoricalReferencesAccepted:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};if(!process.argv.includes('--check-only'))await fs.writeFile(path.join(folder,'phase-pass-boundary-regression.public.json'),JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));
