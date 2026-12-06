"""Check only the immutable object named in the issued source-batch ticket."""
import gzip,json,http.client,ssl,urllib.parse as url
from datetime import datetime,timezone
from pathlib import Path
w=Path(__file__).resolve().parent
req=json.loads((w.parent/'intake/ppo/ppo-sources-01.request.json').read_bytes())
with gzip.open(w.parent/'cloud-io/scmdec06a.json.gz','rt') as f:u=url.urlsplit(json.load(f)[req['cipherSha256']]['head'])
host='sc-backup-test-qlrzr029sk.oss-cn-hangzhou.aliyuncs.com'
assert u.scheme=='https' and u.hostname==host and url.unquote(u.path)=='/'+req['objectKey']
c=http.client.HTTPSConnection(host,timeout=20,context=ssl.create_default_context(cafile='/etc/ssl/cert.pem'))
try:
    c.request('HEAD',u.path+'?'+u.query)
    r=c.getresponse()
    assert r.status in (200,404)
    proof=dict(at=datetime.now(timezone.utc).isoformat(),batch=req['batch'],status=r.status,bytes=int(r.getheader('Content-Length') or 0) if r.status==200 else None)
    print(json.dumps(proof));r.read()
finally:c.close()
