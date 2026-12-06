import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
const root=new URL('../',import.meta.url);
const saved=JSON.parse(gunzipSync(await fs.readFile(new URL('build/slice272-source-feedback-owner-e128-RjbQz1/failure.json.gz',root))));
const request=saved.captured,stage=request.promptNodes.find(n=>n.kind==='source_review_repair_stage');
const commands=request.promptNodes.find(n=>n.kind==='experiment_operation_command').allowedCommands;
const facts=request.promptNodes.find(n=>n.kind==='authoritative_decision_facts');
const result={phase:stage.phase,necessaryQuestions:stage.necessaryQuestions.length,allowedCommands:commands,
 automaticArmyFactChars:JSON.stringify(facts).length,providerCalls:0,nativeCalls:0};
try{assert.ok(!commands.includes('submit_work_orders'),'Source-only repair incorrectly permits a new experiment');result.pass=true;}
catch(e){result.pass=false;result.error=e.message;process.exitCode=1;}
await fs.writeFile(new URL('build/e129-source-role-red.json',root),JSON.stringify(result,null,2));console.log(JSON.stringify(result));