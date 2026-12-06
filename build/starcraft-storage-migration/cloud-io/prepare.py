from pathlib import Path as P
import sys,json,hashlib,gzip,base64,os
d=P(__file__).resolve().parent;m=d.parent;batch=sys.argv[1];os.umask(0o077)
jobs={};src={}
reserved=set()
for old in d.glob('scm*-index.json'):
 if old.name==batch+'-index.json': continue
 reserved.update(json.loads(old.read_bytes()))
primary='--oss-primary' in sys.argv[2:]
selected={x for x in sys.argv[2:] if not x.startswith('--')}
if primary:
 ledger=json.loads((m/'receipts/oss-primary-backlog.json').read_bytes())
 assert ledger['bucket']=='sc-backup-test-qlrzr029sk' and ledger['region']=='oss-cn-hangzhou'
 expected={j['sha256']:j for j in ledger['jobs']}
 paths=[(m/j['request']).resolve() for j in ledger['jobs']]
 assert len(expected)==len(paths) and all(p.parent.parent==(m/'intake').resolve() for p in paths)
else:
 paths=sorted((m/'intake').glob('*/*.request.json'))
for path in paths:
 a=json.loads(path.read_bytes());h=a.get('cipherSHA256') or a.get('cipherSha256') or a.get('sha256')
 if not h or not a.get('bytes'):continue
 if primary:
  assert h in expected and expected[h]['bytes']==a['bytes'] and expected[h]['seat']==a['seat']==path.parent.name
  assert a['batch'] in expected[h]['batches']
 if a.get('remoteOnly'):
  assert path.parent.name=='wave3' and a['seat']=='wave3' and __import__('re').fullmatch(r'remote-source-window-[0-9]+[.]json',a['sourceWindow'])
  w=json.loads((m/'receipts/wave3'/a['sourceWindow']).read_bytes())
  assert w['bucket']=='sc-backup-test-qlrzr029sk' and w['region']=='oss-cn-hangzhou'
  assert any(obj['batch']==a['sourceBatch'] and obj['sha256']==h and obj['bytes']==a['bytes'] and obj['objectKey']=='starcraft/v1/objects/'+h for obj in w['objects'])
 else:
  p=P(a.get('cipherPath') or a.get('ciphertextPath') or a.get('path') or '');assert p.resolve().is_relative_to(path.parent.resolve())
 if selected and a['batch'] not in selected:continue
 if h in reserved and '--renew' not in sys.argv:continue
 key=a.get('objectKey') or 'starcraft/v1/objects/'+h
 if primary:assert key==expected[h]['objectKey']
 if key!='starcraft/v1/objects/'+h:
  assert key.startswith('starcraft/v1/manifests/'+path.parent.name+'/') and key.endswith('/'+h+'.json.gpg')
 jobs[h]=[a['bytes'],key]+([8388608] if a.get('remoteOnly') else []);src[h]=str(path)
assert len(jobs)==len(src) and 1<=len(jobs)<=80
if primary and not selected and '--renew' in sys.argv:assert set(jobs)==set(expected)
def enc(b):return base64.b64encode(gzip.compress(b)).decode()
(d/(batch+'-index.json')).write_text(json.dumps(src));payload=enc((d/'signer.py').read_bytes());lines=[]
for i in range(0,len(payload),790):lines.append("printf '%s' '"+payload[i:i+790]+"' "+('>' if i==0 else '>>')+' '+batch+'.b64')
lines.append('base64 -d '+batch+'.b64 | gzip -d > '+batch+'.py')
arg=enc(json.dumps(jobs).encode())
if len(arg)>800:
 for i in range(0,len(arg),790):lines.append("printf '%s' '"+arg[i:i+790]+"' "+('>' if i==0 else '>>')+' '+batch+'.jobs')
 lines.append('python3 '+batch+'.py '+batch+' "$(cat '+batch+'.jobs)"')
else:lines.append('python3 '+batch+'.py '+batch+' '+arg)
for i,line in enumerate(lines):(d/(batch+'-'+str(i)+'.command')).write_text(line+'\n')
print(len(jobs),len(lines),sum(x[0] for x in jobs.values()))
