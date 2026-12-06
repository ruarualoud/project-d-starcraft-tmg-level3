"""Upload only reviewed, already encrypted seat data using object-bound permits."""
import argparse,base64,fcntl,gzip,hashlib,json,os,re,subprocess,time
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlsplit,parse_qs,unquote

w=Path(__file__).resolve().parent;b=w.parent;root=w.parents[2]
parser=argparse.ArgumentParser()
parser.add_argument('seat',choices=['ppo','old-table-observer','wave3','ai-new'])
parser.add_argument('--batch')
parser.add_argument('--rolling-slot',type=int,choices=range(1,17))
a=parser.parse_args()
os.umask(0o077)
def read(p):return json.loads(p.read_bytes())
def quote(x):
    if any(ord(c)<32 or ord(c)>126 or c in '"\\' for c in x):raise ValueError('invalid request metadata')
    return '"'+x+'"'
def safe_write(path,obj):
    tmp=path.with_suffix('.new')
    tmp.write_text(json.dumps(obj,indent=2));os.replace(tmp,path)
def load_permits():
    if a.rolling_slot:
        assert a.batch
        cipher=(w/'hf-lease'/('rolling-slot-'+str(a.rolling_slot)+'.response.gpg')).read_bytes()
    else:
        cipher=base64.b64decode((w/'hf-lease'/(a.seat+'.b64')).read_bytes())
    gpg=['gpg','--homedir',str(root/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(root/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt']
    data=subprocess.check_output(gpg,input=cipher,stderr=subprocess.DEVNULL)
    obj=json.loads(gzip.decompress(data)) if data.startswith(b'\x1f\x8b') else json.loads(data)
    if a.rolling_slot:
        assert obj['version']==1 and obj['slot']==a.rolling_slot and obj['batch']==a.batch
        return [dict(obj['put'],batch=a.batch,sha256=obj['sha256'],bytes=obj['bytes'])]
    assert obj['version']==1 and len({v['batch'] for v in obj['items']})==len(obj['items'])
    return sorted(obj['items'],key=lambda x:x['bytes'])
def send(x):
    name=x['batch']
    assert re.fullmatch('[a-zA-Z0-9_.-]+',name) and re.fullmatch('[0-9a-f]{64}',x['sha256'])
    request=b/'intake'/a.seat/(name+'.request.json')
    if not request.is_file():request=b/'intake'/a.seat/(name+'.hf-request.json')
    req=read(request)
    sha=req.get('cipherSha256') or req.get('cipherSHA256') or req.get('sha256')
    if sha is None and a.seat=='old-table-observer':
        sha=next(row['sha256'] for row in read(b/'receipts/ppo/hf-old-wave1-intake.json')['rows'] if row['batch']==name)
    path=Path(req.get('ciphertextPath') or req.get('cipherPath') or req.get('path')).resolve()
    assert path.parent==(b/'intake'/a.seat).resolve() and path.name.endswith(('.gpg','.pgp','.age'))
    assert x['method']=='PUT' and sha==x['sha256'] and x['bytes']==req['bytes']==path.stat().st_size
    u=urlsplit(x['url']);assert u.scheme=='https' and u.hostname=='rualoud.s3.hf.co' and not u.username and not u.password and u.port in (None,443)
    assert sha in unquote(u.path)
    head={k.lower():str(v) for k,v in x['headers'].items()}
    assert set(head)=={'host','if-none-match','content-length'} and head['if-none-match']=='*' and head['host']==u.hostname and int(head['content-length'])==x['bytes']
    query={k.lower():v for k,v in parse_qs(u.query).items()};assert query.get('x-amz-signature')
    signed=set(query['x-amz-signedheaders'][0].split(';'));assert set(head)<=signed
    folder=b/'receipts'/a.seat/'hf-transfers';folder.mkdir(exist_ok=True)
    dest=folder/(name+'.staging.json')
    if dest.is_file():
        old=read(dest);assert old['sha256']==sha and old['bytes']==x['bytes']
        print('reused upload receipt',name,flush=True);return
    with path.open('rb') as f:
        check=hashlib.sha256();start=time.monotonic();offset=0
        while block:=f.read(262144):
            check.update(block);offset+=len(block)
            time.sleep(max(0,start+offset/8388608-time.monotonic()))
        if check.hexdigest()!=sha:raise ValueError('local ciphertext hash mismatch')
    config=['url = '+quote(x['url'])]
    for k,v in head.items():config.append('header = '+quote(k+': '+v))
    args=['/usr/bin/curl','-q','--config','-','--proto','=https','--request','PUT','--upload-file',str(path),
          '--silent','--output','/dev/null','--connect-timeout','35','--max-time','1600','--limit-rate','6M',
          '--write-out','%{http_code} %{size_upload} %{time_total}']
    for attempt in range(3):
        t=time.monotonic()
        rv=subprocess.run(args,input=('\n'.join(config)+'\n').encode(),capture_output=True)
        parts=rv.stdout.decode(errors='replace').strip().split()
        status=int(parts[0]) if len(parts)==3 and parts[0].isdigit() else 0
        transferred=int(float(parts[1])) if len(parts)==3 else 0
        if rv.returncode==0 and status in (200,201,204,412):
            if status!=412 and transferred!=x['bytes']:raise ValueError('incomplete upload')
            safe_write(dest,dict(batch=name,seat=a.seat,sha256=sha,bytes=x['bytes'],http=status,attempt=attempt+1,
              sentBytes=transferred,seconds=round(time.monotonic()-t,3),utc=datetime.now(timezone.utc).isoformat(),
              phase='staging acknowledged; fixed HF GET required',fixedHFVerified=False))
            print(name,'staged',status,transferred,flush=True);return
        print(name,'attempt',attempt+1,'HTTP',status,'curl',rv.returncode,'sent',transferred,flush=True)
        if status in (400,401,403,404):break
        time.sleep(2**attempt)
    raise RuntimeError('upload needs retry or a fresh scoped permit for '+name)
with (w/'hf-lease'/(a.seat+'.lock')).open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    rows=load_permits()
    if a.batch:rows=[x for x in rows if x['batch']==a.batch]
    assert rows
    for x in rows:send(x)
