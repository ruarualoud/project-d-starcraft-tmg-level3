import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// A room can renumber its menu. Keep the resolved rule action and every player parameter.
export function originalChoiceKey(ruleHash,proposal){
  if(!ruleHash||!proposal)return null;
  return hash([ruleHash,proposal.kind,proposal.parameters??null]);
}

// Hold the complete leader input fixed while varying only the other models' placements.
export function formationKeys(proposal){
  const p=proposal?.parameters;
  if(!p?.leadingModelId||!p.path?.length||!Array.isArray(p.placements))return null;
  const {placements,...route}=p;
  const members=placements.filter(m=>m.modelId!==p.leadingModelId).sort((a,b)=>a.modelId.localeCompare(b.modelId,'en'));
  if(!members.length)return null;
  const leader=placements.find(m=>m.modelId===p.leadingModelId)??null;
  const {parameters,...source}=proposal;
  return {path:hash([source,route,leader,members.map(m=>m.modelId)]),shape:hash(members),members};
}
