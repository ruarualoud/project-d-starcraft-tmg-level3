// Persistence seam used by the product's writer-leased accept operation.
// It stores a reviewed bundle, never computes an approval or calls a model.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

export async function publishRosterWorkflowAcceptanceFileV1(directory,bundle){
  const temporary=path.join(directory,`acceptance-${randomUUID()}.tmp`);
  let foreignTemporary=false;
  try{
    try{await fs.writeFile(temporary,JSON.stringify(bundle,null,2),{flag:'wx',mode:0o600});}
    catch(error){foreignTemporary=error.code==='EEXIST';throw error;}
    // Atomic, exclusive publication: no reader can see a partial JSON and an
    // existing immutable result is never replaced. If acknowledgement is lost
    // after link(), the normal accept/read path finds the complete same bundle.
    const destination=path.join(directory,'acceptance.json');
    try{await fs.link(temporary,destination);}
    catch(e){
      if(!['ENOTSUP','EOPNOTSUPP','EPERM'].includes(e.code))throw e;
      try{await fs.access(destination);throw Object.assign(Error('Acceptance already published'),{code:'EEXIST'});}
      catch(exists){if(exists.code!=='ENOENT')throw exists;}
      const stage=temporary+'.dir',published=destination+'.published';
      await fs.mkdir(stage,{mode:0o700});
      try{
        await fs.copyFile(temporary,path.join(stage,'snapshot.json'));
        try{await fs.rename(stage,published);}
        catch(conflict){
          if(['EEXIST','ENOTEMPTY'].includes(conflict.code))throw Object.assign(Error('Acceptance already published'),{code:'EEXIST'});
          throw conflict;
        }
        // The immutable directory owns publication. Keep the historical file path for archive consumers.
        await fs.rename(temporary,destination);
      }finally{
        await fs.unlink(path.join(stage,'snapshot.json')).catch(err=>{if(err.code!=='ENOENT')throw err;});
        await fs.rmdir(stage).catch(err=>{if(err.code!=='ENOENT')throw err;});
      }
    }
  }finally{
    // Only this invocation's fresh temporary link; never remove the accepted
    // destination or a pre-existing path rejected by exclusive creation.
    if(!foreignTemporary)await fs.unlink(temporary).catch(()=>{});
  }
}
