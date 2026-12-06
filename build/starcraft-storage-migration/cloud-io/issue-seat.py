from pathlib import Path as P
import json,gzip,sys,os,datetime
os.umask(0o077)
d=P(__file__).resolve().parent;m=d.parent;b,seat=sys.argv[1:3];idx=json.loads((d/(b+'-index.json')).read_bytes());tickets=json.loads(gzip.decompress((d/(b+'.json.gz')).read_bytes()));assert set(tickets)==set(idx) and len(idx)>0 and all(P(k).parent.name==seat for k in idx.values())
a=[]
for h,p in idx.items():
 data=json.loads(P(p).read_bytes());assert tickets[h]['key']==(data.get('objectKey') or 'starcraft/v1/objects/'+h);a.append(data['batch'])
f=m/'receipts'/seat/(b+'-scoped.json');f.write_text(json.dumps({'issued':datetime.datetime.now().astimezone().isoformat(),'owner':seat,'batches':a,'command':'python3 build/starcraft-storage-migration/cloud-io/transfer.py '+b+' '+seat,'singleOwner':True,'readback':'独立 GET、内容哈希与成员／原生恢复验收分开。文件清单须在对应成员验回后才能发布。','expiry':'单对象工单从阿里云签发起一小时，超时请续签并复用分片。'},ensure_ascii=False,indent=2))
print('scoped jobs',seat,len(a))
