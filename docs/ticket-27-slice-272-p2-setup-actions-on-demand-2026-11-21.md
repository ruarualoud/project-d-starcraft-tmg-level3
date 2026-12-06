# T27 / S272 P2：首轮 Setup 动作按需交付

## 发现

四组原首轮请求都带上了当前 Setup 的完整动作资格明细。已知敌表组有 103 行，其他三组各 13 行。四组的行都是同一完整菜单下的未列出状态，可选项和明确禁用项均为零。已知组的明细行约 77 KB，包含单位状态及已实现路由的解释。

## 改动

仅在空表 r0 的首轮策略作者收到同一初始 Setup 状态、且完整菜单没有上述两类动作时，先交付当前状态、行数、单位与动作类型，以及逐行的准确读取地址。完整菜单继续通过同一证据目录权限读取。带可选项、带明确禁用项、不同状态和后续作者回合四种反例都保留原正文。

## 正式产品验证

| 分组 | 原正文字节 | 新正文字节 | 降幅 | 可读原件行数 | 新完整请求 |
| --- | ---: | ---: | ---: | ---: | --- |
| R1-DS | 270,609 | 262,498 | 3.00% | 13 | [查看](../build/slice272-p2-setup-action-navigation-RivPkx/R1-DS/workspace/decision-product-journeys/decision-7192e0b6-fe51-461f-9523-82f7a8ec400b/05925ff2-bc35-4b6f-a0b4-78f5667cd81d.json) |
| R1-known-enemy | 375,338 | 309,097 | 17.65% | 103 | [查看](../build/slice272-p2-setup-action-navigation-RivPkx/R1-known-enemy/workspace/decision-product-journeys/decision-672a9af8-03d5-4859-a1c7-03b579b91f35/3f28ba58-a0b5-40a8-bab6-c42f3abf8f1d.json) |
| R1-other-opponent | 270,154 | 262,055 | 3.00% | 13 | [查看](../build/slice272-p2-setup-action-navigation-RivPkx/R1-other-opponent/workspace/decision-product-journeys/decision-2f6eff00-2ea3-48db-a570-cf85c8070c93/c9e33d09-86e3-4cb5-bd34-cacd77ff61b3.json) |
| R1-other-map | 270,779 | 262,668 | 3.00% | 13 | [查看](../build/slice272-p2-setup-action-navigation-RivPkx/R1-other-map/workspace/decision-product-journeys/decision-982e75f3-c377-49bb-b9cf-b7118b9d75a6/1ac78549-9c16-4770-adde-2bb7720a0d00.json) |

四组均由独立副本进入正式产品工作流。初稿、购买清单、参与方来源、计分回执、工具合同、作者任务和回应合同与原请求一致。已知敌表仍显示全部 8 个实际单位实例，三组未知敌表未带入各自实际敌表的实例 ID。冷重开后，正式证据入口按相同数字地址返回完整原件，逐行核对一致。

另在已知敌表组注入一条只读选择。正式作者回应合同受理地址 115 的 /actions/102，下一次准备的请求记录 status=read，返回值与原第 103 行完全相同。它验证按需读取链路；该选择来自工程注入。四份原 Prompt 和原暂停工作流保留。

这里量的是请求正文 UTF-8 字节。模型外发、真实回复、建房均为 0。策略无损和实战提升仍需实际比较。整体验收保持 3/7。

[四组原件与精确读取证据](../build/slice272-p2-setup-action-navigation-RivPkx/verification.json)
