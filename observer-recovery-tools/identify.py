from common import *
import sqlite3,zipfile,collections
ee=E/'starcraft-tmg-level3'; names=set();dbs=set();zipfiles=set();hits=[];qerr=[]
roots=[p for p in (P/'build').glob('wave4-*') if p.is_dir()]+[ee/'build/wave4-hosted-agent',ee/'build/wave4-agent-f7',P/'starcraft-tmg-level3/build/wave4-room-recovery']
for d in roots:
 for cur,dirs,files in os.walk(d,followlinks=False,onerror=lambda e:qerr.append((str(e.filename),e.errno))):
  dirs[:]=[x for x in dirs if not x.startswith('.') and x not in ['node_modules','gnupg','vendor','vendor-generated','chunks','screenshots','verified-profile','verified-cache']]
  for dn in dirs:
   if O in dn:names.add(str(Path(cur)/dn))
  for fn in files:
   if fn.startswith('._'):continue
   f=Path(cur)/fn
   if fn=='room.sqlite':dbs.add(f)
   if f.suffix=='.zip':zipfiles.add(f)
for p in sorted(dbs):
 try:
  con=sqlite3.connect(p.resolve().as_uri()+'?mode=ro&immutable=1',uri=True)
  try:
   t=con.execute("select name from sqlite_master where type='table' and name='sc_rooms'").fetchone()
   if not t:continue
   r=con.execute('select state_revision from sc_rooms where room_id=?',(O,)).fetchall()
   if r or O in str(p):hits.append({'path':str(p),'baseRevisions':[x[0] for x in r],'walBytes':Path(str(p)+'-wal').stat().st_size if Path(str(p)+'-wal').exists() else 0})
  finally:con.close()
 except (OSError,sqlite3.Error) as e:qerr.append([str(p),type(e).__name__])
archiveHits=[]
for p in sorted(zipfiles):
 try:
  with zipfile.ZipFile(p) as z:
   members=[n for n in z.namelist() if O in n and (n.endswith('room.sqlite') or n.endswith('room.sqlite-wal') or n.endswith('report-input-prefix.public.json'))]
   if members:archiveHits.append({'path':str(p),'members':members})
 except (OSError,zipfile.BadZipFile) as e:qerr.append([str(p),type(e).__name__])
cold=[]
for p in Path('/Volumes/Lenovo/Project-D-Archive').glob('wave4-*/*.json'):
 if p.name not in ['INDEX.json','inventory.json','manifest.json'] or p.stat().st_size>20*2**20:continue
 try:
  if O.encode() in p.read_bytes():cold.append(str(p))
 except OSError as e:qerr.append([str(p),e.errno])
dump(B/'candidate-inventory.json',dict(scannedRoots=[str(p) for p in roots],roomDBs=len(dbs),zipCentralDirectories=len(zipfiles),namedCandidateDirectories=sorted(names),matchingRoomDBs=hits,archives=archiveHits,coldIndexes=cold,unreadable=qerr,baseOnlyDiscovery=True))
print('dbs',len(dbs),'hit',len(hits),'named',len(names),'zips',len(zipfiles),'archive hits',len(archiveHits),'read issues',len(qerr))
