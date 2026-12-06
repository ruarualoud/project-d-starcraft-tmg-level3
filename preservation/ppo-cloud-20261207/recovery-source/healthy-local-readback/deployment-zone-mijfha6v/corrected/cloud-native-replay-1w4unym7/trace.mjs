import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
const root=process.env.REPLAY_MODULE_ROOT+'/'; const seen=new Set();
registerHooks({resolve(s,c,next){const r=next(s,c);if(r.url.startsWith('file:')){const file=fileURLToPath(r.url);if(file.startsWith(root)&&!seen.has(file)){seen.add(file);fs.appendFileSync(process.env.REPLAY_TRACE_FILE,file.slice(root.length)+'\n');}}return r;}});
