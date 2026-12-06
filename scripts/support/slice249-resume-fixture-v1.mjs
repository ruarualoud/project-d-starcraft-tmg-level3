import fs from 'node:fs/promises';
import {createTicket20HumanAgentDemoFixtureV1} from './ticket20-human-agent-demo-fixture-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Caller supplies a SQLite snapshot in a NEW directory. The original sandbox
// and source match are read-only inputs; no keys are written to public reports.
export async function resumeSlice249FixtureV1({source,live,configFile,roomFile}){
  const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
  const owner=await json(source+'/runner-private.json');
  const snapshot=await json(source+'/decision-pregame-snapshot.json');
  const cfg=await json(configFile);
  const roomStore=createSqliteStarcraftTmgRoomStore({filename:roomFile,
    encryption:{key:await fs.readFile(live+'/room-key.private')}});
  try{
    const fixture=await createTicket20HumanAgentDemoFixtureV1({root:cfg.fixtureRoot,roomId:'s249-factory',
      roomProfile:'standard_2000_live',standard2000Recipes:{...owner.referenceArmyRecipes,player1:snapshot.recipe},
      mapConfiguration:owner.mapConfiguration,currentProductRuntimeVariant:owner.currentProductRuntimeVariant,
      attachBot:false,autoDrive:false,issueHumanRecovery:false,roomStore,
      refereeCrypto:createStarcraftTmgRefereeCrypto(await json(live+'/referee.private.json')),
      resumeRoom:true,resumeCredentials:await json(live+'/factory-credentials.private.json'),
      physicalCustodyBySide:{player1:'digital_only',player2:'digital_only',shared:'digital_only'}});
    return {fixture,roomStore,owner,bindings:await json(live+'/bindings.private.json')};
  }catch(error){roomStore.close();throw error;}
}
