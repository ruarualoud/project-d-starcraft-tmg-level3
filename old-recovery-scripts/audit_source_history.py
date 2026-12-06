from audit_preserved import *
from collections import defaultdict
import re
raws=defaultdict(list)
for f in (out/'history').glob('*.jsonl'):
 for line in f.open():
  d=json.loads(line)
  if d['turn']=='01a23cbe-d892-7a01-b1b4-7fb8472492c2':raws[Path(d['path']).name].append(d)
core={Path(d['path']).name:d for d in map(json.loads,(dest/'core.jsonl').read_text().splitlines())}
def apply(s,patch,reverse=False):
 lines=patch.splitlines(True); starts=[i for i,x in enumerate(lines) if x.startswith('@@ ')]+[len(lines)]
 for l,r in reversed(list(zip(starts,starts[1:]))):
  m=re.match(r'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@',lines[l]);assert m
  ctx=lines[l+1:r]
  a=''.join(v[1:] for v in ctx if v.startswith((' ','-')))
  b=''.join(v[1:] for v in ctx if v.startswith((' ','+')))
  if reverse:a,b=b,a
  pos=max(0,int(m.group(3 if reverse else 1))-1)
  offset=sum(map(len,s.splitlines(True)[:pos]))
  if s[offset:offset+len(a)]!=a:
   if s.count(a)!=1:raise ValueError('ambiguous or different hunk')
   offset=s.index(a)
  s=s[:offset]+b+s[offset+len(a):]
 return s
report={}
for name,records in raws.items():
 rs=sorted(records,key=lambda d:d['index']);actual=bytes(restore(core[name])).decode()
 edits=[d['diff']['text'] for d in rs if d.get('kind',{}).get('type')=='update' and not d['diff']['truncated']]
 seed=next((d.get('content',d.get('diff',{}).get('text')) for d in rs if d['type']=='source-read' or d.get('kind',{}).get('type')=='add'),None)
 try:
  if seed is not None:
   s=seed
   for p in edits:s=apply(s,p)
   match=s==actual;status='full bytes' if match else 'source differs'
   if not match and s.rstrip('\n')==actual.rstrip('\n'):status='only terminal newline differs'
   if not match:
    hist=dest/'from-history';hist.mkdir(mode=0o700,exist_ok=True);(hist/name).write_text(s)
  else:
   s=actual
   for p in reversed(edits):s=apply(s,p,True)
   for p in edits:s=apply(s,p)
   status='all retained hunks matched' if s==actual else 'roundtrip differs'
 except Exception as e:status='unverified: '+str(e)
 report[name]={'result':status,'edits':len(edits),'sha256':core[name]['sha']}
print(json.dumps(report));(dest/'audit-source-history.json').write_text(json.dumps(report,indent=1))
