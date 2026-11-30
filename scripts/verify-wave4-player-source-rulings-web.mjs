import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCT_PREFIX } from './support/starcraft-product-room-host-v1.mjs';
import { WAVE4_ALARAK_RELEASE, WAVE4_PLAYER_RULINGS_RELEASE } from '../packages/source-data/wave4-player-source-rulings-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const alarak = process.argv.includes('--alarak');
const releaseId = alarak ? WAVE4_ALARAK_RELEASE : WAVE4_PLAYER_RULINGS_RELEASE;
const directory = path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root, 'build/wave4-web') + path.sep));
const service = JSON.parse(await fs.readFile(path.join(directory, 'service.json'), 'utf8'));
assert.match(service.origin, /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.equal(service.liveEnabled, false);
async function request(url, cookie, body) {
  const result = await fetch(service.origin + PRODUCT_PREFIX + '/lineups' + url, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await result.json();
  assert.equal(data.ok, true, data.reason);
  return { data, cookie: result.headers.get('set-cookie')?.split(';')[0] };
}
function verifyCatalogue({ setup, catalogue }) {
  assert.equal(setup.releaseSelection.releaseId, releaseId);
  assert.equal(catalogue.source.releaseSourceHash, setup.sourceHash);
  const upgrade = (id, name) => catalogue.units.find(unit => unit.id === id).upgrades.find(row => row.name === name).activation;
  for (const [id, name] of [['goliath', 'Target Lock'], ['siege_tank', 'Mode Transformation']]) {
    assert.ok(catalogue.eligibleUnitIdsByFactionCard.zerg_swarm.includes('infested_' + id));
    assert.match(upgrade('infested_' + id, name), /\(1 Biomass\)/u);
    assert.match(upgrade(id, name), /\(1 Command Point\)/u);
  }
  assert.ok(!catalogue.units.some(unit => unit.id==='archon'));
  assert.equal(catalogue.units.some(unit=>unit.id==='alarak'), alarak);
  if(alarak){
    assert.ok(catalogue.eligibleUnitIdsByFactionCard.tal_darim.includes('alarak'));
    assert.equal(catalogue.units.find(unit=>unit.id==='alarak').upgrades.find(row=>row.name==='Bane Blades').phase,'Combat Phase');
  }
}
const rooms = [];
for (const scale of service.setups) {
  const host = await request('', null, { setupId: scale.id });
  const { id, invite } = host.data.lineup;
  const guest = await request('/' + id + '/join', null, { invite });
  assert.equal(guest.data.lineup.side, 'player2');
  const url = '/' + id;
  const seats = await Promise.all([host, guest].map(seat => request(url + '/setup', seat.cookie)));
  seats.forEach(({ data }) => verifyCatalogue(data));
  const report = { scale: scale.scale, minerals: scale.minerals, builderSeats: 2, nativeZergUnits: 2,
    ...(alarak ? { heroVisibleToBothSeats: 'army_units:alarak', faction: 'tal_darim', baneBladesPhase: 'Combat Phase' } : {}) };
  if (scale.scale === 'Standard') {
    const army = (factionCardId, tacticalCardIds, units) => ({ factionCardId, tacticalCardIds, mineralsLimit: scale.minerals,
      officialDatasetHash: seats[0].data.catalogue.source.officialDatasetHash,
      roster: units.map(unitId => ({ unitId, size: 'small' })) });
    const swarm = army('zerg_swarm', ['hydralisk_den', 'lair', 'accelerating_creep'], ['infested_goliath', 'infested_siege_tank', 'zergling']);
    const terran = army('terran_armed_forces', ['armory'], ['marine']);
    const protoss=army('tal_darim',['forge','templar_archives','gateway'],['alarak','zealot']);
    await request(url + '/submit', host.cookie, { army: alarak?protoss:swarm });
    const launched = await request(url + '/submit', guest.cookie, { army: terran });
    assert.equal(launched.data.lineup.ready, true);
    for (const seat of [host, guest]) {
      const { data } = await request(url + '/enter', seat.cookie, {});
      assert.ok(data.joinUrl);
    }
    report.nativeRoomEnteredByBothSeats = true;
    if(alarak)report.selectedHero='army_units:alarak';
  }
  rooms.push(report);
}
assert.deepEqual(rooms.map(row => row.minerals).sort((a,b) => a-b), [500,2000]);
const proof = { releaseId, abilityScope: service.newRoomAbilityScope, rooms, fullMatch: false };
await atomicWrite(path.join(root, 'docs/development/wave4/evidence',alarak?'alarak-web.public.json':'player-source-rulings-web.public.json'), JSON.stringify(proof, null, 2)+'\n');
console.log(JSON.stringify(proof));
