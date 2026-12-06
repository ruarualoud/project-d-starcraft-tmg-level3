import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {verifyOfficialUnitCardSupplyDataBundleV1} from '../source-data/official-unit-card-supply-data-bundle-v1.mjs';
import {resolveOfficialCurrentSupplyValueV1} from './official-unit-card-supply-rules-kernel-v1.mjs';
export const OFFICIAL_FRIENDLY_LOST_SUPPLY_ATOM_ID='rule-atom:wave4/friendly-lost-supply-threshold@1';
const withoutHash=v=>Object.fromEntries(Object.entries(v).filter(([k])=>k!=='baselineHash'));

// Bind before deployment or declared attrition. Contextual/mission Supply and
// the opponent's VP ledger never contribute to this army characteristic.
export function createOfficialFriendlyLostSupplyBaselineV1({state}){
  const source=state.officialUnitCardSupplyDataBundle;
  verifyOfficialUnitCardSupplyDataBundleV1(source);
  if(new Set(state.pieces.map(p=>p.id)).size!==state.pieces.length)throw Error('FRIENDLY_LOST_SUPPLY_DUPLICATE_UNIT');
  const units=state.pieces.map(p=>{
    const profile=source.unitProfiles.find(r=>r.recordKey===p.officialUnitRecordKey),
      composition=profile?.compositions.find(c=>c.kind===p.compositionKind);
    if(!profile||profile.sourceRecordHash!==p.sourceRecordHash||profile.payloadHash!==p.officialPayloadHash
      ||!composition||composition.startingSupply!==p.currentSupply||composition.startingModels!==p.currentModels
      ||!['player1','player2'].includes(p.sideKey))throw Error('FRIENDLY_LOST_SUPPLY_PRISTINE_ROSTER_REQUIRED');
    return{pieceId:p.id,sideKey:p.sideKey,recordKey:p.officialUnitRecordKey,compositionKind:p.compositionKind,
      initialSupply:composition.startingSupply,sourceRecordHash:p.sourceRecordHash,payloadHash:p.officialPayloadHash};
  }).sort((a,b)=>a.pieceId.localeCompare(b.pieceId));
  const body={schema:'starcraft_tmg_official_friendly_lost_supply_baseline_v1',version:'1.0.0',
    unitCharacteristicsHash:source.bundleHash,units,trainingTruth:false};
  return{...body,baselineHash:hash(body)};
}

export function projectOfficialFriendlyLostSupplyV1({state,sideKey}){
  const baseline=state.officialFriendlyLostSupplyBaseline,source=state.officialUnitCardSupplyDataBundle;
  if(!['player1','player2'].includes(sideKey)||baseline?.schema!=='starcraft_tmg_official_friendly_lost_supply_baseline_v1'
    ||baseline.version!=='1.0.0'||baseline.trainingTruth!==false||baseline.baselineHash!==hash(withoutHash(baseline))
    ||baseline.unitCharacteristicsHash!==source?.bundleHash||!Array.isArray(baseline.units)
    ||new Set(baseline.units.map(p=>p.pieceId)).size!==baseline.units.length)
    throw Error('FRIENDLY_LOST_SUPPLY_BASELINE_INVALID');
  const units=baseline.units.filter(u=>u.sideKey===sideKey).map(u=>{
    const p=state.pieces.find(p=>p.id===u.pieceId),profile=source.unitProfiles.find(r=>r.recordKey===u.recordKey),
      composition=profile?.compositions.find(c=>c.kind===u.compositionKind);
    if(!p||p.sideKey!==sideKey||!Number.isSafeInteger(p.currentSupply)||p.currentSupply<0
      ||!Number.isSafeInteger(u.initialSupply)||u.initialSupply<0||p.currentSupply>u.initialSupply
      ||profile?.sourceRecordHash!==u.sourceRecordHash||profile?.payloadHash!==u.payloadHash
      ||composition?.startingSupply!==u.initialSupply)
      throw Error('FRIENDLY_LOST_SUPPLY_CURRENT_UNIT_INVALID');
    return{pieceId:p.id,initialSupply:u.initialSupply,currentSupply:p.currentSupply,lostSupply:u.initialSupply-p.currentSupply,
      inReserves:p.isInReserves===true,destroyed:p.isDestroyed===true};
  });
  // A Ravager starts its own loss history at the Supply actually bound by Morph.
  // Restore that baseline even after its last model dies and current Supply is zero.
  for(const p of state.pieces.filter(p=>p.sideKey===sideKey && !baseline.units.some(u=>u.pieceId===p.id))) {
    if(!p.isMorphed && p.currentSupply===0)continue;
    const failBirth=()=>{throw Error('FRIENDLY_LOST_SUPPLY_NEW_UNIT_BASELINE_REQUIRED');};
    if(!p.isMorphed || p.officialUnitRecordKey!=='army_units:ravager')failBirth();
    const records=(state.log??[]).filter(row=>row.events?.some(e=>e.type==='model_morphed' && e.createdPieceId===p.id));
    if(records.length!==1)failBirth();
    const record=records[0],event=record.events.find(e=>e.type==='model_morphed' && e.createdPieceId===p.id);
    const resolution=record.action?.unitLifecyclePlan?.canonicalParameters?.morphResolution;
    const parent=state.pieces.find(u=>u.id===p.morphSourcePieceId && u.sideKey===sideKey);
    if(!resolution || !parent?.morphedModelIds?.includes(p.morphSourceModelId))failBirth();
    const {resultHash,...body}=resolution,born=body.mutation?.createdPiece;
    const profile=source.unitProfiles.find(row=>row.recordKey===p.officialUnitRecordKey);
    const supplyAt=(currentModels,isDestroyed)=>resolveOfficialCurrentSupplyValueV1({unitCardSupplyDataBundle:source,
      recordKey:p.officialUnitRecordKey,currentModels,isDestroyed,rulesOwnedCurrentModelCountRequested:true}).currentSupplyValue;
    const initialSupply=supplyAt(1,false);
    if(hash(body)!==resultHash || event.resolutionHash!==resultHash || body.createdPieceId!==p.id
      || body.removedModelId!==p.morphSourceModelId || body.pieceId!==parent.id || body.sideKey!==sideKey
      || event.sourceDefinitionId!=='card:cocoon/ravager-morph-any@1' || body.sourceDefinitionId!==event.sourceDefinitionId
      || event.createdRecordKey!==p.officialUnitRecordKey || event.sourceModelId!==body.removedModelId
      || event.pieceId!==parent.id || event.sideKey!==sideKey || born?.id!==p.id || born.officialUnitRecordKey!==p.officialUnitRecordKey
      || !profile || profile.sourceRecordHash!==p.sourceRecordHash || profile.payloadHash!==p.officialPayloadHash
      || born.sourceRecordHash!==p.sourceRecordHash || born.officialPayloadHash!==p.officialPayloadHash
      || born.currentModels!==1 || born.currentSupply!==initialSupply || body.createdSupply!==initialSupply
      || event.createdSupply!==initialSupply || supplyAt(p.currentModels,p.isDestroyed===true)!==p.currentSupply)failBirth();
    units.push({pieceId:p.id,initialSupply,currentSupply:p.currentSupply,lostSupply:initialSupply-p.currentSupply,
      inReserves:p.isInReserves===true,destroyed:p.isDestroyed===true});
  }
  const body={schema:'starcraft_tmg_official_friendly_lost_supply_projection_v1',version:'1.0.0',sideKey,
    ruleAtomId:OFFICIAL_FRIENDLY_LOST_SUPPLY_ATOM_ID,baselineHash:baseline.baselineHash,units,
    totalLostSupply:units.reduce((n,u)=>n+u.lostSupply,0),includesReservesAndDestroyed:true,
    contextualSupplyUsed:false,killCreditUsed:false,mutationAuthority:false,trainingTruth:false};
  return{...body,projectionHash:hash(body)};
}
