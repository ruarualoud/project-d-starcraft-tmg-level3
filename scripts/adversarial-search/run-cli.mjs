import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {directory,write} from './native-context.mjs';
const output=fileURLToPath(new URL('search.json',directory));
if(fs.existsSync(output))throw Error('SAVED_SEARCH_EXISTS: consume the saved result with run.mjs; do not repeat accepted work');
const root=fileURLToPath(new URL('../../',import.meta.url));
const args=['-l',process.execPath,fileURLToPath(new URL('../../../portable-search-kit/cli.mjs',import.meta.url)),
  'scripts/adversarial-search/adapter.mjs','--opening','raynor-immortal-armour-response-v1',
  '--depth','8','--edge-budget','256','--reverse-budget','64','--out',output];
const start=performance.now(),started=new Date().toISOString();
const child=spawn('/usr/bin/time',args,{cwd:root,stdio:['ignore','pipe','pipe']});
let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
console.log('Running fixed upstream CLI against the synchronous StarCraft Host.');
const exitCode=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});
const maxResidentSizeBytes=Number(/(\d+)\s+maximum resident set size/.exec(stderr)?.[1]||0)||null;
write('cli-execution.public.json',{started,finished:new Date().toISOString(),elapsedMs:performance.now()-start,
  command:'/usr/bin/time',args,exitCode,stdout,stderr,maxResidentSizeBytes,modelCalls:0});
console.log(stdout);if(exitCode!==0)console.error(stderr);process.exitCode=exitCode||0;
