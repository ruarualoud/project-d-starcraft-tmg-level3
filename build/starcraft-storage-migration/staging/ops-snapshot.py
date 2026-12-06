from importlib.machinery import SourceFileLoader
from pathlib import Path as P
import subprocess,json
u=SourceFileLoader('snapshot',str(P(__file__).resolve().with_name('github-snapshots.py'))).load_module()
changes={}; exclusions=[]
for sub in [u.m/'cloud-io',u.m/'staging',u.root/'build/starcraft-r27-oss-restore-20261206/operations']:
 for p in sub.iterdir():
  if not p.is_file() or p.suffix not in {'.py','.swift','.applescript','.mjs'}:continue
  name=p.relative_to(u.root).as_posix()
  changes[name]=p.read_bytes()
base=u.git('rev-parse','de0a7958').decode().strip();changes['docs/development/migration-destinations.md']='''# StarCraft 开发与数据恢复
新开发从 GitHub 已验收的固定提交开始。各保护分支保留其源提交，合并前单独核对所需修改。
模型、训练及搜索数据、可移交的战报和证据使用项目私有 Hugging Face 数据集。数据库、私有房间封套及不适合放在数据集的产物继续使用杭州私有 OSS。工作目录只保留活跃数据和签名检查点。使用固定版本实读、比对内容并验证恢复入口后登记完成。
安装依赖与已验证可重建的运行缓存记录固定输入。单份密文按摘要复用。账号凭据与归档解锁材料由用户单独保管，联想盘不作为迁移或密钥写入目标。
'''.encode()
u.snapshot('shared-migration-tools',base,changes,exclusions)
