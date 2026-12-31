# Runs via the project's test host transport, with a narrowly enumerated package.
import sys,os,json,base64,lzma,hashlib,http.client,time,subprocess as sp,tempfile,re,fcntl
from pathlib import Path as P
import zlib
q=json.loads(zlib.decompress(sys.stdin.buffer.read()))
mode=q['mode']
assert re.fullmatch('[a-f0-9]{16}',q['ident'])
root=P('/opt/pd-sc24')
d=root/'v1227-ai'
pool=root/'pool1227'
web=d/'build/wave4-web/web'
cfg=P('/etc/systemd/system/pd-sc-door.service.d/rosters.conf')
conf=b'[Service]\nStateDirectory=pd-sc-rosters\nStateDirectoryMode=0700\nUMask=0077\n'
stage=root/('rollback-personal-'+q['ident'])
sha=lambda b:hashlib.sha256(b).hexdigest()
def hashfile(p):return sha(p.read_bytes()) if p.exists() else None
def cmd(*a):return sp.check_output(a,text=True,timeout=115).strip()
def service(s,k):return cmd('systemctl','show',s,'-p',k,'--value')
door='pd-sc-door'
engine='pd-sc-test'
def active():
 assert cmd('systemctl','is-active',door,engine,'caddy').splitlines()==['active']*3
 return [service(u,'MainPID') for u in (door,engine,'caddy')]
def idle(log=True):
 sockets=cmd('ss','-Htn','state','established','( sport = :5492 or dport = :5492 or sport = :5484 or dport = :5484 )')
 age=int(time.time()-max(f.stat().st_mtime for f in P('/var/lib/pd-sc-test/invited/rooms').glob('*/*.sqlite*') if f.is_file()))
 if q.get('battle') and q.get('tables') and q.get('roster'):
  # Only the pool restarts. Idle Caddy -> door keep-alives on the untouched
  # gateway can persist indefinitely between the client's read-only polls.
  # Require no pool socket in either direction and no queued gateway data.
  rows=[s.split() for s in sockets.splitlines()]
  poolActive=any(any(addr.endswith(':5484') for addr in r[2:4]) for r in rows)
  queued=any(int(r[0]) or int(r[1]) for r in rows)
  if log or not (poolActive or queued):print('connections',len(rows),'pool busy',poolActive,'queued',queued,'idle seconds',age,flush=True)
  return not poolActive and not queued and age>=180
 print('connections',len(sockets.splitlines()),'idle seconds',age,flush=True)
 return not sockets and age>=180
def quietWindow():
 # Static-only releases retain old hashed assets and leave every room process running.
 if q.get('screen') and roster and not battle and all(k.startswith('web/') for k in files):return True
 if not q.get('battle'):return idle()
 # The viewer can start its next watch 75 ms after the previous one.
 # Sample more frequently for the one-file continuation update. Retain
 # the same idle age, empty queues and zero pool sockets on every check.
 fast=q.get('shade') or q.get('orders') or q.get('autoplay') or q.get('resident') or q.get('conditions')
 for step in range(1550 if fast else 320):
  if idle(log=step%(360 if fast else 80)==0):return True
  time.sleep(.035 if fast else .2)
 return False
initial=active()
edge=d/'edge.mjs'
print('edge',hashfile(edge)[:12],'web',hashfile(web/'index.html')[:12],flush=True)
if mode=='status':
 idle()
 print('staged', (stage/'ready').exists(),'published',(stage/'released').exists(),flush=True)
 sys.exit(0)
assert service(door,'WorkingDirectory')==str(d) and service(engine,'WorkingDirectory')==str(pool)
assert not cfg.exists() or cfg.read_bytes()==conf
assert stage.resolve()==stage
stage.mkdir(mode=0o700,exist_ok=True)
assert stage.stat().st_uid==0
lock=(stage/'switch.lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
files=q['files']
health=q.get('health',False)
tables=q.get('tables',False)
cards=q.get('cards',False)
dual=q.get('dual',False)
deck=q.get('deck',False)
roster=q.get('roster',False)
battle=q.get('battle',False)
abilities=q.get('abilities',False)
if abilities:assert battle and not q.get('screen') and all(k.startswith('pool/') for k in files)
if q.get('screen'):assert roster and not battle
if battle:assert roster
if roster:
 assert deck and len([k for k in files if k.endswith('.html')])==(0 if abilities else 12)
 assert all(k.endswith('.html') or k.startswith('web/_expo/static/js/web/') for k in files if k.startswith('web/'))
if deck:assert dual
if dual:assert tables and cards
if tables:
 assert not health and cfg.exists()
 assert hashfile(edge)=='cd8e5b48633f26362ff4e6109bcaaaed051574bf09478b902b80dd5754d2b391'
 expected={'pool/scripts/serve-wave4-pvp-engineering-v1.mjs','pool/scripts/support/pd-rooms.mjs',*('pool/scripts/personal/'+n+'.mjs' for n in ('grant','preparation','host','meter','generator'))}
 if cards:expected={'pool/scripts/serve-wave4-pvp-engineering-v1.mjs','pool/scripts/personal/missions.mjs','pool/scripts/personal/generator.mjs','pool/packages/product-composition/official-skirmish-500-room-factory-v1.mjs','pool/packages/product-composition/official-standard-room-factory-v1.mjs'}
 if dual:expected={'pool/scripts/serve-wave4-pvp-engineering-v1.mjs','pool/scripts/support/human-dual-draft-v1.mjs','pool/scripts/personal/tournament.mjs','pool/scripts/support/wave4-turret-room-v1.mjs','pool/packages/product-composition/official-current-product-match-runtime-v1.mjs'}
 if deck:
  expected={'pool/scripts/support/pd-rooms.mjs','pool/scripts/personal/seat-companion.mjs'} if battle else set()
  assert len([k for k in files if re.fullmatch(r'web/assets/deck-v1/[a-z0-9_]{2,64}\.webp',k)])==(0 if roster else 76)
 if abilities:expected={'pool/'+k for k in [
  "scripts/serve-wave4-pvp-engineering-v1.mjs",
  "scripts/personal/host.mjs",
  "scripts/personal/abilities.mjs",
  "scripts/personal/ability-continuation.mjs",
  "scripts/support/wave4-pvp-scoped-table-v1.mjs",
  "scripts/support/wave3-room-boundary-fixture-v1.mjs",
  "packages/authoritative-engine/transition-v1.mjs",
  "packages/product-composition/official-current-product-match-runtime-v1.mjs",
  "packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs",
  "packages/product-composition/official-pvp-roster-support-v1.mjs",
  "packages/product-composition/official-release-roster-state-v2.mjs",
  "packages/product-composition/official-characteristic-status-component-runtime-v2.mjs",
  "packages/product-composition/official-personal-transport-runtime-v1.mjs",
  "packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs"
]}
 if q.get('shade'):
  assert abilities
  expected={'pool/scripts/personal/ability-continuation.mjs'}
  assert files['pool/scripts/personal/ability-continuation.mjs']['old']=='e92e41a32905076b275bcfd6b3c83652a4e406d42ece8f917901fd55a071105e'
 if q.get('speed'):
  assert abilities and q.get('resident') and not q.get('skillfeed')
  # Pin all previous filenames and their individual release digests together.
  pinned={k:v['old'] for k,v in files.items()}
  assert len(pinned)==63 and sha(json.dumps(pinned,sort_keys=True).encode())=='41b9b220df5a735e93259660a7f9fe3469f862a43b897c35219e76cede975624'
  expected=set(pinned)
 elif q.get('skillfeed'):
  assert abilities and q.get('resident')
  expected={'pool/packages/room-runtime/in-memory-room-v1.mjs'}
  assert files[next(iter(expected))]['old']=='d04abb86910f555e28083dd269b1a3fbeb77fa1853176918a6173df9b08f9776'
 elif q.get('resident'):
  assert abilities
  expected={'pool/scripts/serve-wave4-pvp-engineering-v1.mjs'}
  assert files[next(iter(expected))]['old']=='d43db546fe5cad8f44b54b21ae0a2a133dfb83a7fabdb8b3dfec45a5b1788111'
 if q.get('autoplay'):
  assert battle and not abilities and not q.get('orders')
  expected={'pool/'+k for k in ['packages/room-runtime/in-memory-room-v1.mjs','scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/support/after-commit.mjs','scripts/support/pd-rooms.mjs']}
 if q.get('orders'):
  assert battle and not abilities
  expected={'pool/'+k for k in ["packages/authoritative-engine/transition-v1.mjs","packages/http-adapter/handler-v1.mjs","packages/room-runtime/in-memory-room-v1.mjs","scripts/serve-wave4-pvp-engineering-v1.mjs"]}
 if q.get('conditions'):
  assert battle and not abilities
  expected={'pool/packages/client-domain/battle-workbench-v1.mjs','pool/scripts/support/pd-rooms.mjs'}
  assert files['pool/packages/client-domain/battle-workbench-v1.mjs']['old']=='b87137464f49aa13769286677fc9920223b15ba7151ba0da9515a9f5c23c5d8b'
  assert files['pool/scripts/support/pd-rooms.mjs']['old']=='f7c417c41f5966ad1c9f80d3ed5420949ce53852f3779514a704b3b43050bbbc'
 assert {k for k in files if not k.startswith('web/')}==expected
 assert all((deck and re.fullmatch(r'web/assets/deck-v1/[a-z0-9_]{2,64}\.webp',k)) or re.fullmatch(r'web/(?:_expo/static/js/web/(?:entry|pages|extras|companion)-[a-f0-9]{32}\.js(?:\.br)?|assets/field-v1/(?:skirmish-d3-[1-3]|standard-d6-[1-6])\.webp|(?:\(tabs\)/)?(?:index|army|prepare|match|settings|tools|room/\[roomId\])\.html)',k) for k in files if k.startswith('web/'))
if health:assert set(files)=={'pool/scripts/personal/host.mjs','pool/scripts/personal/preparation.mjs'}
manifest=json.dumps({k:[v['old'],v['sha']] for k,v in files.items()},sort_keys=True).encode()
assert sha(manifest)[:16]==q['ident']
def locate(k):
 if k in ('gate9.mjs','gate19.mjs'):return edge
 prefix,name=k.split('/',1)
 assert name and not name.startswith('/') and '..' not in k
 dest={'web':web,'door':d,'pool':pool}[prefix]/name
 assert dest.resolve()==dest
 return dest
if mode=='stage':
 if (stage/'ready').exists():
  assert (stage/'ready').read_bytes()==manifest
  print('already staged');sys.exit(0)
 for k in sorted(files,key=lambda x: ('copy' in files[x],x)):
  v=files[k]
  dest=locate(k)
  if 'copyOld' in v:
   assert v['copyOld'].startswith('assets/') and '..' not in v['copyOld']
   data=(web/v['copyOld']).read_bytes()
  elif 'copy' in v:
   assert v['copy'] in files
   data=(stage/'incoming'/v['copy']).read_bytes()
  elif v.get('brotli'):
   assert k.endswith('.js.br')
   data=sp.check_output([str(root/'bin/node'),'-e',"const z=require('node:zlib');process.stdout.write(z.brotliCompressSync(require('node:fs').readFileSync(0),{params:{[z.constants.BROTLI_PARAM_QUALITY]:10}}))"],input=(stage/'incoming'/k[:-3]).read_bytes(),timeout=90)
  else:
   data=lzma.decompress(base64.b64decode(v['data']))
   if 'src' in v:
    assert re.fullmatch(r'_expo/static/js/web/(?:entry|pages|extras|companion)-[a-f0-9]{32}\.js',v['src'])
    base=(web/v['src']).read_bytes()
    assert sha(base)==v['sourceHash']
    data=b''.join(base[x[0]:x[0]+x[1]] if isinstance(x,list) else x.encode('latin1') for x in json.loads(data))
  assert sha(data)==v['sha']
  staged=stage/'incoming'/k
  staged.parent.mkdir(parents=True,exist_ok=True)
  staged.write_bytes(data)
  if k.endswith('.mjs'):cmd(str(root/'bin/node'),'--check',str(staged))
 (stage/'ready').write_bytes(manifest)
 print('staged',len(files),'files',flush=True)
 idle()
 sys.exit(0)
assert mode=='release' and (stage/'ready').read_bytes()==manifest and not (stage/'released').exists()
selected=[] if health or tables else [k for k in ('gate9.mjs','gate19.mjs') if files[k]['old']==hashfile(edge)]
assert health or tables or len(selected)==1
keys=[k for k in files if locate(k)!=edge]+selected
def check():
 assert active()==initial
 if tables:assert hashfile(edge)=='cd8e5b48633f26362ff4e6109bcaaaed051574bf09478b902b80dd5754d2b391'
 for k in keys:
  v=files[k]
  assert hashfile(stage/'incoming'/k)==v['sha'],k
  prior=hashfile(locate(k))
  assert prior==v['old'] or (prior==v['sha'] and not v['old']),k
check()
for attempt in range(61):
 if quietWindow():break
 if attempt==60 or battle:
  print('BUSY');sys.exit(0)
 time.sleep(5)
 if not abilities and not health and (hashfile(web/'index.html')!=files['web/index.html']['old'] or (selected and hashfile(edge)!=files[selected[0]]['old'])):
  print('BASE_CHANGED');sys.exit(0)
def install(dest,data):
 dest.parent.mkdir(parents=True,exist_ok=True,mode=0o755)
 with tempfile.NamedTemporaryFile('wb',dir=dest.parent,prefix='.personal-',delete=False) as f:
  f.write(data);f.flush();os.fsync(f.fileno())
 os.chmod(f.name,0o644)
 os.replace(f.name,dest)
def probe(port):
 for _ in range(130):
  try:
   c=http.client.HTTPConnection('127.0.0.1',port,timeout=2)
   path='/' if port==5492 else '/starcraft-tmg-level3/product/v1/catalogue'
   c.request('GET',path,headers={'Host':'192.144.128.100'})
   r=c.getresponse()
   b=r.read()
   c.close()
   if r.status==200:
    if port==5492:assert b'id="returning"' in b
    else:assert sorted(len(s['aiDeployments']) for s in json.loads(b)['setups'])==[6,7]
    if tables and port==5484:assert sorted((s['minerals'],len(s['aiMissions'])) for s in json.loads(b)['setups'])==([(500,7),(2000,7)] if cards else [(500,4),(2000,3)])
    if cards and port==5484:
     for s in json.loads(b)['setups']:
      if dual and s['minerals']==500:assert 'draftCards' not in s
      if dual and s['minerals']==2000:
       draft=s['draftCards']
       assert len(draft['maps'])==6 and draft['meetingHash']
       assert set(draft['missions'])==set(s['aiMissionCards']) and set(draft['deployments'])==set(s['aiDeployments'])
      assert set(s['aiMissions'])==set(s['aiMissionCards'])
      assert all(len(d['missionMarkers'])==(3 if s['minerals']==500 else 5) and d['red'] and d['blue'] for d in s['aiDeployments'].values())
    return
  except (OSError,http.client.HTTPException):pass
  time.sleep(.6)
 raise RuntimeError('STARTUP_FAILED_'+str(port))
changed=[]
def apply(k):
 dst=locate(k)
 if hashfile(dst)==files[k]['sha']:return
 if dst.exists():
  backup=stage/'backup'/k
  backup.parent.mkdir(parents=True,exist_ok=True)
  backup.write_bytes(dst.read_bytes())
 changed.append(k)
 install(dst,(stage/'incoming'/k).read_bytes())
check()
if not quietWindow():print('BUSY');sys.exit(0)
doorTouched=engineTouched=False
try:
 for k in keys:
  if k.startswith(('pool/','door/')) or (k.startswith('web/') and not k.endswith('.html')):apply(k)
 if not health and not tables and not cfg.exists():
  install(cfg,conf)
  cmd('systemctl','daemon-reload')
 if not quietWindow():raise RuntimeError('BUSY_BEFORE_SWITCH')
 if not deck or battle:
  engineTouched=True
  cmd('systemctl','restart',engine)
 probe(5484)
 if not health and not tables:
  apply(selected[0])
  doorTouched=True
  cmd('systemctl','restart',door)
 probe(5492)
 for k in keys:
  if k.endswith('.html'):apply(k)
 if deck and not battle:assert active()==initial
 if battle:assert active()[0]==initial[0] and active()[1]!=initial[1]
 assert active()[2]==initial[2]
 assert all(hashfile(locate(k))==files[k]['sha'] for k in keys)
 (stage/'released').write_bytes(manifest)
 print('RELEASED',q['ident'],('tables' if tables else 'health' if health else selected[0]),len(keys),'files verified',flush=True)
except BaseException:
 for k in reversed(changed):
  bak=stage/'backup'/k
  if bak.exists():install(locate(k),bak.read_bytes())
 if engineTouched:cmd('systemctl','restart',engine)
 if doorTouched:cmd('systemctl','restart',door)
 print('Prior entry points restored',active()[2]==initial[2],flush=True)
 raise
