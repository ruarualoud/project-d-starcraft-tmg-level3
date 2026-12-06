from common import *
import subprocess,zlib,gzip
base=B/'old-evidence';ds=read(base/'original-legality.manifest.json')
record=next(v for v in ds if v['path'].endswith('r4-native-state.json.gz'))
raw=b''.join(zlib.decompress((base/'chunks'/h[:2]/h[2:]).read_bytes()) for h in record['chunks'])
assert hashlib.sha256(raw).hexdigest()==record['sha'];saved=json.loads(gzip.decompress(raw));head=read(B/'original-chain.json')['heads'][4]
assert saved['roomId']==O and saved['stateHash']==head['stateHash']
prog="import {hashStarcraftTmgContract as hash} from './starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';import fs from 'node:fs';console.log(hash(JSON.parse(fs.readFileSync(0,'utf8'))));"
r=subprocess.run(['node','--input-type=module','-e',prog],input=json.dumps(saved['state'],separators=(',',':')).encode(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True)
assert r.stdout.decode().strip()==head['stateHash']
dump(B/'official-r4.json',{'roomId':O,'revision':4,'stateHash':head['stateHash'],'journalHash':head['journalHash'],'compressedArchiveSha256':record['sha'],'firstKnownInvalid':5,'recomputedNativeHash':True})
