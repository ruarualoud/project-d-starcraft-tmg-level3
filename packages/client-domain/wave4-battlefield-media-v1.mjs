// Exact Wave4 miniature photos, visually checked against the original official
// product and news photographs. Source bytes, crops and hashes live alongside
// the assets. No substitute voice, animation or other Unit identity is inferred.
const kinds=Object.freeze({"stukov":"hero","infested_marine":"unit","slayer__stalker_":"variant","tal_darim_pylon":"structure","alarak":"hero","infested_missile_turret":"structure"});
export function resolveWave4BattlefieldUnitMediaV1(unitId,{releaseChannel}={}){
 const key=String(unitId||'').trim().toLowerCase().replace(/^army_units:/,'');
 if(!Object.hasOwn(kinds,key)||!['public_user_authorized','development_internal'].includes(releaseChannel))return null;
 const portrait='/assets/client/battlefield/wave4/units/'+key+'.png';
 return Object.freeze({schemaVersion:'starcraft_tmg_battlefield_unit_media_v1',unitKey:key,
  neutralPortraitPath:portrait,activePortraitPath:portrait,identityPortraitPath:portrait,unitCardPath:null,
  communicationChannel:null,voiceChannel:null,sharedCommunication:false,portraitAnimated:false,
  portraitPresentation:Object.freeze({kind:kinds[key],accent:'#93c5fd',source:'official_miniature_photo',position:'center'}),
  voice:null,releaseChannel,rightsGatePassedForPublicDistribution:releaseChannel==='public_user_authorized',
  authorizationBasis:releaseChannel==='public_user_authorized'?'user_authorized_project_publication_2026-09-03':'development_internal_only',
  independentThirdPartyRightsReviewCompleted:false,fallbackGeneratedOriginal:false,trainingTruth:false});
}
