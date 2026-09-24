# Ticket 24 / Slice 254-R8-3 — 三图同版接线:Rules/空间查询 ↔ Web 实际显示(v1,2026-09-24)

> 按 2026-09-24 重订文档(拓扑合同 §1:用户看到的、Room 应用的、Agent
> 查询的规则几何必须同变体同版本)与旧 R8 计划 §7 R8-3 行执行。
> Room/kernel 集成仍属 Codex;本片证明三图 PoC 绑定从内容模块到适配器
> 查询到真实 Web 组件渲染的**同版一致性**。

## 1. 交付物

- 聚焦门禁:`scripts/verify-ticket-24-slice-254r8-3-same-version-wiring-v1.mjs`
- 报告:`build/ticket-24-slice-254r8-3-same-version-wiring-v1/r8-3-wiring-report.json`
  (reportHash `d12a2eaa…344aea4`)
- 截图:18 张三态截图 + 6 张并排合成图 +
  `screenshot-captions-zh.md`

## 2. 验证收据

命令:`node scripts/verify-ticket-24-slice-254r8-3-same-version-wiring-v1.mjs`

**PASS,exit 0,15/15 检查,18 张截图,0 浏览器错误,0 Provider 调用**
(两轮收敛:第一轮 testID 属性名应为 data-testid;第二轮详情点按目标改为
紧凑凸区域;第三轮修复 C 组 check 未 await 导致截图漏记的门禁自身缺陷,
修复后一次通过)。

逐图(Lost Temple / Blue Storm / Abyssal Reef):

- **A 适配器侧**:内容模块经官方契约工厂构建,编译 cell 几何,真实点查询
  (impassable 阻挡)+ 移动路径断言,携带 bindingHash。
- **B 同版一致性**:真实 App 组件(semantic-map-terrain-layer.tsx,经
  esbuild + react-native-web 打包,254-R7 同款 harness)从**同一内容模块**
  构建绑定渲染;`window.__bindingHash` === 适配器侧 bindingHash;SVG 轮廓
  数 ≥ 绑定区域数;DOM 投影探针(getScreenCTM 反变换)在 1.5px 容差内
  吻合归一化↔英寸↔美术像素映射。
- **C 截图证据**:每图每尺寸三态(官方原图 / 规则叠加 / 详情展开)+
  并排合成图;390px 无横向溢出。

## 3. 显示变体纪律

Web 层显示默认 = **art-true v2**;Lost Temple 的 tabletop-adjusted 变体保持
标注提案(`proposal_pending_user_review`),不进入显示默认,更不进 Room。
不存在"显示 art-true、暗用扩宽规则走廊"的差异——门禁两侧读同一模块。

## 4. 如实声明

- harness 是证据工具,不是生产路由;生产页面的数据源切换属 Codex 集成缝。
- 390px 与桌面截图已按实际使用尺寸人工审查可读性(图例横滑、详情卡、
  中文歧义清单均可读)。
- 未碰主工作树、Ticket 23/27;无关脏文件
  `scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs` 原样保留。
