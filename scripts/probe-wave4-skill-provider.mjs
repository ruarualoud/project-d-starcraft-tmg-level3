import path from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {openWave4ProductionProvider,experiment} from './support/wave4-original-openai-worker.mjs';
import {hash} from '../packages/skill-production/common.mjs';
import {capabilityProbeSamples} from './support/strategy-live-production-support-v1.mjs';

const [consent] = process.argv.slice(2);
if (consent !== '--reuse-original-key='+experiment) throw Error('EXPLICIT_WAVE4_ORIGINAL_KEY_SCOPE_REQUIRED');
const root = path.resolve(import.meta.dirname,'..');
const dir = path.join(root,'build/wave4-stukov-taldarim-skills-v31/provider');
await mkdir(dir,{recursive:true});
const put = (name,v) => writeFile(path.join(dir,name),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const provider = await openWave4ProductionProvider({authorizedExperiment:experiment,
  beforeSend:req=>put(req.requestId+'.intent.json',{requestId:req.requestId,contract:req.outputContractRef,requestBodyHash:hash(req.body)}),
  afterSend:(req,result)=>put(req.requestId+'.receipt.json',result)});
try {
  for (const {kind,contract,outputContractRef,sample} of capabilityProbeSamples()) {
    const file = 'capability-'+kind+'.json';
    const previous = await readFile(path.join(dir,file),'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
    if (previous) {
      const saved=JSON.parse(previous);
      if(saved.ok && saved.capabilityReceipt.outputContractRef.hash===outputContractRef.hash &&
        saved.capabilityReceipt.providerProfileRef.hash===provider.binding.providerProfileRef.hash &&
        Date.parse(saved.capabilityReceipt.expiresAt)>Date.now())continue;
      throw Error('CAPABILITY_REQUIRES_REVIEW:'+kind);
    }
    const requestId = 'skill-probe-'+kind+'-'+randomUUID();
    const result = await provider.adapter.probeCapability({egressBinding:provider.binding,outputContract:contract,
      providerRequest:{schemaVersion:'starcraft_tmg_structured_provider_request_v1',requestId,
        roleRef:{id:'format-probe',version:'1',hash:hash('wave4-format-probe')},
        instructions:'This is a schema capability probe. Return the supplied synthetic example exactly.',
        input:JSON.stringify(sample),outputContractRef,maxOutputUnits:512},
      expiresAt:new Date(Date.now()+86400000).toISOString()});
    await put(file,result);
    console.log(JSON.stringify({kind,ok:result.ok,code:result.errorCode,status:result.safeReceipt?.status,usage:result.usage}));
    if(!result.ok) {process.exitCode=1;break;}
  }
} finally { await provider.close(); }
