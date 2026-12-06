import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {normalizePostgameLearningContextV1,projectPostgameLearningModelContextV1} from '../packages/strategy-skills/postgame-development-feedback-v1.mjs';
import {skillOptStrategyDocumentV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const d=JSON.parse(await fs.readFile('build/ticket-23-slice-249-whole-game-20261111/registered/definition-RS.json'));
const target=d.baselines.player1.entries.find(e=>e.skill.skillId===d.training.player1.skillopt.targetSkillId).skill;
const result={checks:[],realModelCalls:0,nativeActions:0};
for(const [name,test] of [
 ['autonomous research survives normalization without prescribed topic questions',()=>{
  const c=normalizePostgameLearningContextV1({...d.learningContext,discoveryMode:'autonomous_patterns_v1'});
  assert.equal(c.discoveryMode,'autonomous_patterns_v1');assert.equal(c.objectives.length,0);
 }],
 ['Wiki role does not receive an instruction to run sandbox experiments',()=>{
  const c=projectPostgameLearningModelContextV1({...d.learningContext,discoveryMode:'autonomous_patterns_v1'},{role:'wiki'});
  assert.equal(c.methodBoundary.role,'wiki');assert.equal(c.methodBoundary.canRunExperiments,false);
 }],
 ['SkillOpt actually receives existing strategy knowledge',()=>{
  const text=skillOptStrategyDocumentV1(target,'full_strategy_v2');
  assert(text.includes(JSON.stringify(target.knowledge[0],null,2)));
 }],
]){try{test();result.checks.push({name,status:'passed'});}catch(e){result.checks.push({name,status:'failed',error:e.message});}}
result.status=result.checks.every(c=>c.status==='passed')?'passed':'failed';
await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
if(result.status==='failed')process.exitCode=1;
