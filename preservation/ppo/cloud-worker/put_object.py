"""Use a single HF capability, without putting it in argv, logs, or the environment."""
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import parse_qs,unquote,urlsplit
from checkpoint import file_sha
import sys

def put(path,grant):
    sha=file_sha(path);size=path.stat().st_size
    if grant['sha256']!=sha or grant['size']!=size:raise ValueError('object identity mismatch')
    url=grant['href'];u=urlsplit(url)
    if u.scheme!='https' or u.username or u.password or u.port not in (None,443) or not re.fullmatch(r'hf-hub-lfs-[a-z0-9-]+\.s3(?:-accelerate|\.[a-z0-9-]+)?\.amazonaws\.com',u.hostname or '') or sha not in unquote(u.path) or 'X-Amz-Signature' not in parse_qs(u.query):
        raise ValueError('not a scoped HF single-object PUT')
    if any(ord(c)<33 or c in '"\\' for c in url):raise ValueError('invalid URL encoding')
    lines=['url = "'+url+'"']
    for k,v in grant.get('header',{}).items():
        if k.lower() not in ('content-type','content-length','content-md5','x-amz-checksum-sha256') or not re.fullmatch(r'[a-zA-Z0-9/+.=; _-]+',str(v)):raise ValueError('unexpected upload header')
        lines.append('header = "'+k+': '+str(v)+'"')
    # Fixed file identity and an immutable destination make transient PUT retries safe.
    run=subprocess.run(['curl','--disable','--silent','--max-time','240','--retry','2','--retry-max-time','320','--proto','=https','--output','/dev/null','--write-out','%{http_code}','--upload-file',str(path),'--config','-'],input='\n'.join(lines)+'\n',text=True,capture_output=True,timeout=600)
    if run.returncode or run.stdout not in ('200','201','204'):raise RuntimeError('object PUT failed: '+str(run.returncode)+' HTTP '+run.stdout[:3])
    return {'sha256':sha,'size':size,'httpStatus':int(run.stdout)}

if __name__=='__main__':
    path,grant=map(Path,sys.argv[1:]);print(json.dumps(put(path,json.loads(grant.read_bytes()))))

