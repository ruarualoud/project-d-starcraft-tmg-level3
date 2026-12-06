from common import *
import ctypes,collections,subprocess
os.umask(0o077)
art=B/'additional-evidence';art.mkdir(mode=0o700)
cl=ctypes.CDLL(None,use_errno=True).clonefile
base=B/'old-evidence';ds={};ws={}
for lane in ['source','core','rooms','context','remainder','auxiliary']:
 for line in (A/(lane+'.jsonl')).open():
  v=json.loads(line);n=v['path']
  if n.startswith(root+'/workspace/'):ws[n]=v
  elif n.startswith('starcraft-tmg-level3/') and not n.startswith('starcraft-tmg-level3/build/') and lane=='source':ds[n]=v
for family,rows in [('original-workspace',ws),('frozen-source-salvage',ds)]:
 for v in rows.values():
  for h in v['chunks']:
   src=A/'chunks'/h[:2]/h[2:];dst=base/'chunks'/h[:2]/h[2:]
   if dst.exists():continue
   dst.parent.mkdir(parents=True,exist_ok=True)
   if cl(os.fsencode(src),os.fsencode(dst),0):raise OSError(ctypes.get_errno(),'file clone')
 dump(art/(family+'.manifest.json'),list(rows.values()))
hist=I/'build/systematic-repair-20261110';paths=[hist/'authorized-old-record-cleanup/batch-2-executed.json',hist/'shade-source-and-leader/runtime-before.mjs',hist/'shade-source-and-leader/geometry-before.mjs',hist/'shade-source-and-leader/lifecycle-before.mjs',hist/'shade-source-and-leader/search-before.mjs']
for f in paths:
 if f.exists():
  q=art/f.name
  if cl(os.fsencode(f),os.fsencode(q),0):raise OSError(ctypes.get_errno(),'clone')
k='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-daelaam/room.sqlite'
t=read(paths[0]); dump(art/'nov10-known-gap.json',{'deletedInHistoricReceipt':k in t['deleted'],'source':str(paths[0]),'sourceSha256':hashfile(paths[0]),'path':k,'scope':'Nov 10 report 1; separate from all four Nov 11 source/continuation rooms'})
print('frozen source',len(ds),'workspace',len(ws))
