# Ticket 24 / Slice 254-R8 — 官方预制布局来源清册与首个提取证明(v1,2026-09-24)

> 2026-09-24 重订文档 deliverable 3 的第一个增量。只做来源清册与一张
> Skirmish 布局的提取证明;**布局几何全量提取、Room/rules 端到端查询、
> 渲染桌面展示尚未完成**,剩余 17 张经典图制作尚未开始。

## 1. 布局语料清册

`build/ticket-24-slice-254r8-layouts-v1/official-layout-inventory-v1.json`
(生成脚本 `scripts/support/ticket-24-slice-254r8-official-layouts-v1.mjs`):

- 来源:Core Rules Book(sha256 `27639c56…0ea54`,2026-09-24 重下载逐字节
  核验)。MAP LAYOUTS + TERRAIN KEY 在 PDF 页 117(印刷页 115);
  PDF 116 = INDEX,PDF 127 = 海报页,均非布局。
- 9 张官方布局,独立 ID 命名空间(与 20 张经典 RTS 美术种子区分):
  `official_standard_d6_1..6`(PDF 118–123,54×36,D6 选用)与
  `official_skirmish_d3_1..3`(PDF 124–126,36×36,D3 选用)。
  每张记录装配清单(Head Statue / Statue Shard / Vespene Geyser /
  Shrubs A·B / Protoss Banner / Temple Obelisk / Wall Set 1–6 /
  Lost Temple Ramp)与页面渲染图哈希
  (`build/ticket-24-slice-254r8-layouts-v1/pages/`)。
- 件类 → 语义类的**临时**映射已写入清册 terrainKey;单件 Effective Size
  数值书页未印,全部标记 `pending datasheet`,不虚构。

## 2. 提取证明(official_skirmish_d3_1,PDF 124)

方法:密度法标定 6in 网格 → 高饱和掩码(美术垫橄榄色 sat≈0.4 实测排除)
→ 闭运算弥合网格虚线断裂 → 连通域 → 近色近距碎片合并 → 按实测色样
(从布局页高饱和核采样,非猜测)匹配 terrain key。

结果(全部入 `extractionProof.pieces`,叠加图
`extraction-proof-overlay.png` 绿/黄框):

- **命中 11/16 件**:Wall Set 5/1/3/6(色距 ≤10)、Temple Obelisk、
  Protoss Banner、Statue Shard、Vespene Geyser(部分)、Shrubs B(存疑
  一件、待人工复核)。
- **未命中 5 件,如实记录**:Head Statue(灰石,低饱和需亮度边缘通道)、
  Shrubs A ×2 与 Shrubs B ×1(草丛与垫面同色簇,需纹理/色相单独通道)、
  Wall Set 2(粉墙描边饱和度低于阈值)、Wall Set 4(未定位)。
- 计数不符不掩盖:清册中装配 16 件 vs 提取 11 件的差异即当前提取器
  能力边界的真实记录。

## 3. 下一步(未做,不预宣称)

1. 提取器第二增量:灰石亮度边缘通道 + 草丛纹理通道 + 低饱和描边补回,
   逐布局做到装配数 = 提取数并有复核叠加;
2. 全部 9 布局轮廓多边形(非包围盒)提取,映射进语义几何契约,保持
   官方布局 ID 与经典美术图 ID 分离;
3. 至少一个官方布局的端到端 Room/rules 查询与渲染桌面;
4. 之后启动剩余 17 张经典图的逐图分割与人工审校(R8-4 量级)。

## 4. 纪律

0 Provider 调用、未读凭据、官方 PDF 快照只读未改、未覆盖任何美术或
官方数据快照;本增量不含规则变更。
