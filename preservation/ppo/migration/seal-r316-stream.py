"""Seal the already restored R316 members from healthy storage in one bounded stream."""
import fcntl
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import time

work=Path(__file__).resolve().parent
base=work.parent
os.umask(0o077)
name='ppo-legacy-r316-01'
class CheckedReader:
    def __init__(self, f):
        self.f=f
        self.sha=hashlib.sha256()
        self.start=time.monotonic()
        self.size=0
    def read(self,n):
        b=self.f.read(n)
        self.sha.update(b)
        self.size+=len(b)
        time.sleep(max(0,self.start+self.size/8388608-time.monotonic()))
        return b

def sha(path):
    with path.open('rb') as f:
        s=CheckedReader(f)
        while s.read(262144):pass
        return s.sha.hexdigest()

record=base/'intake/ppo'/(name+'.request.json')
with (base/'locks/healthy-read-window.lock').open('a') as window,(work/(name+'.lock')).open('a') as lock:
    fcntl.flock(window,fcntl.LOCK_EX)
    fcntl.flock(lock,fcntl.LOCK_EX)
    if record.is_file():
        r=json.loads(record.read_bytes())
        assert sha(Path(r['ciphertextPath']))==r['cipherSha256']
        raise SystemExit(0)
    assert (base/'receipts/ppo/space-window-07.json').is_file()
    if shutil.disk_usage(work).free<1200000000:raise SystemExit('waiting for allocated 1.2 GB floor')
    proof=work/'legacy-r316.json'
    row=json.loads(proof.read_bytes())
    files={'native/room-backup.zip':Path(row['localArchive']),'receipts/new-restore.json':proof,
           'receipts/verify-archive.py':work/'verify-archive.py'}
    files.update({'receipts/'+f.name:f for f in (work/'legacy/indexes/316').iterdir()})
    rows=[]
    for key,path in sorted(files.items()):
        assert path.resolve().is_relative_to(work)
        rows.append(dict(member=key,source=str(path.absolute()),resolved=str(path.resolve()),
                         sha256=sha(path),bytes=path.stat().st_size))
    raw=json.dumps(dict(batch=name,plan='de0a7958',seat='ppo',members=rows),
                   ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
    manifest=hashlib.sha256(raw).hexdigest()
    cipher=record.parent/(name+'-'+manifest+'.tar.gz.gpg')
    if not cipher.exists():
        with tempfile.TemporaryDirectory(dir=work) as td:
            target=Path(td)/'sealed'
            cmd=['gpg','--homedir',td,'--no-options','--batch','--no-auto-key-locate','--trust-model','always',
                 '--compress-algo','none','--recipient-file',str(base/'crypto/recipients.asc'),
                 '--encrypt','--output',str(target)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as p:
                with p.stdin as pipe, gzip.GzipFile(fileobj=pipe,mode='wb',compresslevel=1) as gz, tarfile.open(fileobj=gz,mode='w|') as tar:
                    header=tarfile.TarInfo('batch-manifest.json'); header.size=len(raw)
                    tar.addfile(header,io.BytesIO(raw))
                    for member in rows:
                        info=tarfile.TarInfo(member['member']); info.size=member['bytes']; info.mode=0o600
                        with files[member['member']].open('rb') as src:
                            reader=CheckedReader(src);tar.addfile(info,reader)
                            assert reader.size==info.size and reader.sha.hexdigest()==member['sha256']
                if p.wait():raise RuntimeError('GPG sealing failed')
            os.link(target,cipher)
    h=sha(cipher)
    data=dict(plan='de0a7958',seat='ppo',batch=name,category='verified-legacy-snapshot',
              ciphertextPath=str(cipher),cipherSha256=h,bytes=cipher.stat().st_size,manifestSha256=manifest,
              memberCount=len(rows),objectKey='starcraft/v1/objects/'+h,manifestPrefix='starcraft/v1/manifests/ppo/'+name+'/')
    with record.open('x') as out:json.dump(data,out,indent=2)
    print(name,len(rows),data['bytes'],h)
