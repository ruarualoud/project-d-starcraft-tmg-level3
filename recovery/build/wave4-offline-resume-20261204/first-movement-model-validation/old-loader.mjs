import {isMainThread,setEnvironmentData} from 'node:worker_threads';
if(isMainThread)setEnvironmentData('starcraft-tmg.frozen-source-loader',import.meta.url);
import {registerHooks} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const frozen="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/roster-trials/purchase-library-20261202-01/rematches/opening-deployment-20261202-01/watch/runtime-r46",source="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3";
if(!frozen||!source)throw Error('ROOM_SOURCE_ROOTS_REQUIRED');
const pinned=new Set(["scripts/support/wave4-dual-authored-simulation-release.mjs","scripts/support/wave4-pvp-scoped-table-v1.mjs","scripts/support/wave4-turret-room-v1.mjs","packages/roster-strategist/pregame-scene-laboratory-v1.mjs","packages/product-composition/official-human-confirmed-runtime-v1.mjs","packages/product-composition/official-current-product-match-runtime-v1.mjs","packages/product-composition/official-characteristic-status-component-runtime-v2.mjs","packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs","packages/rule-atoms/official-spatial-proposal-error-v1.mjs","packages/online-agent-session/legal-formation-search-v1.mjs","packages/product-composition/official-relocation-family-adapter-v1.mjs","packages/product-composition/official-standard-reserve-deploy-adapter-v1.mjs","packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs","scripts/run-wave4-dual-authored-match.mjs"]);
pinned.add("packages/client-domain/viewer-projection-v3.mjs");
function local(url){if(!url?.startsWith('file:'))return null;const name=fileURLToPath(url);
 for(const base of [frozen,source]){const rel=path.relative(base,name);if(rel&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)&&/^(?:scripts|packages)\//.test(rel))return rel;}return null;}
registerHooks({resolve(spec,ctx,next){if(spec.startsWith('.')&&local(ctx.parentURL)||spec.startsWith('file:')){
 const abs=new URL(spec,ctx.parentURL);const rel=local(abs.href);if(rel&&/\.m?js$/.test(rel))return {shortCircuit:true,url:pathToFileURL(path.join(pinned.has(rel)?frozen:source,rel==='packages/online-agent-session/legal-formation-search-v1.mjs'?'packages/online-agent-session/legal-formation-search-movement-v1.mjs':rel)).href};}
 return next(spec,ctx);}});
