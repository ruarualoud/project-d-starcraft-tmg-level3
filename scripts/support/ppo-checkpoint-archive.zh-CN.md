# PPO 检查点归档接入

生产端在筛选检查点请求字段后、编码固定长度报文前，使用现有任务配置的房号和待上传槽位的修订号生成规范文件名。已提交的条件创建请求可以沿原槽继续领取许可。

```python
from ppo_checkpoint_request import checkpoint_request_row

row = checkpoint_request_row(row, room=room, revision=slot_revision)
```

归档工位的 worker 从当前控制槽读取请求，并把槽位修订号和前一档案摘要传给票据解码器。解码器先核对报文结构、批次和工位，再调用共享函数，最后交现有严格解码器核对完整票据。

```python
from ppo_checkpoint_request import checkpoint_request_row

document["row"] = checkpoint_request_row(
    document["row"], room=configured_room, revision=slot_revision
)
canonical = encode(document)
if len(canonical) >= 2048:
    raise ValueError("normalized checkpoint request exceeds the control slot")
row = decode_ticket(
    canonical.ljust(2048, b" "), slot_revision, previous_sha, minimum_slot=minimum_slot
)
```

分段检查点在提交 HF 前和固定版本读回时都校验。候选版本从已封策略的冻结配置读取，并与批准的冻结摘要和样本观察摘要逐一比对。原有 ZIP、父链、侧车、样本与策略身份校验仍由归档入口执行。

```python
from ppo_checkpoint_segment import verify_checkpoint_candidate_version

verify_checkpoint_candidate_version(
    content, sample, version=approved_candidate_version, freeze_sha256=approved_freeze_sha256
)
```

窄回归可从仓库根目录运行。

```sh
python3 -B -m unittest discover -s scripts/support -p test_ppo_checkpoint_archive.py
```
