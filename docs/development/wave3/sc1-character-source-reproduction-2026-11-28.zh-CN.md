# SC1角色来源脚本真实复现（2026-11-28）

结果：成功。保存后的正式脚本已实际联网执行一次，退出码0；十关原始CHK、选定字符串哈希与触发位置、胜利条件及官方campaign静态注册均与原研究收据吻合。

## 产物

- scripts/research/extract-sc1-character-source-receipts.mjs
- content/characters/corpus/starcraft/evidence/sc1-primary-mission-receipts.json

正式脚本以原build研究脚本为基础复制，保留Mark Adler版权/许可及“修改版JavaScript适配”说明；只增加本次20MiB总响应体上限、官方CDN/版本固定检查及实际网络字节记录。没有安装依赖。原build脚本与原研究报告未改。

## 实际执行

```sh
node --check scripts/research/extract-sc1-character-source-receipts.mjs
node scripts/research/extract-sc1-character-source-receipts.mjs content/characters/corpus/starcraft/evidence/sc1-primary-mission-receipts.json
```

两条命令退出码均为0。联网复现只运行一次。收据时间：2026-11-27T19:20:02.295Z。

下载入口为公开Blizzard legacy downloader；分片URL只接受内嵌元数据中的固定1.15.2官方CDN目录。每片与官方stub提供的SHA1比对；十个解压CHK与预期SHA256比对后才写脱敏收据。

| 项目 | 实测 |
| --- | --- |
| 官方stub响应 | 2,747,082字节 |
| 游戏payload | 7,602,176字节，29个256KiB分片（7.25MiB） |
| 总响应体 | 10,349,258字节（约9.87MiB） |
| 本次硬上限 | 20,971,520字节（20MiB） |
| 新旧字段比较 | 115项，差异0 |
| 新分片与原收据对应SHA1 | 全部一致 |

比较对象为原build/playtest-web/corpus-extraction/sc1-primary-mission-public-manifest-2026-11-28.json。逐关比较archive、全局起点、原始字节数、MPQ块、CHK SHA256、sections、选定STR哈希/偏移、动作与胜利条件；另比较四份mapdata.tbl/dat的哈希和全部索引、可执行文件静态哈希及资源名偏移。

正式路由为official_campaign_registered_static：TBL/DAT把十关注册在主线目录；旧SPRP标题不作为唯一判断。没有启动游戏或重放关卡，不能据此声称已观察所有触发可达性或全部补丁覆盖优先级。

## 文件校验

- 脚本SHA256：7c96b994d79c646c589faf7420a0cd6dcb25c2f610ad3ace2f617d0f87691c26
- 脱敏manifest SHA256：4455105a9cf8a9df4250a10656168c549c035a7b5ee0b01aa431fbae7d329969

manifest仅含公开来源、哈希、位置、数值索引与网络计数。核对未包含CDN签名cookie、下载签名参数、raw地图或长篇对白；脚本不保存stub/分片/游戏可执行文件。没有读取Key或房间、调用模型、修改服务或生产corpus。只写本报告与上列两份获准文件，停止工作。
