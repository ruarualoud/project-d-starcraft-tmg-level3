export const ART_INVENTORY = Object.freeze({
  "seedId": "sc2_daybreak_v1",
  "familyId": "native_northeast_ramp_avoids_complete_lava",
  "annotationRevision": 6,
  "pixelSize": {
    "width": 1536,
    "height": 1024
  },
  "pixelOrigin": "top_left",
  "artSha256": "54fb2c23826fb774cf789bb8c07d2dce4d22621ff1d3596955c1ffe0249673f5",
  "sourceClassesReplaced": [],
  "regions": [
    {
      "regionId": "art_native_ne_paving_reference",
      "sourceRegionId": "native_pad_northeast",
      "label": "pad northeast",
      "pixelRings": [
        [
          [
            1003.00032,
            58.99980799999996
          ],
          [
            1033.999872,
            35.00031999999995
          ],
          [
            1074.0003840000002,
            51.99974399999995
          ],
          [
            1100.000256,
            21.99961600000004
          ],
          [
            1143.000576,
            17.000447999999974
          ],
          [
            1181.999616,
            33.999871999999975
          ],
          [
            1207.999488,
            21.99961600000004
          ],
          [
            1244.000256,
            55.000064000000016
          ],
          [
            1266.0003840000002,
            51.99974399999995
          ],
          [
            1304.999424,
            39.999488000000014
          ],
          [
            1329.99936,
            65.00044799999998
          ],
          [
            1360.000512,
            83.99974399999995
          ],
          [
            1383.000576,
            103.00006400000001
          ],
          [
            1371.9997440000002,
            129.99987199999998
          ],
          [
            1392.999936,
            156.99968000000004
          ],
          [
            1378.999296,
            183.999488
          ],
          [
            1358.00064,
            204.99968000000007
          ],
          [
            1325.999616,
            238.00012800000002
          ],
          [
            1289.000448,
            277.000192
          ],
          [
            1257.99936,
            291.00031999999993
          ],
          [
            1236.000768,
            311.99948800000004
          ],
          [
            1210.999296,
            302.000128
          ],
          [
            1171.00032,
            277.99961600000006
          ],
          [
            1144.000512,
            277.99961600000006
          ],
          [
            1118.00064,
            257.999872
          ],
          [
            1083.9997440000002,
            279.99948800000004
          ],
          [
            1051.00032,
            264.999936
          ],
          [
            1018.999296,
            254.00012800000002
          ],
          [
            1017.99936,
            211.00031999999996
          ],
          [
            1007.0000640000001,
            172.99968000000007
          ],
          [
            997.0007040000002,
            156.00025600000006
          ],
          [
            1005.0001920000001,
            126.00012800000003
          ],
          [
            988.99968,
            106.00038399999997
          ]
        ]
      ],
      "expectedSemanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface"
    }
  ],
  "accesses": [
    {
      "regionId": "native_access_ne_southwest",
      "label": "Native northeast southwestern ramp",
      "linkedRegionId": "native_pad_northeast",
      "pixelPath": [
        [
          1120,
          355
        ],
        [
          1190,
          250
        ]
      ],
      "widthNormalized": 39.063
    }
  ],
  "annotationRevisionEvidence": {
    "sourceBlind": false,
    "assetUnchanged": true,
    "sourceImpact": "build/ticket-24-daybreak-native-playable-boundary-source-v6-5/access-impact.json",
    "nativeSemanticInterpretation": "Old declared approach crosses the now-complete lava valley. New approach uses the actual southwestern ground/ramp face east of that valley. This replaces only access data, never removes lava or changes the high surface."
  },
  "fullMapInventoryComplete": false,
  "rulesAuthority": false,
  "trainingTruth": false
});
