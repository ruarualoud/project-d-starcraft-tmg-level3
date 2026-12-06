"""Stream one PPO ciphertext through the migration recipient and verify the returned members."""
import argparse
from datetime import datetime,timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path,PurePosixPath
import subprocess
import tarfile
import threading
import time

work=Path(__file__).resolve().parent
base=work.parent
project=work.parents[2]
parser=argparse.ArgumentParser()
parser.add_argument('batch')
parser.add_argument('--oss',action='store_true')
args=parser.parse_args()
name=args.batch
assert name.startswith('ppo-') and all(c in 'abcdefghijklmnopqrstuvwxyz-0123456789' for c in name)
req=json.loads((base/'intake/ppo'/(name+'.request.json')).read_bytes())
origin=Path(req['ciphertextPath'])
assert origin.resolve().parent==base/'intake/ppo' and origin.stat().st_size==req['bytes']
proofs=base/'receipts/ppo'
dest=proofs/(name+('.oss-restored.json' if args.oss else '.local-readback.json'))
os.umask(0o077)
if dest.exists():
    prior=json.loads(dest.read_bytes())
    assert prior['sha256']==req['cipherSha256'] and prior['manifest']==req['manifestSha256']
    raise SystemExit(0)
if args.oss:
    receipt=json.loads((proofs/(name+'.oss-get.json')).read_bytes())
    assert receipt['fullIndependentGET'] and receipt['downloadedBytes']==req['bytes'] and receipt['sha256']==req['cipherSha256']
    cipher=Path(receipt['returnPath']).resolve()
    assert cipher.is_relative_to(base/'staging') and not cipher.samefile(origin)
else:cipher=origin
cmd=['gpg','--homedir',str(project/'build/gscm2'),'--batch','--pinentry-mode','loopback',
     '--passphrase-file',str(project/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt']
digest=hashlib.sha256()
errors=[]
def pump(source,target):
    start=time.monotonic();count=0
    try:
        with source.open('rb') as f,target:
            while block:=f.read(262144):
                digest.update(block);target.write(block);count+=len(block)
                time.sleep(max(0,start+count/8388608-time.monotonic()))
    except BaseException as e:errors.append(type(e).__name__)
sizes={}
manifest=None
ref=req['manifestSha256']
with (base/'locks/healthy-read-window.lock').open('a') as window:
    fcntl.flock(window,fcntl.LOCK_EX)
    with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
        writer=threading.Thread(target=pump,args=(cipher,proc.stdin));writer.start()
        try:
            if req['category']=='encrypted-catalog':
                raw=proc.stdout.read(2000001)
                assert len(raw)<=2000000 and hashlib.sha256(raw).hexdigest()==ref
                manifest=json.loads(raw);manifest_key=None
                assert manifest['seat']=='ppo' and len(manifest['objects'])==8
                for obj in manifest['objects']:
                    source=json.loads((base/'intake/ppo'/(obj['batch']+'.request.json')).read_bytes())
                    assert all(source[k]==v for k,v in obj.items())
            else:
                with tarfile.open(fileobj=proc.stdout,mode='r|gz') as tar:
                    for entry in tar:
                        path=PurePosixPath(entry.name)
                        assert not path.is_absolute() and '..' not in path.parts
                        if entry.isdir():continue
                        assert entry.isfile() and entry.name not in sizes
                        with tar.extractfile(entry) as f:
                            if entry.size<=2000000:
                                raw=f.read();sha=hashlib.sha256(raw).hexdigest()
                                if sha==ref:
                                    assert manifest is None
                                    manifest=json.loads(raw);manifest_key=entry.name
                            else:sha=hashlib.file_digest(f,'sha256').hexdigest()
                        sizes[entry.name]=(entry.size,sha)
            while proc.stdout.read(262144):pass
        finally:
            proc.stdout.close();writer.join()
        if proc.wait()!=0 or errors:raise RuntimeError('decryption or input stream failed')
assert digest.hexdigest()==req['cipherSha256'] and manifest is not None
if req['category']=='encrypted-catalog':count=1
else:
    sizes.pop(manifest_key)
    members=manifest.get('members')
    custom=name=='ppo-original-game-b-r136'
    field='name' if custom else 'member'
    assert isinstance(members,list) and members and {field,'bytes','sha256'}.issubset(members[0])
    expected={x[field]:(x['bytes'],x['sha256']) for x in members}
    assert len(expected)==len(members) and expected==sizes
    count=len(expected)+int(custom)
    assert count==req['memberCount']
    if custom:
        assert manifest_key=='MANIFEST.json' and manifest['memberCountIncludingManifest']==count
        assert manifest['revision']==136 and manifest['receiptCount']==137 and manifest['room']=='ppo-v31-28ec12c0-51f0-4508-942f-a5d4cdb3fbc7'
        (work/'original-b-dependencies.json').write_text(json.dumps({
            'externalFrozenRuntime':manifest['externalFrozenRuntime'],'nativeVerification':manifest['nativeVerification'],
            'originalSourcesUnchanged':manifest['originalSourcesUnchanged'],'receiptRange':manifest['receiptRange'],
            'hashedPayloadMembers':len(expected),'separatelyHashedManifest':1},indent=2))
out=dict(batch=name,localDecryptionVerified=True,memberHashesVerified=count,manifest=ref,bytes=req['bytes'],
         sha256=digest.hexdigest(),source='independent OSS GET' if args.oss else 'local ciphertext',
         ossGET=args.oss,at=datetime.now(timezone.utc).isoformat())
temp=dest.with_name('.'+dest.name+'.'+str(os.getpid()))
temp.write_text(json.dumps(out,indent=2))
try:os.link(temp,dest)
except FileExistsError:
    assert json.loads(dest.read_bytes())['manifest']==ref
finally:temp.unlink()
print(name,count,'verified',flush=True)
