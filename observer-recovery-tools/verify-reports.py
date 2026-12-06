from common import *
import subprocess,re,urllib.parse
from html.parser import HTMLParser
from PIL import Image
import collections
class Links(HTMLParser):
 def __init__(self):super().__init__();self.urls=[]
 def handle_starttag(self,tag,attrs):
  for k,v in attrs:
   if k in ['href','src'] and v:self.urls.append(v)
def local(f,u):
 if u.startswith(('#','http:','https:','data:','javascript:','//')):return None
 v=Path(urllib.parse.unquote(urllib.parse.urlsplit(u).path))
 return W/v.relative_to(I) if v.is_absolute() else (f.parent/v).resolve()
proof={};seen={}; pdf=[];entries=[]; htmls={};bindings={}
os.umask(0o077)
for rel in reports:
 d=W/rel
 for f in d.glob('*.pdf'):
  info=subprocess.check_output(['pdfinfo',str(f)],text=True)
  pages=int(re.search(r'^Pages:\s+(\d+)',info,re.M)[1])
  subprocess.run(['pdftoppm','-scale-to','96',str(f)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
  pdf.append({'path':str(f.relative_to(W)),'pagesRendered':pages,'sha256':hashfile(f)})
 for f in d.glob('*.html'):
  if f.name.endswith('.restored.html'):continue
  s=f.read_text();p=Links();p.feed(s);matched=[]
  for u in p.urls:
   t=local(f,u)
   if t is None:continue
   assert t.is_relative_to(W) and t.is_file(),(f.name,t.name)
   if t.suffix.lower() in ('.png','.jpeg','.jpg'):
    if t not in seen:
     with Image.open(t) as im:im.verify()
     seen[t]=hashfile(t)
    matched.append(t)
  # portable entry points beside original HTML; archived originals retain their original bytes.
  q=f.with_name(f.stem+'.restored.html');h=s
  for u in set(p.urls):
   t=local(f,u)
   if t is not None and (u.startswith('file:') or u.startswith('/')):
    h=h.replace(u,urllib.parse.quote(os.path.relpath(t,q.parent),safe='/'))
  if q.exists():assert q.read_text()==h
  else:
   with q.open('x') as out:out.write(h)
  parsed=Links();parsed.feed(q.read_text())
  for u in parsed.urls:
   t=local(q,u)
   if t is not None: assert not u.startswith(('file:','/')) and t.is_file()
  htmls[str(f.relative_to(W))]={'references':len(matched),'distinctImages':len(set(matched)),'originalSha256':hashfile(f),'portablePath':str(q.relative_to(W))}
  if f.name=='逐动作记录.html': entries=matched
a=read(W/reports[0]/'战报核对数据.json')
expected=[]
for j,(title,game) in enumerate(a['battles'].items()):
 bydir={}
 for d in [sources[j],forks[j]]:
  with (W/d/'actions.ndjson').open() as src: actions=[json.loads(l) for l in src if l.strip()]
  bydir[d]={v['postStateRevision']:v for v in actions}
 for i,x in enumerate(game['actions']):
  d=sources[j] if i<game['prefixThrough'] else forks[j];assert I/d==Path(x['dir'])
  v=bydir[d][x['revision']];assert v['boardScreenshot']==x['screenshot'] and v['actionType']==x['type'] and v['replayMatchesCurrent'] is True
  expected.append(W/d/x['screenshot'])
 edge=read(W/forks[j]/'fork-receipt.json');v=bydir[sources[j]][edge['sourceStateRevision']]
 assert (edge['sourceStateHash'],edge['sourceJournalHeadHash'])==(v['postStateHash'],v['receiptHash'])
 terminal=read(W/forks[j]/'report.json')['acceptance'];assert terminal['terminal'] and terminal['allAgentReplaysVerified']
 bindings[title]={'source':sources[j],'continuation':forks[j],'sourceDbRevision':edge['sourceCurrentStateRevision'],'retainedThrough':edge['sourceStateRevision'],'forkStateHash':edge['targetStateHash'],'sourceBoundaryHash':edge['sourceStateHash'],'forkFinalRevision':max(bydir[forks[j]]),'forkFinalStateHash':bydir[forks[j]][max(bydir[forks[j]])]['postStateHash'],'includedActions':len(game['actions']),'scores':terminal['finalScores']}
assert len(expected)==len(set(expected))==854
assert set(entries)==set(expected) and len(entries)>=854,(len(entries),len(set(entries)),len(set(expected)-set(entries)))
dump(B/'wave1-images.json',dict(sorted((str(k.relative_to(W)),v) for k,v in seen.items())))
dump(B/'wave1-report-restore.json',{'pdf':pdf,'html':htmls,'cited854':854,'imagesVerified':len(seen),'battles':bindings})
print('PDF',len(pdf),'HTML',len(htmls),'854 images cross-bound; total',len(seen))
