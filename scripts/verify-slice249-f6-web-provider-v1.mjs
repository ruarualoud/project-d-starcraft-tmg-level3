import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createProductRoomCredentialsV1} from '../packages/secure-provider-runtime/product-room-credentials-v1.mjs';
import {createSlice249LearningRoomRouterV1} from './support/slice249-learning-room-router-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
assert(!await fs.readFile(out+'/result.json','utf8').catch(()=>null),'No passed gate rerun');
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0,
 limitations:'Room authentication verdict injected; actual credential owner, HTTP, coordinator, Wiki, Provider gateway and cold read used. No strategy claim.'};
let keys=createProductRoomCredentialsV1(),capturedHost;
try {
 const dir='build/ticket-23-slice-249-f6-frozen-memory-v1/branches/05a99f8f65a869beb104';
 const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true}),row=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();db.close();
 const secret=JSON.parse(await fs.readFile(dir+'/branch.private.json'));
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.key,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const aggregate=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 const seed=JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json','utf8'));
 const baseline={entries:seed.targetSkills.map(skill=>({skill,skillId:skill.skillId,skillHash:skill.hash}))};
 const definition={id:'registered-wiki',label:'冻结历史工程验收',access:{roomId:row.room_id,ownerSeat:'player1'},routes:['RW'],firstLearner:'player1',learningRounds:2,
  baselines:{player1:baseline,player2:baseline},training:Object.fromEntries(['player1','player2'].map(seat=>[seat,{wiki:{episodes:seed.episodes,opponentPolicies:seed.opponentPolicies,budgets:seed.budgets}}])),evaluation:{player1:{},player2:{}}};
 const room={fixture:{createdRoom:{matchBinding:aggregate.envelope.matchBinding},roomRuntime:{async readRoom({seatToken}){
  return seatToken==='test-seat-one'?{ok:true,projection:{viewer:{seatKey:'player1',capabilities:['apply']}}}:
   seatToken==='test-seat-two'?{ok:true,projection:{viewer:{seatKey:'player2',capabilities:['apply']}}}:{ok:false};}}},
  providerStatus:seat=>keys.status(seat),withLearningService:(seat,factory,operation)=>keys.use(seat,'learning',factory,operation)};
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;const role=request.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role;
  const payload=JSON.parse(request.userMessage);await fs.writeFile(out+'/request-'+role+'.json',JSON.stringify(payload));
  assert(['wiki','propose'].includes(role),'unregistered model role');
  return {channels:{learning:role==='wiki'?{wikiEdits:[],retentionReason:'工程检查，仅保留当前知识。'}:{operation:'retain',reason:'工程交接，无策略改进主张。'}}};}});
 const router=createSlice249LearningRoomRouterV1({roomHost:{get:async id=>id===row.room_id?room:null},directory:out+'/host',fixtureRoot:process.cwd(),definitions:[definition],spawnProcess,
  hostFactory:async options=>{capturedHost=await createSlice249LearningProductHostV1(options);return capturedHost;}});
 const base={method:'GET',pathname:'/starcraft-tmg-level3/product/v1/learning',query:new URLSearchParams({roomId:row.room_id}),headers:{authorization:'Bearer test-seat-one'},body:{}};
 assert.equal((await router.handle({...base,headers:{}})).status,403);
 assert.equal((await router.handle({...base,headers:{authorization:'Bearer test-seat-two'}})).response.definitions.length,0);
 const listed=await router.handle(base);assert.equal(listed.response.definitions.length,1);assert(!JSON.stringify(listed).includes('stateFile'));
 const start={...base,method:'POST',body:{id:'web-f6',definitionId:definition.id,route:'RW'}};
 assert.equal((await router.handle(start)).response.reason,'PRODUCT_USER_KEY_REQUIRED');
 report.checks.push('registered studies scoped to authenticated room/seat; no key fallback, no file paths exposed');
 await keys.replace('player1','injected-not-a-live-key');const begun=await router.handle(start);assert.equal(begun.status,201);assert.equal(begun.response.run.stage,'wiki');
 const run={...base,method:'POST',pathname:base.pathname+'/web-f6/step'};assert.equal((await router.handle(run)).status,202);
 await capturedHost.http.close();const status=await router.handle({...base,pathname:base.pathname+'/web-f6'});
 await fs.writeFile(out+'/public-status.json',JSON.stringify(status));assert.equal(status.response.run.stages.length,1);assert.equal(report.providerInjections,2);
 report.checks.push('HTTP -> same coordinator -> real Wiki roles -> secure Provider egress -> saved asset -> next stage');
 await keys.replace('player1',null);assert.equal(keys.status('player1').configured,false);
 await keys.replace('player1','new-injected-not-live-key');
 const cold=await router.handle({...base,pathname:base.pathname+'/web-f6'});assert.deepEqual(cold.response.run,status.response.run);assert.equal(report.providerInjections,2);
 const persisted=await capturedHost.product.read('web-f6');assert(persisted.wikiBySeat.player1.wikiId);
 assert(!JSON.stringify(persisted).includes('injected-not-a-live-key'));
 report.checks.push('revocation closes service; new key cold-reopens same study, no repeated Provider or secret persistence');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{await keys.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
