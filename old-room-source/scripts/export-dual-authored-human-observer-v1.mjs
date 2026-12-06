import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';
const source=path.resolve(import.meta.dirname,'..');const stage=path.resolve(process.argv.find(a=>a.startsWith('--stage='))?.slice(8)||'');
if(!stage.includes(path.sep+'build'+path.sep+'wave4-room-observer-export'))throw Error('OBSERVER_STAGE_REQUIRED');
const files=['packages/client-domain/battlefield-media-catalog-v1.mjs','packages/client-domain/battlefield-media-catalog-v1.d.mts','packages/client-domain/wave4-battlefield-media-v1.mjs','apps/starcraft-tmg-expo/components/character/tactical-adjutant-dock.tsx','apps/starcraft-tmg-expo/metro.config.js','apps/starcraft-tmg-expo/components/battlefield/authoritative-battle-workspace.tsx','packages/client-domain/battlefield-presentation-v1.mjs','packages/client-domain/battlefield-presentation-v1.d.mts','packages/client-domain/viewer-projection-v3.mjs','packages/client-domain/deployment-presentation-v1.mjs','packages/client-domain/deployment-presentation-v1.d.mts'];
// Validate every existing ancestor before the first write. A package symlink
// once caused a disposable export to modify the human source worktree.
for(const relative of files){let candidate=path.join(stage,relative);while(true){try{const actual=await fs.realpath(candidate);if(!actual.startsWith(stage+path.sep))throw Error('SOURCE_REALPATH_ESCAPE:'+relative);break;}catch(error){if(error.code!=='ENOENT')throw error;candidate=path.dirname(candidate);}}}
if(process.argv.includes('--preflight')){console.log(JSON.stringify({passed:true,stage,editableSourcesIsolated:true,providerCalls:0}));}
else{
 for(const relative of files){await fs.copyFile(path.join(source,relative),path.join(stage,relative));}
 await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[path.join(stage,'build/observer-web/export-human-observer.mjs')],{cwd:stage,stdio:'inherit',env:{...process.env,EXPO_OFFLINE:'1'}});child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(Error('OBSERVER_EXPORT_FAILED:'+code)));});
}
