"""Check safe paths, internal hashes, and exact patch reconstruction offline."""
import hashlib,json,shutil,subprocess,tarfile,tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
sha=lambda raw:hashlib.sha256(raw).hexdigest()
with tempfile.TemporaryDirectory(dir=HERE,prefix='overlay-check-') as folder:
    root=Path(folder);unpacked=root/'overlay';unpacked.mkdir()
    with tarfile.open(HERE/'payload/runtime-overlay.tar.gz') as t:
        for m in t.getmembers():
            p=Path(m.name);assert m.isfile() and not p.is_absolute() and '..' not in p.parts and str(p)==m.name
        t.extractall(unpacked,filter='data')
    lines=(unpacked/'SHA256SUMS').read_text().splitlines()
    for line in lines:
        h,n=line.split('  ',1);assert sha((unpacked/n).read_bytes())==h
    sources=json.loads((unpacked/'source-sha256s.json').read_bytes());rebuild=root/'rebuild';rebuild.mkdir()
    count=0
    for name,meta in sources.items():
        assert sha((unpacked/name).read_bytes())==meta['sha256']
        if 'oldSha256' not in meta:continue
        rel=Path(name);prior=BASE/'runtime'/Path(*rel.parts[1:]) if rel.parts[0]=='runtime' else BASE/'workers-resume01'/rel.name
        raw=prior.read_bytes() if prior.exists() else b'';assert sha(raw)==meta['oldSha256']
        if raw:(rebuild/rel).parent.mkdir(parents=True,exist_ok=True);(rebuild/rel).write_bytes(raw)
        count+=1
    p=subprocess.run(['patch','--batch','--fuzz=0','-p1','-i',str(unpacked/'runtime-v5.diff')],cwd=rebuild,capture_output=True)
    assert p.returncode==0
    for name,meta in sources.items():
        if 'oldSha256' in meta:assert sha((rebuild/name).read_bytes())==meta['sha256']
    report={'passed':True,'safeOrdinaryFiles':len(lines)+1,'internalHashChecks':len(lines),'fullSourceChecks':len(sources),'patchRebuiltFiles':count,'basePackageSha256':json.loads((HERE/'config.safe.json').read_bytes())['originalRuntimePackageSha256'],'noNetwork':True}
    (HERE/'overlay-check.safe.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
