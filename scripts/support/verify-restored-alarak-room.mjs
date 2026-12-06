import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function verifyRestoredAlarakRoom({directory,root,pages,current,signedTransitions,reenter,roomApi,
  applyThroughMenu,applyFinite,wave4PvpEntryWitness,instantiateOfficialSelectedRosterSpatialActionV1}) {
  assert.equal(await fs.realpath(directory),directory);
  assert.equal(path.dirname(directory),path.join(root,'build/wave4-web'));
  assert.match(path.basename(directory),/^restore-v31-[\w-]+$/u);
  const {roomId,buildSha256,restored}=JSON.parse(await fs.readFile(path.join(directory,'restore-source.json')));
  const folder=path.join(directory,'rooms',roomId);
  assert.equal(await fs.realpath(folder),restored);
  const sides=['player1','player2'];
  const credentials=JSON.parse(await fs.readFile(path.join(folder,roomId+'.seats.private.json')));
  const seats={};
  const units={player1:'army_units:alarak',player2:'army_units:marine'};
  const steps=['resolve_mission_start_of_round','choose_first_actor','deploy','finish_activation','deploy'];
  const history=await signedTransitions(roomId);
  assert.deepEqual(history.map(r=>r.action.actionType),steps.slice(0,history.length));
  if(history.length<steps.length){
    for(const side of sides)seats[side]=await reenter(pages[side],credentials[side],roomId);
  }
  for(let i=history.length;i<steps.length;i++){
    const head=await current(roomId),state=head.envelope.state;
    const side=state.activeSideKey||state.firstPlayerSideKey,page=pages[side];
    const {legalSpace}=await roomApi(page,seats[side],roomId,'legal-space',{});
    const type=steps[i];
    const unit=state.pieces.find(p=>p.sideKey===side&&p.officialUnitRecordKey===units[side]);
    if(type==='deploy'||type==='finish_activation'){
      const domain=legalSpace.parameterDomains.find(d=>d.actionType===type&&(type!=='deploy'||d.pieceId===unit.id));
      assert.ok(domain,type+' '+side);
      const deploy=type==='deploy'?wave4PvpEntryWitness(domain,(d,intent)=>instantiateOfficialSelectedRosterSpatialActionV1(state,d,intent)):null;
      seats[side]=await reenter(page,seats[side],roomId);
      await applyThroughMenu(page,roomId,domain,{deploy});
    }else{
      const choices=legalSpace.finiteActions.filter(f=>f.action.actionType===type);
      const chosen=choices.find(f=>(f.action.chosenFirstActorSideKey??f.action.sourceAction?.chosenFirstActorSideKey)==='player1')??choices[0];
      assert.ok(chosen,type);
      await applyFinite(page,seats[side],roomId,chosen,head.stateRevision);
    }
  }
  const head=await current(roomId),state=head.envelope.state;
  const signed=await signedTransitions(roomId);
  assert.deepEqual(signed.map(r=>r.action.actionType),steps);
  assert.ok(signed.every((r,i)=>r.postStateRevision===i+1&&r.refereeSignature&&r.confirmationProofHash&&(!i||r.preStateHash===signed[i-1].postStateHash)));
  assert.equal(signed.at(-1).postStateHash,head.envelope.stateHash);
  const deployed=sides.map(side=>state.pieces.find(p=>p.sideKey===side&&p.isOnField&&p.officialUnitRecordKey===units[side]));
  assert.deepEqual(signed.filter(r=>r.action.actionType==='deploy').map(r=>r.action.pieceId).sort(),deployed.map(p=>p.id).sort());
  const board=[];
  for(const side of sides){
    const page=pages[side];seats[side]=await reenter(page,seats[side]??credentials[side],roomId);
    const map=await page.getByTestId('battlefield-map-contract-v1').innerText();
    const image=page.locator('#battlefield-display-map-v1');
    await image.waitFor({state:'visible'});
    const mapImage=await image.getAttribute('href')??await image.getAttribute('xlink:href');
    assert.ok(mapImage);
    const mapBytes=await page.evaluate(async src=>{
      const image=new Image();image.src=src;await image.decode();
      return {width:image.naturalWidth,height:image.naturalHeight};
    },mapImage);
    assert.ok(mapBytes.width>0&&mapBytes.height>0);
    const models=deployed.flatMap(p=>p.models.map(m=>m.id));
    for(const id of models)await page.locator('g[id="battlefield-model-'+id+'"]').waitFor({state:'visible'});
    const replay=await roomApi(page,seats[side],roomId,'replay');
    assert.equal(replay.matchesCurrent,true);
    assert.equal(replay.replay.envelope.stateHash,head.envelope.stateHash);
    board.push({side,map,mapImageDimensions:mapBytes,models,revision:head.stateRevision,replayHash:replay.replay.envelope.stateHash});
  }
  return {releaseScope:'scoped_native_abilities_v31',roomId,buildSha256,initialHash:signed[0].preStateHash,
    stateHash:head.envelope.stateHash,board,actions:signed.map(r=>({revision:r.postStateRevision,type:r.action.actionType,pieceId:r.action.pieceId,stateHash:r.postStateHash}))};
}
