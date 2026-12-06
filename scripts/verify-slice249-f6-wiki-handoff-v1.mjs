import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1,composePostgameJointBundleV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {compileSkillOptProductBundleV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';

const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const prior=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);
assert(!prior,'Use the saved checkpoint for remaining checks; do not rerun this command.');
const report={status:'running',checks:[],modelCalls:0,nativeActions:0,
  scope:'F6 Wiki method handoff and joint preservation, NOT four-route completion.'};
const seed=JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json','utf8'));
const baseline={entries:seed.targetSkills.map(skill=>({skill,skillId:skill.skillId,skillHash:skill.hash}))};
let store=open({filename:out+'/review.sqlite'}),crash=true,calls=0;
const forbid=()=>{throw Error('OUTSIDE_THIS_GATE');};
const configuration={episodes:seed.episodes,opponentPolicies:seed.opponentPolicies,budgets:seed.budgets};
const definition={id:'f6-wiki',routes:['RH'],firstLearner:'player1',learningRounds:2,
  baselines:{player1:baseline,player2:baseline},training:Object.fromEntries(['player1','player2'].map(seat=>[seat,
    {wiki:configuration,skillopt:{},memento2:{},vista:{}}])),evaluation:{player1:{},player2:{}}};
function service() {
  const methods=createPostgameLearningMethodsV1({store,directory:out+'/methods',
    wikiExperimentPort:{cloneCheckpoint:forbid,executeArm:forbid},
    wikiReviewerFactory:async()=>({
      async wiki(request){calls++;await fs.writeFile(out+'/wiki-request.json',JSON.stringify(request));
        return {wikiEdits:[],retentionReason:'工程交接：无策略优越性证据，保留原案。'};},
      async propose(request){calls++;await fs.writeFile(out+'/proposer-request.json',JSON.stringify(request));
        return {operation:'retain',reason:'仅验证新编排交接，原案保留。'};},
    })});
  return createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods,
    evaluationMatrix:{create:forbid,step:forbid},hooks:{afterMethodSaved(){if(crash){crash=false;throw Error('METHOD_SAVED_PARENT_NOT_ADVANCED');}}}});
}
try {
  await service().start({id:'f6-hybrid-wiki',definitionId:definition.id,route:'RH'});
  await assert.rejects(service().advance('f6-hybrid-wiki'),/METHOD_SAVED_PARENT_NOT_ADVANCED/);
  const paidCalls=calls;assert.equal(paidCalls,2);
  store.close();store=open({filename:out+'/review.sqlite'});
  const successor=await service().advance('f6-hybrid-wiki');
  assert.equal(calls,paidCalls);assert.equal(successor.stageIndex,1);assert.equal(successor.stages[0].stage,'wiki');
  assert(successor.candidate.wikiRef.wikiId);assert.equal(successor.learnerSeat,'player1');
  assert.equal(hash(successor.frozenOpponent),hash(baseline));
  const child=await store.load(successor.stages[0].id);assert.equal(child.status,'completed_review_ready');
  assert.equal(child.wikiProposerMode,'wiki_react_navigation_v2');
  report.checks.push('RH actual Wiki start/advance -> asset -> parent successor; crash after saved child, cold reopen, no repeated model reply');
  await fs.writeFile(out+'/successor.json',JSON.stringify(successor));
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));

  const scope=successor.candidate.scope,target=baseline.entries[0].skill.skillId;
  const skillOnly=compileSkillOptProductBundleV1({baselineBundle:successor.candidate,scope,targetSkillId:target,
    skillContent:'工程复现：修改当前策略正文，前置 Wiki 必须保留。'});
  // Reproduce the known composition gap in the unchanged single-method compiler.
  assert.equal(skillOnly.wikiRef,null);
  await fs.writeFile(out+'/composition-red.json',JSON.stringify({reproduced:true,
    beforeWiki:successor.candidate.wikiRef,afterWiki:skillOnly.wikiRef}));
  const combined=composePostgameJointBundleV1({scope,baselineBundle:baseline,previousBundle:successor.candidate,
    stage:'skillopt',result:{status:'complete',scope,evidence:{id:'compile-only',method:'skillopt'},bundle:skillOnly}});
  assert.deepEqual(combined.wikiRef,successor.candidate.wikiRef);
  assert.equal(combined.baselineBundleHash,hash(baseline));
  assert.equal(combined.entries[0].skill.hash,skillOnly.entries[0].skill.hash);
  const wiki=await createPostgameLearningAssetServiceV1({store}).readWiki({wikiId:combined.wikiRef.wikiId,scope});
  assert.equal(wiki.version,1);
  assert.throws(()=>composePostgameJointBundleV1({scope,baselineBundle:baseline,previousBundle:combined,
    stage:'skillopt',result:{status:'complete',scope:{...scope,ownerSeat:'player2'},evidence:{id:'wrong-seat',method:'skillopt'},bundle:skillOnly}}),/RESULT_SCOPE/);
  assert.throws(()=>composePostgameJointBundleV1({scope:{...scope,route:'RW'},baselineBundle:baseline,
    previousBundle:combined,stage:'skillopt',result:{}}),/STAGE_OUTSIDE_ROUTE/);
  report.checks.push('SkillOpt composition loss reproduced; Host joint bundle retains Wiki, modified Skill and original baseline; cross-seat/route rejected');
  await fs.writeFile(out+'/joint-bundle.json',JSON.stringify(combined));
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
