import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
const [trial,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};let host;
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try {
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');
 const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const db=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const row=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const agg=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 const base={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(seat=>[seat,{roomId:row.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true};
 let wikiPrompt,navigationPrompt;
 const spawnProcess=createSandboxInjectedProviderV1({answer:async req=>{
  report.providerInjections++;
  const p=req.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  await fs.writeFile(out+'/prompt-'+report.providerInjections+'.json',JSON.stringify(p));
  if(req.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role==='wiki') {
   wikiPrompt=p;const f=p.sources[3].observedFacts;
   assert.equal(p.sources[1].observedFacts.decision.kind,'defender_casualty_selection');
   assert.equal(f.decision.isNewAttackDeclaration,false);assert.equal(f.decision.attackerSeat,'player1');
   assert.equal(f.events.find(e=>e.type==='ranged_attack').postDamageMarker,2);
   assert.equal(f.instantOutcome.officialScoreDelta,0);
   assert(!p.sources.some(s=>s.action||s.outcome));
   assert.equal(p.sources[0].interpretation.authority,'historical_model_explanation_not_native_fact');
   return {channels:{learning:{wikiEdits:[{topic:'工程事实边界：本次伤亡结算',conditions:['第三回合突击阶段，已记录的Haywire批次后伤亡选择'],lesson:'本次玩家2选择伤亡，攻击方为玩家1；余伤2、Supply损失1、本步记分变化0。未测试另一方案。',limitations:['本次观测不证明普遍策略优劣'],assessment:'conditional',sourceEvidenceHandles:[p.sources[3].handle]}]}}};
  }
  navigationPrompt=p;
  if(!p.delivered.some(x=>x.kind==='raw'))return {channels:{learning:{operation:'read',handles:[p.index.find(x=>x.kind==='skill'&&x.direction?.opponentFaction==='tactical_cards:kerrigan_s_swarm').handle,'trace:episode-1/action-4','topic-1'],reason:'核对实际势力和完整Native原件'}}};
  const raw=p.delivered.find(x=>x.kind==='raw').body;
  assert(raw.action.appliedAction.sourceAction);assert(raw.outcome.events.length);
  assert.equal(raw.observedFacts.decision.kind,'defender_casualty_selection');
  assert(p.delivered.find(x=>x.kind==='skill').body.content.direction);
  return {channels:{learning:{operation:'retain',reason:'工程验收保持原策略；伤亡事实不自动变成已证明的武器优劣'}}};
 }});
 host=await createSlice249LearningProductHostV1({...base,spawnProcess});
 const id='fact-projection-product';await host.product.start({id,definitionId:definition.id,route:'RW'});
 let r=await host.product.advance(id);assert.equal(r.stageIndex,0);
 r=await host.product.advance(id);assert.equal(r.stageIndex,1);
 const child=await host.store.load(id+':round:0:player1:wiki');
 assert.equal(child.status,'completed_review_ready');
 assert.equal(child.skillOptCandidates.length,0);
 assert.equal((await host.store.load(child.learningAssetRef.assetId)).status,'retained_baseline');
 assert.equal(report.providerInjections,3);
 report.checks.push('real source -> projected Wiki prompt -> scoped Skill and exact raw read -> retain -> product stage successor');
 const snap=hash(r);await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...base,spawnProcess:()=>{throw Error('COLD_REBUY_FORBIDDEN')}});
 assert.equal(hash(await host.product.read(id)),snap);
 assert.equal((await host.store.load(child.wikiRef.wikiId)).entries[0].sources[0].decisionId,wikiPrompt.sources[3].source.decisionId);
 report.checks.push('cold product and Wiki source references preserved without model or Native replay');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{await host?.close();await save();console.log(JSON.stringify(report))}
