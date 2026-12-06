import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=n=>import(pathToFileURL(path.join(process.cwd(),n)));
const {projectOfficialSelectedRosterRangedFirepowerV1:profiles,inspectOfficialSelectedRosterRangedTargetGeometryV1:shot}=await mod('packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs');
const {applyOfficialPhaseInitiativeV1:apply,enumerateOfficialPhaseInitiativeActionsV1:choices}=await mod('packages/rule-atoms/official-phase-initiative-executor-v1.mjs');
for(const arm of ['A','B']) {
 const state=JSON.parse(gunzipSync(await fs.readFile(path.resolve(import.meta.dirname,'../'+arm+'.state.private.gz'))));
 const start=performance.now();
 for(const action of choices(state,{sideKey:state.activeSideKey}).filter(c=>c.isEnabled)){
  const next=apply(state,action).state;
  const [pieceId,targetUnitId]=action.chosenFirstActorSideKey==='player1'?['player1-exact-repair-2','slayer']:['slayer','player1-exact-repair-2'];
  for(const p of profiles(next,pieceId).profiles){
   try{const r=shot({state:next,pieceId,targetUnitId,profileKey:p.profileKey});console.log(JSON.stringify({arm,pieceId,eligible:r.geometry.eligibleAttackerModelIds.length,range:r.geometry.maximumRangeInches,weapon:p.weaponName}));}
   catch(e){console.log(JSON.stringify({arm,pieceId,code:e.code||e.message}));}
  }
 }
 console.log(arm,'ms',performance.now()-start)
}