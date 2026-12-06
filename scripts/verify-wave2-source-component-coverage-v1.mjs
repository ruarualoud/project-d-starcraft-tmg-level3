import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='build/ticket-28-wave2-capabilities-20261113-v1/nerazim-cleanup-continuation/';
const read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8'));
const store=createSqliteOfficialReleaseStoreV1({filename:path.join(root,base,'releases.sqlite')});
try{
 const resolver=createOfficialReleaseResolverV2({store,loadArtifact:read});
 const context=await resolver.resolve({releaseId:'wave3-cleanup-continuation-source-v1',purpose:'area_ability_component'});
 const catalogue=createOfficialAbilityEffectIrCatalogueV1({dataset:context.dataset,identityCatalogue:context.resources.abilityIdentities});
 const inventory=await read('coordination/wave3/new-definition-inventory.json');
 const rows=inventory.entries.filter(row=>row.plannedItemId==='T28-W3-07');assert.equal(rows.length,55);
 const checks=[];const missingHistoricalRefs=[];const cached=new Map();
 for(const row of rows){
  assert(/component_verified$/.test(row.disposition),row.semanticId);
  const definitionId=row.semanticId+'@'+row.semanticVersion;
  const definition=catalogue.definitions.find(item=>item.definitionId===definitionId);
  assert(definition,definitionId);assert.equal(definition.recordKey,row.normalizedSourceRef.recordKey);
  assert.equal(definition.payloadHash,row.normalizedSourceRef.payloadHash);
  assert(row.atomRefs.length>0);assert(row.runtimeRegistration);
  if(row.runtimeRegistration.sourceDefinitionId)assert.equal(row.runtimeRegistration.sourceDefinitionId,definitionId);
  assert(row.ownerModule&&row.ownerExport);await fs.access(path.join(root,row.ownerModule));
  const gates=[];
  for(const ref of row.evidenceRefs){
   if(!cached.has(ref)){
    try{await fs.access(path.join(root,ref));cached.set(ref,true);}catch(error){if(error.code!=='ENOENT')throw error;cached.set(ref,false);}
   }
   if(!cached.get(ref)){missingHistoricalRefs.push({definitionId,ref});continue;}
   if(ref.endsWith('/boundary.json')){const gate=await read(ref);if(gate.status==='passed')gates.push(ref);}
  }
  assert(gates.length>0,'no retained passed component gate for '+definitionId);
  checks.push({definitionId,featureName:row.featureName,sourceFeatureHash:definition.sourceFeatureHash,
   ownerModule:row.ownerModule,componentVersion:row.runtimeRegistration.latestComponentVersion || row.runtimeRegistration.componentVersion || row.runtimeRegistration.verifiedVersion,passedGateRefs:gates,
   remaining:row.uncovered});
 }
 const result={schema:'project_d_wave2_source_component_coverage_audit_v1',generatedAt:new Date().toISOString(),
  definitionCount:55,sourceIdentityChecks:55,ownerModuleExistenceChecks:55,retainedPassedGateChecks:55,fullyIntegratedDefinitions:0,
  wholeTicketCompletedItems:2,checks,missingHistoricalRefs,modelCalls:0,
  scope:'source identity, owner existence and retained component evidence audit; full Match/MCP/UI consumers remain separately qualified'};
 await atomicWrite(path.join(root,base,'wave2-55-definition-audit.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({definitions:checks.length,missingHistoricalReferences:missingHistoricalRefs.length,fullIntegration:0}));
}finally{store.close();}
