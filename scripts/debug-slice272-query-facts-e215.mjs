import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterExperimentSourceFactsV1 as project} from '../packages/roster-strategist/roster-experiment-source-facts-v1.mjs';
const out=process.argv[2],mode=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const observations=[];
try{
  for(const ref of c.receipts){
    const value=await read(source+'/artifacts/'+ref+'.json');
    const evidence={id:'native:'+ref,artifactRef:ref,kind:'observation'};
    const facts=project({evidence,value});
    const pointer='/receipt/queryReceipt/result/estimates';
    const item=facts.receiptFragments?.find(r=>r.pointer===pointer);
    observations.push({ref,rawMean:value.receipt.queryReceipt.result.estimates.supplyLost.mean,
      nativeBytes:JSON.stringify(value).length,projectionBytes:JSON.stringify(facts).length,
      estimatesDelivered:!!item});
    assert.deepEqual(item?.value,value.receipt.queryReceipt.result.estimates,'Native numerical estimates must survive the large samples parent');
    for(const field of ['distribution','scope','policy'])assert.deepEqual(
      facts.receiptFragments.find(r=>r.pointer==='/receipt/queryReceipt/result/'+field)?.value,
      value.receipt.queryReceipt.result[field],field+' must accompany numerical estimates');
    assert(!facts.receiptFragments.some(r=>r.pointer==='/receipt/queryReceipt/result/samples'));
    assert(facts.receiptFragmentDirectory.some(r=>r.pointer==='/receipt/queryReceipt/result/samples'&&!r.inline));
    assert(JSON.stringify(facts).length<JSON.stringify(value).length/4);
    const partial=structuredClone(value);partial.receipt.queryReceipt.result.estimates.supplyLost=null;
    const projected=project({evidence,value:partial});
    assert.equal(projected.receiptFragments.find(r=>r.pointer===pointer).value.supplyLost,null,'null is not zero');
    delete partial.receipt.queryReceipt.result.estimates;
    assert(!project({evidence,value:partial}).receiptFragments.some(r=>r.pointer===pointer),'absent is not a fabricated measurement');
  }
  await fs.writeFile(out+'/'+mode+'.json',JSON.stringify({status:'passed',observations,providerCalls:0,nativeCalls:0},null,2));
  console.log(JSON.stringify({status:'passed',observations}));
}catch(e){await fs.writeFile(out+'/'+mode+'.json',JSON.stringify({status:'failed',message:e.message,observations,providerCalls:0,nativeCalls:0},null,2));console.log(JSON.stringify({status:'failed',message:e.message,observations}));process.exitCode=1;}
