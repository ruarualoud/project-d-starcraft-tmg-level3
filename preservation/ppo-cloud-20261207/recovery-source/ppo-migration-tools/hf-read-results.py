"""Verify pinned archive-worker receipts and return the approved Wave3 ciphertext."""
import base64
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

w = Path(__file__).resolve().parent
b = w.parent
os.umask(0o077)
def load(path):
    return json.loads(path.read_bytes())
def write(path, obj):
    with tempfile.NamedTemporaryFile(mode='w',dir=path.parent,delete=False) as tmp:
        json.dump(obj,tmp,indent=2)
        tmp.flush()
        os.fsync(tmp.fileno())
    os.replace(tmp.name,path)
def permit(name):
    cmd=['gpg','--homedir',str(w.parents[1]/'gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',
         str(w.parents[1]/'starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt']
    raw=subprocess.check_output(cmd,input=base64.b64decode((w/'hf-lease'/(name+'.b64')).read_bytes()),stderr=subprocess.DEVNULL)
    return json.loads(gzip.decompress(raw) if raw[:2]==bytes([31,139]) else raw)
def get(obj,cap):
    u=urlsplit(obj['url'])
    assert u.scheme=='https' and u.netloc=='rualoud.s3.hf.co' and obj['method']=='GET'
    assert obj['headers']=={'host':u.hostname} and all(33<=ord(c)<127 and c not in '"\\' for c in obj['url'])
    url=obj['url']
    for hop in range(4):
        u=urlsplit(url)
        assert u.scheme=='https' and not u.username and not u.password and u.port in (None,443)
        assert u.hostname=='rualoud.s3.hf.co' or u.hostname.endswith('.cdn.hf.co') or u.hostname.endswith('.xethub.hf.co')
        assert all(33<=ord(c)<127 and c not in '"\\' for c in url)
        with tempfile.TemporaryFile() as head:
            args=['/usr/bin/curl','-q','--config','-','--proto','=https','--silent','--fail','--connect-timeout','15','--max-time','90','--max-filesize',str(cap),'--dump-header','/dev/fd/'+str(head.fileno())]
            p=subprocess.run(args,input=('url = "'+url+'"\n').encode(),capture_output=True,pass_fds=(head.fileno(),))
            if p.returncode or len(p.stdout)>cap:raise RuntimeError('private result GET failed, curl '+str(p.returncode))
            head.seek(0)
            lines=head.read(32768).decode('iso-8859-1').splitlines()
        code=int([l for l in lines if l.startswith('HTTP/')][-1].split()[1])
        if code==200:return p.stdout
        if code not in (301,302,303,307,308):raise RuntimeError('private result GET HTTP '+str(code))
        url=next(l.partition(':')[2].strip() for l in reversed(lines) if l.lower().startswith('location:'))
    raise RuntimeError('private result GET redirect limit')
def reference(seat,batch):
    folder=b/'intake'/seat
    paths=[folder/(batch+ext) for ext in ('.request.json','.hf-request.json')]
    return load(next(p for p in paths if p.is_file()))
def collect(name):
    for target in permit(name)['items']:
        seat={'old-wave1':'old-table-observer'}.get(target['seat'],target['seat'])
        assert seat in ('old-table-observer','wave3','ppo','ai-new')
        status=json.loads(get(target,131072))
        if '--shape' in sys.argv:
            print(seat,list(status),[(k,(list(v[0]) if v and isinstance(v[0],dict) else len(v))) for k,v in status.items() if isinstance(v,list)])
            continue
        rows=status['items'] if 'items' in status else status['results']
        receipt=b/'receipts'/seat/'hf-fixed-results.json'
        out=load(receipt) if receipt.exists() else {}
        for item in rows:
            if not item.get('fullGetVerified'):continue
            batch=item['batch'];assert re.fullmatch('[a-zA-Z0-9._-]+',batch)
            req=reference(seat,batch)
            sha=req.get('sha256') or req.get('cipherSha256')
            if not sha and seat=='old-table-observer':
                sha=next(x['sha256'] for x in load(b/'receipts/ppo/hf-old-wave1-intake.json')['rows'] if x['batch']==batch)
            assert item['sha256']==sha and item['bytes']==req['bytes'] and item['repo']=='rualoud/starcraftai'
            assert re.fullmatch('[0-9a-f]{40}',item['commit'])
            path=item['path']
            if seat=='ppo':assert path=='experiments/cloud-selfplay-20261205-pair01/preservation/ppo-cutover/'+sha+'.sealed'
            elif seat in ('wave3','old-table-observer'):
                ledger=b/('receipts/wave3/hf-public-reports-intake.json' if seat=='wave3' else 'receipts/ppo/hf-old-wave1-intake.json')
                declared=next(row['objectPath'] for row in load(ledger)['rows'] if row['batch']==batch)
                if seat=='wave3':
                    assert path in (declared,'migration/wave3/'+sha+'.gpg')
                else:assert path==declared
            else:assert path==req['objectPath']
            checked={k:item[k] for k in ('batch','bytes','sha256','path','commit','repo','fullGetVerified','idempotency')}
            if seat=='wave3' and path!=declared:
                checked.update(requestedPath=declared,storedUnderCipherHashWithShortSuffix=True)
            if batch in out:assert all(out[batch][k]==checked[k] for k in ('bytes','sha256','path','commit'))
            out[batch]=checked
        if seat=='ai-new':
            for pinned in receipt.parent.glob('*.hf-fixed.json'):
                row=load(pinned);batch=row['batch'];req=reference(seat,batch)
                assert row['repo']==req['dataset'] and row['path']==req['objectPath']
                assert row['sha256']==req['sha256'] and row['bytes']==req['bytes'] and row['fullGetVerified']
                assert re.fullmatch('[0-9a-f]{40}',row['commit'])
                check={k:row[k] for k in ('batch','bytes','sha256','path','commit','repo','fullGetVerified')}
                check['idempotency']={'verified':bool(row.get('duplicateProbe')),'addedObjects':0 if row.get('duplicateProbe') else None}
                if batch in out:
                    assert all(out[batch][k]==check[k] for k in ('commit','bytes','sha256','path'))
                out[batch]=check
        write(receipt,out)
        print(seat,len(out),'pinned',sum(row['bytes'] for row in out.values()),'bytes',flush=True)
def wave_return():
    obj=permit('return-wave3')
    row=load(b/'receipts/wave3/hf-fixed-results.json')['public-reports-01']
    assert all(obj[k]==row[k] for k in ('sha256','batch','path','commit')) and obj['size']==row['bytes']
    destdir=b/'staging/wave3-pvp/hf-return'
    destdir.mkdir(parents=True,exist_ok=True)
    dest=destdir/(obj['sha256']+'.zip.gpg')
    if not dest.exists():
        data=get(obj,row['bytes'])
        assert len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==row['sha256']
        with dest.open('xb') as f:f.write(data)
    assert dest.stat().st_size==row['bytes'] and hashlib.sha256(dest.read_bytes()).hexdigest()==row['sha256']
    write(b/'receipts/wave3/hf-return.json',dict(row,returnPath=str(dest),localReturnedCipherVerified=True,utc=datetime.now(timezone.utc).isoformat()))
    print('Wave3 independent return verified',flush=True)
if __name__=='__main__':
    for n in ('results','ai-results'):collect(n)
    if '--wave-return' in sys.argv:wave_return()
