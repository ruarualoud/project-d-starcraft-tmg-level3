import fs from 'node:fs';
import path from 'node:path';
import {registerHooks} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),work=process.env.SC_HISTORY_WORKTREE;
const names=[['compiler','packages/training-data/player-view-trajectory-v1.mjs'],['storage','scripts/lib/ppo-trajectory-file.mjs'],['fixture','scripts/verify-starcraft-ppo-trajectory-file.mjs']];
const map=new Map(names.map(([stem,rel])=>{
 const pathName=path.join(work,rel),before=fs.readFileSync(path.join(here,stem+'-before.mjs'),'utf8'),trial=fs.readFileSync(path.join(here,stem+'-trial.mjs'),'utf8');
 if(fs.readFileSync(pathName,'utf8')!==before)throw new Error('source changed before isolated validation: '+rel);
 return [pathToFileURL(pathName).href,trial];
}));
registerHooks({load(url,ct,next){const r=next(url,ct);return map.has(url)?{...r,source:map.get(url)}:r;}});
