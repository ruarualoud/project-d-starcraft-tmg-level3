"""Produce one reproducible private manifest and reuse its first verified ciphertext."""
import argparse
import fcntl
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tarfile
import tempfile


def digest(path):
    with path.open('rb') as data:
        return hashlib.file_digest(data,'sha256').hexdigest()


def save(path,value):
    with path.open('x') as f:
        json.dump(value,f,indent=2,ensure_ascii=False)
        f.write('\n')
        f.flush()
        os.fsync(f.fileno())


def seal(spec):
    os.umask(0o077)
    work=Path(__file__).resolve().parent
    base=work.parent
    intake=base/'intake/ppo'
    name=spec['batch']
    if not re.fullmatch(r'[a-z0-9-]+',name):raise ValueError('batch name')
    with (work/(name+'.lock')).open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        paths={k:Path(v) for k,v in spec['files'].items()}
        rows=[]
        for key,path in sorted(paths.items()):
            member=PurePosixPath(key)
            if member.is_absolute() or '..' in member.parts or key=='batch-manifest.json' or not path.is_file():
                raise ValueError('invalid or missing member '+key)
            rows.append(dict(member=key,source=str(path.absolute()),resolved=str(path.resolve()),
                             sha256=digest(path),bytes=path.stat().st_size))
        raw=json.dumps(dict(batch=name,plan='de0a7958',seat='ppo',members=rows),
                       ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
        batch_hash=hashlib.sha256(raw).hexdigest()
        record=intake/(name+'.request.json')
        cipher=intake/(name+'-'+batch_hash+'.tar.gz.gpg')
        if record.exists():
            existing=json.loads(record.read_bytes())
            if existing['manifestSha256']!=batch_hash or digest(cipher)!=existing['cipherSha256']:
                raise RuntimeError('immutable batch conflict')
            print(name,'reused; new ciphertext objects: 0',flush=True)
            return
        if not cipher.exists():
            with tempfile.TemporaryDirectory(dir=work) as tmp:
                td=Path(tmp)
                arc=td/'pack.tgz'
                with tarfile.open(arc,'w:gz',compresslevel=1) as tar:
                    info=tarfile.TarInfo('batch-manifest.json');info.size=len(raw)
                    tar.addfile(info,io.BytesIO(raw))
                    for row in rows:
                        source=paths[row['member']]
                        info=tarfile.TarInfo(row['member']);info.size=row['bytes'];info.mode=0o600
                        with source.open('rb') as stream:tar.addfile(info,stream)
                with tarfile.open(arc,'r:gz') as tar:
                    for row in rows:
                        with tar.extractfile(row['member']) as member:
                            if hashlib.file_digest(member,'sha256').hexdigest()!=row['sha256']:
                                raise RuntimeError('source changed during snapshot')
                out=td/'sealed'
                subprocess.run(['gpg','--homedir',str(td),'--batch','--no-options','--no-auto-key-locate',
                                '--trust-model','always','--compress-algo','none','--recipient-file',
                                str(base/'crypto/recipients.asc'),'--encrypt','--output',str(out),str(arc)],check=True)
                os.link(out,cipher)
        sha=digest(cipher)
        save(record,dict(plan='de0a7958',seat='ppo',batch=name,category=spec['category'],
                         ciphertextPath=str(cipher.resolve()),cipherSha256=sha,bytes=cipher.stat().st_size,
                         manifestSha256=batch_hash,memberCount=len(rows),
                         objectKey='starcraft/v1/objects/'+sha,
                         manifestPrefix='starcraft/v1/manifests/ppo/'+name+'/'))
        print(name,'sealed',len(rows),'members',cipher.stat().st_size,'bytes',sha,flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('spec',type=Path)
    seal(json.loads(parser.parse_args().spec.read_bytes()))
