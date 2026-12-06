import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1 as hostFactory} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,injections:0};let host;
try {
 const study='autonomous-daelaam-RMV-20261112-v1',vid=study+':round:0:player1:vista';
 const old=new DatabaseSync(root+'/live/daelaam-RMV/host/learning.sqlite',{readOnly:true});
 const row=id=>old.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id);
 const rows=[row(study),row(vid+':handoff'),row(vid)];old.close();
 const parent=JSON.parse(rows[0].record_json),handoff=JSON.parse(rows[1].record_json),v=JSON.parse(rows[2].record_json);
 const originals=rows.map(r=>r.record_json);
 // An explicit isolated fixture at the pre-decision boundary. Original records,
 // paid replies and completed decisions are not edited or resumed.
 parent.stageIndex=1;parent.phase='methods';parent.status='running';parent.pending=null;
 parent.stages=parent.stages.filter(s=>s.id!==vid);
 parent.candidate=handoff.request.baselineBundle;
 delete handoff.result;handoff.status='prepared';
 v.status='developing';v.pending=null;v.lastSemanticCorrection=null;
 v.events=v.events.filter(e=>e.kind!=='retain');
 assert(v.delivered.some(d=>d.semantic?.handle==='daelaam-round-4'));
 assert.equal(v.delivered.at(-1).semantic.handle,'daelaam-round-5');
 rows[0].record_json=JSON.stringify(parent);rows[1].record_json=JSON.stringify(handoff);rows[2].record_json=JSON.stringify(v);
 const branch=root+'/live/daelaam-RMV/host/8a49b27de70b6c33a9392a4174c7661ad98156541361570e1a8e6c5b9fe6bab3/branches/a7738eba8e32e06843a4';
 const pd=JSON.parse(await fs.readFile(branch+'/branch.private.json','utf8'));
 const rb=new DatabaseSync(branch+'/room.sqlite',{readOnly:true});
 const room=rb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:pd.key});
 const aggregate=codec.decode(room.aggregate_cipher,'room:'+room.room_id+':aggregate');
 const answer=async req=>{
  report.injections++;
  const p=req.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  if(report.injections===1)return {learning:{read:{handle:'daelaam-round-4'}}};
  const ledger=p.reading.sources.find(s=>s.sourceHandle==='daelaam-round-4');
  assert(ledger.fetched&&ledger.rootAttached);
  assert.equal(ledger.fullBodyAttached,false,'an index is not the whole round body');
  assert(p.delivered.some(d=>d.semantic.handle===ledger.rootHandle));
  return {learning:{retain:{reason:'Engineering fixture: saved R4 reread delivered; no strategic conclusion asserted.'}}};
 };
 const options={directory:out+'/host',fixtureRoot:'unused-no-native',registeredDefinitions:[parent.definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:room.room_id,matchBinding:aggregate.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-real')}),authorize:()=>true,spawnProcess:createSandboxInjectedProviderV1({answer})};
 host=await hostFactory(options);
 const db=new DatabaseSync(out+'/host/learning.sqlite');for(const r of rows)db.prepare('insert into sc_postgame_review_v2 values (?,?,?,?)').run(r.review_id,r.revision,r.record_json,r.updated_at);db.close();
 await host.product.advance(study);
 const reread=await host.store.load(vid);
 assert.equal(reread.delivered.length,v.delivered.length+1,'old original handle must reread saved material, not become a semantic correction');
 assert.equal(reread.delivered.at(-1).result.kind,'vista_workspace_page');
 assert.deepEqual(reread.delivered.slice(0,v.delivered.length),v.delivered);
 report.checks.push('Outer product accepts old source alias; preserves all actual saved development results without new Native');
 await host.close();host=await hostFactory(options);
 await host.product.advance(study);
 assert.equal((await host.product.read(study)).stageIndex,2);assert.equal(report.injections,2);
 report.checks.push('Cold next prompt distinguishes fetched/index/full body; retain advances parent to next stage');
 await host.close();host=await hostFactory({...options,spawnProcess:()=>{throw Error('NO_REBUY');}});
 assert.equal((await host.product.read(study)).stageIndex,2);
 const verify=new DatabaseSync(root+'/live/daelaam-RMV/host/learning.sqlite',{readOnly:true});
 for(let i=0;i<rows.length;i++)assert.equal(verify.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(rows[i].review_id).record_json,originals[i]);verify.close();
 report.checks.push('Final cold read does not repurchase; original live records unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
