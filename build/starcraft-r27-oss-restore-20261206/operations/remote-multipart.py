"""Run inside the signed-in Alibaba Cloud Shell. Issue object-bound short-lived requests."""
import json, math, os, sys
from pathlib import Path
import oss2

bucket_name='sc-backup-test-qlrzr029sk'
key='sc-r27-fd35bb94.tar.gpg'
first_key='r27-fd35bb94-00001.part'
first_md5='d872efed35fce12a594b96fffaf98773'
endpoint='https://oss-cn-hangzhou.aliyuncs.com'
total=924061649
first_size=4194304
size=1048576
ttl=21600
os.umask(0o077)
def val(*names): return next((os.environ[n] for n in names if os.environ.get(n)),None)
def run():
    ak=val('ALIBABA_CLOUD_ACCESS_KEY_ID','ALICLOUD_ACCESS_KEY')
    sk=val('ALIBABA_CLOUD_ACCESS_KEY_SECRET','ALICLOUD_SECRET_KEY')
    token=val('ALIBABA_CLOUD_SECURITY_TOKEN','ALICLOUD_SECURITY_TOKEN','ALICLOUD_SESSION_TOKEN','ALICLOUD_STS_TOKEN','ALICLOUD_ACCESS_TOKEN')
    if not ak or not sk: raise RuntimeError('ManagedCredentialUnavailable')
    auth=oss2.StsAuth(ak,sk,token,auth_version='v4') if token else oss2.AuthV4(ak,sk)
    bucket=oss2.Bucket(auth,endpoint,bucket_name,region='cn-hangzhou')
    pilot=bucket.head_object(first_key)
    assert pilot.content_length==first_size and pilot.etag.lower()==first_md5
    print('R27-PILOT-MATCH',flush=True)
    state=Path('r27-upload-session.json')
    if bucket.object_exists(key): raise RuntimeError('DestinationAlreadyExists')
    if state.exists():
        upload_id=json.loads(state.read_text())['uploadId']
    elif len(sys.argv)==2:
        upload_id=sys.argv[1];state.write_text(json.dumps({'uploadId':upload_id}))
    else:
        upload_id=bucket.init_multipart_upload(key,headers={'x-oss-object-acl':'private','Content-Type':'application/octet-stream'}).upload_id
        state.write_text(json.dumps({'uploadId':upload_id}))
    found={row.part_number:row for row in oss2.PartIterator(bucket,key,upload_id)}
    if 1 not in found:
        bucket.upload_part_copy(bucket_name,first_key,(0,first_size-1),key,upload_id,1)
    parts={str(row.part_number):{'etag':row.etag,'size':row.size} for row in oss2.PartIterator(bucket,key,upload_id)}
    assert parts['1']['size']==first_size and parts['1']['etag'].lower()==first_md5
    count=1+math.ceil((total-first_size)/size)
    def sign(method,params=None):
        return bucket.sign_url(method,key,ttl,params=params or {})
    tickets={'version':1,'bucket':bucket_name,'key':key,'uploadId':upload_id,'total':total,'partBytes':size,'firstBytes':first_size,'count':count,'saved':parts,'put':{str(i):sign('PUT',{'uploadId':upload_id,'partNumber':str(i)}) for i in range(2,count+1) if str(i) not in parts},'complete':sign('POST',{'uploadId':upload_id}),'get':sign('GET'),'head':sign('HEAD')}
    Path('r27-object-tickets.json').write_text(json.dumps(tickets,separators=(',',':')))
    print('R27-TICKETS-READY',count,len(parts),flush=True)
try: run()
except Exception as e:
    print('R27-SIGN-ERROR',type(e).__name__,getattr(e,'status',''),getattr(e,'code',''),flush=True)
    sys.exit(1)
