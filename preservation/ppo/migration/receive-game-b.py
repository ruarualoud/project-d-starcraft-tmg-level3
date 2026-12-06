"""Read one already encrypted restoration object and register its verified private intake."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

work=Path(__file__).resolve().parent
sha='e65f0a7f281ec1d71da628ef1f1a49a843dae92fe627e2a7d4756d7a1ecc9f1e'
size=49767201
clear_manifest='888b2da49c9c8f115eb5df1e39a4e222fed4d6a8649234b0da76e247079407c3'
os.umask(0o077)
cap=Path(sys.argv[1]).resolve()
assert cap.parent.parent==work and re.fullmatch(r'\.original-b-delivery-[\w-]+',cap.parent.name)
d=json.loads(cap.read_bytes());url=d['url'];parts=urlsplit(url)
assert d['method']=='GET' and parts.scheme=='https' and parts.hostname.endswith(('.hf.co','.huggingface.co')) and not parts.username
assert all(32<ord(ch)<127 and ch not in '"\\' for ch in url)
assert all(k.lower()=='host' and v==parts.hostname for k,v in (d.get('headers') or {}).items())
dest=work.parent/'intake/ppo'/('ppo-original-game-b-r136-'+sha+'.tar.gz.gpg')
target=work/'.original-b-r136-receiving'
if not dest.exists():
    if not target.exists() or target.stat().st_size < size:
        r=subprocess.run(['/usr/bin/curl','-q','--config','-','--proto','=https','--proto-redir','=https',
                          '--location','--max-redirs','4','--limit-rate','8M','--max-filesize',str(size),
                          '--continue-at','-','--max-time','1200','--speed-time','90','--speed-limit','1024',
                          '--silent','--fail','--output',str(target),'--write-out','%{http_code}'],
                         input=('url = "'+url+'"\n').encode(),capture_output=True)
        if r.returncode:
            raise SystemExit('GET failed: curl '+str(r.returncode)+' HTTP '+r.stdout.decode()[-3:])
    with target.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==sha
    assert target.stat().st_size==size
    os.link(target,dest)
with dest.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==sha
assert dest.stat().st_size==size
body=dict(plan='de0a7958',seat='ppo',batch='ppo-original-game-b-r136',category='original-cloud-B-recovery',
          ciphertextPath=str(dest),cipherSha256=sha,bytes=size,memberCount=189,manifestSha256=clear_manifest,
          objectKey='starcraft/v1/objects/'+sha,manifestPrefix='starcraft/v1/manifests/ppo/ppo-original-game-b-r136/')
record=dest.parent/'ppo-original-game-b-r136.request.json'
if record.exists():assert json.loads(record.read_bytes())==body
else:
    with record.open('x') as f:json.dump(body,f,indent=2)
cap.unlink()
cap.parent.rmdir()
if target.exists() and target.samefile(dest):target.unlink()
print('Verified encrypted recovery object on healthy local storage:',size,sha,flush=True)
