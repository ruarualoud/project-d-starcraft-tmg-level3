// Concrete DS48 failure: the whole actionSpace was delivered as exact children,
// but Native fact validation rejected its parent pointer as unread.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/u,''),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),art=ref=>read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+ref+'.json');
const turn=(await read(base+'/report.json')).turns.find(t=>t.index===48),request=await art(turn.after.lastCall.requestRef);
const directory=request.roleCommunication.evidenceNumbers.map(e=>({...e,kind:'tool_receipt',validity:'current'}));
const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
const entry=directory.find(e=>e.number===2792),pointer='/receipt/actionSpace';
const conclusion={status:'strategy_required',evidenceNumbers:[2792],nativeFacts:[{kind:'source_value',evidenceNumber:2792,pointer,purpose:'OFFLINE only: exact setup-root menu, never a claim about f733.'}]};
const run=deliveredReads=>verifyRosterNativeFactsV1({conclusion,lookup:n=>directory.find(e=>e.number===n),lookupById:id=>directory.find(e=>e.id===id),readArtifact:art,
 isRead:(n,p)=>deliveredReads.some(r=>r.status==='read'&&r.evidenceId===directory.find(e=>e.number===n)?.id&&(!r.pointer||p===r.pointer||p.startsWith(r.pointer+'/'))),deliveredReads});
const out=await fs.mkdtemp(root+'/build/slice272-chunk-read-e174-'),report={out,checks:[],realProviderCalls:0,nativeQueries:0};
try{
 const result=await run(rows);await fs.writeFile(out+'/actual.json',JSON.stringify(result));assert.deepEqual(result.errors,[]);assert.equal(result.facts[0].observedValue.authority.stateHash,'09cd8aa512d50efcc3c78701f05c4e9020f297dcacf00987a59cbf40dc13bb44');report.checks.push('actual-DS48-complete-chunks-prove-parent-delivery-only');
 const needed=rows.find(r=>r.evidenceId===entry.id&&r.pointer===pointer+'/authority');assert(needed);
 assert((await run(rows.filter(r=>r!==needed))).errors.some(e=>e.code==='evidence_not_read'));
 const forged=structuredClone(rows),row=forged.find(r=>r.evidenceId===entry.id&&r.pointer===pointer+'/authority');row.value.stateHash='f'.repeat(64);assert((await run(forged)).errors.some(e=>e.code==='evidence_not_read'));
 assert((await run(rows.map(r=>({...r,evidenceId:'other-source'})))).errors.some(e=>e.code==='evidence_not_read'));
 assert((await run(rows.map(r=>({...r,status:'fetched_not_delivered'})))).errors.some(e=>e.code==='evidence_not_read'));
 report.checks.push('missing-modified-other-source-unshown-rejected');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
