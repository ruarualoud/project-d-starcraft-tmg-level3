import {createReadStream, fstatSync} from 'node:fs';

export const sessionCredentialArgument='--one-time-credential-fd3';
export async function readSessionCredential(stream){
  const bytes=Buffer.alloc(8192);
  let size=0;
  try{
    for await(const chunk of stream){
      try{
        if(!Buffer.isBuffer(chunk)||size+chunk.length>bytes.length)throw Error('SESSION_CREDENTIAL_SIZE_INVALID');
        chunk.copy(bytes,size);size+=chunk.length;
      }finally{if(Buffer.isBuffer(chunk))chunk.fill(0);}
    }
    if(size<19||bytes[0]!==115||bytes[1]!==107||bytes[2]!==45||
        !bytes.subarray(3,size).every(n=>n===45||n===95||n>=48&&n<=57||n>=65&&n<=90||n>=97&&n<=122))
      throw Error('SESSION_OPENAI_CREDENTIAL_INVALID');
    return Buffer.from(bytes.subarray(0,size));
  }finally{bytes.fill(0);}
}
export function readNamedExperimentPipe(){
  const descriptor=fstatSync(3);
  if(!descriptor.isSocket()&&!descriptor.isFIFO())throw Error('PRIVATE_SESSION_PIPE_REQUIRED');
  return readSessionCredential(createReadStream(null,{fd:3,autoClose:true}));
}