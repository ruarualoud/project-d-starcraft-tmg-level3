"""Private Hub checkpoint transport for the archived replay experiment."""
import base64
import hashlib
import json
import os
import re
import time
from urllib import error, parse, request

def encode(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':')).encode()

def digest(data):
    return hashlib.sha256(data).hexdigest()

class SafeRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = parse.urlsplit(newurl)
        if u.scheme != 'https' or not (u.hostname == 'huggingface.co' or (u.hostname or '').endswith(('.huggingface.co', '.hf.co'))):
            raise ValueError('unexpected redirect destination')
        r = super().redirect_request(req, fp, code, msg, headers, newurl)
        if r and u.hostname != 'huggingface.co':
            r.remove_header('Authorization')
        return r

class Hub:
    def __init__(self, repo, scope, lane):
        if repo != 'rualoud/starcraftai' or lane not in ('A','B') or not re.fullmatch(r'[A-Za-z0-9_-]{5,80}',scope):
            raise ValueError('invalid benchmark target')
        self.repo = repo
        self.scope = 'experiments/old-room-phase1/'+scope
        self.lane = lane
        self.token = os.environ.get('HF_TOKEN') or os.environ.get('HF_token') or os.environ.get('HUGGING_FACE_HUB_TOKEN')
        if not self.token:
            raise ValueError('HF_TOKEN missing')
        self.http = request.build_opener(SafeRedirect())

    def get(self, path, data=None):
        headers = {'User-Agent':'project-d-old-room-replay/1.0','Authorization':'Bearer '+self.token}
        if data is not None: headers['Content-Type']='application/x-ndjson'
        req=request.Request('https://huggingface.co/'+path,headers=headers,data=data)
        with self.http.open(req,timeout=75) as response:
            return response.read()

    def head(self):
        info=json.loads(self.get('api/datasets/'+self.repo+'/revision/main'))
        if info.get('private') is not True or info.get('id')!=self.repo:
            raise ValueError('target dataset must be private and match expected identity')
        rev=info['sha']
        if not re.fullmatch('[0-9a-f]{40}',rev): raise ValueError('invalid Hub commit')
        return rev

    def file(self, commit, path):
        try: return self.get(f'datasets/{self.repo}/resolve/{commit}/{path}')
        except error.HTTPError as e:
            if e.code==404 and e.headers.get('X-Error-Code','') in ('EntryNotFound','RemoteEntryNotFound'): return None
            raise

    def paths(self, revision):
        if not 31<=revision<=42: raise ValueError('invalid revision')
        return self.scope+f'/states/r{revision}.json', self.scope+f'/receipts/{self.lane}/r{revision}.json'

    def restore(self, revision, commit):
        path,mark=self.paths(revision)
        entry=json.loads(self.file(commit,mark))
        body=json.loads(self.file(commit,path))
        raw=base64.b64decode(body['gzipBase64'],validate=True)
        if entry['revision']!=revision or body['checkpointHash']!=entry['checkpointHash'] or digest(raw)!=body['blobSha256']:
            raise ValueError('checkpoint readback integrity mismatch')
        return raw, entry

    def save(self,row,raw):
        if digest(raw)!=row['blobSha256']: raise ValueError('local checkpoint changed')
        identity={k:row[k] for k in ('revision','stateHash','journalHash','checkpointHash')}
        statepath,mark=self.paths(row['revision'])
        own=encode(identity)
        content=encode(dict(identity,blobSha256=digest(raw),gzipBase64=base64.b64encode(raw).decode()))
        for attempt in range(8):
            try:
                parent=self.head()
                old=self.file(parent,mark)
                if old is not None:
                    if json.loads(old)!=identity: raise ValueError('refusing to overwrite another checkpoint')
                    restored,entry=self.restore(row['revision'],parent)
                    if entry!=identity: raise ValueError('idempotent readback mismatch')
                    return parent,False
                previous=self.file(parent,statepath)
                ops=[]
                if previous is None:
                    ops.append((statepath,content))
                else:
                    blob=json.loads(previous)
                    if any(blob[k]!=v for k,v in identity.items()) or digest(base64.b64decode(blob['gzipBase64'],validate=True))!=blob['blobSha256']:
                        raise ValueError('shared state collision')
                ops.append((mark,own))
                lines=[{'key':'header','value':{'summary':f'Archive benchmark {self.lane} r{row["revision"]}','parentCommit':parent}}]
                lines.extend({'key':'file','value':{'content':base64.b64encode(data).decode(),'path':path,'encoding':'base64'}} for path,data in ops)
                res=json.loads(self.get('api/datasets/'+self.repo+'/commit/main',b'\n'.join(map(encode,lines))+b'\n'))
                oid=res['commitOid']
                if not re.fullmatch('[0-9a-f]{40}',oid): raise ValueError('missing commit OID')
                restored,entry=self.restore(row['revision'],oid)
                if entry!=identity: raise ValueError('committed identity mismatch')
                return oid,True
            except error.HTTPError as e:
                if e.code not in (409,412,429,500,502,503,504): raise
            except (error.URLError, TimeoutError):
                pass
            time.sleep(min(0.4*2**attempt,5))
        raise RuntimeError('Hub retry budget exhausted')

