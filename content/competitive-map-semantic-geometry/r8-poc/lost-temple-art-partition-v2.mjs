// Ticket 24 / Slice 254-R8-2 — Lost Temple Layer A art partition
// (human-reviewed, art-true; visual classes only, no rules semantics).
// Generated deterministically by
// scripts/support/ticket-24-slice-254r8-2-poc-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const LOST_TEMPLE_ART_PARTITION_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc1_lost_temple_v1",
  "displayName": "Lost Temple",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png",
    "pixelSize": {
      "width": 1536,
      "height": 1024
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "0e446eef900ac64f0e685157102c35479ddf6ca62703374b9b54f9fe132b5a6c"
  },
  "normalizedSpace": {
    "width": 1000,
    "height": 1000,
    "origin": "bottom_left"
  },
  "battlefield": {
    "widthInches": 54,
    "heightInches": 36,
    "origin": "bottom_left"
  },
  "partitions": [
    {
      "partitionId": "northwest_water_system",
      "label": "Northwest water system",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              243,
              1000
            ],
            [
              313,
              1000
            ],
            [
              311,
              988
            ],
            [
              306,
              953
            ],
            [
              293,
              938
            ],
            [
              296,
              908
            ],
            [
              288,
              873
            ],
            [
              273,
              798
            ],
            [
              328,
              748
            ],
            [
              363,
              748
            ],
            [
              393,
              708
            ],
            [
              343,
              663
            ],
            [
              323,
              673
            ],
            [
              283,
              663
            ],
            [
              248,
              683
            ],
            [
              278,
              733
            ],
            [
              228,
              783
            ],
            [
              173,
              803
            ],
            [
              98,
              753
            ],
            [
              78,
              718
            ],
            [
              58,
              738
            ],
            [
              38,
              718
            ],
            [
              43,
              693
            ],
            [
              13,
              683
            ],
            [
              0,
              698
            ],
            [
              0,
              783
            ],
            [
              38,
              768
            ],
            [
              78,
              798
            ],
            [
              103,
              788
            ],
            [
              118,
              808
            ],
            [
              148,
              803
            ],
            [
              168,
              828
            ],
            [
              188,
              833
            ],
            [
              213,
              868
            ],
            [
              203,
              883
            ],
            [
              208,
              903
            ],
            [
              243,
              928
            ],
            [
              243,
              968
            ],
            [
              233,
              978
            ]
          ],
          [
            [
              248,
              903
            ],
            [
              253,
              888
            ],
            [
              243,
              883
            ],
            [
              238,
              893
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 split this connected system into two regions at an assumed neck; the masks show one connected body with an east arm reaching norm x393 y708-748. West/top extents snapped to the board edges the component touches. R8-2 C2: east arm edge pulled back to the transect-measured waterline (transects at norm y880/920/950); the white rock bank between water and plateau stays passable ground (consistent with the west_shelf rubble precedent)."
    },
    {
      "partitionId": "east_channel",
      "label": "East water channel",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              798,
              873
            ],
            [
              823,
              863
            ],
            [
              818,
              843
            ],
            [
              828,
              833
            ],
            [
              848,
              833
            ],
            [
              863,
              818
            ],
            [
              893,
              818
            ],
            [
              953,
              773
            ],
            [
              978,
              773
            ],
            [
              993,
              783
            ],
            [
              1000,
              693
            ],
            [
              988,
              683
            ],
            [
              933,
              748
            ],
            [
              918,
              748
            ],
            [
              918,
              773
            ],
            [
              883,
              803
            ],
            [
              863,
              798
            ],
            [
              833,
              813
            ],
            [
              758,
              783
            ],
            [
              758,
              823
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 over-extended this channel west to x698 and south to y707; the measured body starts at x758 / y683 and touches the east board edge at y693."
    },
    {
      "partitionId": "south_lake_system",
      "label": "South lake system",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              733,
              458
            ],
            [
              748,
              453
            ],
            [
              738,
              438
            ],
            [
              748,
              413
            ],
            [
              733,
              393
            ],
            [
              763,
              368
            ],
            [
              798,
              358
            ],
            [
              818,
              328
            ],
            [
              868,
              303
            ],
            [
              908,
              303
            ],
            [
              928,
              288
            ],
            [
              948,
              308
            ],
            [
              1000,
              323
            ],
            [
              993,
              238
            ],
            [
              983,
              253
            ],
            [
              958,
              263
            ],
            [
              943,
              253
            ],
            [
              923,
              263
            ],
            [
              863,
              253
            ],
            [
              818,
              233
            ],
            [
              803,
              218
            ],
            [
              803,
              203
            ],
            [
              778,
              183
            ],
            [
              818,
              168
            ],
            [
              823,
              158
            ],
            [
              803,
              138
            ],
            [
              783,
              138
            ],
            [
              763,
              118
            ],
            [
              763,
              103
            ],
            [
              798,
              73
            ],
            [
              798,
              48
            ],
            [
              848,
              13
            ],
            [
              838,
              0
            ],
            [
              743,
              8
            ],
            [
              748,
              68
            ],
            [
              718,
              108
            ],
            [
              708,
              138
            ],
            [
              728,
              193
            ],
            [
              718,
              203
            ],
            [
              713,
              238
            ],
            [
              695,
              288
            ],
            [
              693,
              308
            ],
            [
              663,
              333
            ],
            [
              643,
              318
            ],
            [
              583,
              303
            ],
            [
              548,
              308
            ],
            [
              528,
              323
            ],
            [
              533,
              333
            ],
            [
              558,
              338
            ],
            [
              573,
              363
            ],
            [
              593,
              343
            ],
            [
              608,
              343
            ],
            [
              613,
              358
            ],
            [
              663,
              403
            ],
            [
              658,
              423
            ],
            [
              673,
              438
            ],
            [
              713,
              438
            ]
          ],
          [
            [
              723,
              343
            ],
            [
              773,
              328
            ],
            [
              773,
              308
            ],
            [
              753,
              288
            ],
            [
              748,
              258
            ],
            [
              728,
              293
            ],
            [
              728,
              313
            ],
            [
              713,
              328
            ]
          ],
          [
            [
              783,
              293
            ],
            [
              803,
              278
            ],
            [
              778,
              258
            ],
            [
              773,
              283
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 missed the west arm to x528 (y303-363), the northern bulge to y458, and both islands; the tail reaches the bottom board edge at norm x743-838. R8-2 C3: west arm phantom north bump removed (column scans: ground at norm x690-703 y258-280); two measured islands stay holes."
    },
    {
      "partitionId": "wall_northwest",
      "label": "Temple wall (northwest)",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              387,
              599
            ],
            [
              404,
              614
            ],
            [
              423,
              624
            ],
            [
              439,
              632
            ],
            [
              445,
              620
            ],
            [
              429,
              612
            ],
            [
              412,
              602
            ],
            [
              395,
              589
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Northwest diagonal wall segment guarding the temple clearing; capsule around the measured strong-edge spine, standing inside the ring's smoothed clearing hole."
    },
    {
      "partitionId": "wall_northeast",
      "label": "Temple wall (northeast)",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              560,
              630
            ],
            [
              579,
              624
            ],
            [
              598,
              616
            ],
            [
              614,
              605
            ],
            [
              606,
              593
            ],
            [
              592,
              604
            ],
            [
              575,
              610
            ],
            [
              556,
              616
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Northeast diagonal wall segment; the probe anchor was re-centred onto the measured edge core at norm (595,610); capsule around the strong-edge spine inside the smoothed clearing."
    },
    {
      "partitionId": "wall_southwest",
      "label": "Temple wall (southwest)",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              391,
              468
            ],
            [
              411,
              458
            ],
            [
              431,
              448
            ],
            [
              447,
              438
            ],
            [
              439,
              426
            ],
            [
              425,
              436
            ],
            [
              405,
              446
            ],
            [
              385,
              456
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Southwest diagonal wall segment; capsule around the strong-edge spine inside the smoothed clearing."
    },
    {
      "partitionId": "wall_southeast",
      "label": "Temple wall (southeast)",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              554,
              445
            ],
            [
              572,
              454
            ],
            [
              591,
              464
            ],
            [
              606,
              475
            ],
            [
              614,
              465
            ],
            [
              599,
              452
            ],
            [
              578,
              442
            ],
            [
              560,
              433
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Southeast diagonal wall segment; capsule around the strong-edge spine inside the smoothed clearing."
    },
    {
      "partitionId": "north_plateau",
      "label": "North plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              353,
              1000
            ],
            [
              633,
              1000
            ],
            [
              648,
              938
            ],
            [
              658,
              928
            ],
            [
              658,
              878
            ],
            [
              643,
              868
            ],
            [
              618,
              873
            ],
            [
              598,
              853
            ],
            [
              603,
              843
            ],
            [
              583,
              848
            ],
            [
              563,
              798
            ],
            [
              548,
              788
            ],
            [
              553,
              773
            ],
            [
              533,
              768
            ],
            [
              503,
              793
            ],
            [
              493,
              818
            ],
            [
              463,
              803
            ],
            [
              463,
              778
            ],
            [
              443,
              808
            ],
            [
              418,
              818
            ],
            [
              378,
              873
            ],
            [
              348,
              863
            ],
            [
              338,
              873
            ],
            [
              343,
              913
            ],
            [
              333,
              933
            ],
            [
              358,
              958
            ]
          ],
          [
            [
              483,
              988
            ],
            [
              518,
              988
            ],
            [
              538,
              963
            ],
            [
              518,
              978
            ],
            [
              458,
              963
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 had NO region on this measured plateau. Standable top follows the sunlit dirt; the enclosed mineral field stays a hole; southern tongue is the ramp (see ambiguities)."
    },
    {
      "partitionId": "southwest_plateau",
      "label": "Southwest plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              398,
              288
            ],
            [
              478,
              268
            ],
            [
              483,
              263
            ],
            [
              458,
              248
            ],
            [
              503,
              218
            ],
            [
              503,
              198
            ],
            [
              473,
              178
            ],
            [
              478,
              158
            ],
            [
              468,
              153
            ],
            [
              453,
              163
            ],
            [
              438,
              148
            ],
            [
              458,
              108
            ],
            [
              433,
              33
            ],
            [
              438,
              23
            ],
            [
              423,
              23
            ],
            [
              398,
              0
            ],
            [
              128,
              0
            ],
            [
              123,
              13
            ],
            [
              138,
              38
            ],
            [
              183,
              63
            ],
            [
              208,
              93
            ],
            [
              213,
              138
            ],
            [
              273,
              193
            ],
            [
              323,
              223
            ],
            [
              353,
              213
            ],
            [
              363,
              223
            ],
            [
              363,
              243
            ]
          ],
          [
            [
              263,
              58
            ],
            [
              283,
              43
            ],
            [
              323,
              43
            ],
            [
              313,
              33
            ],
            [
              288,
              33
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1's small 'south overlook' shelf is absorbed into this measured plateau; the topology cliff anchor (345,275) lies on open ground just north of the rim, recorded honestly."
    },
    {
      "partitionId": "central_temple_mound",
      "label": "Central temple mound",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              489,
              569
            ],
            [
              512,
              569
            ],
            [
              539,
              547
            ],
            [
              530,
              533
            ],
            [
              539,
              509
            ],
            [
              512,
              487
            ],
            [
              484,
              491
            ],
            [
              462,
              514
            ],
            [
              471,
              528
            ],
            [
              466,
              552
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "The mound top is the only standable central surface; the four walls ring it in the clearing and the four cardinal lanes are the access ramps."
    },
    {
      "partitionId": "north_plateau_rim_west",
      "label": "North plateau west cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            353,
            996
          ],
          [
            350,
            980
          ],
          [
            358,
            958
          ],
          [
            333,
            933
          ],
          [
            343,
            913
          ],
          [
            338,
            873
          ],
          [
            348,
            863
          ],
          [
            378,
            873
          ],
          [
            418,
            818
          ],
          [
            443,
            808
          ],
          [
            463,
            778
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking elevation boundary; ends where the ramp tongue begins."
    },
    {
      "partitionId": "north_plateau_rim_east",
      "label": "North plateau east cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            533,
            768
          ],
          [
            553,
            773
          ],
          [
            548,
            788
          ],
          [
            563,
            798
          ],
          [
            583,
            848
          ],
          [
            598,
            853
          ],
          [
            603,
            843
          ],
          [
            618,
            873
          ],
          [
            643,
            868
          ],
          [
            658,
            878
          ],
          [
            658,
            928
          ],
          [
            648,
            938
          ],
          [
            640,
            968
          ],
          [
            633,
            996
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking elevation boundary; the board's top edge closes the plateau north side."
    },
    {
      "partitionId": "southwest_plateau_rim_west",
      "label": "Southwest plateau west cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            123,
            13
          ],
          [
            138,
            38
          ],
          [
            183,
            63
          ],
          [
            208,
            93
          ],
          [
            213,
            138
          ],
          [
            273,
            193
          ],
          [
            323,
            223
          ],
          [
            338,
            218
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking elevation boundary; ends at the ramp notch near norm (353,213)-(363,243)."
    },
    {
      "partitionId": "southwest_plateau_rim_spur",
      "label": "Southwest plateau spur cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            368,
            248
          ],
          [
            398,
            288
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Short blocking face between the ramp notch and the spur summit."
    },
    {
      "partitionId": "southwest_plateau_rim_east",
      "label": "Southwest plateau east cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            398,
            288
          ],
          [
            478,
            268
          ],
          [
            483,
            263
          ],
          [
            458,
            248
          ],
          [
            503,
            218
          ],
          [
            503,
            198
          ],
          [
            473,
            178
          ],
          [
            478,
            158
          ],
          [
            468,
            153
          ],
          [
            453,
            163
          ],
          [
            438,
            148
          ],
          [
            458,
            108
          ],
          [
            433,
            33
          ],
          [
            438,
            23
          ],
          [
            423,
            23
          ],
          [
            400,
            5
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking elevation boundary facing the dark south-center ground strip."
    },
    {
      "partitionId": "temple_mound_rim_northeast",
      "label": "Mound northeast cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            512,
            569
          ],
          [
            539,
            547
          ],
          [
            530,
            533
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking; cardinal faces stay open as ramps."
    },
    {
      "partitionId": "temple_mound_rim_southeast",
      "label": "Mound southeast cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            530,
            533
          ],
          [
            539,
            509
          ],
          [
            512,
            487
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking; cardinal faces stay open as ramps."
    },
    {
      "partitionId": "temple_mound_rim_southwest",
      "label": "Mound southwest cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            512,
            487
          ],
          [
            484,
            491
          ],
          [
            462,
            514
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking; cardinal faces stay open as ramps."
    },
    {
      "partitionId": "temple_mound_rim_northwest",
      "label": "Mound northwest cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            462,
            514
          ],
          [
            471,
            528
          ],
          [
            466,
            552
          ],
          [
            489,
            569
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Blocking; cardinal faces stay open as ramps."
    },
    {
      "partitionId": "temple_ramp_north",
      "label": "Temple north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            499,
            576
          ],
          [
            501,
            601
          ]
        ],
        "widthNormalized": 26,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Cardinal access lane; walls block the diagonals instead."
    },
    {
      "partitionId": "temple_ramp_south",
      "label": "Temple south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            497,
            460
          ],
          [
            495,
            486
          ]
        ],
        "widthNormalized": 26,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Cardinal access lane; matches the topology temple-axis portal."
    },
    {
      "partitionId": "temple_ramp_east",
      "label": "Temple east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            545,
            527
          ],
          [
            572,
            528
          ]
        ],
        "widthNormalized": 26,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 addition: SS1 had no eastern access; the measured lane hole supports it."
    },
    {
      "partitionId": "temple_ramp_west",
      "label": "Temple west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            455,
            530
          ],
          [
            428,
            531
          ]
        ],
        "widthNormalized": 26,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 addition: SS1 had no western access; the measured lane hole supports it."
    },
    {
      "partitionId": "north_plateau_ramp",
      "label": "North plateau ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            480,
            732
          ],
          [
            483,
            788
          ]
        ],
        "widthNormalized": 30,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Tongue reads as ramp or spur; authored as the ramp (see ambiguities)."
    },
    {
      "partitionId": "southwest_plateau_ramp",
      "label": "Southwest plateau ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            357,
            192
          ],
          [
            359,
            232
          ]
        ],
        "widthNormalized": 26,
        "connects": [
          "ground",
          "high"
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Access from the north ground onto the plateau."
    },
    {
      "partitionId": "northwest_jungle",
      "label": "Northwest jungle",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              163,
              1000
            ],
            [
              183,
              1000
            ],
            [
              208,
              973
            ],
            [
              203,
              933
            ],
            [
              158,
              893
            ],
            [
              173,
              863
            ],
            [
              153,
              863
            ],
            [
              123,
              833
            ],
            [
              98,
              833
            ],
            [
              73,
              818
            ],
            [
              58,
              823
            ],
            [
              43,
              808
            ],
            [
              28,
              808
            ],
            [
              23,
              818
            ],
            [
              33,
              833
            ],
            [
              23,
              843
            ],
            [
              28,
              863
            ],
            [
              13,
              878
            ],
            [
              13,
              903
            ],
            [
              23,
              903
            ],
            [
              23,
              878
            ],
            [
              43,
              833
            ],
            [
              68,
              833
            ],
            [
              98,
              858
            ],
            [
              133,
              858
            ],
            [
              143,
              868
            ],
            [
              148,
              913
            ],
            [
              188,
              953
            ],
            [
              188,
              968
            ],
            [
              163,
              988
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Mask-tightened: SS1 over-claimed west/south into dirt and the water channel."
    },
    {
      "partitionId": "northeast_jungle",
      "label": "Northeast jungle",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              798,
              1000
            ],
            [
              838,
              1000
            ],
            [
              808,
              958
            ],
            [
              863,
              913
            ],
            [
              858,
              893
            ],
            [
              888,
              863
            ],
            [
              948,
              843
            ],
            [
              978,
              813
            ],
            [
              968,
              803
            ],
            [
              893,
              848
            ],
            [
              868,
              848
            ],
            [
              853,
              863
            ],
            [
              838,
              888
            ],
            [
              843,
              913
            ],
            [
              823,
              933
            ],
            [
              793,
              938
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Mask-tightened corner mass above the east channel."
    },
    {
      "partitionId": "northeast_approach_foliage",
      "label": "Northeast approach foliage",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              853,
              793
            ],
            [
              898,
              758
            ],
            [
              888,
              733
            ],
            [
              898,
              723
            ],
            [
              913,
              728
            ],
            [
              928,
              703
            ],
            [
              943,
              703
            ],
            [
              958,
              688
            ],
            [
              948,
              673
            ],
            [
              958,
              623
            ],
            [
              933,
              603
            ],
            [
              918,
              603
            ],
            [
              923,
              618
            ],
            [
              898,
              638
            ],
            [
              848,
              618
            ],
            [
              843,
              623
            ],
            [
              858,
              638
            ],
            [
              848,
              658
            ],
            [
              823,
              648
            ],
            [
              828,
              633
            ],
            [
              803,
              638
            ],
            [
              778,
              623
            ],
            [
              723,
              643
            ],
            [
              723,
              653
            ],
            [
              753,
              673
            ],
            [
              703,
              708
            ],
            [
              723,
              738
            ],
            [
              748,
              723
            ],
            [
              768,
              683
            ],
            [
              803,
              678
            ],
            [
              813,
              698
            ],
            [
              783,
              713
            ],
            [
              788,
              728
            ],
            [
              773,
              743
            ],
            [
              808,
              768
            ],
            [
              833,
              768
            ]
          ],
          [
            [
              773,
              658
            ],
            [
              788,
              653
            ],
            [
              783,
              633
            ],
            [
              758,
              643
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 addition: SS1 missed this whole foliage band between the east channel and the centre."
    },
    {
      "partitionId": "central_jungle_ring",
      "label": "Central jungle ring",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              428,
              703
            ],
            [
              478,
              668
            ],
            [
              488,
              673
            ],
            [
              523,
              663
            ],
            [
              548,
              673
            ],
            [
              583,
              653
            ],
            [
              603,
              653
            ],
            [
              683,
              573
            ],
            [
              688,
              563
            ],
            [
              648,
              523
            ],
            [
              693,
              463
            ],
            [
              663,
              458
            ],
            [
              628,
              433
            ],
            [
              628,
              413
            ],
            [
              598,
              373
            ],
            [
              583,
              383
            ],
            [
              523,
              378
            ],
            [
              483,
              398
            ],
            [
              463,
              388
            ],
            [
              448,
              403
            ],
            [
              423,
              378
            ],
            [
              388,
              403
            ],
            [
              373,
              443
            ],
            [
              323,
              483
            ],
            [
              323,
              498
            ],
            [
              348,
              533
            ],
            [
              298,
              578
            ],
            [
              278,
              583
            ],
            [
              288,
              593
            ],
            [
              323,
              593
            ]
          ],
          [
            [
              498,
              643
            ],
            [
              508,
              643
            ],
            [
              523,
              623
            ],
            [
              483,
              623
            ]
          ],
          [
            [
              379,
              599
            ],
            [
              383,
              603
            ],
            [
              401,
              618
            ],
            [
              420,
              629
            ],
            [
              437,
              637
            ],
            [
              443,
              640
            ],
            [
              453,
              618
            ],
            [
              447,
              615
            ],
            [
              432,
              607
            ],
            [
              415,
              598
            ],
            [
              399,
              585
            ],
            [
              393,
              581
            ]
          ],
          [
            [
              554,
              637
            ],
            [
              562,
              634
            ],
            [
              581,
              628
            ],
            [
              601,
              621
            ],
            [
              617,
              609
            ],
            [
              623,
              605
            ],
            [
              609,
              585
            ],
            [
              603,
              589
            ],
            [
              589,
              599
            ],
            [
              573,
              606
            ],
            [
              554,
              612
            ],
            [
              548,
              613
            ]
          ],
          [
            [
              463,
              598
            ],
            [
              473,
              593
            ],
            [
              473,
              578
            ],
            [
              448,
              558
            ],
            [
              433,
              558
            ],
            [
              423,
              573
            ],
            [
              448,
              578
            ]
          ],
          [
            [
              538,
              598
            ],
            [
              573,
              568
            ],
            [
              568,
              558
            ],
            [
              538,
              568
            ],
            [
              528,
              583
            ]
          ],
          [
            [
              498,
              578
            ],
            [
              513,
              578
            ],
            [
              538,
              558
            ],
            [
              543,
              508
            ],
            [
              518,
              483
            ],
            [
              468,
              493
            ],
            [
              473,
              468
            ],
            [
              458,
              463
            ],
            [
              448,
              478
            ],
            [
              428,
              483
            ],
            [
              428,
              493
            ],
            [
              463,
              498
            ],
            [
              458,
              518
            ],
            [
              468,
              533
            ],
            [
              458,
              548
            ]
          ],
          [
            [
              393,
              553
            ],
            [
              403,
              548
            ],
            [
              393,
              533
            ],
            [
              403,
              508
            ],
            [
              388,
              508
            ],
            [
              373,
              523
            ]
          ],
          [
            [
              603,
              548
            ],
            [
              628,
              538
            ],
            [
              628,
              523
            ],
            [
              608,
              508
            ],
            [
              598,
              513
            ],
            [
              613,
              528
            ],
            [
              598,
              543
            ]
          ],
          [
            [
              558,
              498
            ],
            [
              568,
              498
            ],
            [
              573,
              483
            ],
            [
              533,
              463
            ],
            [
              528,
              478
            ]
          ],
          [
            [
              387,
              476
            ],
            [
              393,
              473
            ],
            [
              413,
              463
            ],
            [
              434,
              452
            ],
            [
              450,
              442
            ],
            [
              456,
              438
            ],
            [
              442,
              418
            ],
            [
              436,
              422
            ],
            [
              422,
              432
            ],
            [
              403,
              441
            ],
            [
              383,
              451
            ],
            [
              377,
              454
            ]
          ],
          [
            [
              546,
              447
            ],
            [
              552,
              450
            ],
            [
              570,
              459
            ],
            [
              589,
              468
            ],
            [
              603,
              479
            ],
            [
              608,
              483
            ],
            [
              622,
              465
            ],
            [
              617,
              461
            ],
            [
              601,
              448
            ],
            [
              580,
              437
            ],
            [
              562,
              428
            ],
            [
              556,
              425
            ]
          ],
          [
            [
              478,
              433
            ],
            [
              523,
              428
            ],
            [
              498,
              413
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 split the ring into two loose blobs that covered the mound; the measured ring wraps the mound clearing and contains the four wall clearings and four cardinal lanes as holes."
    },
    {
      "partitionId": "southwest_jungle",
      "label": "Southwest jungle",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              43,
              233
            ],
            [
              123,
              198
            ],
            [
              138,
              183
            ],
            [
              128,
              158
            ],
            [
              158,
              128
            ],
            [
              163,
              78
            ],
            [
              143,
              68
            ],
            [
              88,
              0
            ],
            [
              48,
              0
            ],
            [
              63,
              38
            ],
            [
              78,
              33
            ],
            [
              113,
              53
            ],
            [
              148,
              103
            ],
            [
              148,
              128
            ],
            [
              118,
              148
            ],
            [
              123,
              178
            ],
            [
              103,
              198
            ],
            [
              88,
              193
            ],
            [
              73,
              208
            ],
            [
              43,
              213
            ],
            [
              33,
              203
            ],
            [
              33,
              168
            ],
            [
              18,
              133
            ],
            [
              23,
              93
            ],
            [
              33,
              83
            ],
            [
              28,
              68
            ],
            [
              38,
              53
            ],
            [
              18,
              23
            ],
            [
              33,
              8
            ],
            [
              8,
              0
            ],
            [
              0,
              28
            ],
            [
              28,
              53
            ],
            [
              13,
              148
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Mask-tightened; the contested bank strip stays water (impassable wins over sight)."
    },
    {
      "partitionId": "southeast_jungle",
      "label": "Southeast jungle",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              873,
              238
            ],
            [
              898,
              218
            ],
            [
              918,
              233
            ],
            [
              958,
              233
            ],
            [
              963,
              213
            ],
            [
              938,
              203
            ],
            [
              903,
              208
            ],
            [
              868,
              188
            ],
            [
              863,
              173
            ],
            [
              873,
              158
            ],
            [
              823,
              113
            ],
            [
              878,
              43
            ],
            [
              898,
              33
            ],
            [
              918,
              38
            ],
            [
              943,
              0
            ],
            [
              888,
              0
            ],
            [
              853,
              48
            ],
            [
              828,
              58
            ],
            [
              833,
              78
            ],
            [
              798,
              108
            ],
            [
              858,
              158
            ],
            [
              828,
              193
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Mask-tightened: reaches the bottom edge between the south lake tail and the east ground."
    },
    {
      "partitionId": "west_central_jungle",
      "label": "West-central jungle",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              208,
              558
            ],
            [
              238,
              538
            ],
            [
              223,
              518
            ],
            [
              233,
              498
            ],
            [
              283,
              453
            ],
            [
              278,
              443
            ],
            [
              303,
              403
            ],
            [
              288,
              368
            ],
            [
              303,
              353
            ],
            [
              288,
              348
            ],
            [
              273,
              378
            ],
            [
              248,
              378
            ],
            [
              228,
              363
            ],
            [
              228,
              378
            ],
            [
              213,
              393
            ],
            [
              198,
              393
            ],
            [
              183,
              378
            ],
            [
              213,
              348
            ],
            [
              208,
              328
            ],
            [
              183,
              328
            ],
            [
              168,
              343
            ],
            [
              153,
              338
            ],
            [
              143,
              318
            ],
            [
              153,
              308
            ],
            [
              168,
              318
            ],
            [
              193,
              298
            ],
            [
              143,
              263
            ],
            [
              108,
              293
            ],
            [
              88,
              288
            ],
            [
              53,
              328
            ],
            [
              38,
              328
            ],
            [
              18,
              348
            ],
            [
              18,
              358
            ],
            [
              28,
              353
            ],
            [
              38,
              368
            ],
            [
              28,
              378
            ],
            [
              13,
              373
            ],
            [
              8,
              383
            ],
            [
              33,
              413
            ],
            [
              28,
              433
            ],
            [
              68,
              453
            ],
            [
              88,
              448
            ],
            [
              108,
              423
            ],
            [
              133,
              423
            ],
            [
              148,
              403
            ],
            [
              158,
              403
            ],
            [
              188,
              433
            ],
            [
              173,
              448
            ],
            [
              178,
              468
            ],
            [
              168,
              483
            ],
            [
              208,
              513
            ]
          ],
          [
            [
              253,
              423
            ],
            [
              273,
              423
            ],
            [
              283,
              398
            ],
            [
              258,
              388
            ],
            [
              243,
              403
            ]
          ],
          [
            [
              53,
              393
            ],
            [
              58,
              333
            ],
            [
              48,
              353
            ],
            [
              38,
              353
            ],
            [
              53,
              368
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 labelled the western dirt shelf as jungle and missed this measured mass; footprint follows the dark-olive cluster."
    },
    {
      "partitionId": "south_approach_foliage",
      "label": "South approach foliage",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              383,
              368
            ],
            [
              413,
              353
            ],
            [
              408,
              328
            ],
            [
              353,
              298
            ],
            [
              348,
              313
            ],
            [
              368,
              313
            ],
            [
              378,
              323
            ],
            [
              383,
              343
            ],
            [
              373,
              358
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "Real measured patch south of the centre (SS1 absorbed a similar patch into open ground); kept because it exceeds the 2000 norm^2 review floor."
    },
    {
      "partitionId": "west_shelf",
      "label": "West shelf cover",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              23,
              638
            ],
            [
              48,
              633
            ],
            [
              43,
              603
            ],
            [
              63,
              578
            ],
            [
              58,
              548
            ],
            [
              98,
              518
            ],
            [
              98,
              503
            ],
            [
              123,
              483
            ],
            [
              138,
              483
            ],
            [
              183,
              523
            ],
            [
              153,
              548
            ],
            [
              163,
              568
            ],
            [
              193,
              583
            ],
            [
              223,
              583
            ],
            [
              238,
              558
            ],
            [
              273,
              538
            ],
            [
              258,
              518
            ],
            [
              258,
              498
            ],
            [
              323,
              438
            ],
            [
              323,
              373
            ],
            [
              333,
              363
            ],
            [
              288,
              303
            ],
            [
              268,
              318
            ],
            [
              248,
              278
            ],
            [
              203,
              278
            ],
            [
              198,
              263
            ],
            [
              163,
              238
            ],
            [
              138,
              253
            ],
            [
              153,
              253
            ],
            [
              203,
              298
            ],
            [
              188,
              318
            ],
            [
              198,
              328
            ],
            [
              213,
              318
            ],
            [
              213,
              343
            ],
            [
              243,
              368
            ],
            [
              278,
              363
            ],
            [
              283,
              358
            ],
            [
              273,
              343
            ],
            [
              283,
              333
            ],
            [
              308,
              353
            ],
            [
              293,
              368
            ],
            [
              308,
              403
            ],
            [
              293,
              418
            ],
            [
              298,
              433
            ],
            [
              288,
              458
            ],
            [
              238,
              498
            ],
            [
              233,
              513
            ],
            [
              248,
              533
            ],
            [
              213,
              568
            ],
            [
              198,
              558
            ],
            [
              203,
              518
            ],
            [
              158,
              483
            ],
            [
              173,
              468
            ],
            [
              163,
              453
            ],
            [
              178,
              438
            ],
            [
              158,
              413
            ],
            [
              123,
              438
            ],
            [
              108,
              433
            ],
            [
              88,
              453
            ],
            [
              53,
              453
            ],
            [
              68,
              473
            ],
            [
              58,
              483
            ],
            [
              23,
              438
            ],
            [
              28,
              418
            ],
            [
              13,
              403
            ],
            [
              0,
              408
            ],
            [
              0,
              443
            ],
            [
              18,
              453
            ],
            [
              0,
              478
            ],
            [
              0,
              628
            ]
          ],
          [
            [
              118,
              463
            ],
            [
              143,
              458
            ],
            [
              123,
              443
            ],
            [
              113,
              453
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 saw only the x0-102 pocket; the measured shelf band wraps the west-central jungle and stays passable light cover."
    },
    {
      "partitionId": "east_shelf",
      "label": "East shelf cover",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              1000,
              563
            ],
            [
              1000,
              353
            ],
            [
              968,
              323
            ],
            [
              948,
              323
            ],
            [
              933,
              308
            ],
            [
              913,
              308
            ],
            [
              898,
              333
            ],
            [
              883,
              328
            ],
            [
              863,
              353
            ],
            [
              783,
              408
            ],
            [
              773,
              418
            ],
            [
              778,
              463
            ],
            [
              723,
              513
            ],
            [
              743,
              533
            ],
            [
              758,
              523
            ],
            [
              773,
              528
            ],
            [
              818,
              493
            ],
            [
              848,
              448
            ],
            [
              918,
              438
            ],
            [
              968,
              478
            ],
            [
              958,
              508
            ],
            [
              973,
              543
            ]
          ],
          [
            [
              823,
              438
            ],
            [
              833,
              438
            ],
            [
              833,
              403
            ],
            [
              843,
              393
            ],
            [
              873,
              418
            ],
            [
              898,
              418
            ],
            [
              933,
              388
            ],
            [
              963,
              393
            ],
            [
              968,
              383
            ],
            [
              958,
              368
            ],
            [
              973,
              353
            ],
            [
              933,
              333
            ],
            [
              883,
              348
            ],
            [
              803,
              418
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 correction: SS1 saw only the x906-988 pocket; the measured shelf reaches west to x723 and keeps its enclosed recess as a hole."
    },
    {
      "partitionId": "northeast_bank",
      "label": "Northeast bank cover",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              828,
              793
            ],
            [
              833,
              783
            ],
            [
              823,
              773
            ],
            [
              803,
              778
            ],
            [
              768,
              743
            ],
            [
              783,
              728
            ],
            [
              778,
              708
            ],
            [
              808,
              698
            ],
            [
              793,
              683
            ],
            [
              758,
              703
            ],
            [
              758,
              728
            ],
            [
              733,
              748
            ],
            [
              698,
              708
            ],
            [
              748,
              673
            ],
            [
              713,
              648
            ],
            [
              733,
              628
            ],
            [
              753,
              628
            ],
            [
              778,
              613
            ],
            [
              803,
              633
            ],
            [
              818,
              633
            ],
            [
              848,
              608
            ],
            [
              838,
              593
            ],
            [
              848,
              578
            ],
            [
              878,
              593
            ],
            [
              863,
              618
            ],
            [
              888,
              633
            ],
            [
              918,
              618
            ],
            [
              918,
              598
            ],
            [
              933,
              598
            ],
            [
              973,
              638
            ],
            [
              993,
              643
            ],
            [
              1000,
              638
            ],
            [
              978,
              598
            ],
            [
              963,
              603
            ],
            [
              918,
              568
            ],
            [
              898,
              578
            ],
            [
              888,
              553
            ],
            [
              868,
              568
            ],
            [
              858,
              553
            ],
            [
              833,
              563
            ],
            [
              808,
              548
            ],
            [
              803,
              558
            ],
            [
              813,
              573
            ],
            [
              803,
              588
            ],
            [
              778,
              593
            ],
            [
              763,
              608
            ],
            [
              718,
              593
            ],
            [
              678,
              643
            ],
            [
              693,
              678
            ],
            [
              673,
              698
            ],
            [
              668,
              733
            ],
            [
              683,
              733
            ],
            [
              698,
              758
            ],
            [
              733,
              778
            ],
            [
              743,
              768
            ],
            [
              768,
              768
            ],
            [
              783,
              783
            ],
            [
              813,
              783
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "R6 addition: the measured sunlit bank north of the east channel; passable light cover, not jungle and not high ground."
    },
    {
      "partitionId": "southwest_pool_west",
      "label": "Southwest pool (west)",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              3,
              313
            ],
            [
              13,
              313
            ],
            [
              33,
              288
            ],
            [
              48,
              288
            ],
            [
              83,
              248
            ],
            [
              108,
              248
            ],
            [
              133,
              218
            ],
            [
              38,
              268
            ],
            [
              3,
              248
            ],
            [
              3,
              313
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "C1 split: two measured bodies, no water neck at norm x133-158 y218-243"
    },
    {
      "partitionId": "southwest_pool_east_arm",
      "label": "Southwest pool (east arm)",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              193,
              243
            ],
            [
              213,
              243
            ],
            [
              248,
              208
            ],
            [
              213,
              208
            ],
            [
              198,
              193
            ],
            [
              188,
              143
            ],
            [
              173,
              143
            ],
            [
              158,
              153
            ],
            [
              173,
              173
            ],
            [
              158,
              213
            ],
            [
              193,
              243
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)"
      },
      "reviewNote": "C1 split: two measured bodies, no water neck at norm x133-158 y218-243"
    }
  ],
  "review": {
    "authoredAt": "2026-09-23",
    "author": "kimi-project-d-ui-lead",
    "method": "art_mask_traced_v2_candidates_human_reviewed",
    "toolchain": "ticket-24-art-segmentation-v2.1.0 + ticket-24-slice-254r8-2-measure-kit-v1",
    "candidateContoursOnly": "visual classes carry no rules semantics",
    "ambiguities": [
      "South-lake island keeps its reviewed hole; the narrow dirt neck from the island to the northeast bank (~1.0in at norm x768-807 y327-373) is inside the declared contour tolerance and stays water — it changes no connectivity (island remains water-locked).",
      "The white rock bank along the northwest water's east arm (norm x300-332, y880-950) is judged passable rubble ground (west_shelf precedent), not water edge; the alternative (bank = waterline) would close the northwest corridor entirely.",
      "Bright-blue mineral-crystal specks remain excluded from water (v1.1.0 precedent, transect re-confirmed at norm (514-543,30)).",
      "No unambiguous void region; near-black pixels are jungle shadow inside grass_sight regions (v1.1.0 precedent, re-confirmed)."
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "673c26a35ec214203387a1532214260cd9c3a8a574f50154a3f97ab77c4996d2"
});
