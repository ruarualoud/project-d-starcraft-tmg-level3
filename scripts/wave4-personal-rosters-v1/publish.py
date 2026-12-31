"""Build the exact allowlist locally. Transfer to private staging before switching live paths."""
import sys,json,hashlib,shlex,os,lzma,base64,re
from pathlib import Path as P
here=P(__file__).resolve().parent
build=here.parents[1]/'build'
show=build/'showcase-launch-20261227-Cr9RPs'

sys.path.insert(0,str(show/'continuous'))
from remote import remote
def digest(data):return hashlib.sha256(data).hexdigest()
def load(f):return json.loads(f.read_bytes())
args=[P(x).resolve() for x in sys.argv[2:4]]
mode=sys.argv[1]
assert mode in ['stage','release','status','local']
os.chdir(show)
folder,web=args
shade='--shade' in sys.argv[4:]
skillfeed='--skill-feed' in sys.argv[4:]
speed='--rules-fast' in sys.argv[4:]
resident=speed or skillfeed or '--resident' in sys.argv[4:]
abilities=shade or resident or '--abilities' in sys.argv[4:]
orders='--orders' in sys.argv[4:]
autoplay='--autoplay' in sys.argv[4:]
conditions='--conditions' in sys.argv[4:]
battle=conditions or autoplay or orders or abilities or '--battle' in sys.argv[4:]
screen='--screen' in sys.argv[4:]
assert not (screen and battle)
roster=screen or battle or '--roster' in sys.argv[4:]
deck=roster or '--deck' in sys.argv[4:]
dual=deck or '--dual' in sys.argv[4:]
cards=dual or '--mission-cards' in sys.argv[4:]
tables=cards or '--tables' in sys.argv[4:]
health='--health-only' in sys.argv[4:]
assert not (tables and health)
assert folder.parent==build and folder.name.startswith('personal-server-') and (folder/'.personal-staging').exists()
assert web.parents[2]==build and web.parent.parent.name.startswith('personal-web-') and web.name.startswith('expo-public-')
old=show/'latency30-XH3SX1'/('public12' if tables else 'release5')
if cards:old=build/'personal-web-tgpXsn/build/expo-public-qml00Z'
if dual:old=build/'personal-web-tgpXsn/build/expo-public-eRt1eT'
if deck:old=build/'personal-web-tgpXsn/build/expo-public-4Mb12V'
if roster:
 old=build/'personal-web-tgpXsn/build/expo-public-AjIT6H'
 assert digest((old/'release.json').read_bytes())=='58b4b3de40797f693e9c4f7d5a1fff5ce461607873fcd3433f804083fa82e19d'
if battle:
 old=build/'personal-web-tgpXsn/build/expo-public-tk61f0'
 assert digest((old/'release.json').read_bytes())=='cee130ae5c0462a1b32c31e4cfdc85ad61de955c669a751a1a2aff51941f3000'
if screen:
 old=build/'personal-web-tgpXsn/build/expo-public-6Ud7Rj'
 assert digest((old/'release.json').read_bytes())=='a52b7aa2fdb82a15a1995e520b0d4f875fc7962fc4317923777a8571b160a61e'
if '--continued-menu' in sys.argv[4:]:
 assert screen and not abilities
 old=build/'personal-web-tgpXsn/build/expo-public-4Idyub'
 assert digest((old/'release.json').read_bytes())=='428511baa996cad2ac00e2656355003fa6131ac3c6430f405d93bd6453f438a1'
if '--skill-preview' in sys.argv[4:]:
 assert screen and not abilities and '--continued-menu' not in sys.argv[4:]
 old=build/'personal-web-lJiMgy/build/expo-public-YThYdY'
 assert digest((old/'release.json').read_bytes())=='2d53a77710d7e5202ed1301691c3966d38ad3eddc7687375a1b81c2cdfb01a66'
if '--check-order' in sys.argv[4:]:
 assert screen and not abilities and '--skill-preview' not in sys.argv[4:] and '--continued-menu' not in sys.argv[4:]
 old=build/'personal-web-bdcE1Q/build/expo-public-viCkIz'
 assert digest((old/'release.json').read_bytes())=='080b9686fdb27b5893690556337ecfa15f09fbf0792c215fb8c30d424e12eda2'
if '--checked-point' in sys.argv[4:]:
 assert sys.argv[4:]==['--screen','--checked-point']
 old=build/'personal-web-bdcE1Q/build/expo-public-7ySxUJ'
 assert digest((old/'release.json').read_bytes())=='cac3fe6c71d5fcfa79e67c67c25bd04daf4af5343fcf3af651dc078ff1516843'
if autoplay:
 assert sys.argv[4:]==['--autoplay']
 old=build/'personal-web-bdcE1Q/build/expo-public-BatYJt'
 assert digest((old/'release.json').read_bytes())=='05b8afd770f2f56e2db1b6334a0872a83e7762b013a3d1f855f24cbf66cb49b6'
if orders:
 assert sys.argv[4:]==['--orders']
 old=build/'personal-web-bdcE1Q/build/expo-public-S6UvR5'
 assert digest((old/'release.json').read_bytes())=='3bba6b8bf8d3c0b4d13f192496864079123e16ab91a2625e05e55be4c7f33953'
if resident:
 assert sys.argv[4:] in (['--resident'],['--skill-feed'],['--rules-fast'])
 old=web
 assert digest((web/'release.json').read_bytes())=='0bf819675537cf493acc0f7ad499f8feb4c8fa86b46523989d2ccfb39f61cd68'
elif shade:
 assert sys.argv[4:]==['--shade']
 old=web
elif abilities:
 old=build/'personal-web-tgpXsn/build/expo-public-4Idyub'
 assert old==web
if conditions:
 assert sys.argv[4:]==['--conditions']
 old=build/'personal-web-bdcE1Q/build/expo-public-syecHT'
 assert digest((old/'release.json').read_bytes())=='0bf819675537cf493acc0f7ad499f8feb4c8fa86b46523989d2ccfb39f61cd68'
 assert load(old/'release.json')['metro']==load(web/'release.json')['metro']
if '--status-zh' in sys.argv[4:]:
 assert sys.argv[4:]==['--screen','--status-zh']
 old=build/'personal-web-bdcE1Q/build/expo-public-hETQ3T'
 assert digest((old/'release.json').read_bytes())=='dc96aea0ff6b4429048f145063c188eb938cea29c075c9b7379fb2c6aa52f8cb'
 assert load(old/'release.json')['metro']==load(web/'release.json')['metro']
previous=load(old/'release.json')['files']
nextweb=load(web/'release.json')
html=set(k for k in load((show/'latency30-XH3SX1/public12' if cards else old)/'transition.json')['files'] if k.endswith('.html'))
assert len(html)==12
files={}
def add(k,file,prior=None):
 data=file.read_bytes()
 assert k not in files and not file.is_symlink() and '..' not in k and not k.startswith('/')
 row=files[k]=dict(old=prior,sha=digest(data))
 if mode in ('stage','local'):
  if k.startswith('web/assets/'):
   matching=next((a for a,b in previous.items() if a.startswith('assets/') and b['new']==row['sha']),None)
   if matching:
    row['copyOld']=matching
    return
  same=next((a for a,v in files.items() if a!=k and v['sha']==row['sha'] and 'data' in v),None)
  if same:
   row['copy']=same
   return
 if mode not in ('local','stage'):return
 if k.endswith('.js.br'):
  row['brotli']=True
  return
 if k.endswith('.js') and k.startswith('web/_expo/'):
  key=P(k).name.split('-')[0]
  assert key in ('entry','pages','extras','companion')
  src='_expo/static/js/web/'+load(old/'release.json')[key]
  base=(old/'served'/src).read_bytes()
  row.update(src=src,sourceHash=digest(base))
  index={base[i:i+16]:i for i in range(0,len(base)-16,8)}
  i=start=0
  spans=[]
  while i<len(data):
   at=index.get(data[i:i+16])
   if at is None:
    i+=1
    continue
   if i>start:spans.append(data[start:i].decode('latin1'))
   n=16
   while at+n+256<=len(base) and base[at+n:at+n+256]==data[i+n:i+n+256]:n+=256
   while at+n<len(base) and i+n<len(data) and base[at+n]==data[i+n]:n+=1
   spans.append([at,n])
   i+=n
   start=i
  if i>start:spans.append(data[start:].decode('latin1'))
  data=json.dumps(spans,separators=(',',':')).encode()
 row['data']=base64.b64encode(lzma.compress(data,preset=3)).decode()
if tables:
 before=build/('personal-server-HVhrwZ' if cards else 'personal-server-sQjtfi')
 paths=['scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/support/pd-rooms.mjs']+['scripts/personal/'+n+'.mjs' for n in ('grant','preparation','host','meter','generator')]
 if cards:paths=['scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/personal/missions.mjs','scripts/personal/generator.mjs','packages/product-composition/official-skirmish-500-room-factory-v1.mjs','packages/product-composition/official-standard-room-factory-v1.mjs']
 if dual:
  before=build/'personal-server-5BJEnp'
  paths=['scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/support/human-dual-draft-v1.mjs','scripts/personal/tournament.mjs','scripts/support/wave4-turret-room-v1.mjs','packages/product-composition/official-current-product-match-runtime-v1.mjs']
 if deck:
  paths=[]
  assert len([k for k in nextweb['files'] if k.startswith('assets/deck-v1/') and k.endswith('.webp')])==76
 if battle:
  before=build/'personal-server-sDg69i'
  paths=['scripts/support/pd-rooms.mjs','scripts/personal/seat-companion.mjs']
 if abilities:
  before=build/'personal-server-4LBtgW'
  paths=[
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
]
 if shade:
  before=build/'personal-server-BsxdIf'
  paths=['scripts/personal/ability-continuation.mjs']
  assert digest((before/paths[0]).read_bytes())=='e92e41a32905076b275bcfd6b3c83652a4e406d42ece8f917901fd55a071105e'
 if resident:
  before=build/'personal-server-vh8Wy9'
  paths=['scripts/serve-wave4-pvp-engineering-v1.mjs']
  assert digest((before/paths[0]).read_bytes())=='d43db546fe5cad8f44b54b21ae0a2a133dfb83a7fabdb8b3dfec45a5b1788111'
 if skillfeed:
  before=build/'personal-server-lei71H'
  paths=['packages/room-runtime/in-memory-room-v1.mjs']
  assert digest((before/paths[0]).read_bytes())=='d04abb86910f555e28083dd269b1a3fbeb77fa1853176918a6173df9b08f9776'
 if orders:
  before=build/'personal-server-ywWb7v'
  paths=["packages/authoritative-engine/transition-v1.mjs","packages/http-adapter/handler-v1.mjs","packages/room-runtime/in-memory-room-v1.mjs","scripts/serve-wave4-pvp-engineering-v1.mjs"]
 if autoplay:
  before=build/'personal-server-C5pI4o'
  paths=['packages/room-runtime/in-memory-room-v1.mjs','scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/support/after-commit.mjs','scripts/support/pd-rooms.mjs']
 if speed:
  before=build/'personal-server-U2cXAg'
  targets=load(here/'rules-targets.json')
  assert all(re.fullmatch(r'[a-z0-9-]+-v[0-9]+',n) for n in targets)
  paths=['packages/authoritative-engine/rules-state-parts-v1.mjs']+['packages/product-composition/official-'+n+'.mjs' for n in targets]
  pinned={'pool/'+k:digest((before/k).read_bytes()) for k in paths}
  assert digest(json.dumps(pinned,sort_keys=True).encode())=='41b9b220df5a735e93259660a7f9fe3469f862a43b897c35219e76cede975624'
 if conditions:
  before=build/'personal-server-90NqyG'
  paths=['packages/client-domain/battle-workbench-v1.mjs','scripts/support/pd-rooms.mjs']
 for rel in paths:
  prior=digest((before/rel).read_bytes()) if (before/rel).exists() else None
  assert prior!=digest((folder/rel).read_bytes())
  add('pool/'+rel,folder/rel,prior)
 assert len([k for k in nextweb['files'] if k.startswith('assets/field-v1/') and k.endswith('.webp')])==9
else:
 for name in ['scripts/pd-room-pool.mjs','scripts/serve-wave4-pvp-engineering-v1.mjs','scripts/support/pd-rooms.mjs','scripts/support/pd-opponent.mjs','packages/secure-provider-runtime/companion-live-provider-v1.mjs']:
  add('pool/'+name,folder/name,digest((show/'flow19'/name).read_bytes()))
 for rel in ['luna/packages/secure-provider-runtime','scripts/personal']:
  for f in sorted((folder/rel).iterdir()):
   assert f.name in ['presets.json','coverage.json','reviewed-deployments.json','meeting-manifest.json'] or re.fullmatch(r'[\w-]+\.mjs',f.name)
   add('pool/'+rel+'/'+f.name,f)
 for f in ['access.mjs','vault.mjs']:add('door/scripts/personal/'+f,folder/'scripts/personal'/f)
 for g,original in [('gate9','flow9/door9.mjs'),('gate19','flow19/edge19.mjs')]:
  add(g+'.mjs',folder/(g+'.mjs'),digest((show/original).read_bytes()))
for k,v in nextweb['files'].items():
 if k in ('_sitemap.html','dev/theme-lab.html','+not-found.html'):continue
 prior=previous.get(k,{}).get('new')
 if v['new']==prior:continue
 assert k in html or (k.startswith(('_expo/static/','assets/')) and k.endswith(('.js','.br','.css','.png','.ttf','.woff','.woff2','.webp')))
 add('web/'+k,web/'served'/k,prior)
 assert files['web/'+k]['sha']==v['new']
if abilities:assert not any(k.startswith('web/') for k in files)
else:assert html==set(k[4:] for k in files if k.endswith('.html'))
if roster:
 assert {k for k in files if not k.startswith('web/')}==({'pool/'+k for k in paths} if battle else set())
 assert all(k[4:] in html or re.fullmatch(r'web/_expo/static/js/web/(?:entry|pages|extras|companion)-[a-f0-9]{32}\.js(?:\.br)?',k) for k in files if k.startswith('web/'))
if health:
 target={'pool/scripts/personal/host.mjs':'971ef95ef1002f01f75033e75995351326335f5fdcfdfd299bbeaf4880df85eb',
         'pool/scripts/personal/preparation.mjs':'b1c42f9ecfb0cbff6bfd026401a1a84b76ef1113115c4fbfc3414d0858bf7693'}
 files={k:dict(files[k],old=v) for k,v in target.items()}
 assert all(v['sha']!=v['old'] for v in files.values())
summary={k:[v['old'],v['sha']] for k,v in files.items()}
ident=digest(json.dumps(summary,sort_keys=True).encode())[:16]
import zlib
body=zlib.compress(json.dumps(dict(mode=mode,files=files,ident=ident,health=health,tables=tables,cards=cards,dual=dual,deck=deck,roster=roster,battle=battle,screen=screen,abilities=abilities,shade=shade,orders=orders,autoplay=autoplay,resident=resident,skillfeed=skillfeed,speed=speed,conditions=conditions)).encode(),6)
print(mode,ident,len(files),len(body),'health only' if health else nextweb['entry'],flush=True)
if mode!='local':
 code=(here/'switch-site.py').read_text()
 print(remote('sudo -n python3 -I -c '+shlex.quote(code),body,t=650).decode(),flush=True)
