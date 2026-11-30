import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createOfficialBlastTemplateCoverageRuntimeV1}
  from '../packages/product-composition/official-blast-template-coverage-runtime-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const snapshot=path.resolve(process.argv[2]);
assert.ok(snapshot.startsWith(path.join(root,'build/wave4-web')+path.sep));
const expectedReceiptHash=process.argv[3];
assert.match(expectedReceiptHash,/^[a-f0-9]{64}$/u);
const maximumMs=process.argv[4]===undefined?null:Number(process.argv[4]);
assert.ok(maximumMs===null||Number.isSafeInteger(maximumMs)&&maximumMs>0);
const state=JSON.parse(gunzipSync(await fs.readFile(snapshot)));
assert.equal(state.phase,'assault');
const primary=state.pieces.find(piece=>piece.id==='infested_marine');
const coverage=createOfficialBlastTemplateCoverageRuntimeV1({state,unitTargetEligibility:true});
const started=performance.now();
const cpuStart=process.cpuUsage();
const receipt=coverage.query(state,{queryKind:'blast_template_coverage',pieceId:'siege',weaponName:'Shock Cannon',
  primaryTargetUnitId:primary.id,primaryTargetModelId:primary.models[0].id});
const elapsedMs=Math.round(performance.now()-started);
const cpu=process.cpuUsage(cpuStart);
const cpuMs=Math.round((cpu.user+cpu.system)/1000);
assert.equal(receipt.queryReceiptHash,expectedReceiptHash);
assert.equal(receipt.mutationAuthority,false);
console.log(JSON.stringify({elapsedMs,cpuMs,receiptHash:receipt.queryReceiptHash,stateHash:receipt.stateHash,
  terrainCount:state.board.terrain.length,attackDiceByUnit:Object.fromEntries(receipt.result.batches.map(row=>[row.unitId,row.baseAttackDice]))}));
if(maximumMs!==null)assert.ok(elapsedMs<=maximumMs,'Shock Cannon coverage exceeded the timing budget');
