// Focused regressions for observed context overflow, partial-round claims and lost
// verification boundaries. No existing product gate is rerun.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { atomicWrite, assertNavigation, prependRecord, readJson, renderCurrent,
  writeCurrent, validateProgress, experimentCoverage } from './lib/development-context.mjs';
import { inspectDevelopmentContext } from './inspect-development-context.mjs';
import { inspectDevelopmentArtifact } from './inspect-development-artifact.mjs';
import { verifyDevelopmentNavigation } from './verify-development-navigation.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { observedValueBoundaryRecipe } from './support/observed-value-boundary-check.mjs';

const worktree=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function verifyDevelopmentRetro() {
  const out=path.join(worktree,'build/development-retro-20261112/verification');
  await fs.mkdir(out); // A passed invocation cannot accidentally be overwritten/repeated.
  const report={status:'running',groups:[],realModelCalls:0,nativeActions:0,originalProductWrites:0};
  try {
    const state=await readJson(path.join(worktree,'coordination/current-development.json'));
    const navigation=await verifyDevelopmentNavigation();
    const context=await inspectDevelopmentContext();
    assert(Buffer.byteLength(JSON.stringify(context,null,2))<16384);
    assert(context.sources.some(s=>s.authoritative && s.generatedMarkdownMatches));
    const original=await fs.readFile(path.join(worktree,'docs/history/development-context-20261112/active-CURRENT_WORK.md'),'utf8');
    assert.throws(()=>assertNavigation(original),/NAVIGATION_BUDGET/);
    report.groups.push({name:'shared_navigation_import_and_bounded_reader',status:'passed',navigation,
      contextBytes:Buffer.byteLength(JSON.stringify(context,null,2)),originalBytes:Buffer.byteLength(original)});

    const target=path.join(out,'atomic.md');
    await atomicWrite(target,'original');
    await assert.rejects(atomicWrite(target,'replacement',{beforeReplace:()=>{throw Error('INJECTED_DISK_WRITE_BOUNDARY')}}),/INJECTED/);
    assert.equal(await fs.readFile(target,'utf8'),'original');
    await assert.rejects(atomicWrite(target,original,{validate:assertNavigation}),/NAVIGATION_BUDGET/);
    assert.equal(await fs.readFile(target,'utf8'),'original');
    await prependRecord(target,'- small record');
    assert.equal((await prependRecord(target,'- small record')).reused,true);
    await assert.rejects(prependRecord(target,'- '.repeat(2000)),/BOOKKEEPING_ENTRY_TOO_LARGE/);
    const copy=path.join(out,'navigation');
    await writeCurrent(copy,state);
    await fs.writeFile(path.join(copy,'CURRENT_WORK.md'),'stale generated view');
    await fs.writeFile(path.join(copy,'AGENTS.md'),'CURRENT_WORK.md');
    // The canonical JSON can always reconstruct a partial two-file update.
    await writeCurrent(copy,await readJson(path.join(copy,'coordination/current-development.json')));
    assert.equal(await fs.readFile(path.join(copy,'CURRENT_WORK.md'),'utf8'),renderCurrent(state));
    report.groups.push({name:'atomic_update_failure_and_cold_view_rebuild',status:'passed'});

    const changed=structuredClone(state);
    changed.items[0].strategyEffect={status:'improved',note:'injected unsupported claim',evidence:['injected']};
    assert.throws(()=>validateProgress(changed),/STRATEGY_CLAIM_OUTSIDE_EVIDENCE/);
    const scopes=await readJson(path.join(worktree,'coordination/learning-evaluation-scopes.json'));
    const partial=scopes.experiments[0];
    assert.equal(experimentCoverage(partial).fullRound,false);
    const explicit={...partial,start:{round:3,phase:'setup',boundary:'before'},
      end:{round:4,phase:'setup',boundary:'before'},phasesCompleted:['setup','movement','assault','cleanup']};
    assert.equal(experimentCoverage(explicit).fullRound,true);
    const summary=await inspectDevelopmentArtifact('coordination/learning-evaluation-scopes.json');
    assert(!summary.data);
    const page=await inspectDevelopmentArtifact('coordination/learning-evaluation-scopes.json',{
      pointer:'/experiments',fields:['id'],limit:1});
    assert.equal(page.data.length,1);assert.equal(page.nextOffset,1);
    await assert.rejects(inspectDevelopmentArtifact('coordination/learning-evaluation-scopes.json',{pointer:'/experiments',limit:100}),/INVALID_PAGE/);
    report.groups.push({name:'evidence_facets_scope_and_explicit_artifact_pagination',status:'passed'});

    const evidenceDirectory=path.join(worktree,'build/ticket-23-slice-249-method-alignment-20261112/observed-value-v1');
    let opens=0;
    const recipe=await observedValueBoundaryRecipe({worktree,evidenceDirectory,openCount:()=>opens++});
    const directory=path.join(out,'saved-product-boundaries');
    await assert.rejects(runProductBoundaryCheck({...recipe,directory,afterSaved:name=>{
      if(name==='consume')throw Error('INJECTED_AFTER_BOUNDARY_SAVE');
    }}),/INJECTED_AFTER_BOUNDARY_SAVE/);
    assert.equal(opens,1);
    const result=await runProductBoundaryCheck({...recipe,directory});
    assert.equal(result.status,'passed');assert.equal(opens,3);
    assert.deepEqual(Object.keys(result.passed),['consume','successor','coldRecovery']);
    // Identity drift must stop before opening a product; passed prefixes stay reusable.
    await assert.rejects(runProductBoundaryCheck({...recipe,directory,identity:{...recipe.identity,contractVersion:'injected-other'}}),/BOUNDARY_IDENTITY_CHANGED/);
    assert.equal(opens,3);
    report.groups.push({name:'real_product_factory_saved_boundary_resume_without_prefix_replay',status:'passed',
      productOpens:opens,productMode:'read_only_saved_study',reusedEvidence:recipe.identity.sourceRef});

    const manifest=await readJson(path.join(worktree,'docs/history/development-context-20261112/manifest.json'));
    for(const item of manifest){
      const bytes=await fs.readFile(path.join(worktree,'docs/history/development-context-20261112',item.file));
      assert.equal(bytes.length,item.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);
    }
    const agents=await fs.readFile(path.join(worktree,'AGENTS.md'),'utf8');
    assert(!agents.includes('commit that Slice immediately'));
    const hook=await fs.readFile(path.join(worktree,'.githooks/pre-commit'),'utf8');
    assert(hook.includes('verify-development-navigation.mjs --staged'));
    const ci=await fs.readFile(path.join(worktree,'.github/workflows/development-environment-guardrail.yml'),'utf8');
    assert(ci.includes("'codex/**'") && ci.includes('verify-development-navigation.mjs'));
    report.groups.push({name:'lossless_archive_instruction_conflict_and_existing_guardrail_wiring',status:'passed',archives:manifest.length});
    report.status='passed';
  }catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};}
  await atomicWrite(path.join(out,'result.json'),JSON.stringify(report,null,2));
  return report;
}
if(typeof process!=='undefined'&&process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const result=await verifyDevelopmentRetro();console.log(JSON.stringify(result));
  if(result.status!=='passed')process.exitCode=1;
}
