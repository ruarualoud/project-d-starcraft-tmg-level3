// Concrete adoption of the development boundary runner. Reuses an existing passed
// study through its real product factories; never clones SQLite or recomputes it.
import path from 'node:path';
import assert from 'node:assert/strict';
import { readJson } from '../lib/development-context.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 } from '../../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createMemento2ObservedValueStudyV1 } from '../../packages/strategy-skills/memento2-observed-value-v1.mjs';

export async function observedValueBoundaryRecipe({ worktree, evidenceDirectory, openCount = () => {} }) {
  const report = await readJson(path.join(evidenceDirectory,'result.json'));
  assert.equal(report.status,'passed');
  const id=report.games[0].id;
  const database=path.join(evidenceDirectory,'value.sqlite');
  const openProduct=async()=>{
    openCount();
    const store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:database,readOnly:true});
    const runtime=createMemento2ObservedValueStudyV1({store,sourcePort:{readWholeGame:async()=>{throw Error('SAVED_STUDY_ONLY')}}});
    return {runtime,close:()=>store.close()};
  };
  const checkpointRef={database:path.relative(worktree,database),studyId:id};
  const evidenceRef=path.relative(worktree,path.join(evidenceDirectory,'result.json'));
  return {identity:{factoryModule:'packages/strategy-skills/memento2-observed-value-v1.mjs',
    factoryExport:'createMemento2ObservedValueStudyV1',sourceRef:checkpointRef,contractVersion:'development-read-saved-study-v1'},steps:[
    {name:'consume',openProduct,check:async({runtime})=>{
      const record=await runtime.read(id);
      assert(record && record.status==='complete');
      const first=record.result.cases[0];
      assert(first);
      return {checkpointRef:{...checkpointRef,handle:first.handle},evidenceRef,reusedProductProof:true};
    }},
    {name:'successor',openProduct,check:async({runtime},passed)=>{
      const page=await runtime.readCase({id,handle:passed.consume.checkpointRef.handle,seat:'player1'});
      assert.equal(page.currentMatchHistory,false);
      assert.equal(page.rulesAuthority,false);
      return {checkpointRef:passed.consume.checkpointRef,evidenceRef,reusedProductProof:true};
    }},
    {name:'coldRecovery',openProduct,check:async({runtime},passed)=>{
      const page=await runtime.readCase({id,handle:passed.successor.checkpointRef.handle,seat:'player1'});
      assert.equal(page.trainingTruth,false);
      return {checkpointRef:passed.successor.checkpointRef,evidenceRef,reusedProductProof:true};
    }},
  ]};
}
