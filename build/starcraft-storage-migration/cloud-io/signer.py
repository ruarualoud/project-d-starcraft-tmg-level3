# Execute inside the authenticated Alibaba Cloud Shell.
import base64,gzip,hashlib,json,math,os,re,sys
from pathlib import Path
import oss2
os.umask(0o077)
def env(*names):return next((os.environ[x] for x in names if os.environ.get(x)),None)
def main():
 version,jobs=sys.argv[1],json.loads(gzip.decompress(base64.b64decode(sys.argv[2])))
 assert re.fullmatch('scm[a-z0-9]+',version) and len(jobs)<=80
 ak=env('ALIBABA_CLOUD_ACCESS_KEY_ID','ALICLOUD_ACCESS_KEY');sk=env('ALIBABA_CLOUD_ACCESS_KEY_SECRET','ALICLOUD_SECRET_KEY');tok=env('ALIBABA_CLOUD_SECURITY_TOKEN','ALICLOUD_SECURITY_TOKEN','ALICLOUD_SESSION_TOKEN','ALICLOUD_STS_TOKEN','ALICLOUD_ACCESS_TOKEN')
 if not ak or not sk:raise ValueError('CloudShellCredentialUnavailable')
 auth=oss2.StsAuth(ak,sk,tok,auth_version='v4') if tok else oss2.AuthV4(ak,sk)
 bucket='sc-backup-test-qlrzr029sk';b=oss2.Bucket(auth,'https://oss-cn-hangzhou.aliyuncs.com',bucket,region='cn-hangzhou')
 out={};step=1024*1024
 for sha,item in jobs.items():
  assert re.fullmatch('[0-9a-f]{64}',sha)
  size,key=item if isinstance(item,list) else (item,'starcraft/v1/objects/'+sha)
  assert 0<size<1024**3 and (key=='starcraft/v1/objects/'+sha or re.fullmatch(r'starcraft/v1/manifests/(ai-new|old-table-observer|ppo|search|wave3|wave4-web)/[a-zA-Z0-9_-]+/'+sha+r'[.]json[.]gpg',key))
  def sign(method,params=None,headers=None):return b.sign_url(method,key,3600,params=params or {},headers=headers or {})
  j={'key':key,'size':size,'get':sign('GET'),'head':sign('HEAD')}
  if b.object_exists(key):
   meta=b.head_object(key);assert meta.content_length==size;j['exists']=True
  elif size<=step:
   j['put']=sign('PUT',headers={'x-oss-forbid-overwrite':'true','Content-Type':'application/octet-stream'})
  else:
   state=Path('scm-'+sha+'.upload')
   if state.exists():uid=state.read_text()
   else:
    uid=b.init_multipart_upload(key,headers={'x-oss-object-acl':'private','Content-Type':'application/octet-stream'}).upload_id;state.write_text(uid)
   j['uploadId']=uid;j['partBytes']=step
   j['saved']={str(p.part_number):[p.etag,p.size] for p in oss2.PartIterator(b,key,uid)}
   j['parts']={str(i):sign('PUT',{'uploadId':uid,'partNumber':str(i)}) for i in range(1,math.ceil(size/step)+1) if str(i) not in j['saved']}
   j['complete']=sign('POST',{'uploadId':uid},headers={'x-oss-forbid-overwrite':'true','Content-Type':'application/xml'})
  out[sha]=j
 raw=gzip.compress(json.dumps(out,separators=(',',':')).encode());capsule=Path(version+'.json.gz');capsule.write_bytes(raw)
 print('SCM_SIGNED',version,len(out),len(raw),flush=True)
if __name__=='__main__':
 try:main()
 except Exception as e:print('SCM_ERROR',type(e).__name__,[(z.name,z.lineno) for z in __import__('traceback').extract_tb(e.__traceback__)[-4:]],getattr(e,'code',''),getattr(e,'status',''));sys.exit(1)
