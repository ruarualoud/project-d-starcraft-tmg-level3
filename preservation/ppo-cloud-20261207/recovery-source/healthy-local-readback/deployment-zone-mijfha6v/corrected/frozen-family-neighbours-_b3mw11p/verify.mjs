import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,campaignDir,work]=process.argv.slice(2);
const load=file=>import(pathToFileURL(path.join(root,file))),read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const {loadPpoV31Inputs,STANDARD_SCENARIO,CLOSED_STANDARD_SCENARIO}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {createOfficialArmyBuilderQueryPortV1}=await load('packages/roster-strategist/army-builder-query-port-v1.mjs');
const {auditedCandidate,localRosterCandidates,rosterId,rosterSimilarity,makeRosterPair,verifyRosterPair,FAMILY_SEARCH}=await load('packages/roster-strategist/roster-family-search-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const campaign=await read(path.join(campaignDir,'campaign.json')),explore=await read(path.join(campaignDir,'explore.json'));
const {inputs}=await loadPpoV31Inputs(root);
assert.deepEqual(campaign.release,{manifestHash:inputs.context.manifest.manifestHash,datasetHash:inputs.dataset.datasetHash});
assert.deepEqual(campaign.settings,FAMILY_SEARCH);assert.equal(explore.length,48);
assert.equal(new Set(explore.map(j=>j.id)).size,48);assert.ok(campaign.searchSeeds.every(s=>!campaign.holdoutSeeds.includes(s)));
const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:inputs.artifacts.armyBuilder,releaseContext:inputs.context});
const seats=['player1','player2'],audited=new Map();
function budgetBySeat(input){
 const id=rosterId(input);
 if(!audited.has(id)){
  const checked={};for(const sideKey of seats){
   const result=auditedCandidate(builder,{...input,sideKey});
   assert.equal(result?.id,id);assert.equal(result.minerals,2000);
   checked[sideKey]={minerals:result.minerals,gas:result.gas,auditHash:result.auditHash};
  }
  audited.set(id,checked);
 }
 return audited.get(id);
}
const reports=[],modes={locked:0,faction_pool:0};let neighbourCount=0;
for(const group of campaign.groups){
 const other=campaign.groups.find(g=>g.faction!==group.faction);
 assert.ok(other);const menu=builder.enumerateArmyBuildingChoices({factionRecordKey:group.faction,scaleId:'Standard',mineralBudget:2000,maximumCandidatesPerFamily:128});
 for(const parentId of group.representatives){
  const parent=campaign.entries[parentId],parentAudit=budgetBySeat(parent.input);
  assert.equal(parentAudit[parent.input.sideKey].auditHash,parent.auditHash);
  const otherParents=group.representatives.filter(id=>id!==parentId);
  const apart=otherParents.map(id=>rosterSimilarity(parent.input,campaign.entries[id].input));
  assert.ok(apart.every(sim=>sim<=campaign.settings.maximumBetween));
  const generated=localRosterCandidates(parent,menu,builder);
  const frozen=group.ids.filter(id=>id!==parentId&&rosterSimilarity(parent.input,campaign.entries[id].input)>=campaign.settings.minimumWithin).map(id=>campaign.entries[id]);
  const children=[...new Map([...generated,...frozen].map(row=>[row.id,row])).values()];
  const variants=children.map(c=>{
   const audits=budgetBySeat(c.input),similarity=rosterSimilarity(parent.input,c.input);
   assert.equal(audits[c.input.sideKey].auditHash,c.auditHash);
   assert.ok(similarity>=FAMILY_SEARCH.minimumWithin&&c.id!==parentId);assert.equal(c.input.factionRecordKey,group.faction);
   const cardsChanged=hash([...c.input.tacticalCardRecordKeys].sort())!==hash([...parent.input.tacticalCardRecordKeys].sort());
   const unitsChanged=rosterId({...c.input,tacticalCardRecordKeys:parent.input.tacticalCardRecordKeys})!==parentId;
   assert.ok(unitsChanged||cardsChanged);
   return {id:c.id,similarity,cardsChanged,unitsChanged,budgetBySeat:audits};
  });
  neighbourCount+=variants.length;
  const lanes={};
  for(const mode of Object.keys(modes)){
   const scene=mode==='locked'?STANDARD_SCENARIO:CLOSED_STANDARD_SCENARIO;
   const opponents=mode==='locked'?[other.locked]:other.representatives;
   const jobs=explore.filter(j=>j.subject===parentId&&j.mode===mode);
   const tuples=new Set();for(const j of jobs){
    const {id,...core}=j;assert.equal(hash(core),id);assert.equal(j.stage,'explore');
    assert.ok(opponents.includes(j.opponent)&&campaign.searchSeeds.includes(j.seed)&&seats.includes(j.seat));
    const tuple=JSON.stringify([j.opponent,j.seed,j.seat]);assert.ok(!tuples.has(tuple));tuples.add(tuple);
    const r=[parent.input,campaign.entries[j.opponent].input];if(j.seat==='player2')r.reverse();
    const orig=await read(path.join(campaignDir,'pairs',j.pairHash+'.json'));
    assert.equal(makeRosterPair(r,campaign.release,scene).pairHash,j.pairHash);verifyRosterPair(orig,campaign.release,scene);
   }
   const n=opponents.length*campaign.searchSeeds.length*seats.length;assert.equal(jobs.length,n);
   modes[mode]+=n;lanes[mode]={originalJobs:n,opponents:opponents.length,seatSwaps:n/2};
  }
  const result={faction:group.faction,parent:parentId,parentAudit,between:apart,generated:generated.length,frozenClose:frozen.length,variants,lanes};
  reports.push(result);console.log(JSON.stringify([group.faction,parentId.slice(0,10),variants.length,lanes]));
 }
}
assert.equal(modes.locked,16);assert.equal(modes.faction_pool,32);assert.equal(reports.length,4);
const out={schema:'frozen_roster_neighbour_readiness',campaign:hash(campaign),exploration:hash(explore),sourceHash:campaign.sourceHash,release:campaign.release,
 threshold:campaign.settings,distinctLegalRosters:audited.size,neighbourCount,modes,reports,newMatches:0,usesGameOutcomes:false,chosenFamily:null,holdoutStarted:false,trainingTruth:false};
await fs.writeFile(path.join(work,'verification.public.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'});
