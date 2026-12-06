import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadFrame,first,read} from '../../fixture.mjs';
import {compactQueryReceiptForPrompt} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const {input}=loadFrame(first),dir=import.meta.dirname+'/';
const source=read(dir+'full-first.query.json');const projected=compactQueryReceiptForPrompt(source,input.spatialObservation);
assert.equal(projected.queryReceiptHash,source.queryReceiptHash);assert.equal(projected.status,source.status);
fs.writeFileSync(dir+'full-first.projected.json',JSON.stringify(projected));
console.log(JSON.stringify({sourceBytes:Buffer.byteLength(JSON.stringify(source)),projectedBytes:Buffer.byteLength(JSON.stringify(projected)),status:projected.status,terrain:projected.result?.nodes?.terrain?.encoding,scope:projected.result?.scope,relationships:(projected.result?.relationships??[]).filter(v=>v.fromUnitId==='raptor').slice(0,2)}).slice(0,750));
