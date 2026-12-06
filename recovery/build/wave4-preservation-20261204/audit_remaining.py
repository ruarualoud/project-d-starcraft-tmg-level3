from preserve_after_restart import *
saved={}
for p in dest.glob('*.jsonl'):
 if p.name=='remainder.jsonl':continue
 for l in p.open():
  d=json.loads(l);saved[d['path']]=d
missing=[];reused=0;errors=[]
with (dest/'remainder.jsonl').open('x') as log:
 for l in (dest/'room-files-at-restart.inventory').open():
  n,size,mtime=json.loads(l)
  if n in saved:continue
  p=ext/n;h=hashlib.sha256();refs=[]
  try:
   with p.open('rb') as fp:
    while b:=fp.read(1048576):
     k=hashlib.sha256(b).hexdigest()
     if not (store/k[:2]/k[2:]).is_file():break
     refs.append(k);h.update(b)
    else:
     st=p.stat()
     if st.st_size!=size or st.st_mtime_ns!=mtime:raise OSError('file changed')
     log.write(json.dumps(dict(path=n,kind='reused-preserved-bytes',sha=h.hexdigest(),size=size,chunks=refs,mtime=mtime,baseline=None))+'\n')
     reused+=1;continue
  except OSError as e:errors.append(str(e))
  missing.append((n,size))
group=collections.defaultdict(list)
for n,s in missing:
 part=Path(n).parts
 g='room' if '/rooms/authored-' in n and '.preparing-' not in n else 'preparing' if '.preparing-' in n else 'watch' if 'watch' in part else 'workspace' if 'workspace' in part else 'other'
 group[g].append(s)
summary={k:[len(a),sum(a)] for k,a in group.items()}
(dest/'auxiliary-not-backed-up.json').write_text(json.dumps(dict(logicalBytes=sum(s for _,s in missing),files=missing,byKind=summary,errors=errors),indent=1))
print('reused',reused,'remaining',summary,'errors',len(errors))
