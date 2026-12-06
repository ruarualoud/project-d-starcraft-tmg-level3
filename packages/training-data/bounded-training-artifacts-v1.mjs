import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync,createGzip,createGunzip} from 'node:zlib';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import readline from 'node:readline';
import {canonicalStarcraftTmgJson,hashStarcraftTmgContract} from '../authoritative-engine/referee-crypto-v1.mjs';

const diskArrays=new WeakSet();
function freeze(value){if(!value||typeof value!=="object"||Object.isFrozen(value))return value;for(const child of Object.values(value))freeze(child);return Object.freeze(value);}
export function isBoundedTrainingArray(value){return value&&diskArrays.has(value);}
export function mapBoundedTrainingArray(source,map){
 const result=new Array(source.length);
 for(let i=0;i<source.length;i++)Object.defineProperty(result,i,{enumerable:true,get:()=>map(source[i],i)});
 diskArrays.add(result);return Object.freeze(result);
}
export function createDiskTrainingStepStore(directory){
 fs.mkdirSync(directory,{recursive:true,mode:0o700});const steps=[];let cachedIndex=-1,cached=null;
 const file=i=>path.join(directory,String(i).padStart(6,'0')+'.json.gz');
 function expose(i){Object.defineProperty(steps,i,{enumerable:true,get(){
  if(cachedIndex!==i){cached=freeze(JSON.parse(gunzipSync(fs.readFileSync(file(i))).toString('utf8')));cachedIndex=i;}
  return cached;
 }});}
 return {append(step){const i=steps.length;if(step.stepIndex!==i)throw Error('TRAINING_STEP_ORDER_INVALID');
  fs.writeFileSync(file(i),gzipSync(Buffer.from(JSON.stringify(step)),{level:1}),{mode:0o600});expose(i);},
 seal(){diskArrays.add(steps);return Object.freeze(steps);},
 reopen(count){for(let i=0;i<count;i++)expose(i);diskArrays.add(steps);return Object.freeze(steps);}};
}
function hasDiskChild(value){return value&&typeof value==='object'&&Object.keys(value).some(k=>isBoundedTrainingArray(value[k]));}
// Use the existing canonicalizer for every bounded value. Only split the
// outer object/array: byte ordering and SHA256 remain the existing contract.
export function hashBoundedTrainingJson(value){
 if(!isBoundedTrainingArray(value)&&!hasDiskChild(value))return hashStarcraftTmgContract(value);
 const hash=createHash('sha256');
 function feed(v){
  if(isBoundedTrainingArray(v)){hash.update('[');for(let i=0;i<v.length;i++){if(i)hash.update(',');hash.update(canonicalStarcraftTmgJson(v[i]));}hash.update(']');return;}
  if(hasDiskChild(v)){
   const sorted={};for(const k of Object.keys(v).sort())if(v[k]!==undefined)sorted[k]=null;
   hash.update('{');let first=true;for(const k of Object.keys(sorted)){if(!first)hash.update(',');first=false;hash.update(JSON.stringify(k)+':');feed(v[k]);}hash.update('}');return;
  }
  hash.update(canonicalStarcraftTmgJson(v));
 }
 feed(value);return hash.digest('hex');
}
// Each top-level field/array item occupies a line. JSON values stay identical;
// the framing permits actual file read-back without a whole-episode parse.
function* jsonLines(value){
 yield '{\n';const keys=Object.keys(value).filter(k=>value[k]!==undefined);
 for(let k=0;k<keys.length;k++){const name=keys[k],v=value[name],comma=k+1<keys.length?',':'';
  if(isBoundedTrainingArray(v)){yield JSON.stringify(name)+':[\n';for(let i=0;i<v.length;i++)yield JSON.stringify(v[i])+(i+1<v.length?',':'')+'\n';yield ']'+comma+'\n';}
  else yield JSON.stringify(name)+':'+JSON.stringify(v)+comma+'\n';
 }yield '}\n';
}
export async function writeBoundedTrainingJson(file,value){
 await fsp.mkdir(path.dirname(file),{recursive:true,mode:0o700});
 await pipeline(Readable.from(jsonLines(value)),createGzip({level:1}),fs.createWriteStream(file+'.partial',{mode:0o600}));
 await fsp.rename(file+'.partial',file);return file;
}
export async function writeBoundedTrainingNdjson(file,rows){
 await pipeline(Readable.from((function*(){for(const row of rows)yield JSON.stringify(row)+'\n';})()),createGzip({level:1}),fs.createWriteStream(file+'.partial',{mode:0o600}));
 await fsp.rename(file+'.partial',file);return file;
}
async function lines(file,visit){
 const input=fs.createReadStream(file).pipe(createGunzip());
 const reader=readline.createInterface({input,crlfDelay:Infinity});
 let inputError;input.on('error',e=>{inputError=e;reader.close();});
 try{for await(const line of reader)await visit(line);}finally{reader.close();input.destroy();}
 if(inputError)throw inputError;
}
export async function verifyBoundedTrainingJson(file,expected,arrayField){
 let inArray=false,seenArray=false,index=0;const metadata={};
 await lines(file,line=>{
  const s=line.trim();if(s==='{'||s==='}'||!s)return;
  if(s===JSON.stringify(arrayField)+':['){if(seenArray)throw Error('DUPLICATE_TRAINING_ARRAY');seenArray=true;inArray=true;return;}
  if(inArray){if(s===']'||s==='],'){inArray=false;return;}
   const row=JSON.parse(s.replace(/,$/,''));if(index>=expected[arrayField].length||hashStarcraftTmgContract(row)!==hashStarcraftTmgContract(expected[arrayField][index]))throw Error('TRAINING_FILE_ROW_MISMATCH:'+index);index++;return;}
  const field=JSON.parse('{'+s.replace(/,$/,'')+'}');for(const key of Object.keys(field)){if(Object.hasOwn(metadata,key))throw Error('DUPLICATE_TRAINING_FIELD');metadata[key]=field[key];}
 });
 const rest={...expected};delete rest[arrayField];
 if(!seenArray||inArray||index!==expected[arrayField].length||hashStarcraftTmgContract(metadata)!==hashStarcraftTmgContract(rest))throw Error('TRAINING_FILE_ENVELOPE_MISMATCH');
 return {exactCanonicalParity:true,stepCount:index,verifiedFromFile:true,compression:'gzip',trainingTruth:false};
}
export async function verifyBoundedTrainingNdjson(file,rows){
 let index=0;await lines(file,line=>{if(!line)return;const row=JSON.parse(line);if(index>=rows.length||hashStarcraftTmgContract(row)!==hashStarcraftTmgContract(rows[index]))throw Error('TRAINING_NDJSON_ROW_MISMATCH:'+index);index++;});
 if(index!==rows.length)throw Error('TRAINING_NDJSON_COUNT_MISMATCH');return {exactCanonicalParity:true,stepCount:index-2,verifiedFromFile:true,compression:'gzip',trainingTruth:false};
}
