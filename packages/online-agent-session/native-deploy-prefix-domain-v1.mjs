import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID as nativeId,OFFICIAL_SELECTED_ROSTER_SPATIAL_PARAMETER_KIND as kind,enumerateOfficialSelectedRosterSpatialActionsV1} from '../product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
const wrapperKinds=new Map([
 ['starcraft-tmg-official-current-product-match-runtime-v1',new Set(['spatial','release_native'])],
 ['starcraft-tmg-characteristic-status-component-v2',new Set(['spatial'])],
]);
const sameGeometry=(a,b)=>a?.actionType==='deploy'&&b?.actionType==='deploy'
 &&a.parameterKind===kind&&b.parameterKind===kind&&a.pieceId===b.pieceId&&a.sideKey===b.sideKey
 &&(a.phase===undefined||a.phase===b.phase)&&isDeepStrictEqual(a.constraints,b.constraints)
 &&(a.unitRepositionProcedure===undefined||isDeepStrictEqual(a.unitRepositionProcedure,b.unitRepositionProcedure));
// Resolve only a real Native domain from this state. Wrapper provenance and all
// geometric constraints must agree; never replace an executor label. This prefix
// is rejection-only and never replaces full Rules instantiation.
export function resolveStarcraftTmgNativeDeployPrefixDomainV1(state,source){
 if(source?.actionType!=='deploy'||source.parameterKind!==kind)return null;
 let current=source,depth=0;
 while(current.executorId!==nativeId){
  const kinds=wrapperKinds.get(current.executorId);if(!kinds||++depth>4)return null;
  if(!current.sourceDomain)break; // public projection omits nested provenance
  if(!kinds.has(current.sourceRuntimeKind)||!sameGeometry(current,current.sourceDomain)
    ||current.sourceDomainHash!==undefined&&current.sourceDomainHash!==hash(current.sourceDomain))return null;
  current=current.sourceDomain;
 }
 const matches=enumerateOfficialSelectedRosterSpatialActionsV1(state,{sideKey:source.sideKey})
  .parameterDomains.filter(d=>d.executorId===nativeId&&sameGeometry(source,d)&&sameGeometry(current,d)
    &&(current.executorId!==nativeId||isDeepStrictEqual(current,d)));
 return matches.length===1?{domain:matches[0],source:depth?'same_state_verified_wrapper_chain':'same_state_direct_native_domain',wrapperDepth:depth}:null;
}
