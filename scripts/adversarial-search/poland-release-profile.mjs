import {WAVE4_POLAND_EQUIPPED_RELEASE,WAVE4_POLAND_EQUIPPED_RELEASE_V2} from '../../packages/source-data/wave4-player-source-rulings-v1.mjs';

export const releaseVersion=process.env.POLAND_SEARCH_RELEASE??'v1';
if(!['v1','v2'].includes(releaseVersion))throw Error('Unknown Poland search release');
export const budgetFolder=releaseVersion==='v2'?'fixed-match-budget-v2':'fixed-match-budget';
export const releaseId=releaseVersion==='v2'?WAVE4_POLAND_EQUIPPED_RELEASE_V2:WAVE4_POLAND_EQUIPPED_RELEASE;
export const equippedRef='build/'+budgetFolder+'/equipped-release/';

export const photonSourceVersion='2.99.13';
export const photonSourceRoomId='poland-r1-equipped-photon-source';
export const isRequestedOpening=label=>typeof label==='string'&&/^d[a-f0-9]{64}x$/.test(label);
export const isOpeningReply=label=>typeof label==='string'&&/^r[a-f0-9]{64}x$/.test(label);
export function isPhotonSourceRoom(id){
  if(/^poland-r1-photon-x[1-6]{3}h[1-9]\d{0,4}(?:-[a-f0-9]{12})?$/.test(id)||/^poland-r1-photon-dice-[a-f0-9]{20}-\d+$/.test(id))return true;
  return id===photonSourceRoomId||/^poland-r1-photon-q(?:pass|overcharge|ownentry|[dr][a-f0-9]{64}x)?(?:0|[1-9]\d*)(?:-[a-f0-9]{12})?$/.test(id);
}
