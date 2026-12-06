"""Publish the retrievable PPO catalog under its allocated encrypted manifest prefix."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

work=Path(__file__).resolve().parent
base=work.parent
intake=base/'intake/ppo'
receipts=base/'receipts/ppo'
batch='ppo-migration-catalog-01'
os.umask(0o077)
def read(path):
    return json.loads(path.read_bytes())
def digest(data):
    return hashlib.sha256(data).hexdigest()
req=intake/(batch+'.request.json')
if req.is_file():
    prior=read(req)
    assert digest(Path(prior['ciphertextPath']).read_bytes())==prior['cipherSha256']
    raise SystemExit(0)
expect={'ppo-sources-01','ppo-queue-01','ppo-r319-maintenance-01','ppo-runtime-01',
        'ppo-original-game-b-r136','ppo-closed-state-preserved-01','ppo-legacy-r316-01','ppo-legacy-r446-01'}
objects=[]
for name in sorted(expect):
    item=read(intake/(name+'.request.json'))
    assert item['batch']==name
    objects.append({k:item[k] for k in ['batch','category','bytes','objectKey','cipherSha256','memberCount','manifestSha256']})
files={p.name:read(p) for p in (
    work/'r446-frozen-policy-slice.json',work/'r446-admission.json',work/'closed-local-tail.json',
    receipts/'source-capture-01.json',receipts/'cloud-fixed-01.json',receipts/'cloud-latest.json',
    receipts/'cloud-r319-fix.json',receipts/'r446-interrupted-retry.json')}
for revision in (316,446):
    row=read(work/f'legacy-r{revision}.json')
    files[f'legacy-{revision}']={k:v for k,v in row.items() if k not in {'restoredRoom','localArchive','sourceArchive'}}
catalog=dict(schema='starcraft-coordinated-ppo-archive-v1',seat='ppo',
             plan='de0a79586fad2c8f56964be1c90623aea6ebf09e',objects=objects,
             recoveryFingerprint=read(base/'crypto/key-check.json')['publicFingerprint'],
             evidence=files,formalTrainingRuns=0,weightsUpdated=False)
raw=json.dumps(catalog,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
manifest=work/'catalog.clear.json'
if manifest.exists():assert manifest.read_bytes()==raw
else:
    with manifest.open('xb') as f:f.write(raw)
cipher=intake/(batch+'.json.gpg')
if not cipher.is_file():
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        out=Path(tmp)/'catalog.gpg'
        subprocess.run(['gpg','--homedir',tmp,'--no-options','--batch','--no-auto-key-locate',
                        '--trust-model','always','--recipient-file',str(base/'crypto/recipients.asc'),
                        '--output',str(out),'--encrypt',str(manifest)],check=True)
        os.link(out,cipher)
h=digest(cipher.read_bytes())
record=dict(plan='de0a7958',seat='ppo',batch=batch,category='encrypted-catalog',ciphertextPath=str(cipher),
            cipherSha256=h,sha256=h,bytes=cipher.stat().st_size,sourceSHA256=digest(raw),manifestSha256=digest(raw),
            objectKey='starcraft/v1/manifests/ppo/'+batch+'/'+h+'.json.gpg')
with req.open('x') as f:json.dump(record,f,indent=2)
print(batch,h)
