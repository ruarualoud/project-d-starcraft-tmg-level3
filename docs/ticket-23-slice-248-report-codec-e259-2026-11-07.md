# T23/S248 E259：机机终局报告读取原生回执

## 问题

现报告生成器固定拼 ticket23-slice247-room-store-*（人机），本批真实AA房为slice248。原代码的keyId文本与实际加密journal首行直接交给同codec，复现 private payload encryption metadata is invalid，见build/slice248-report-codec-e259-i1bCVn/red.json。不是缺模型回复或对局失败。一次Node REPL字符串动态编译被环境拒绝，没有进入产品；随后仅按原literal替换runId取值，实际红门一次。

## 改动

- scripts/support/ticket23-private-report-journal-v1.mjs：SQLite readOnly，按runner-private.roomId与report.roomId绑定，取sc_rooms保存的实际codec身份，用原key/AAD验证journal；不再按文件名猜人机/机机身份。加密身份仍逐条由同codec检查，未跳过认证。凭据仅进程内使用，不输出。
- scripts/generate-ticket-23-match-evidence-pdf-v1.mjs：同readChanceEvidence消费此读取器；显式导出该函数供本次具体bug验证，并将CLI main限制为直接运行。终局/no-High/每动作replay/分母与回执匹配门均保留。

## 唯一影响路径验证

build/slice248-report-codec-e259-i1bCVn/product-reader.mjs、green.json、green.log：直接调用报告readChanceEvidence，读取暂停K3原房实际25条动作，回执全部绑定正确；错误room拒绝；exit0。0模型、0Native动作，不改原库。该25动作尚无chance，因此不据此宣称骰子页或整份PDF已过；真实终局后再验证最终产物，不重跑本读取门。

## 后继

matrix/watch-terminal-pdf.mjs PID21332，只等每组真实terminal report且无Critical/High，再按实际动作、截图、骰子一次导出中文PDF。每次只一个渲染进程；导出成功只标rendered_visual_review_pending，必须人工视觉检查后交付。DS额度标记先停；失败不无限重跑。原房/模型链路/旧计数/费用不变。

仍无完整终局，0/5。T27/S2725/6，P0–P6 3/7，T23/S24833/36；余272/248/249/250。K3 E257排队原房一次恢复；Daelaam E252余项许可未答，不自动执行。
