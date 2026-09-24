// Ticket 24 / Slice 254-R8-4 — Match Point Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const MATCH_POINT_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc1_match_point_1_4_v1",
  "displayName": "Match Point",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/match-point-display-v2.png",
    "pixelSize": {
      "width": 1254,
      "height": 1254
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "2a0878c910f6729bd8cbde1598060dd25034751d90555963d4603f54a62b429b"
  },
  "normalizedSpace": {
    "width": 1000,
    "height": 1000,
    "origin": "bottom_left"
  },
  "battlefield": {
    "widthInches": 36,
    "heightInches": 36,
    "origin": "bottom_left"
  },
  "partitions": [
    {
      "partitionId": "deck_center_north",
      "label": "deck center north",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              687.5,
              362.5
            ],
            [
              727.5,
              352.5
            ],
            [
              807.5,
              362.5
            ],
            [
              842.5,
              337.5
            ],
            [
              817.5,
              297.5
            ],
            [
              832.5,
              277.5
            ],
            [
              827.5,
              257.5
            ],
            [
              847.5,
              242.5
            ],
            [
              842.5,
              227.5
            ],
            [
              847.5,
              222.5
            ],
            [
              852.5,
              217.5
            ],
            [
              832.5,
              192.5
            ],
            [
              802.5,
              172.5
            ],
            [
              732.5,
              192.5
            ],
            [
              692.5,
              172.5
            ],
            [
              602.5,
              227.5
            ],
            [
              602.5,
              247.5
            ],
            [
              607.5,
              252.5
            ],
            [
              612.5,
              257.5
            ],
            [
              607.5,
              262.5
            ],
            [
              602.5,
              267.5
            ],
            [
              602.5,
              307.5
            ],
            [
              687.5,
              362.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 0,
        "componentCells": 1543,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_center_north_cliff_1",
      "label": "deck_center_north cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            687.5,
            362.5
          ],
          [
            687.5,
            362.5
          ],
          [
            727.5,
            352.5
          ],
          [
            807.5,
            362.5
          ],
          [
            842.5,
            337.5
          ],
          [
            817.5,
            297.5
          ],
          [
            832.5,
            277.5
          ],
          [
            827.5,
            257.5
          ],
          [
            847.5,
            242.5
          ],
          [
            842.5,
            227.5
          ],
          [
            847.5,
            222.5
          ],
          [
            852.5,
            217.5
          ],
          [
            832.5,
            192.5
          ],
          [
            802.5,
            172.5
          ],
          [
            732.5,
            192.5
          ],
          [
            692.5,
            172.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 0,
        "componentCells": 1543,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "deck_center_west",
      "label": "deck center west",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              212.5,
              777.5
            ],
            [
              297.5,
              777.5
            ],
            [
              392.5,
              722.5
            ],
            [
              392.5,
              692.5
            ],
            [
              412.5,
              642.5
            ],
            [
              312.5,
              582.5
            ],
            [
              297.5,
              582.5
            ],
            [
              282.5,
              602.5
            ],
            [
              267.5,
              592.5
            ],
            [
              247.5,
              597.5
            ],
            [
              232.5,
              582.5
            ],
            [
              197.5,
              592.5
            ],
            [
              197.5,
              662.5
            ],
            [
              177.5,
              682.5
            ],
            [
              177.5,
              697.5
            ],
            [
              157.5,
              712.5
            ],
            [
              152.5,
              737.5
            ],
            [
              212.5,
              777.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 1,
        "componentCells": 1498,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_center_west_cliff_1",
      "label": "deck_center_west cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            247.5,
            597.5
          ],
          [
            232.5,
            582.5
          ],
          [
            197.5,
            592.5
          ],
          [
            197.5,
            662.5
          ],
          [
            177.5,
            682.5
          ],
          [
            177.5,
            697.5
          ],
          [
            157.5,
            712.5
          ],
          [
            152.5,
            737.5
          ],
          [
            212.5,
            777.5
          ],
          [
            212.5,
            777.5
          ],
          [
            297.5,
            777.5
          ],
          [
            392.5,
            722.5
          ],
          [
            392.5,
            692.5
          ],
          [
            412.5,
            642.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 1,
        "componentCells": 1498,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "deck_northwest",
      "label": "deck northwest",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              77.5,
              997.5
            ],
            [
              197.5,
              997.5
            ],
            [
              212.5,
              947.5
            ],
            [
              177.5,
              927.5
            ],
            [
              177.5,
              912.5
            ],
            [
              157.5,
              887.5
            ],
            [
              107.5,
              872.5
            ],
            [
              87.5,
              847.5
            ],
            [
              62.5,
              847.5
            ],
            [
              2.5,
              887.5
            ],
            [
              2.5,
              957.5
            ],
            [
              17.5,
              972.5
            ],
            [
              52.5,
              977.5
            ],
            [
              77.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 2,
        "componentCells": 951,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_northwest_cliff_1",
      "label": "deck_northwest cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            77.5,
            997.5
          ],
          [
            197.5,
            997.5
          ],
          [
            212.5,
            947.5
          ],
          [
            177.5,
            927.5
          ],
          [
            177.5,
            912.5
          ],
          [
            157.5,
            887.5
          ],
          [
            107.5,
            872.5
          ],
          [
            87.5,
            847.5
          ],
          [
            62.5,
            847.5
          ],
          [
            2.5,
            887.5
          ],
          [
            2.5,
            957.5
          ],
          [
            17.5,
            972.5
          ],
          [
            52.5,
            977.5
          ],
          [
            77.5,
            997.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 2,
        "componentCells": 951,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "deck_southeast",
      "label": "deck southeast",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              932.5,
              142.5
            ],
            [
              947.5,
              142.5
            ],
            [
              997.5,
              112.5
            ],
            [
              997.5,
              37.5
            ],
            [
              957.5,
              22.5
            ],
            [
              942.5,
              2.5
            ],
            [
              827.5,
              2.5
            ],
            [
              812.5,
              12.5
            ],
            [
              797.5,
              47.5
            ],
            [
              817.5,
              57.5
            ],
            [
              832.5,
              82.5
            ],
            [
              932.5,
              142.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 3,
        "componentCells": 832,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_southeast_cliff_1",
      "label": "deck_southeast cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            932.5,
            142.5
          ],
          [
            947.5,
            142.5
          ],
          [
            997.5,
            112.5
          ],
          [
            997.5,
            37.5
          ],
          [
            957.5,
            22.5
          ],
          [
            942.5,
            2.5
          ],
          [
            827.5,
            2.5
          ],
          [
            812.5,
            12.5
          ],
          [
            797.5,
            47.5
          ],
          [
            817.5,
            57.5
          ],
          [
            832.5,
            82.5
          ],
          [
            932.5,
            142.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 3,
        "componentCells": 832,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "deck_west_mid",
      "label": "deck west mid",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              12.5,
              477.5
            ],
            [
              67.5,
              432.5
            ],
            [
              67.5,
              417.5
            ],
            [
              97.5,
              387.5
            ],
            [
              142.5,
              362.5
            ],
            [
              132.5,
              312.5
            ],
            [
              92.5,
              302.5
            ],
            [
              62.5,
              282.5
            ],
            [
              47.5,
              282.5
            ],
            [
              2.5,
              312.5
            ],
            [
              2.5,
              462.5
            ],
            [
              12.5,
              477.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 4,
        "componentCells": 714,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_west_mid_cliff_1",
      "label": "deck_west_mid cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            12.5,
            477.5
          ],
          [
            67.5,
            432.5
          ],
          [
            67.5,
            417.5
          ],
          [
            97.5,
            387.5
          ],
          [
            142.5,
            362.5
          ],
          [
            132.5,
            312.5
          ],
          [
            92.5,
            302.5
          ],
          [
            62.5,
            282.5
          ],
          [
            47.5,
            282.5
          ],
          [
            2.5,
            312.5
          ],
          [
            2.5,
            462.5
          ],
          [
            12.5,
            477.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 4,
        "componentCells": 714,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "deck_east_mid",
      "label": "deck east mid",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              952.5,
              687.5
            ],
            [
              997.5,
              662.5
            ],
            [
              997.5,
              487.5
            ],
            [
              947.5,
              507.5
            ],
            [
              947.5,
              547.5
            ],
            [
              877.5,
              592.5
            ],
            [
              862.5,
              612.5
            ],
            [
              877.5,
              652.5
            ],
            [
              902.5,
              657.5
            ],
            [
              952.5,
              687.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 5,
        "componentCells": 699,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": "亮金属台=高台,亮边为缘,角部扶梯为坡道;台面暗色镶嵌纹为视觉装饰。"
    },
    {
      "partitionId": "deck_east_mid_cliff_1",
      "label": "deck_east_mid cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            952.5,
            687.5
          ],
          [
            997.5,
            662.5
          ],
          [
            997.5,
            487.5
          ],
          [
            947.5,
            507.5
          ],
          [
            947.5,
            547.5
          ],
          [
            877.5,
            592.5
          ],
          [
            862.5,
            612.5
          ],
          [
            877.5,
            652.5
          ],
          [
            902.5,
            657.5
          ],
          [
            952.5,
            687.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.55 and s < 0.25 (light metal deck platforms)",
        "componentIndex": 5,
        "componentCells": 699,
        "gridHash": "9ec64943766ad07c35e39332758b4945e24cf50f4060edd6d2c841a529220c0f",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "centre_boulder_ring",
      "label": "centre broken boulder ring",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              455,
              555
            ],
            [
              520,
              562
            ],
            [
              558,
              528
            ],
            [
              562,
              470
            ],
            [
              522,
              438
            ],
            [
              462,
              442
            ],
            [
              440,
              482
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "中央碎石残环=结构;环内地面保持开放(残环有缺口)。"
    },
    {
      "partitionId": "ramp_deck_cn_west",
      "label": "centre-north deck west stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            622.5,
            262.5
          ],
          [
            567.5,
            262
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_cw_south",
      "label": "centre-west deck south stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            291,
            596
          ],
          [
            315,
            546.5
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_nw_se",
      "label": "northwest deck SE stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            145.5,
            896.5
          ],
          [
            189.5,
            863.5
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_se_nw",
      "label": "southeast deck NW stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            847,
            79
          ],
          [
            793.5,
            91.5
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_wm_se",
      "label": "west-mid deck SE stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            66,
            417.5
          ],
          [
            71.5,
            472.5
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_em_sw",
      "label": "east-mid deck SW stair",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            945,
            522.5
          ],
          [
            953.5,
            468
          ]
        ],
        "widthNormalized": 50,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    }
  ],
  "review": {
    "authoredAt": "2026-09-24",
    "author": "kimi-project-d-ui-lead",
    "method": "cv_candidate_human_reviewed_r8-4",
    "toolchain": "ticket-24-slice-254r8-2-measure-kit-v1",
    "candidateContoursOnly": "visual classes carry no rules semantics",
    "ambiguities": [
      "台面上的暗色十字/骨形镶嵌纹与小碎石为地面装饰(visual_only,裁剪复核 orig(400-700,430-650));中央碎石残环设结构。",
      "未测得纯黑太空:暗地板为可通行地面,不设区域。",
      "坡道角梯位置按全图判读(±16 容差),叠加图复核标记 pending review。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "87f43d69333a5a738be1ee5e72b611833b972134c5bee48e10db0fc98efc8857"
});
