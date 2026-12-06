from audit_preserved import *
import base64
records={}
for lane in ['rooms','primary-seats']:
 for l in (dest/(lane+'.jsonl')).open():
  try:d=json.loads(l);records[d['path']]=d
  except ValueError:pass
js="""import {createInterface} from 'node:readline';import {hashStarcraftTmgContract as h} from '../../starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';
for await(const l of createInterface({input:process.stdin})){try{let {x,key,v}=JSON.parse(l);let a=x[key];delete x[key];console.log(a===v&&h(x)===v?'ok':'hash_mismatch')}catch{console.log('invalid')}}"""
pr=sp.Popen(['node','--input-type=module','-e',js],stdin=sp.PIPE,stdout=sp.PIPE,cwd=out,text=True)
def test(x,key,v):
 pr.stdin.write(json.dumps(dict(x=x,key=key,v=v))+'\n');pr.stdin.flush();return pr.stdout.readline().strip()=='ok'
res={}
for n,row in records.items():
 if not n.endswith('/live-decisions.sqlite') or not re.search('/rooms/authored-[0-9a-f]{40}/player[12]/',n):continue
 room=Path(n).parent.parent.name;seat=Path(n).parent.name;prefix=n[:-len('live-decisions.sqlite')]
 rep={};res[room+'/'+seat]=rep;issues=[]
 def getdb(n):
  return snapshot(restore(records[n]),restore(records[n+'-wal']) if n+'-wal' in records else None,{})
 try:
  con=getdb(n)
  outer=json.loads(con.execute('select record_json from sc_live_decision_records').fetchone()[0]);con.close()
  v=json.loads(gzip.decompress(base64.b64decode(outer['payload']))) if outer.get('encoding')=='gzip-base64' else outer
  for c in v['decisions'].values():
   if set(c.get('attemptKeys',[]))-set(c.get('attempts',{})):issues.append('missing retained attempt')
  expected={a['promptArtifactHash'] for c in v['decisions'].values() for a in c.get('attempts',{}).values() if a.get('promptArtifactHash')}
  promptRows=[d for k,d in records.items() if k.startswith(prefix) and k.endswith('.prompt.json')]
  good=set()
  for d in promptRows:
   k=Path(d['path']).name.split('.')[0]
   try:
    if test(json.loads(restore(d)),'promptArtifactHash',k):good.add(k)
    else:issues.append('bad prompt hash '+k[:12])
   except Exception as e:issues.append('bad prompt bytes '+k[:12])
  rep.update(decisions=len(v['decisions']),referencedPrompts=len(expected),promptsVerified=len(good),referencedMissing=len(expected-good))
 except Exception as e:issues.append('live: '+str(e)[:90])
 try:
  con=getdb(prefix+'provider-attempts.sqlite')
  count=0;previous={}
  for bid,seq,eventHash,prevHash,encoded in con.execute('select budget_id,sequence,event_hash,previous_event_hash,event_json from sc_provider_attempt_audit order by budget_id,sequence'):
   value=json.loads(encoded);p=previous.get(bid,(0,None))
   if (seq,prevHash)!=(p[0]+1,p[1]) or (value.get('sequence'),value.get('previousEventHash'),value.get('budgetId'))!=(seq,prevHash,bid) or not test(value,'eventHash',eventHash):raise ValueError('audit event chain mismatch at '+str(seq))
   previous[bid]=(seq,eventHash);count+=1
  rep.update(providerAuditEvents=count,verifiedBudgets=len(previous));con.close()
 except Exception as e:issues.append('provider: '+str(e)[:90])
 rep['issues']=issues
 print(room[9:17],seat,rep,flush=True)
pr.stdin.close();pr.wait()
(dest/'audit-seat-payloads.json').write_text(json.dumps(res,indent=1))
