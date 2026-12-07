"""One-time setup in the authenticated Hangzhou Cloud Shell."""
import base64
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import unquote

ROLE = 'ppo-oss-archive-signer'
POLICY = 'ppo-archive-v1'
REGION = 'cn-hangzhou'
ROOT = 'starcraft/v1/ppo/'
CONFIG = ROOT + 'control/config'
LEASE = ROOT + 'control/lease'
INBOX = ROOT + 'control/inbox'
SUBJECT = 'repo:ruarualoud@38646339/project-d-starcraft-tmg-level3@1349320053:ref:refs/heads/codex/ppo-oss-signer'

def encode(raw):
    return base64.urlsafe_b64encode(raw).decode().rstrip('=')

def assert_ok(value, reason):
    if not value:
        raise ValueError(reason)

class ProviderError(Exception):
    pass

def ram(action, service='ram', **params):
    command = ['aliyun', service, action, '--region', REGION]
    for k, v in params.items():
        command.extend(['--' + k, str(v)])
    proc = subprocess.run(command, capture_output=True, text=True, timeout=30)
    if proc.returncode:
        code = re.search(r'(?:ErrorCode|Code):\s*([A-Za-z0-9_.-]+)', proc.stderr + proc.stdout)
        raise ProviderError(action + ':' + (code[1] if code else 'unclassified'))
    return json.loads(proc.stdout or '{}')

def optional(action, **params):
    try:
        return ram(action, **params)
    except ProviderError as e:
        if any(code in str(e) for code in ('EntityNotExist','RoleNotExist','PolicyNotExist')):
            return None
        raise

def document(value):
    return json.loads(unquote(value)) if isinstance(value, str) else value

def normalize(value):
    if isinstance(value, dict):
        return {k: normalize(v) for k,v in value.items()}
    if isinstance(value, list):
        return sorted((normalize(v) for v in value), key=lambda v:json.dumps(v,sort_keys=True))
    return value

def ensure_role(account, bucket):
    provider = 'acs:ram::' + account + ':oidc-provider/wave3-github-oidc'
    trust = {'Version':'1','Statement':[{'Effect':'Allow','Action':'sts:AssumeRole','Principal':{'Federated':[provider]},
             'Condition':{'StringEquals':{'oidc:iss':['https://token.actions.githubusercontent.com'],
             'oidc:aud':['sts.aliyuncs.com'],'oidc:sub':[SUBJECT]}}}]}
    if not optional('GetRole', RoleName=ROLE):
        ram('CreateRole', RoleName=ROLE, AssumeRolePolicyDocument=json.dumps(trust), MaxSessionDuration=3600,
            Description='StarCraft PPO background archive signing')
    role = ram('GetRole', RoleName=ROLE)['Role']
    actual = document(role['AssumeRolePolicyDocument'])
    # RAM may serialize a single string in place of its one-element array.
    def singleton_lists(x):
        if isinstance(x,list):
            return singleton_lists(x[0]) if len(x)==1 else [singleton_lists(y) for y in x]
        if isinstance(x,dict):
            return {k:singleton_lists(v) for k,v in x.items()}
        return x
    assert_ok(role['Arn']=='acs:ram::'+account+':role/'+ROLE and singleton_lists(actual)==singleton_lists(trust),'role-trust-mismatch')
    resource = 'acs:oss:*:*:' + bucket + '/'
    policy = {'Version':'1','Statement':[
        {'Effect':'Allow','Action':['oss:GetObject'],'Resource':[resource+CONFIG]},
        {'Effect':'Allow','Action':['oss:GetObject','oss:PutObject'],'Resource':[resource+LEASE,resource+INBOX,resource+ROOT+'objects/*']},
        {'Effect':'Allow','Action':['ram:GetPolicyVersion'],'Resource':['acs:ram:*:'+account+':policy/'+POLICY]}]}
    if not optional('GetPolicy', PolicyType='Custom', PolicyName=POLICY):
        ram('CreatePolicy', PolicyName=POLICY, PolicyDocument=json.dumps(policy))
    stored = ram('GetPolicy',PolicyName=POLICY,PolicyType='Custom')['Policy']
    version = ram('GetPolicyVersion',PolicyName=POLICY,PolicyType='Custom',VersionId=stored['DefaultVersion'])['PolicyVersion']
    assert_ok(version['VersionId']=='v1' and normalize(document(version['PolicyDocument']))==normalize(policy),'policy-scope-mismatch')
    entries = ram('ListPoliciesForRole',RoleName=ROLE)['Policies']['Policy']
    assert_ok(all(e['PolicyType']=='Custom' and e['PolicyName']==POLICY for e in entries),'unexpected-role-permission')
    entities=ram('ListEntitiesForPolicy',PolicyName=POLICY,PolicyType='Custom')
    assert_ok(not entities.get('Users',{}).get('User') and not entities.get('Groups',{}).get('Group')
              and all(r['RoleName']==ROLE for r in entities.get('Roles',{}).get('Role',[])),'unexpected-policy-attachment')
    if not entries:
        ram('AttachPolicyToRole',RoleName=ROLE,PolicyType='Custom',PolicyName=POLICY)
    for _ in range(8):
        if ram('ListPoliciesForRole',RoleName=ROLE)['Policies']['Policy']: break
        time.sleep(1)
    else: raise ValueError('role-attachment-not-visible')

def bucket_client(name, account):
    import oss2
    def env(*keys): return next((os.environ[k] for k in keys if os.environ.get(k)),None)
    ak=env('ALIBABA_CLOUD_ACCESS_KEY_ID','ALICLOUD_ACCESS_KEY')
    sk=env('ALIBABA_CLOUD_ACCESS_KEY_SECRET','ALICLOUD_SECRET_KEY')
    st=env('ALIBABA_CLOUD_SECURITY_TOKEN','ALICLOUD_SECURITY_TOKEN','ALICLOUD_SESSION_TOKEN','ALICLOUD_STS_TOKEN','ALICLOUD_ACCESS_TOKEN')
    assert_ok(ak and sk,'cloudshell-provider-session-missing')
    auth=oss2.StsAuth(ak,sk,st,auth_version='v4') if st else oss2.AuthV4(ak,sk)
    bucket=oss2.Bucket(auth,'https://oss-cn-hangzhou.aliyuncs.com',name,region=REGION,connect_timeout=12)
    assert_ok(str(bucket.get_bucket_info().owner.id)==account and bucket.get_bucket_acl().acl=='private','private-bucket-identity-mismatch')
    return bucket

def put_initial(bucket,key,meta):
    import oss2
    try:
        bucket.put_object(key,b'',headers={**meta,'x-oss-forbid-overwrite':'true','Cache-Control':'no-store'})
    except oss2.exceptions.ServerError as exc:
        if exc.status!=409: raise
    headers=bucket.head_object(key).headers
    assert_ok(int(headers['Content-Length'])==0 and all(headers.get(k)==v for k,v in meta.items()),'initial-control-conflict')
    return headers.get('x-oss-request-id')

def seal(public_x,payload):
    from cryptography.hazmat.primitives import hashes,serialization
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey,X25519PublicKey
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    priv=X25519PrivateKey.generate()
    peer=X25519PublicKey.from_public_bytes(base64.urlsafe_b64decode(public_x+'='))
    key=HKDF(algorithm=hashes.SHA256(),length=32,salt=b'',info=b'PPO archive work order v1').derive(priv.exchange(peer))
    nonce=os.urandom(12)
    return {'v':1,'epk':encode(priv.public_key().public_bytes(serialization.Encoding.Raw,serialization.PublicFormat.Raw)),
            'nonce':encode(nonce),'ciphertext':encode(AESGCM(key).encrypt(nonce,json.dumps(payload,separators=(',',':')).encode(),None))}

def configure(seed):
    account='1292101266403072'
    assert_ok(ram('GetCallerIdentity','sts')['AccountId']==account,'account-mismatch')
    bucket=bucket_client(seed['bucket'],account)
    config=seed['config']
    assert_ok(config['schema']=='ppo.archive-config.v1' and len(config['initial'])==2,'initial-scope-mismatch')
    ensure_role(account,seed['bucket'])
    encoded=encode(gzip.compress(json.dumps(config,separators=(',',':')).encode(),mtime=0))
    setup=put_initial(bucket,CONFIG,{'x-oss-meta-ppo-config':encoded})
    # Any previous active lease is maintained by the signer, never replaced during bootstrap.
    import oss2
    try: bucket.head_object(LEASE)
    except oss2.exceptions.ServerError as exc:
        if exc.status!=404: raise
        put_initial(bucket,LEASE,{'x-oss-meta-ppo-channel':'v1'})
    import requests
    url=bucket.sign_url('HEAD',LEASE,3300,slash_safe=True)
    check=requests.head(url,timeout=15,allow_redirects=False)
    verified=check.status_code==200 and check.headers.get('x-oss-meta-ppo-channel')=='v1'
    return_status=check.status_code
    return {'result':'verified','configuredRole':ROLE,'policy':POLICY,'configurationHead':setup,'pollProbeStatus':return_status,'pollProbeVerified':verified,
            'sealed':seal(config['recipientX'],{'format':'ppo.oss-bootstrap.v1','poll':url,'key':LEASE})}

if __name__=='__main__':
    try: out=configure(json.loads(Path('seed.json').read_text()))
    except Exception as exc:
        out={'result':'failed','errorType':type(exc).__name__,
             'error':str(exc) if isinstance(exc,(ProviderError,ValueError)) and re.fullmatch(r'[A-Za-z0-9_.:-]{1,100}',str(exc)) else '',
             'line':__import__('traceback').extract_tb(exc.__traceback__)[-1].lineno}
    data=gzip.compress(json.dumps(out,separators=(',',':')).encode())
    assert len(data)<16384
    Path(sys.argv[1]).write_bytes(data.ljust(16384,b'\0'))
