import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
const base=new URL('../build/slice272-source-feedback-owner-e128-RjbQz1/',import.meta.url);
const load=async name=>JSON.parse(gunzipSync(await fs.readFile(new URL(name+'.json.gz',base))));
const a=await load('same-product-author-receives-one-exact-correction-and-no-new-investigation'),b=await load('failure');
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const context=r=>r.promptNodes.find(n=>n.kind==='fact_method_context');
const ref=(r,n)=>r.roleCommunication.evidenceNumbers.find(e=>e.number===n)?.artifactRef;
const ca=context(a.captured),cb=context(b.captured);
const aa=structuredClone(new Map(a.memory).get(ref(a.captured,ca.source.evidenceNumber)));
const bb=structuredClone(new Map(b.memory).get(ref(b.captured,cb.source.evidenceNumber)));
assert.equal(aa.directoryNodes.available_evidence_directory.entries[22].access,'available_unread');
assert.equal(bb.directoryNodes.available_evidence_directory.entries[22].access,'partially_read');
aa.directoryNodes.available_evidence_directory.entries[22].access='partially_read';
assert.deepEqual(aa,bb,'Recoverable background content changed beyond the known read marker');
const x=structuredClone(a.captured),y=structuredClone(b.captured);
const norm=(v,contextNumber,contextId)=>{
 if(!v||typeof v!=='object')return;
 for(const [k,value]of Object.entries(v)){
  if(k==='evidenceNumber'&&value===contextNumber)v[k]='same-background';
  else if(k==='evidenceId'&&value===contextId)v[k]='same-background';
  else norm(value,contextNumber,contextId);
 }
};
norm(x,ca.source.evidenceNumber,ca.source.evidenceId);norm(y,cb.source.evidenceNumber,cb.source.evidenceId);
const xa=x.promptNodes.find(n=>n.kind==='available_evidence_directory');
const ya=y.promptNodes.find(n=>n.kind==='available_evidence_directory');
assert.equal(xa.entries[10].access,'available_unread');assert.equal(ya.entries[10].access,'partially_read');
xa.entries[10].access='partially_read';
xa.entries.find(e=>e.number===ca.source.evidenceNumber).number='same-background';
ya.entries.find(e=>e.number===cb.source.evidenceNumber).number='same-background';
const xs=x.promptNodes.find(n=>n.kind==='evidence_catalogue_search'),ys=y.promptNodes.find(n=>n.kind==='evidence_catalogue_search');
assert.equal(ys.totalEntries,xs.totalEntries+2);
assert.equal(ys.groups[5].count,xs.groups[5].count+1);assert.equal(ys.groups[11].count,xs.groups[11].count+1);
xs.totalEntries=ys.totalEntries;xs.groups[5].count=ys.groups[5].count;xs.groups[11].count=ys.groups[11].count;
// Only the captured request/background registrations grew; all pre-existing
// source registry mappings remain identical. The new context was compared above.
assert.deepEqual(a.captured.roleCommunication.evidenceNumbers,
 b.captured.roleCommunication.evidenceNumbers.slice(0,a.captured.roleCommunication.evidenceNumbers.length));
delete x.contextHash;delete y.contextHash;
delete x.roleCommunication.evidenceNumbers;delete y.roleCommunication.evidenceNumbers;
assert.deepEqual(x,y,'A substantive author input changed across cold recovery');
const stage=assignment(b.captured).inputs.sourceRepairStage.value;
assert.equal(stage.pendingClaimCorrections.length,1);assert.equal(stage.necessaryQuestions.length,0);
const result={pass:true,source:'Both already captured same-product requests; no product/test replay',checks:[
 'cold-recovery-exact-source-and-author-obligation-equivalent',
 'only-verified-read-marker-and-context-registry-growth',
 'one-source-correction-no-new-investigation'],providerCalls:0,nativeCalls:0,originalWrites:0};
await fs.writeFile(new URL('cold-saved-completion.json',base),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));