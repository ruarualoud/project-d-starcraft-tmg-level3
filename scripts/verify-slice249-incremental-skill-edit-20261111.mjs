import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {compilePostgameIncrementalEditV1,POSTGAME_INCREMENTAL_EDIT_V1} from '../packages/strategy-skills/postgame-incremental-skill-edit-v1.mjs';
import {compilePostgameSkillMaterialsV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';

const trial=path.resolve(process.argv[2]),out=trial+'/incremental-edit-gate/product';
await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};
const id='warreport2-incremental-engineering-v1';let host;
try{
 const src=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});
 const sourceRows=src.prepare('select record_json from sc_postgame_review_v2').all().map(r=>JSON.parse(r.record_json));src.close();
 const source=sourceRows.find(r=>r.wikiNavigation),sourceHash=hash(source);
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');
 const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const row=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const agg=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 const baseOptions={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(seat=>[seat,{roomId:row.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true};
 let phase='read',lastPayload,choice,expected,originalProcedure;
 const forbidden=()=>{throw Error('NO_REAL_PROVIDER_OR_NATIVE');};
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;
  const p=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  await fs.writeFile(out+'/request-'+report.providerInjections+'.json',JSON.stringify(p));
  if(request.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role==='wiki')return {channels:{learning:source.calls.wiki.result}};
  assert.equal(p.editMode,POSTGAME_INCREMENTAL_EDIT_V1);assert(!JSON.stringify(p.responseInterface).includes('complete section contents'));
  if(phase==='read')return {channels:{learning:{operation:'read',handles:['skill-6',...source.wikiNavigation.delivered.filter(x=>x.kind==='wiki').map(x=>x.handle)],reason:'工程注入：读取原文与已生成Wiki'}}};
  const material=p.delivered.find(x=>x.handle==='skill-6').body;lastPayload=p;
  originalProcedure=structuredClone(material.content.procedure);
  const appendTarget=material.incrementalTargets.find(t=>t.sectionHandle==='procedure').appendTargets.find(t=>t.label==='procedure[0].steps');
  const first=originalProcedure[0].steps[0],second=originalProcedure[1].steps[0];
  choice={operation:'edit',skillHandle:'skill-6',edits:[{sectionHandle:'procedure',patches:[
   {op:'replace',target:first,content:first+'【工程替换注入】'},
   {op:'insert_after',target:phase==='invalid'?'NOT_PRESENT_'+hash(first):second,content:'【工程插入注入】'},
   {op:'append',arrayHandle:appendTarget.handle,content:['【工程追加注入】','【工程追加注入】']}
  ]}],wikiTopicHandles:['topic-1'],applicableWhen:['此真实历史窗口；仅工程注入'],reviseIf:['独立验证不支持时保留原版'],expectedBenefit:'验证局部增量合成，不声明策略提升',knownRisk:'测试文字不得发布'};
  expected=structuredClone(originalProcedure);expected[0].steps[0]=first+'【工程替换注入】';expected[1].steps[0]=second+'【工程插入注入】';expected[0].steps.push('【工程追加注入】','【工程追加注入】');
  await fs.writeFile(out+'/reply-'+report.providerInjections+'.json',JSON.stringify(choice));
  return {channels:{learning:choice}};
 }});
 host=await createSlice249LearningProductHostV1({...baseOptions,spawnProcess});
 await host.product.start({id,definitionId:definition.id,route:'RW'});let result=await host.product.advance(id);
 assert.equal(result.stageIndex,0);assert.equal(report.providerInjections,2);
 await host.close();host=null;
 phase='invalid';host=await createSlice249LearningProductHostV1({...baseOptions,spawnProcess});result=await host.product.advance(id);
 let child=await host.store.load(id+':round:0:player1:wiki');
 assert.equal(child.wikiNavigation.lastError.code,'POSTGAME_WIKI_CHOICE_PATCH_TARGET_NOT_FOUND');assert.equal(child.skillOptCandidates.length,0);
 assert(!child.learningAssetRef);assert.deepEqual(child.targetSkills[5].procedure,originalProcedure);
 report.checks.push('same product cold read -> valid first patch then absent anchor rejected atomically; no partial asset or lost original');
 phase='valid';result=await host.product.advance(id);
 assert.equal(result.stageIndex,1);assert.equal(result.stages.length,1);assert.equal(report.providerInjections,4);
 child=await host.store.load(id+':round:0:player1:wiki');assert.equal(child.status,'completed_review_ready');assert.equal(child.wikiNavigation.correctionFailures,1);
 const asset=await host.store.load(child.learningAssetRef.assetId);assert.equal(asset.materializedSkills.length,1);
 assert.deepEqual(asset.materializedSkills[0].procedure,expected);
 assert.equal(asset.skillCandidates[0].minimalTypedChange.incrementalEdit.patches.length,3);
 const originalSkill=child.targetSkills[5],after=asset.materializedSkills[0];
 for(const key of Object.keys(originalSkill))if(!['procedure','hash','version','status','runtimeAccepted','published','humanReviewed','canAffectRules','fullGameStrategyEffectivenessProven','trainingTruth'].includes(key))assert.deepEqual(after[key],originalSkill[key],key);
 for(const entry of result.candidate.entries)if(entry.skill.skillId!==originalSkill.skillId)assert.deepEqual(entry.skill,definition.baselines.player1.entries.find(e=>e.skill.skillId===entry.skill.skillId).skill);
 assert.equal(asset.runtimeAccepted,false);assert.equal(asset.canAffectRules,false);
 report.checks.push('replace/insert_after/append -> exact Host reconstruction; untouched fields and other Skills preserved -> outer candidate successor');
 await fs.writeFile(out+'/candidate-assets.json',JSON.stringify(asset));await fs.writeFile(out+'/successor.json',JSON.stringify(host.product.status(result)));
 const beforeClose=hash(result);await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...baseOptions,spawnProcess:forbidden});assert.equal(hash(await host.product.read(id)),beforeClose);
 report.checks.push('cold product candidate identical without Provider/Native; original error and counters preserved');
 const material=lastPayload.delivered.find(p=>p.handle==='skill-6').body;
 const compiled=(edits,mode=POSTGAME_INCREMENTAL_EDIT_V1)=>compilePostgameIncrementalEditV1({material,edit:{sectionHandle:'procedure',...edits},editMode:mode});
 assert.throws(()=>compiled({patches:[{op:'replace',target:'单位',content:'X'}]}),/PATCH_TARGET_AMBIGUOUS/);
 assert.throws(()=>compiled({patches:[{op:'append',arrayHandle:'skillOptAdvisories:array-1',content:['X']}]}),/PATCH_ARRAY_UNKNOWN/);
 assert.throws(()=>compiled({value:[],patches:choice.edits[0].patches}),/PATCH_CONFLICTING_FORMATS/);
 assert.throws(()=>compiled({value:expected}),/PATCH_INCREMENTAL_REQUIRED/);
 assert.deepEqual(compiled({value:expected},null).value,expected);
 const reread=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});assert.equal(hash(JSON.parse(reread.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(source.reviewId).record_json)),sourceHash);reread.close();
 report.checks.push('ambiguous/cross-section/mixed-format rejected; old saved full-section reply still decodes; live source untouched');
 report.outputCharacters={legacyFullSection:JSON.stringify(expected).length,incrementalEdits:JSON.stringify(choice.edits).length};
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
