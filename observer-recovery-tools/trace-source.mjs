import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
const b=path.dirname(fileURLToPath(import.meta.url)), label=process.argv[2], run=process.argv[4];
const r=process.cwd(),i=r+'/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration';
const manifest=new Map();const actual=b+'/frozen-wave1-code';
registerHooks({load(url,context,next){const v=next(url,context);if(!url.startsWith('file:')||!v.source)return v;const f=fileURLToPath(url);if(!(f.startsWith(i+'/packages/')||f.startsWith(i+'/scripts/')||f===r+'/scripts/starcraft-tmg-rules-v0.mjs'||f===b+'/preserved-pre-base.mjs')||!f.endsWith('.mjs'))return v;
const relative=f.startsWith(i+'/')?'integration/'+path.relative(i,f):f.startsWith(b+'/')?'reconstruction/'+path.basename(f):'shared/'+path.basename(f);
const hash=createHash('sha256').update(v.source).digest('hex');const dst=actual+'/'+relative;fs.mkdirSync(path.dirname(dst),{recursive:true,mode:0o700});
// The hashes come directly from loader bytes. A single APFS clone pass uses macOS clonefile after replay.
manifest.set(relative,{sha256:hash,original:f,designatedCopy:dst});return v;}});
process.on('exit',()=>{const p=b+'/'+label+'-source-closure-'+run+'.json';if(!fs.existsSync(p))fs.writeFileSync(p,JSON.stringify(Object.fromEntries(manifest),null,1),{flag:'wx',mode:0o600});});
