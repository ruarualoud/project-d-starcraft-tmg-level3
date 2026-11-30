import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createCompanionProviderGateway} from '../packages/companion-backend-module-v1/ports-audit-presentation-v1.mjs';
const gateway=createCompanionProviderGateway({provider:{portId:'companion_provider_port_v1',adapterId:'offline-accounting-scope',implementsRealProvider:false,network:'none',async complete(){return {ok:true,response:{content:'OFFLINE_SCOPE_FIXTURE',rationale:'',uncertainty:'unknown',usage:{promptTokens:10,completionTokens:2,reportedCostUnits:0}},receipt:{networkAttempts:0,paidInference:'not_performed',reportedCostUnits:0}};}}});
for(const [i,[roomId,seatKey]] of [['room-a','player1'],['room-a','player2'],['room-a','player1'],['room-b','player1']].entries()){
  const result=await gateway.complete({requestId:'scope-fixture-'+i,companionRef:{id:'scope-fixture',version:'1.0.0',hash:'a'.repeat(64)},messages:[{role:'user',content:'scope fixture'}],metadata:{roomId,seatKey}});
  assert.equal(result.ok,true);
}
const probes=[];function probe(name,fn){try{fn();probes.push({name,passed:true});}catch(e){probes.push({name,passed:false,reason:e.message});}}
probe('P1 sees only its two own calls',()=>{const s=gateway.stats({roomId:'room-a',seatKey:'player1'});assert.equal(s.calls,2);assert.equal(s.promptTokens,20);});
probe('P2 sees only its own call',()=>{const s=gateway.stats({roomId:'room-a',seatKey:'player2'});assert.equal(s.calls,1);assert.equal(s.completionTokens,2);});
probe('another room has its independent counts',()=>assert.equal(gateway.stats({roomId:'room-b',seatKey:'player1'}).calls,1));
probe('unknown scope never falls back to global counts',()=>assert.equal(gateway.stats({roomId:'unknown',seatKey:'player1'}).calls,0));
probe('operator global accounting remains backward compatible',()=>assert.equal(gateway.stats().calls,4));
const report={passed:probes.every(p=>p.passed),probes,realProviderCalls:0,trainingTruth:false};
await writeFile('build/playtest-web/companion-player-isolation/accounting-'+(process.argv.includes('--red')?'red':'green')+'.public.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
