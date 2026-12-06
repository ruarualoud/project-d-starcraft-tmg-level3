import fs from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [root,dir]=process.argv.slice(2);
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const load=async path=>import(pathToFileURL(join(root,path)));
const {loadPpoV31Inputs,openPpoV31Room}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const source=await read(join(dir,'restored.public.json')),failed=await read(join(dir,'reproduced.public.json'));
const policy=await read(join(source.restoredRoom,'behavior-checkpoint.json'));
const plans=await read(join(dir,'proposed.private.json'));
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory:source.restoredRoom,roomId:source.room,matchId:source.room+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
  const {envelope}=await host.native.store.loadOwnedRoom(source.room);
  assert.equal(envelope.stateHash,failed.stateHash);
  assert.equal(envelope.journalHeadHash,failed.receipt);
  const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:failed.seat});
  assert.equal(legal.legalSpaceHash,failed.legalSpaceHash);
  const query=host.rulePort.bindParameterQuery(envelope.state,failed.seat);
  const report=[],witnesses=[];
  for(const row of plans){
    const domain=legal.parameterDomains.find(x=>x.domainId===row.domainId);
    assert.ok(domain);
    const rejects={};let attempts=0,accepted=false;
    for(const parameters of row.parameters){
      attempts++;
      try{
        const result=query(domain,parameters);
        witnesses.push({domainId:row.domainId,group:row.group,leader:row.leader,parameters,canonical:result.canonicalParameters});
        accepted=true;
      }catch(error){
        const reason=String(error.message).split(':')[0];
        if(!/^(MODEL_|SELECTED_|RELOCATION_|LEGAL_|OFFICIAL_|SPECIAL_|COHERENCY_|TERRAIN_|GROUND_|FORCE_|ELEVATION_)/.test(reason))throw error;
        rejects[reason]=(rejects[reason]??0)+1;
      }
      if(accepted)break;
    }
    const entry={action:row.action,leader:row.leader,group:row.group,attempts,accepted,rejects};
    report.push(entry);console.log(JSON.stringify(entry));
  }
  const covered=new Set(witnesses.map(w=>w.domainId));
  await fs.writeFile(join(dir,'rules-witnesses.private.json'),JSON.stringify(witnesses),{flag:'wx',mode:0o600});
  await fs.writeFile(join(dir,'rules-witnesses.public.json'),JSON.stringify({revision:source.revision,stateHash:failed.stateHash,
    receiptHash:failed.receipt,legalSpaceHash:failed.legalSpaceHash,covered:covered.size,expected:2,report,trainingTruth:false},null,2)+'\n',{flag:'wx'});
  assert.equal(covered.size,2);
}finally{host.native.store.close();}
