# 当前已接受军表／Plan 的证据索引

这是一份从既有原件生成的只读索引，不是新的终审，也不是完整最终流程报告。A/B/C原接受文件均未修改。完整新流程仍须完成D–G、六项能力论证与后续对局；策略优越性尚未证明。

| 组 | 模式／对手 | 当前版本 | 原生军表汇总 | 比较收尾 |
|---|---|---|---|---|
| A | 固定军表写Plan / tactical_cards:kerrigan_s_swarm | r5 | 2000矿 / 120气 / 9单位 / 29模型 / 11 Supply | 审查后有据保留 |
| B | 可改军表与Plan / tactical_cards:kerrigan_s_swarm | r8 | 2000矿 / 150气 / 8单位 / 31模型 / 13 Supply | 审查后有据保留 |
| C | 可改军表与Plan / tactical_cards:zerg_swarm | r21 | 2000矿 / 170气 / 8单位 / 32模型 / 11 Supply | 审查后延期未定假设 |

**版本注意**：B旧可视报告展示r5；当前接受版本为r8，不能把旧报告当作当前方案。B r8是保留原历史的修订分支（freshGeneration=false），不是本轮从零新生成。

## 已知叙述问题

以下依据原Native审计定位，不重新运行规则或模型；不把模型的自然语言当成工程事实：

- B r8：现摘要将Support 2写为需要；原生来源armySlotsAdded.Support=2为提供容量。不可把原叙述当规则事实。 [原生来源](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/3234905a515d98366f9b97fccfffd68ed63de80f2aa5f74fb2269f9ba636a04a.json)。已接受记录未修改；对原作者选择的具体影响尚未评估，不据此宣布整份Plan或所有事实通过。
- C r21：Engineering Bay的25气是费用，Core 1是提供容量。原生规则计算正确，公开叙述的语义方向不准确。 [原生来源](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/3234905a515d98366f9b97fccfffd68ed63de80f2aa5f74fb2269f9ba636a04a.json)。保留实际购卡/Native合法结果；此索引不回写模型叙述、不撤销原接受或批准新的事实表述。

## A：r5

[接受记录](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-product-journeys/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/acceptance.json) · [完整草案](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/74f89e85017294079f74d4df44e84b4911ca836f57972f04567a87e6be5ebb2c.json) · [原生军表审计](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/2f667029a6e9a5433a6b05aeef653a966aeedf3f5b9237e371edada8915c409e.json) · [实际事件](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/workflow.json)

下表是实际提交事件和逐值差异；字段变化不自动等于策略改善。完整公开理由、对应请求和原件路径在[机器可读索引](ticket-27-slice-272-current-accepted-evidence-2026-11-02.json)的本组 revisions 中。未导出隐含思维链或凭据。

| 修订 | 实际事件 | 军表变化 | Plan变化 |
|---|---|---|---|
| [r0](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/8297e40b8957c66159349bec4ded0e8350343c3674709dc366006c963c48af49.json) | 2 | 新增9单位；卡牌选择变化 | 未变 |
| [r1](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/ee49b3674cda7da07b6748ce871feb7643ab2852f05315a743306289d1aca26e.json) | 140 | 未变 | schema、planId、planStatus、sideKey、presetRoster、planFabricated、hiddenChainOfThoughtIncluded、presetBinding、来源元数据、rosterCandidate、计分路线、损耗与资源预算、单位／卡牌用途、部署与行动构想、对手假设、应对方案、重规划条件、比较记录、工具来源、公开摘要、authorityBoundary、trainingTruth、budgetAcceptance |
| [r2](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/9fbd175c858c38c75029a9f9336ebfa1bba7a355ed15c258aa7828e7e8cfc4f6.json) | 262 | 未变 | 计分路线、损耗与资源预算 |
| [r3](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/21706b8fbf30976ca7351f4f20f109117e7812df3c9c85175d30d47c0017ef76.json) | 2192 | 未变 | 部署与行动构想 |
| [r4](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/9da593edd9581915e2c97a61d14d44d5e1aed9a5e9682df0ee1d715585f4b635.json) | 2409 | 未变 | 部署与行动构想 |
| [r5](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/74f89e85017294079f74d4df44e84b4911ca836f57972f04567a87e6be5ebb2c.json) | 3111 | 未变 | 单位／卡牌用途 |

六域最终审核原件：[component_choices](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/be7659bafd526c41af504cc8336061de54fd960b31acc64ffd7fc051b0d98e8c.json) · [scoring_and_timing](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/3f28fd2d97520d7ca9aae568473246873799bcf03ce07f25950ad5e356f99b32.json) · [map_and_arrival](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/b260d75771b8866717c748f0931f00c6a5b2089fef7ceaa43efa4886ed7ef1ff.json) · [combat_and_losses](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/57869741e986a678fb02383b493bd94ee3c98176ab76ccced565dac2114c5a30.json) · [opponent_and_counters](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/0ccd0c692d6a354141f3b37b6ea8f49648d4c0d89e2ea7a4538483e49f40ed9c.json) · [plan_continuity](../build/slice272-product-generation-v645-rXHPkv/workspace/decision-workflows/decision-934ec587-0bf9-46f5-ab4e-054ad9b39c12/artifacts/30ea25690c97c3127074351b5e356fa5cfaaf9b1e0cae5bc1a817052fecd3f87.json)

## B：r8

[接受记录](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-product-journeys/resource-author-slice272-resource-author-c28-FQEHDv/acceptance.json) · [完整草案](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/535b9d3dd57de28f9ab1abdc6f5a85c0d78e631d9dce28d6f5a068815ee1774c.json) · [原生军表审计](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/88f8c39705589bcf0f1a0c0bc03df7ef71beecab5865aec7bded45451f9ef40c.json) · [实际事件](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/workflow.json)

下表是实际提交事件和逐值差异；字段变化不自动等于策略改善。完整公开理由、对应请求和原件路径在[机器可读索引](ticket-27-slice-272-current-accepted-evidence-2026-11-02.json)的本组 revisions 中。未导出隐含思维链或凭据。

| 修订 | 实际事件 | 军表变化 | Plan变化 |
|---|---|---|---|
| [r0](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/e58a375f9a24d5139aea51a2606847ac0845e3491cce4bf611b543a3557bf9da.json) | 2 | 卡牌选择变化 | 未变 |
| [r1](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/c20f31d4b40263c61dfb79cd9399018afeb616c95e6b7297613d902e8457ede2.json) | 1844 | 新增8单位；卡牌选择变化 | schema、planId、planStatus、sideKey、presetRoster、planFabricated、hiddenChainOfThoughtIncluded、presetBinding、来源元数据、rosterCandidate、计分路线、损耗与资源预算、单位／卡牌用途、部署与行动构想、对手假设、应对方案、重规划条件、比较记录、工具来源、公开摘要、authorityBoundary、trainingTruth、budgetAcceptance |
| [r2](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/3d286dc92341f6119eab65f380892364cbdd368f44a2c0ce409c004a83c64a00.json) | 1949 | 未变 | 计分路线、损耗与资源预算、部署与行动构想 |
| [r3](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/e0c978baa3a68daf01bbd592cd323a0f5cc0d6ff0da3d8ac257142969c38bb96.json) | 3246 | 未变 | 单位／卡牌用途、部署与行动构想、对手假设、应对方案、重规划条件 |
| [r4](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/2b3a1aa94bbb1eda081f0303efd04eaef624c81b3ff6022ac220f2d86c22ca70.json) | 4655 | 未变 | 单位／卡牌用途 |
| [r5](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/243faa0d795f73dce8a7c3e3c69eb50f033aaab22bbea4a9111814614b0b9dbb.json) | 5409 | 未变 | 单位／卡牌用途、部署与行动构想 |
| [r6](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/d5675b26ada8c505d06ef3f25157466b951c225962648d30049882e3b81b0844.json) | 6227 | 未变 | 单位／卡牌用途、公开摘要 |
| [r7](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/ff73cfab3aecce24bbc4123d0434b135dd02344d64a6692d22275e8f95d942ab.json) | 6478 | 未变 | 单位／卡牌用途、公开摘要 |
| [r8](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/535b9d3dd57de28f9ab1abdc6f5a85c0d78e631d9dce28d6f5a068815ee1774c.json) | 6553 | 未变 | 单位／卡牌用途、公开摘要 |

六域最终审核原件：[component_choices](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/fc5ae376c4aa3de2021ced80e87007866e3c9f992be337ed5f9310649fb0246c.json) · [scoring_and_timing](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/70c4a53e55e6a08e5998835aab45f9ff4b38abb7fc7b3f73826b925ac1f3c65c.json) · [map_and_arrival](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/df4335d70f3f46a387065532125a00ebe1dbc5c7d784aecd9c1beeb468cc3519.json) · [combat_and_losses](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/1cf80472642bb9796431b15acc580b3a14f86f8d8facb6f5d9ece64164e6648d.json) · [opponent_and_counters](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/82ed79be986377525bc0f24a149725a68587856ef5a6e381838704807506d604.json) · [plan_continuity](../build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv/artifacts/f31f2c7908da9128027b03bd30f8fbfa6a873980a49b0786ac4269e08ff073d6.json)

## C：r21

[接受记录](../build/slice272-product-generation-v645-4NftZx/workspace/decision-product-journeys/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/acceptance.json) · [完整草案](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe.json) · [原生军表审计](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/3234905a515d98366f9b97fccfffd68ed63de80f2aa5f74fb2269f9ba636a04a.json) · [实际事件](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/workflow.json)

下表是实际提交事件和逐值差异；字段变化不自动等于策略改善。完整公开理由、对应请求和原件路径在[机器可读索引](ticket-27-slice-272-current-accepted-evidence-2026-11-02.json)的本组 revisions 中。未导出隐含思维链或凭据。

| 修订 | 实际事件 | 军表变化 | Plan变化 |
|---|---|---|---|
| [r0](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/aca99298bb6b847001bd75f0a9e603e0591487af5206b8b5a66cbb16196b2536.json) | 2 | 卡牌选择变化 | 未变 |
| [r1](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9f52e6c7a1f5e50ca8ccc5230b613c36ddc0f503897e096a5198200ef08250ab.json) | 483 | 新增5单位；卡牌选择变化 | schema、planId、planStatus、sideKey、presetRoster、planFabricated、hiddenChainOfThoughtIncluded、presetBinding、来源元数据、rosterCandidate、计分路线、损耗与资源预算、单位／卡牌用途、部署与行动构想、对手假设、应对方案、重规划条件、比较记录、工具来源、公开摘要、authorityBoundary、trainingTruth、budgetAcceptance |
| [r2](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/7ce9eb6cb0d84446584266eb76d0d613048d9b01f46c91add584f130b84cc1e3.json) | 625 | 未变 | 计分路线、损耗与资源预算、部署与行动构想、公开摘要 |
| [r3](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9de80bae66952ed6e8d76063909820e80e55fedbfb93d01e2afadc1a1e98780e.json) | 888 | 未变 | 部署与行动构想 |
| [r4](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/7e8cf696e5b87f8a9f36bd64b18f25e4c3d8d7ae2d063b915f58dd67e083cba8.json) | 986 | 新增1单位；修改1单位 | rosterCandidate、损耗与资源预算、单位／卡牌用途、公开摘要 |
| [r5](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/852dd9a8ee049442d2d1b79fc77187d851a25686b445182ac05f0f6a5ee28a0c.json) | 1076 | 新增1单位；修改1单位 | rosterCandidate、损耗与资源预算、单位／卡牌用途、公开摘要 |
| [r6](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/7450b82c4ce3387a1062f8c0338350b36c81554c88258c41fa22605982a83c6c.json) | 1176 | 修改1单位 | rosterCandidate、损耗与资源预算、单位／卡牌用途、公开摘要 |
| [r7](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/1b007960a5767d2888f4fb25c459da5be0bc269ea5a256e555bc579907050aa3.json) | 1368 | 修改1单位 | rosterCandidate、损耗与资源预算、公开摘要 |
| [r8](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/37f05fbd0a59a92ac90a92fcbfbcdf4751cffa0e50ab831baa53e4dce2dadb94.json) | 1473 | 新增1单位 | rosterCandidate、计分路线、损耗与资源预算、重规划条件、公开摘要 |
| [r9](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/f379884a1386f957ec43d08834a8229821b3c9335a34ec6745a9fc08842b8e7b.json) | 1580 | 未变 | 计分路线、单位／卡牌用途、重规划条件 |
| [r10](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/b7be7c4013529d94c49c16532f5bda52bc6b882b965e36721933d75eb2fa08a2.json) | 1683 | 未变 | 单位／卡牌用途 |
| [r11](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/5b4ba1b38ec91050838b18d00dca1feeeefdeeb4b46f34b155cd12382b23065e.json) | 2231 | 未变 | 部署与行动构想、公开摘要 |
| [r12](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/a55ecd96a6f26747c1379b8cb37c68e514ecf61a880bbd39d3b48c63083649cf.json) | 2341 | 未变 | 部署与行动构想 |
| [r13](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/8bb64ba76c0e8a220e623d1a326619edd7b208b0d04e89f25305c38f45cdf33c.json) | 2847 | 未变 | 公开摘要 |
| [r14](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/0a985f479a3ef99bcc80d41ea293d23ef424dbd689df58c440f206748f9bb0ea.json) | 3376 | 未变 | 公开摘要 |
| [r15](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/0384f27b4767aef4e5f14f2e929935f366f0f4b25328454f216d669a44386be3.json) | 4436 | 未变 | 部署与行动构想 |
| [r16](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/d629799e3bb79574652b684075485cbef9131b8808a675b825c6ebcbef95703a.json) | 5383 | 未变 | 单位／卡牌用途、公开摘要 |
| [r17](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/fc1170020d7835a024b4e29cf4cec54f11e7207576ceea1fe8125c81d81453e8.json) | 5630 | 未变 | 单位／卡牌用途、公开摘要 |
| [r18](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/056e5141adc98360ac03867921484afdbccd0c111432e6a168c2364400b71bf6.json) | 5854 | 未变 | 公开摘要 |
| [r19](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/ae1e17f97cab3cefb323b2a3397f6e1c4a0ea3b24b24d626457134d6548786a5.json) | 6564 | 未变 | 对手假设、应对方案、重规划条件 |
| [r20](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/14575c6257c015d26308758f1b046ca8b7c695e95b930e19f9f1beef00f24128.json) | 7081 | 未变 | 损耗与资源预算、部署与行动构想 |
| [r21](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9dbcdbfec6ea6b1b94d8c7bda2a0e8fcfe1bcb7efbd1c061a62cca2bf05a70fe.json) | 7699 | 卡牌选择变化 | rosterCandidate、单位／卡牌用途、公开摘要 |

六域最终审核原件：[component_choices](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/4976596c73e87caccb4df608f466359993d09a092619d29f7699c7d478ec23cb.json) · [scoring_and_timing](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/3f030f08ad86de8cfbec3824a8f01ce3703794831b509f3027b793804e604b8f.json) · [map_and_arrival](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/1eed06ac4a17654065b5ce19387d36601e0a9b0401f1d2ac155bbcbe54309e28.json) · [combat_and_losses](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/3f0fc75e6e583c0e5fc88ada56062df3d8092e9eefa03c60b5abb7d11d4d2ad9.json) · [opponent_and_counters](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/590dcc1a3ca4142cefb2eb3065dd7e02be1c3d533e7536c217692d7a9d1f9276.json) · [plan_continuity](../build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/artifacts/9e13ff1ab1c6808f832352a1beb108e4f8d74ab17be240e4b5a7c02ca59a9b18.json)

## 后续事实方向覆盖缺口

A/B/C使用相同 sourceLockHash 与 normalizedDatasetHash；上面的卡牌原生来源可在此冻结版本范围内对照。现共享 fact-slots 自动投影覆盖军表总量、单位和单位集合，没有投影所选战术卡的费用与容量方向；已有资源菜单虽提供 slotCapacityGranted，不能等同事实审核已核对叙述语义。

后续应把同一Native tacticalCardRows的购买费用、槽位类别及提供容量投影为带明确语义的Host事实；审核提取作者的事实主张，Host确认来源冲突后交回作者。不能用新增一次泛泛审核或全篇关键词替换冒充解决，也不能直接改旧已接受文件。先用此处确切原句与原审计做同产品定点交接，过门后才修订受影响作者叙述。战略偏好仍由模型决定；实际购卡、军表合法性和数值结果不得篡改。
