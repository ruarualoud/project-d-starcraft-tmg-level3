import fs from 'node:fs';
import assert from 'node:assert/strict';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL(name,directory)));
const env=read('equipped-match/initial.json');
const match=read('equipped-release/first-deployment.public.json');
const audit=read('equipped-roster-audit.public.json');
assert.equal(env.matchBindingHash,match.binding);
assert.equal(hash(env.state),env.stateHash);
assert.equal(audit.registry,match.registry);
const selected=new Set(audit.equippedContextAssembly.rows.filter(row=>row.registrationStatus==='executable_exact').map(row=>row.definitionId));
const state=env.state;
const producers=state.officialUnitLifecycleFamilySourceBundle.routes.filter(route=>selected.has(route.definitionId)&&route.createdUnitRecordKey);
const bundles=['officialCharacteristicStatusFamilySourceBundle','officialReactionFamilySourceBundle','officialStructureSourceBundle','officialUnitRoundEndSourceBundle'];
const profiles=state.officialGeneratedUnitDataBundle.profiles.map(profile=>{
  const origins=producers.filter(row=>row.createdUnitRecordKey===profile.recordKey).map(({definitionId,routeHash})=>({definitionId,routeHash}));
  assert(origins.length>0,profile.recordKey);
  const prefix='unit:'+profile.recordKey.split(':')[1]+'/';
  const definitions=bundles.flatMap(key=>{
    const bundle=state[key];
    const all=new Set([...(bundle.definitionIds??[]),...(bundle.routes??[]).map(row=>row.definitionId)]);
    return [...all].filter(id=>id.startsWith(prefix)).map(definitionId=>({definitionId,bundle:key,bundleHash:bundle.bundleHash}));
  });
  assert(definitions.length>0,profile.recordKey);
  return {unit:profile.recordKey,profileHash:profile.profileHash,origins,definitions};
});
assert.deepEqual(profiles.map(p=>p.unit).sort(),['army_units:auto_turret','army_units:sabotage_drone']);
const result={binding:match.binding,initial:env.stateHash,openingDefinitions:selected.size,profiles,
  scope:'Generated profiles and their bound source routes at match creation',trainingTruth:false};
writeJson(new URL('equipped-match/generated-roster.public.json',directory),result);
console.log(profiles.map(p=>[p.unit,p.origins.length,p.definitions.length]));
