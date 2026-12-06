"""Pack the exact collector imports and data reads used by the native CPU game."""
import argparse
import hashlib
import io
import json
import pathlib
import tarfile

BASE = pathlib.Path(__file__).resolve().parent
NAME = 'starcraft-tmg-level3'
ROSTERS = {'A': '4701f299f646b9c55c000b800f3d20cb0985090f31ca38848c7b5a82641331b5',
           'B': '264178fb40b401505721c87c8cb61b7da5edf2fc0ea114c75bb37ca4a8c0bba9'}
SEEDS = {'A': 51011, 'B': 51012}


def put(tar, name, data):
    member = tarfile.TarInfo(name)
    member.size = len(data)
    member.mode = 0o600
    tar.addfile(member, io.BytesIO(data))
    return hashlib.sha256(data).hexdigest()


def main():
    args = argparse.ArgumentParser()
    args.add_argument('tree', type=pathlib.Path)
    args.add_argument('pairs', type=pathlib.Path)
    args.add_argument('target', type=pathlib.Path)
    cfg = args.parse_args()
    traced = json.loads((BASE/'traced.json').read_bytes())
    parent = cfg.tree.resolve().parent
    manifest = {}
    with cfg.target.open('xb') as handle, tarfile.open(fileobj=handle,mode='w:gz',compresslevel=5) as tar:
        for name in traced['files']:
            p=parent/name
            if (name.startswith(NAME+'/') or name.startswith('scripts/')) and '..' not in pathlib.PurePosixPath(name).parts and not p.is_symlink():
                data=p.read_bytes()
            else:
                raise ValueError('unexpected traced dependency: '+name)
            manifest[name]=put(tar,name,data)
        for lane,pair in ROSTERS.items():
            raw=(cfg.pairs/(pair+'.json')).read_bytes()
            value=json.loads(raw)
            assert value['pairHash']==pair and all(r['mineralBudget']==2000 for r in value['rosters'])
            manifest['jobs/'+lane+'.json']=put(tar,'jobs/'+lane+'.json',raw)
        config={'schema':1,'batch':'cloud-selfplay-20261205-pair01','datasetHash':traced['datasetHash'],
                'release':traced['release'],'spatial':traced['spatial'],'pairHashes':ROSTERS,'seeds':SEEDS,
                'policyInitializationSeed':17,'candidateVersion':'v31_native_spatial_candidates_v6',
                'encoderVersion':'starcraft_seat_knowledge_features_v2','gamesPerLane':1,'training':False}
        manifest['jobs/config.json']=put(tar,'jobs/config.json',(json.dumps(config,indent=2)+'\n').encode())
        put(tar,'SHA256SUMS',(''.join(f'{sha}  {name}\n' for name,sha in sorted(manifest.items()))).encode())
    print(json.dumps({'package':str(cfg.target),'files':len(manifest),'bytes':cfg.target.stat().st_size,
                      'sha256':hashlib.sha256(cfg.target.read_bytes()).hexdigest()}))

if __name__=='__main__':
    main()

