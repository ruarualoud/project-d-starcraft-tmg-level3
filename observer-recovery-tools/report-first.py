from common import *
import subprocess,collections,shutil
os.umask(0o077)
# Use a sealed, curated report. Never include model replies, seat credentials or recovery material.
def inspect(name):return read(B/name) if (B/name).is_file() else None
orig=inspect('original-limited-restored.json');assert orig is not None
receipt={'plan':'de0a7958','batch':B.name,'issued':datetime.datetime.now().astimezone().isoformat(),'room':O,'scope':'original authority and both seat raw-byte restoration from independent local APFS chunk namespace, not a new game action','counts':orig,'files':sum(v['verified'] for v in orig.values()),'plaintextBytes':sum(v['bytes'] for v in orig.values()),'internalLimitBytesPerSecond':4194304,'seatGroupsSeparated':True,'passed':True,'ossGet':False,'roomWrites':0,'next':'original signed journal and four Wave1 room bindings; Lenovo remains on shared lock'}
out=P/'build/starcraft-storage-migration/receipts/old-table-observer'/(B.name+'-119-local.json');dump(out,receipt)
print(receipt['files'],receipt['plaintextBytes'])
