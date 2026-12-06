import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createMemento2PlannerMemoryPortV1} from '../packages/strategy-skills/memento2-planner-memory-port-v1.mjs';
const out=process.argv[2],scope={roomId:'repro',seatKey:'player1',matchBindingHash:'binding'};
const first={reviewId:'query-initial',observation:{stateHash:'initial',seat:'player1'},modelContext:{case:null},delivered:null};
const controller=createMemento2PlannerMemoryPortV1({id:'repro',queryId:'initial',scope,stateHash:'initial',observationRef:{caseId:'initial'},base:{query:async()=>({scope})},runtime:{retrieve:async()=>first}});
const artifact={nodes:[{nodeId:'player-room-projection',content:{room:{roomId:'repro',stateHash:'next-state'},viewer:{seatKey:'player1'}}}],toolResult:{memento2Receipt:first.reviewId,modelContext:first.modelContext}};
try{await controller.confirmPrompt(artifact);throw Error('BUG_NOT_REPRODUCED')}catch(e){assert.equal(e.code,'MEMENTO2_PROMPT_STATE_CHANGED');await fs.writeFile(out+'/result.json',JSON.stringify({status:'reproduced',failure:e.code,reason:'Existing product controller keeps the initial observation for the next actual decision. Current trainer caps at one action; simply extending it is invalid.',modelCalls:0,nativeActions:0},null,2));}
