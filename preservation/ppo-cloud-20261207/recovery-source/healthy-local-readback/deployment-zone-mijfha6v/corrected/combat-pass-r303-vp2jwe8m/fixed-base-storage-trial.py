import contextlib, datetime, fcntl, hashlib, itertools, json, os, sqlite3, struct, sys, tempfile, zipfile
from pathlib import Path
case,archives,campaign=map(Path,sys.argv[1:4])
work=Path(tempfile.mkdtemp(prefix='adjacent-step-storage-',dir=campaign))
load=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def chunks(f,size=262144):
    while data:=f.read(size):yield data
def file_sha(p):
    with p.open('rb') as f:
        if hasattr(fcntl,'F_NOCACHE'):fcntl.fcntl(f,fcntl.F_NOCACHE,1)
        return hashlib.file_digest(f,'sha256').hexdigest()
def new_json(path,body):
    with path.open('x') as f:json.dump(body,f,indent=2);f.write('\n')
witness=load(case/'live-r304.public.json')
base_n,head_n=int(sys.argv[4]),int(sys.argv[5])
live=Path(sys.argv[6])
assert 0<base_n<head_n and live.name==witness['room']
sys.path.insert(0,sys.argv[7])
from starcraft_ppo_archive_index import archive_bucket
def receipt_at(n):
    relative=archive_bucket(live.name,n)
    matches=list((archives/relative).glob(live.name+'-r%06d-'%n+'*.zip.verified.json'))
    assert len(matches)==1
    rec=load(matches[0])
    with contextlib.closing(sqlite3.connect((live/'room.sqlite').as_uri()+'?mode=ro',uri=True,timeout=2)) as db:
        row=db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(live.name,n+1)).fetchone()
        signed=json.loads(row[0])['payload']
    assert rec['revision']==signed['postStateRevision']==n and rec['room']==live.name
    assert (rec['stateHash'],rec['receiptHash'])==(signed['postStateHash'],signed['journalHash'])
    return rec
base,head=map(receipt_at,[base_n,head_n])
assert (base['room'],base['job'])==(head['room'],head['job'])
paths=[archives/r['file'] for r in (base,head)]
assert [file_sha(p) for p in paths]==[base['sha256'],head['sha256']]
result_file=work/('r%06d-from-%06d.delta.zip'%(head_n,base_n))
with zipfile.ZipFile(paths[0]) as before,zipfile.ZipFile(paths[1]) as after:
    bm,am=[json.loads(z.read('backup.public.json')) for z in (before,after)]
    for rec,m in [(base,bm),(head,am)]:
        for k in ['room','job','revision','stateHash','receiptHash']:assert m[k]==rec[k]
    assert set(bm['membersSha256'])==set(am['membersSha256'])
    retained=sorted(set(am['membersSha256'])-{'room.sqlite','samples.ndjson'})
    assert all(bm['membersSha256'][k]==am['membersSha256'][k] for k in retained)
    for z,m in [(before,bm),(after,am)]:
        assert set(z.namelist())==set(m['membersSha256'])|{'backup.public.json'}
    with before.open('room.sqlite') as f,after.open('room.sqlite') as g:
        hdr=f.read(18);hdr2=g.read(18)
        assert hdr[:16]==hdr2[:16]==b'SQLite format 3\0' and hdr[16:18]==hdr2[16:18]
        page=int.from_bytes(hdr[16:18],'big');page=65536 if page==1 else page
        assert 512<=page<=65536 and page&(page-1)==0
    old_size=before.getinfo('room.sqlite').file_size;new_size=after.getinfo('room.sqlite').file_size
    assert old_size%page==new_size%page==0
    with result_file.open('xb') as output:
        with zipfile.ZipFile(output,mode='w',compression=zipfile.ZIP_DEFLATED,compresslevel=1) as delta:
            written=0
            with before.open('room.sqlite') as f,after.open('room.sqlite') as g,delta.open('pages.bin','w') as out:
                for index,target in enumerate(chunks(g,page)):
                    assert len(target)==page
                    if f.read(page)!=target:
                        out.write(struct.pack('>I',index));out.write(target);written+=1
            with before.open('samples.ndjson') as f,after.open('samples.ndjson') as g,delta.open('samples.append','w') as out:
                for block in chunks(f):assert g.read(len(block))==block
                for block in chunks(g):out.write(block)
            header={'kind':'offline_exact_member_delta_v1','room':head['room'],'job':head['job'],'baseRevision':base['revision'],'baseArchiveHash':base['sha256'],'baseReceipt':base['receiptHash'],'targetRevision':head['revision'],'targetArchiveHash':head['sha256'],'targetReceipt':head['receiptHash'],'targetManifestSha256':sha(after.read('backup.public.json')),'pageSize':page,'pageCount':new_size//page,'changedPages':written,'retainedMembers':retained}
            delta.writestr('target-backup.public.json',after.read('backup.public.json'))
            delta.writestr('delta.public.json',json.dumps(header,sort_keys=True))
        output.flush();os.fsync(output.fileno())
    # Read back the stored patch and reconstruct from the base. The destination
    # full ZIP is used only for the independent byte-wise comparison.
    patch_hash=file_sha(result_file)
    with zipfile.ZipFile(result_file) as patch:
        h=json.loads(patch.read('delta.public.json'));assert h==header
        def bind_base(r):
            if (r['sha256'],r['receiptHash'],r['room'],r['job'],r['revision'])!=(h['baseArchiveHash'],h['baseReceipt'],h['room'],h['job'],h['baseRevision']):raise ValueError('different base snapshot')
        bind_base(base)
        try:bind_base(head)
        except ValueError:pass
        else:raise AssertionError('different base accepted')
        target_manifest=patch.read('target-backup.public.json')
        assert sha(target_manifest)==h['targetManifestSha256'] and target_manifest==after.read('backup.public.json')
        target_hashes=json.loads(target_manifest)['membersSha256'];checked={}
        def compare(name,recovered,sink=None):
            digest=hashlib.sha256();count=0
            with after.open(name) as expected:
                for block in recovered:
                    assert expected.read(len(block))==block,name
                    if sink is not None:sink.write(block)
                    digest.update(block);count+=len(block)
                assert not expected.read(1),name
            assert digest.hexdigest()==target_hashes[name],name
            checked[name]=count
        for name in h['retainedMembers']:
            with before.open(name) as f:compare(name,chunks(f))
        with before.open('samples.ndjson') as f,patch.open('samples.append') as suffix:
            compare('samples.ndjson',itertools.chain(chunks(f),chunks(suffix)))
        def read_db():
            with before.open('room.sqlite') as f,patch.open('pages.bin') as records:
                token=records.read(4);count=0
                for index in range(h['pageCount']):
                    old=f.read(page)
                    if token:
                        assert len(token)==4
                        at=struct.unpack('>I',token)[0];assert at>=index
                    if token and at==index:
                        data=records.read(page);token=records.read(4);count+=1
                    else:data=old
                    assert len(data)==page
                    yield data
                assert not token and count==h['changedPages']
        with tempfile.NamedTemporaryFile(dir=work,suffix='.sqlite') as snapshot:
            compare('room.sqlite',read_db(),snapshot);snapshot.flush()
            with contextlib.closing(sqlite3.connect(Path(snapshot.name).as_uri()+'?mode=ro&immutable=1',uri=True)) as db:
                assert db.execute('pragma quick_check').fetchall()==[('ok',)]
                rev,seq=db.execute('select state_revision,public_sequence from sc_rooms where room_id=?',(h['room'],)).fetchone();assert rev==h['targetRevision']
                last=json.loads(db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(h['room'],seq)).fetchone()[0])['payload']
                assert last['journalHash']==h['targetReceipt'] and last['postStateHash']==head['stateHash']
        assert set(checked)==set(target_hashes)
evidence={'scope':'isolated fixed base and later target, all target member bytes and SQLite head verified','intermediateArchivesNeeded':0,'room':head['room'],'baseRevision':base['revision'],'targetRevision':head['revision'],'baseArchiveSha256':base['sha256'],'targetArchiveSha256':head['sha256'],'deltaSha256':patch_hash,'targetFullZipBytes':paths[1].stat().st_size,'deltaZipBytes':result_file.stat().st_size,'targetSqlitePages':h['pageCount'],'changedSqlitePages':h['changedPages'],'pageBytes':page,'exactMembers':len(checked),'exactSampleCount':head['revision'],'targetBackupManifestExact':True,'wrongBaseRejected':True,'reconstructedDatabaseQuickCheck':'ok','reconstructedReceipt':last['journalHash'],'deltaPath':str(result_file),'liveMirrorsUnchanged':True,'at':datetime.datetime.now().astimezone().isoformat(),'countsAsCampaignMatch':False,'trainingTruth':False}
new_json(work/'verification.public.json',evidence);new_json(case/('fixed-base-r%d-to-%d.public.json'%(base_n,head_n)),evidence)
print(json.dumps({k:evidence[k] for k in ['targetFullZipBytes','deltaZipBytes','targetSqlitePages','changedSqlitePages','exactMembers','reconstructedDatabaseQuickCheck','at']}))
