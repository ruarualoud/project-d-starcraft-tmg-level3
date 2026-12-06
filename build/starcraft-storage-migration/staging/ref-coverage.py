import json, pathlib,subprocess,collections
p=pathlib.Path('starcraft-tmg-level3');r=pathlib.Path('build/starcraft-storage-migration/receipts/ai-new')
def g(*args,stdin=None):return subprocess.check_output(['git','-C',str(p),*args],input=stdin)
remote={row.split()[1]:row.split()[0] for row in g('ls-remote','--heads','origin').decode().splitlines()}
local={row.split()[1]:row.split()[0] for row in g('for-each-ref','--format=%(objectname) %(refname:short)','refs/heads').decode().splitlines()}
hexes=set(remote.values());checked=g('cat-file','--batch-check=%(objectname) %(objecttype)',stdin=('\n'.join(sorted(hexes))+'\n').encode()).decode().splitlines()
remote_known={z.split()[0] for z in checked if z.endswith(' commit')};excluded=''.join('^'+x+'\n' for x in remote_known)
pending=set(g('rev-list','--stdin',stdin=('\n'.join(local.values())+'\n'+excluded).encode()).decode().splitlines())
tips={n:h for n,h in local.items() if h in pending};objects=g('rev-list','--objects','--stdin',stdin=('\n'.join(pending)+'\n'+excluded).encode()).decode().splitlines() if pending else []
objects={row.split(' ',1)[0]:row.partition(' ')[2] for row in objects}
checks=g('cat-file','--batch-check=%(objectname) %(objecttype) %(objectsize)',stdin=('\n'.join(objects)+'\n').encode()).decode().splitlines() if objects else []
types=collections.Counter();hold=[]
for row in checks:
 h,k,s=row.split(); name=objects[h]
 if k!='blob':continue
 types[pathlib.Path(name).suffix]+=int(s)
 if any(x in name.lower() for x in ('.sqlite','.zip','.jsonl','.env','private.json','passphrase','ticket.json','.tar.gz','raw-response')) or int(s)>20_000_000:hold.append([name,int(s),h])
j={'localBranches':local,'upstreamCount':len(remote),'knownRemoteHeads':len(remote_known),'pendingCommits':sorted(pending),'pendingTips':tips,'newBlobBytesBySuffix':dict(types),'needsReview':hold}
(r/'repository-ref-coverage.json').write_text(json.dumps(j,indent=2));print('branches',len(local),'pendingCommits',len(pending),'pendingTips',len(tips),'review items',len(hold),'blob bytes',sum(types.values()));print([(name[:100],n) for name,n,_ in hold][:12])
