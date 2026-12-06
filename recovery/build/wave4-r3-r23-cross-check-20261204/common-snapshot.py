"""Assemble only offline proof from the peer's patch and verify every planner source."""
import hashlib, json, os, subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
here=Path(__file__).resolve().parent
peer=here.parent/'wave4-r23-deployment-first-plan-20261204'/'cross-831bf110'
repo=here.parent/'wave4-offline-resume-20261204'/'planner-checkpoint'
meta=json.loads((peer/'merge.public.json').read_text())
patch=(peer/meta['patchRelativePath']).resolve()
assert hashlib.sha256(patch.read_bytes()).hexdigest()==meta['patchSha256']
objects=subprocess.check_output(['git','rev-parse','--path-format=absolute','--git-path','objects'],cwd=repo,text=True).strip()
with TemporaryDirectory(dir=here) as temp:
    scratch=Path(temp); (scratch/'objects').mkdir()
    env={**os.environ,'GIT_INDEX_FILE':str(scratch/'index'),'GIT_OBJECT_DIRECTORY':str(scratch/'objects'),'GIT_ALTERNATE_OBJECT_DIRECTORIES':objects}
    def git(*args): return subprocess.check_output(['git',*args],cwd=repo,env=env)
    git('read-tree',meta['baseCommit'])
    git('apply','--cached','--check',str(patch));git('apply','--cached',str(patch))
    tree=git('write-tree').decode().strip();assert tree==meta['resultGitTree']
    paths=git('diff','--name-only','34f27864',tree,'--','packages/online-agent-session/').decode().splitlines()
    paths+=['packages/online-agent-session/'+name+'.mjs' for name in ['live-flash-decision-port-v1','deployment-comparison-v1','planning-action-selection-v1','reserve-window-comparison-v1','turn-plan-runtime-v1']]
    bundle=here/'planner'/tree;files={}
    for rel in sorted(set(paths)):
        assert rel.startswith('packages/online-agent-session/') and rel.endswith('.mjs')
        payload=git('show',tree+':'+rel)
        assert payload==(peer/'runtime'/rel).read_bytes(),rel
        path=bundle/rel;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(payload)
        files[rel]=hashlib.sha256(payload).hexdigest()
    (bundle/'manifest.json').write_text(json.dumps({'snapshot':tree,'baseCommit':meta['baseCommit'],'patchSha256':meta['patchSha256'],'files':files},indent=2)+'\n')
    (bundle/'proof-loader.mjs').write_text("import {usePlanner} from '../../apply-snapshot.mjs';\nusePlanner('"+tree+"',import.meta.url,{lab:true});\n")
    print('independent merge tree',tree,'matching planner modules',len(files))
