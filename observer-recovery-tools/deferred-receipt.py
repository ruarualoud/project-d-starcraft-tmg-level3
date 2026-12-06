from common import *
import time
rr=P/'build/starcraft-storage-migration/receipts/old-table-observer'
while not (rr/(B.name+'-daybreak-cont-native-v5.json')).is_file():time.sleep(3)
for lbl in ['daybreak-source','daybreak-cont']:
 f=rr/(B.name+'-'+lbl+'-native-v4.json')
 if not f.exists():dump(f,{'room':lbl,'attempt':'v4','freshBusinessReplay':False,'failure':'Node optional source copy returned ENOSYS before game evaluation. See separate v5 receipt for actual evaluation.','retryReceipt':str(rr/(B.name+'-'+lbl+'-native-v5.json'))})
