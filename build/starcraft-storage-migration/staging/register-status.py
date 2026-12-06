from pathlib import Path
import datetime,json,os
m=Path(__file__).resolve().parents[1];r=m/'receipts';out=[]
for req in sorted((m/'intake').glob('*/*.request.json')):
 data=json.loads(req.read_bytes());owner=data.get('seat',req.parent.name);batch=data.get('batch',req.stem)
 row={'seat':owner,'batch':batch,'cipherBytes':data.get('bytes'),'objectKey':data.get('objectKey') or 'starcraft/v1/objects/'+str(data.get('sha256') or data.get('cipherSHA256') or data.get('cipherSha256'))}
 get=r/owner/(batch+'.oss-get.json');decrypt=r/owner/(batch+'.oss-restored.json');separate=r/owner/(batch+'.decrypted.json')
 row['independentGet']=get.exists()
 if get.exists():
  j=json.loads(get.read_bytes());assert j['fullIndependentGET'] and j['bytes']==row['cipherBytes'];row['etag']=j['etag']
 row['independentDecrypt']=get.exists() and (decrypt.exists() or separate.exists())
 out.append(row)
v=os.statvfs(m);f=r/'transfer-register.json';temp=f.with_suffix('.tmp')
temp.write_text(json.dumps({'asOf':datetime.datetime.now().astimezone().isoformat(),'availableBytes':v.f_bavail*v.f_frsize,'registeredBatches':len(out),'verifiedObjects':sum(row['independentGet'] for row in out),'verifiedCipherBytes':sum(row['cipherBytes'] or 0 for row in out if row['independentGet']),'batches':out},ensure_ascii=False,indent=2));os.replace(temp,f)
