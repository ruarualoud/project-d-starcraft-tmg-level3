# Ticket 24 / Slice 254-R8-1 — 确定性美术分割工具链 + 离线人工审阅台(2026-09-23)

> 本片按
> `docs/ticket-24-slice-254r8-art-aligned-terrain-segmentation-plan-v1-2026-09-23.md`
> §7 的 R8-1 实施。**只产出视觉分区候选与离线审阅工具:不填任何规则属性,
> 不宣称任何地图已验收。** 现有 19 图几何、正式规则、美术资产全部未动
> (门禁含 scope-guard 断言 `content/ packages/ apps/ assets/` 零改动)。

## 1. 交付物

| 交付物 | 路径 | 说明 |
| --- | --- | --- |
| 分割工具链 v2 | `scripts/support/ticket-24-art-segmentation-v2.mjs` | 254-R6 工具的通用化:输入任意背景 PNG,输出可复现的视觉分区 mask、连通域与边缘、矢量候选、歧义清单、参数与来源报告 |
| 离线审阅台生成器 | `scripts/support/ticket-24-review-bench-v1.mjs` | 每图生成一个自包含 `review-bench.html`(美术以 base64 内嵌,display-only) |
| 聚焦门禁 | `scripts/verify-ticket-24-slice-254r8-segmentation-toolchain-v1.mjs` | 本片唯一验证命令(见 §4) |
| 机器可读报告 | `build/ticket-24-slice-254r8-art-aligned-segmentation-v1/r8-1-gate-report.json` | 全量检查、产物哈希、截图哈希 |
| 中文截图说明 | `build/ticket-24-slice-254r8-art-aligned-segmentation-v1/screenshot-captions-zh.md` | 逐张截图解释 |

## 2. 工具链流水线(与方案 §3 对应)

1. **预处理**:pngjs 解码(repo 本地依赖,零新增);字节一致原图副本;
   Sobel 亮度边缘图;亮度纹理图(8px 窗局部标准差)。
2. **候选分割**:确定性 k-means(固定 seed 20260923,k=10,20 轮,k-means++
   播种);每个聚类按**实测** HSV + 纹理归入视觉候选类:
   `water_like` / `rough_ground`(蓝带按本图像素加权纹理中位拆平滑/粗糙,
   解决 Abyssal Reef 全图单调蓝绿问题)/ `foliage_like` / `bare_ground` /
   `stone_like` / `dark_region` / `unassigned`。规则全文写入报告参数。
3. **连通域与边缘**:逐聚类 4-连通域,记录面积、包围盒、美术像素与归一化
   双坐标锚点、平均边缘强度;ASCII 审阅图。
4. **矢量化**:200×200 多数票网格清理 → Moore 边界描边(含孔洞检测)→
   Douglas-Peucker ε=6 归一化单位简化;轮廓顶点三重投影与绑定契约同一公式
   (x/1000·W,(1000−y)/1000·H)。
5. **歧义清单(自动检测,绝不静默裁决)**:暗色域(void vs 阴影)、小亮蓝
   斑点(矿物 vs 水面,254-R6 先例)、软渐变边界容差声明;每条带像素锚点。
6. **参数与来源报告**:源图 sha256、工具版本、全部参数、逐聚类统计;
   报告不含任何墙钟字段,保证逐位可复现。

**禁止项落实**:工具只读 PNG,绝不读拓扑记录;门禁断言产物全文不含
"topology" 字样;topology-anchor 路线整体废弃(见方案附录 A)。

## 3. 离线审阅台

每图一个自包含 HTML(离线创作工具,不进运行时产品):

- 逐区域**接受 / 拒绝**(状态徽标 proposed/accepted/rejected);
- **边界调整**:顶点拖动(pointer capture,拖动中实时更新路径)、边中点
  双击插入顶点、删除选中顶点;外环与孔环均可编辑;
- **拆分**:按连通域勾选后拆为新区域;**合并**:勾选多个区域并入目标;
- **视觉类别改名**(候选视觉类,不涉及规则语义);
- **歧义记录**:逐区域追加人工存疑说明;
- **审阅记录**:每个动作强制要求人工理由(理由框为空则按钮不生效),
  逐条含 seq/action/区域/细节/理由;可导出 JSON,门禁经
  `window.__reviewBenchApi.exportLog()` 自动断言;
- 桌面与 390px 触屏双布局(≤480px 自动纵排,触控可点选/接受)。

## 4. 验证收据(本片唯一一次聚焦门禁)

命令:`node scripts/verify-ticket-24-slice-254r8-segmentation-toolchain-v1.mjs`

门禁内容:

- **scope-guard**:`git status --porcelain -- content packages apps assets`
  必须为空(19 图几何/规则/美术零改动);
- **A 组 工具链**:规范运行 + 确定性复跑,两跑产物逐文件 sha256 必须
  完全一致;三图各自的必备产物齐全、原图副本 sha256 与原图一致、报告
  参数/来源齐全、每候选类最大连通域必须是非平凡轮廓(≥5 顶点且至少一条
  非轴对齐边——从制度上封死"矩形/blob"退路)、歧义清单非空、产物全文
  不含 topology 引用;
- **候选类实测性**:Lost Temple 必须实测出 water_like/foliage_like/
  bare_ground,Blue Storm 与 Abyssal Reef 必须实测出 water_like/
  rough_ground(单调蓝带纹理拆分),三图候选结构必须互不相同;
- **B 组 审阅台**(真实 Chromium,桌面 1500×1050 + 390×844 触屏):
  区域行数 == 候选连通域总数;接受/拒绝/顶点拖动/插入/删除/合并/拆分/
  改类/歧义九类操作全部落审阅记录且每条带人工理由;导出 JSON 结构断言
  (合并目标组件数、拆分产物、mergedInto 关系);390px 无横向溢出、
  触屏点选与接受可用;三张样例图审阅台各自渲染自己的候选;零浏览器错误。

结果:**PASS,exit 0,19/19 检查,5 张截图,0 次 Provider 调用**,
`reportHash a4613ef20db99bb3e1135aebc06e4563a808e61ec90befb65c9c9010ed34225d`
(`r8-1-gate-report.json`)。收敛过程共 5 次运行、4 轮修复,均为门禁/工具
自身缺陷(分割工具未清理上次运行的过期候选 PNG;空候选类幻影输出;审阅台
透明边命中层盖住顶点把手;顶点单击被误当拖动清除选择;改类下拉只列本图
已出现的类),无一轮放宽断言;最终运行一次通过。

截图(sha256 见报告):
`01-desktop-bench-overview.png` / `02-desktop-bench-after-edits.png` /
`03-narrow-390-bench-touch.png` / `04-desktop-bench-blue-storm.png` /
`05-desktop-bench-abyssal-reef.png`,逐张中文说明见
`screenshot-captions-zh.md`。

## 5. 如实声明

- 本片**不含规则语义**:候选类是纯视觉分区;Layer A/B 分离的 Layer B
  标注与三图正式绑定在 R8-2;
- Lost Temple 西南收口复测、tabletop-adjusted 机制均在 R8-2/R8-3;
- 候选分割是**人工审校的起点**,不是验收结论;自动歧义(暗色域、矿物
  斑点、软边界)全部显式列出待人工裁决;
- 0 次 Provider 调用、未读凭据、未装依赖、未改 Room/规则/美术、未推远端。

## 6. Medium 记录(不阻塞)

- k-means 候选在绘画风软渐变图上仍会产生碎域,需要人工合并——这正是
  审阅台存在的原因;本片不追求自动分割一次性到位。
- `rough_ground` 在 Blue Storm 上的候选命名(冰面 vs 石面)依赖人工复核;
  规则已写入报告参数,可在 R8-2 审校时调整并重跑(参数变化会产生新的
  确定性产物哈希,回归可察觉)。

## 7. 下一片(R8-2)剩余工作

1. 用本片工具链 + 审阅台对 Lost Temple / Blue Storm / Abyssal Reef 做正式
   人工审校,产出三图 Layer A(art-true)与 Layer B(规则语义)绑定;
2. Lost Temple 西南收口的美术蒙版复测,给出"容差内可过 / 需要
   tabletop-adjusted"的白纸黑字结论与(如需要)首个调整实例;
3. 三图 §4 验收产物全集(分区 mask、矢量叠加、规则属性叠加、歧义区、
   桌面/窄屏截图、规则查询与五底盘可达性证据的适配器断言模板)。
