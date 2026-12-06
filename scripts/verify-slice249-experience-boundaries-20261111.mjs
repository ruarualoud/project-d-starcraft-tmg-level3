import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compilePostgameWikiSourcesV1,compilePostgameSkillMaterialsV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {compileVistaPolicyProgramV1} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
const [definitionFile,out]=process.argv.slice(2);
const definition=JSON.parse(await fs.readFile(definitionFile));
const report={checks:[],realModelCalls:0,nativeActions:0};
async function check(name,f){try{await f();report.checks.push({name,ok:true})}catch(e){report.checks.push({name,ok:false,error:e.message})}}
await check('defender casualty selection is not an attack decision',()=>{
 const pages=compilePostgameWikiSourcesV1(definition.training.player1.wiki.episodes);
 assert.equal(pages[1].observedFacts?.decision.kind,'defender_casualty_selection');
 assert.equal(pages[1].observedFacts.decision.actorSeat,'player2');
 assert.equal(pages[1].observedFacts.decision.attackerSeat,'player1');
 const facts=pages[3].observedFacts;
 assert.equal(facts.events.find(e=>e.type==='ranged_attack').postDamageMarker,2);
 assert.equal(facts.instantOutcome.officialScoreDelta,0);
 assert.equal(facts.events.find(e=>e.type==='supply_loss_recorded').supplyDelta,1);
 assert(!Object.hasOwn(facts.instantOutcome,'valueTarget'));
});
await check('skill direction is visible',()=>{
 const skills=definition.baselines.player1.entries.map(e=>e.skill);
 const materials=compilePostgameSkillMaterialsV1(skills);
 for(let i=0;i<skills.length;i++)if(skills[i].direction)assert.deepEqual(materials[i].content.direction,skills[i].direction);
});
await check('active probe carries compiled intervention into executor',async()=>{
 const programme=compileVistaPolicyProgramV1({instructions:'Check this conditional intervention',memory:'',skillOrder:[],beforePlanning:[]});
 const calls=[];const dev=createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:'dev',experiment:{strategyBundle:{entries:[]},controls:{randomSeed:'same'},horizon:{kind:'action_window',maxActions:1}}}},readHistory:async()=>({}),
 executor:{run:async input=>{calls.push(input);return {executionKey:input.executionKey,sourceUnchanged:true,replayMatchesCurrent:true,windowComplete:true,actualActions:1,metrics:{score:0}}}},readExecutionEvidence:async()=>({})});
 await dev.explore({source:{handle:'scene',ancestryGroup:'dev'},ownerSeat:'player1',operationId:'probe',hypothesis:'An intervention should be measured, not merely labelled',comparison:{baselineBundle:{entries:[]},candidateBundle:{entries:[],vistaProgram:programme}}});
 assert.equal(calls.length,2);assert.equal(calls[1].strategyBundle.vistaProgram.programHash,programme.programHash);
 assert.equal(calls[0].controls.randomSeed,calls[1].controls.randomSeed);
});
report.status=report.checks.every(c=>c.ok)?'passed':'failed';
await fs.mkdir(out,{recursive:true});await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;
