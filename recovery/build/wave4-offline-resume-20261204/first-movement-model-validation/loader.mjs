import {isMainThread,setEnvironmentData} from 'node:worker_threads';
if(isMainThread)setEnvironmentData('starcraft-tmg.frozen-source-loader',import.meta.url);
import {registerHooks} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const frozen="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/first-movement-model-validation/frozen",source="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code";
if(!frozen||!source)throw Error('ROOM_SOURCE_ROOTS_REQUIRED');
const pinned=new Set(["scripts/support/wave4-dual-authored-simulation-release.mjs","scripts/support/wave4-pvp-scoped-table-v1.mjs","scripts/support/wave4-turret-room-v1.mjs","packages/roster-strategist/pregame-scene-laboratory-v1.mjs","packages/product-composition/official-human-confirmed-runtime-v1.mjs","packages/product-composition/official-current-product-match-runtime-v1.mjs","packages/product-composition/official-characteristic-status-component-runtime-v2.mjs","packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs","packages/rule-atoms/official-spatial-proposal-error-v1.mjs","packages/online-agent-session/legal-formation-search-v1.mjs","packages/product-composition/official-relocation-family-adapter-v1.mjs","packages/product-composition/official-standard-reserve-deploy-adapter-v1.mjs","packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs","scripts/run-wave4-dual-authored-match.mjs"]);
// The room uses its frozen projection. The checkpoint planner separately imports
// roll evidence added by the newer agent-side projection.
pinned.add("packages/client-domain/viewer-projection-v3.mjs");
function local(url){if(!url?.startsWith('file:'))return null;const name=fileURLToPath(url);
 for(const base of [frozen,source]){const rel=path.relative(base,name);if(rel&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)&&/^(?:scripts|packages)\//.test(rel))return rel;}return null;}
registerHooks({resolve(spec,ctx,next){if((spec.startsWith('.')&&ctx.parentURL?.startsWith('file:'))||spec.startsWith('file:')){
 const abs=new URL(spec,ctx.parentURL);const rel=local(abs.href);
 const currentViewer=rel==='packages/client-domain/viewer-projection-v3.mjs'&&local(ctx.parentURL)?.startsWith('packages/online-agent-session/');
 if(rel==='packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs'&&ctx.parentURL===pathToFileURL(path.join(source,'packages/online-agent-session/legal-formation-search-v1.mjs')).href)return {shortCircuit:true,url:pathToFileURL(path.join(source,rel)).href};
 if(rel==='packages/online-agent-session/legal-formation-search-v1.mjs'&&local(ctx.parentURL)?.startsWith('packages/online-agent-session/'))return {shortCircuit:true,url:pathToFileURL(path.join(source,rel)).href};
 if(rel&&/\.m?js$/.test(rel))return {shortCircuit:true,url:pathToFileURL(path.join(pinned.has(rel)&&!currentViewer?frozen:source,rel==='packages/online-agent-session/legal-formation-search-v1.mjs'?'packages/online-agent-session/legal-formation-search-movement-v1.mjs':rel)).href};}
 return next(spec,ctx);}});
