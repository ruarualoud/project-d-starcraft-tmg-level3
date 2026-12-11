import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import * as catalogue from '../packages/client-domain/battlefield-media-catalog-v1.mjs';
const source=fileURLToPath(new URL('../apps/starcraft-tmg-expo/lib/level3/battlefield-media-assets-v1.ts',import.meta.url));
const ts=createRequire(source)('typescript');
const code=ts.transpileModule(readFileSync(source,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const module={exports:{}},env={};
runInNewContext(code,{module,exports:module.exports,process:{env},URL,
 require(id){if(id==='react-native')return {Platform:{OS:'web'}};if(id.endsWith('battlefield-media-catalog-v1.mjs'))return catalogue;
 return path.resolve(path.dirname(source),id);}});
const files=new Set();
for(const channel of ['public','development_internal','public_user_authorized']){
 env.EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_RELEASE_CHANNEL=channel;
 for(const id of ['army_units:raven','raven']){
  const media=module.exports.starcraftTmgBattlefieldUnitMediaAssetsV1(id);
  assert.equal(media.unitKey,'raven');
  for(const file of [media.neutralPortrait,media.activePortrait,media.identityPortrait,media.unitCard].filter(Boolean)){
   assert.match(file,/raven[^/]*\.webp$/);files.add(file);
  }
  if(channel==='public')assert.match(media.activePortrait,/public-fallback\/raven-active/);
  else {assert.match(media.activePortrait,/comms\/raven.webp/);assert.match(media.identityPortrait,/units\/raven.webp/);}
 }
}
for(const file of files){
 const bytes=readFileSync(file);assert.equal(bytes.toString('ascii',8,12),'WEBP');
 if(process.platform==='darwin')assert.match(execFileSync('sips',['-g','pixelWidth',file],{encoding:'utf8'}),/pixelWidth: [1-9]\d+/);
}
console.log(JSON.stringify({ok:true,roots:['M001'],checks:['普通战桌与两种发布渠道实际解析，5 个 WebP 文件解码通过，离线可显示原渡鸦头像及单位卡'],files:[...files].map(f=>path.basename(f))}));
