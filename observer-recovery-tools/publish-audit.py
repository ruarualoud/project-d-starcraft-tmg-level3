from common import *
import re
os.umask(0o077)
now=datetime.datetime.now().astimezone()
rec=P/'build/starcraft-storage-migration/receipts/old-table-observer'
q=read(B/'wave1-report-restore.json'); cross=read(B/'wave1-cross.json'); heads=read(B/'heads.json');seats=read(B/'separate-seat-audit.json')
ex=read(B/'external-comparison.json');assert ex['matches']==284 and not any(ex[k] for k in ('different','additional','missing','ioErrors'))
old=read(B/'original-chain.json');legal=read(B/'official-r4.json');bindings=read(B/'shared-bindings.json')
prior=read(A/'audit-authority.json');auditSeats=read(A/'audit-seat-payloads.json');g=read(B/'old-evidence/groups.json');img=read(B/'wave1-images.json')
assert old['revision']==20 and legal['stateHash']==old['heads'][4]['stateHash'] and set(cross)=={'Daelaam','Daybreak'} and q['cited854']==854
assert len(heads)==3 and len(seats)==4
assert heads['preparing']['rowRevision']==0 and heads['preparing']['publicBindingHash']!=old['bindingHash'] and heads['preparing']['refereeFingerprint']!=old['refereeFingerprint'] and not heads['preparing']['publicReceiptHeads']
assert heads['restart']['revision']==29 and heads['restart']['id']==R and heads['restart']['stateHash']==next(x['chain']['stateHash'] for x in prior if x.get('room')==R)
rest=read(B/'wave1-snapshot.json');lab=['daelaam-source','daelaam-cont','daybreak-source','daybreak-cont'];yearDay=now.strftime('%Y-%m-%d_%H-%M-%S%z')
lm=lambda p,t:'['+t+'](<'+str(p)+'>)'
def fmtjson(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def md(x):return str(x).replace('|','／').replace('\n',' ')
ph=rec/(B.name+'-result-'+yearDay+'.json')
dest=P/'docs/maintenance/disk-cleanup'/(yearDay+'-observer-protected-paths.md')
checked=[];staged=[];gets=[]
for req in sorted((P/'build/starcraft-storage-migration/intake/old-table-observer').glob(B.name+'-*.request.json')):
 v=read(req);n=v['batch'];gfile=rec/(n+'.oss-get.json');dfile=rec/(n+'.oss-restored.json')
 got=read(gfile) if gfile.exists() else {};dec=read(dfile) if dfile.exists() else {}
 if got: assert got['sha256']==v['sha256'] and got['fullIndependentGET'] and got['downloadedBytes']==v['bytes'];gets.append(n)
 if dec:assert got and dec['sha256']==v['sha256'] and dec['ossGET'] and dec['memberHashesVerified']==v['entries'];checked.append(n)
 staged.append({'category':v.get('category'),'batch':n,'bytes':v['bytes'],'sha256':v['sha256'],'object':got.get('objectKey'),'scheduledContentAddress':'starcraft/v1/objects/'+v['sha256'],'manifestPrefix':v.get('manifestPrefix'),'requestFile':str(req),'GETreceipt':str(gfile) if got else None,'restoredReceipt':str(dfile) if dec else None,'fullOSSGET':bool(got),'fromOSSDecryptedAllMembers':bool(dec),'archiveEntries':v['entries']})
native={}
for label in lab:
 r=[(p,read(p)) for p in sorted(B.glob(label+'-native*.json'))];off=[(p,o) for p,o in r if o.get('ok')]
 p,o=(off or r)[-1];native[label]={'receipt':str(p),'ok':o.get('ok') is True,'matched':o.get('matched'),'checks':o.get('checks',[]),'aggregateStateHash':o.get('aggregateStateHash'),'signedCheckpoints':o.get('signedCheckpoints',[]),'reason':o.get('error'),'allAttempts':[str(path) for path,_ in r]}
files=[]
def protect(p,use,consumer,basis):
 files.append({'path':str(p),'purpose':use,'consumer':consumer,'evidence':basis})
protect(E/root/'rooms'/O,'旧表原房、SQLite/WAL、两席原账本','暂停的旧表宿主，独立观战读取绑定','119 源文件逐字节哈希相等，WAL 已核至 r20')
protect(E/root/'rooms'/(O+'.preparing-4ee56b1e-ff0c-4609-82ac-60e50a827a0b'),'单列准备库','原房建立时的准备流程','原名、原目录、原字节比对')
protect(E/root/'restarts/r0-official-zone-20261203/rooms'/R,'从 r0 重开的独立房及其两席','暂停的重开宿主','164 文件逐字节比对，房号和签名绑定独立')
for seat in ('player1','player2'):
 protect(E/root/'rooms'/O/seat,'单席记忆、原答与请求记录','原房 '+seat,'逐文件恢复与校验，单席验收表')
protect(I/'packages/product-composition/official-current-product-match-runtime-v1.mjs','两间续局实际加载的规则入口','Wave1 原规则重放','与两间续局所签 runtimeHash 逐房核对')
protect(I/'build/systematic-repair-20261110/shade-source-and-leader/runtime-before.mjs','11 月 10 日分叉前的实际执行器','两间 Wave1 源房','恢复执行器后按冻结绑定复核')
if (B/'wave1-source-code.json').exists():protect(B/'frozen-wave1-code','按实际模块加载记录保全原规则依赖','Wave1 源房和续局','模块加载字节 SHA-256 对隔离代码快照')
protect(B/'accepted-original','双方签收时的军表及 Plan 快照','旧表宿主、两席请求账本','两席军表、Plan 和签收正文三项独立重算均等于开房哈希')
protect(A.parent,'内盘故障恢复原件、WAL、分块和既有验签','旧表灾备及对账','本次恢复的来源')
protect(B,'本轮隔离恢复目录、分组清单和证据','存储迁移验回','原房、分叉和 Wave1 全数据快照')
for r in rest['roots']:protect(I/r,'历史报告原件或房库、训练、截图','Wave1 历史集成工作树','快照清单收录，逐手页引用核对')
for p in bindings['sharedKeep']:protect(p,'共享观战、冻结代码或真实素材依赖','独立观战、Wave3、历史工作树和离线重放','shared-bindings.json 实际入口与链接')
for p in sorted({str(Path(x['path']).parent) for x in read(B/'wave1-rule-dependencies.json')['members']}):
 protect(p,'冻结官方数据源缓存','Wave1 还原规则','两树锁文件相同、20 个来源成员逐项验回')
protect(P/'build/starcraft-storage-migration/intake/old-table-observer','待回读密文和逐包清单','总协调私有 OSS 投递','逐包凭据')
protect(rec,'分配单、回读、还原和本席验收','总协调与本席','签收记录')
info={'plan':'de0a7958','asOf':now.isoformat(),'batch':B.name,'roomPaused':True,'originalHead':old['heads'][-1],'originalRoom':O,'originalBindingHash':old['bindingHash'],'originalCryptoProvenance':'prior signed verification and fresh receipt/hash/aggregate verification on byte-identical archive','originalLegalPrefix':legal,'branchHeads':heads,'externalBytesComparison':ex,'sourceCoverage':str(B/'candidate-inventory.json'),'originalAcceptedRostersPlans':str(B/'accepted-original-receipts.json'),'wave1RuntimeCode':str(B/'wave1-source-code.json') if (B/'wave1-source-code.json').exists() else None,'originalLedgerSummary':{k:auditSeats[O+'/'+k] for k in ('player1','player2')},'localSeatAudit':str(B/'separate-seat-audit.json'),'wave1':cross,'wave1IndependentNative':native,'reportChecks':q,'remote':staged,'sharedCleanupCandidatesReleased':[],'protected':files}
dump(ph,info)
lines=['# StarCraft 旧表、独立观战与 Wave1 战报保护清单','',now.strftime('%Y-%m-%d %H:%M:%S %Z')+'　总计划 `de0a7958`　批次 `'+B.name+'`','','## 旧表原房与分叉','',
'原房 `'+O+'` 最长可证连续签名为 **r0–r20**。r20 状态 `'+old['stateHash']+'`，裁判日志头 `'+old['heads'][-1]['journalHash']+'`。已恢复权威、P1、P2 共 119/119 个文件（252,208,302 字节）。旧表实战继续保持暂停。','',
'此前对同一批字节使用裁判密钥验过 20 份 Ed25519 回执和链尾。本轮逐手重算签名内容摘要、事件摘要、父链、状态承接、公私流水一致性和恢复态摘要。9,068 个 WAL 有效帧已经提交，末尾 18,362,840 字节未纳入恢复。独立公钥未在本轮原房的可用公开字段找到。','',
'官方部署审计的 r4 状态为 `'+legal['stateHash']+'`。r5 首次违反正式部署规则。原房的签名证据保全到 r20，正式规则下可采信的前缀到 r4。','',
'同房号的准备库仅到 r0。公私日志各 1 条，已签动作 0 条。它的绑定为 `'+heads['preparing']['publicBindingHash']+'`，与原房绑定不同，裁判公钥指纹也不同。正式部署区重开房 `'+R+'` 的既有裁判验签至 r29，末态 `1d40e4afe0d046cf3389c349c384a53c5f7125a5ef95cbf994143463cb668ab8`。权威库既有 `sqlite_autoindex_sc_seat_recovery_1` 索引项数量异常，保留库和 WAL 原字节。修复实验室的三项另存于 laboratory 清单。','',
'本轮比对 Lenovo 119 个原房文件、1 个准备库和 164 个重开房文件，284/284 与内盘一致。已查 14 个普通房库和 5 个 ZIP 目录。另一个独立房号 `authored-ac2bcadd…` 的第三方库打开失败；完整扫描范围及例外见 '+lm(B/'candidate-inventory.json','候选核对')+'。','',
'### 两席请求证据','',
'| 席位 | 恢复文件 | 已有引用回复 | 已有决策记录 | 供应商审计事件 |','|---|---:|---:|---:|---:|']
for k in ('player1','player2'):
 x=auditSeats[O+'/'+k];lines.append('| '+k+' | '+str(g['original-'+k]['files'])+' | '+str(x['promptsVerified'])+'/'+str(x['referencedPrompts'])+' | '+str(x['decisions'])+' | '+str(x['providerAuditEvents'])+' |')
lines+=['','原房两席的请求尝试库分别有 48、49 条尝试记录。原房和重开房的 8 个席位数据库均通过本轮 quick_check。审计事件和尝试记录分别计数，计费以各自的供应商回执为准。每席数据库的当前完整性和计数见 '+lm(B/'separate-seat-audit.json','两席恢复验收')+'。两席军表、Plan 和签收回执均已从发布快照取回，逐席重算三项哈希，全部与原房开房绑定一致。','',
'## 两份 Wave1 战报','',
'| 战报 | 原房签名末手 | 战报取用 | 续局签名末手 | 引用图 | R5 终局 |','|---|---:|---:|---:|---:|---|','| 达拉姆 | r156 | r1–149 | r311 | 460 | 14–8 |','| Daybreak | r114 | r1–114 | r280 | 394 | 8–4 |','',
'四库分别用房间公钥重新验证绑定和全部裁判签名。每份逐手记录的状态、日志头、历史重放标志均与对应签名核对；两份续局沿用了各自源房的逻辑房号，每个新库的 r0 都有单独的裁判绑定。分叉回执同时对上来源状态、来源日志头和新绑定。达拉姆 r150–156 保留在源库，将其计入战报会重复计算分叉前后两个走向。','',
'两场 854 个路径各对应一张可读图片，均已逐图验格式并计算 SHA-256。11 月 11 日两份战报各 10 页、对比报告 7 页。连同 11 月 10 日的两份 11 页 PDF，五份共 49 页已逐页渲染；七个 HTML 在隔离目录解析成功。两代合计 1,778 张不同的本地引用图。','',
'| 房间 | 本轮从检查点用原规则计算后继 | 回执 |','|---|---|---|']
for label,v in native.items():
 result=('通过 '+ '、'.join('r'+str(j['from'])+' → r'+str(j['to'])+'（'+str(j['count'])+' 手）' for j in v['checks'])) if v['ok'] else ('未通过 '+str(v.get('reason') or v['checks']))
 lines.append('| '+label+' | '+md(result)+' | '+lm(v['receipt'],'详细结果')+' |')
srcfreeze=read(B/'wave1-source-code.json')
lines+=['','运行源码按实际模块加载字节验回 '+str(srcfreeze['files'])+' 个文件，共 '+f"{srcfreeze['bytes']:,}"+' 字节，保留冻结模块和载入路径。新鲜重放使用签名检查点至目标修订的尾段；全历史另外逐签核过。初次使用现行入口时源房规则摘要有差异，修正为历史入口后重新验证。Daybreak 的第一个附加追踪尝试因 Node 的克隆接口返回 ENOSYS 中止于加载阶段，随后改用只读加载哈希，两个房间的独立重放以 v5 回执为准。','',
'11 月 10 日另一代战报的附录为 448 和 454 手。448 手那一场的权威 SQLite 和两个 sidecar 见历史清理回执，当前恢复了战报、动作和图片。454 手的房库在隔离快照中。本轮四房的冻结规则重放范围仅覆盖 11 月 11 日两场。此缺件只影响 448 手那一场。','',
'## 共享与恢复保护','',
'独立观战绑定原房库和人人战桌。公开开房记录标注 `readOnly=true`、裁判未创建、模型调用为零。保留 r13 真实战桌的地图摘要、坐标朝向与拒写回执。空间责任仍在总协调。','',
'| 保护路径 | 用途 | 相关任务或进程 | 依据 |','|---|---|---|---|']
for x in files:lines.append('| '+lm(x['path'],str(x['path']).replace(str(P)+'/','').replace(str(E)+'/','Lenovo/'))+' | '+x['purpose']+' | '+x['consumer']+' | '+x['evidence']+' |')
lines+=['','## 异地验回与剩余事项','',
'| 已封密文 | 字节 | OSS 独立 GET | 下载后解密及成员校验 |','|---|---:|---|---|']
for v in staged:lines.append('| '+v['batch'].removeprefix(B.name+'-')+' | '+str(v['bytes'])+' | '+('通过' if v['fullOSSGET'] else '未取得回执')+' | '+(str(v['archiveEntries'])+' 个成员通过' if v['fromOSSDecryptedAllMembers'] else '待回执')+' |')
lines+=['','Wave1 快照的 12,506 个文件为 '+f"{rest['logicalBytes']:,}"+' 逻辑字节，位于同一内盘的独立 APFS inode。异地覆盖以本表每包的两个回执为准。四座房的原始 SQLite 合计 2,082,131,968 字节，已在健康内盘验回。四房库及 sidecar 的异地大包沿用总协调重 I/O 队列。原宿主的受限解密材料继续单独保全。总协调要求按单房分片并留足在途恢复空间，申请及单片峰值见 '+lm(rec/(B.name+'-capacity-request.json'),'容量登记')+'。','','异地 PDF、逐手页和核对数据的逐份来源与空间预算见 '+lm(rec/(B.name+'-report-delivery-request.json'),'文档分包清单')+'。原房两席、观战、准备库与 r29 另见 '+lm(rec/(B.name+'-remaining-branch-volumes.json'),'分支及账本分包清单')+'。','', '本席实放 0 B。确认解除依赖的共享路径为 0。上述未过的验收、缺件、第三方在用路径及 Warmachine 均不产生清理授权。','',
'完整机读核查见 '+lm(ph,'结果与哈希')+'。引用图、报告和可移植入口见 '+lm(B/'wave1-report-restore.json','报告验回索引')+'。']
with dest.open('x') as f:f.write('\n'.join(lines)+'\n')
print(dest);print(ph)
