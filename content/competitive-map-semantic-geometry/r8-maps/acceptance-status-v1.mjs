// Ticket 24 / Slice 254-R8 — machine-readable acceptance status (generated).
// Fail-closed: maps with asymmetric access hard failures are ISOLATED from
// formal play until an art/mission ruling lands. Preview/wiring gates passing
// is NOT product acceptance. Official rulebook layouts live in a separate
// namespace (calibration, blocked on the binding contract — Codex decision).
// Source: scripts/support/ticket-24-slice-254r8-acceptance-status-v1.mjs
// Status report: build/ticket-24-slice-254r8-acceptance-v1/acceptance-status-v1.json

export const R8_MAP_ACCEPTANCE_STATUS_V1 = Object.freeze({
  "abyssal-reef": {
    "seedId": "sc2_abyssal_reef_le_v1",
    "corpus": "poc",
    "status": "isolated_hard_fail",
    "bindingHash": "18da1d6ab5a9d99326215af7e67229b177bc73790c445ce86f53fc5af5e875ac",
    "hardFails": [
      "topology-zone-centre:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.878,
      "ground_size3plus": 0.65
    }
  },
  "blue-storm": {
    "seedId": "sc1_blue_storm_1_2_v1",
    "corpus": "poc",
    "status": "preview_passed_with_advisories",
    "bindingHash": "fb609c110e9e1c8069d6a22e2a859c2b233201070804bef372eb1997aa65419d",
    "hardFails": [],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.777,
      "ground_size3plus": 0.395
    }
  },
  "lost-temple": {
    "seedId": "sc1_lost_temple_v1",
    "corpus": "poc",
    "status": "isolated_hard_fail",
    "bindingHash": "4d8c48cf6afd0a259b12301dde228d819883ba74659af784956e8bab349d17a6",
    "hardFails": [
      "topology-zone-centre:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.547,
      "ground_size3plus": 0.365
    }
  },
  "andromeda": {
    "seedId": "sc1_andromeda_1_2_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "5976d1c5086c727949e3fcd7d39cdcd47881dbf59714eae7162a285d53afaa62",
    "hardFails": [],
    "symmetricAbsence": [],
    "advisoryOut": [
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.885,
      "ground_size3plus": 0.789
    }
  },
  "antiga-shipyard": {
    "seedId": "sc2_antiga_shipyard_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "87a024b0cb45f1eb1eb64fcc21c52f093d2131d8f60ec644ecfd1652d47e3277",
    "hardFails": [
      "topology-zone-centre:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.608,
      "ground_size3plus": 0.098
    }
  },
  "circuit-breakers": {
    "seedId": "sc1_circuit_breakers_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "216ee35b5bed649eb711432121acf6e5d75a98dc017c5db7bbc84fd26207d869",
    "hardFails": [],
    "symmetricAbsence": [],
    "advisoryOut": [
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 1,
      "ground_size3plus": 1
    }
  },
  "cloud-kingdom": {
    "seedId": "sc2_cloud_kingdom_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "a919eb7f26ba7b19ac6d700bc452adbde6f19b30922c1f4481d99aa49d27a743",
    "hardFails": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-direct_choke:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [],
    "entryCapacityRatio": {
      "ground_size2": 1,
      "ground_size3plus": 0.827
    }
  },
  "daybreak": {
    "seedId": "sc2_daybreak_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "333608807ff3888f3bee29664dc1ab261f30e96baa128155216119610d81bdce",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-tower_w:ground_size3plus",
      "topology-zone-tower_e:ground_size3plus"
    ],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.505,
      "ground_size3plus": 0.28
    }
  },
  "destination": {
    "seedId": "sc1_destination_1_1_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "ad7f0d7615f17411168bab0d386dc2a7efd3b66bc06cb3419f1953c53f2d6e75",
    "hardFails": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-west_bridges:ground_size3plus",
      "topology-zone-east_bridges:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.845,
      "ground_size3plus": 0.607
    }
  },
  "fighting-spirit": {
    "seedId": "sc1_fighting_spirit_1_4_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "cefe0c59511c24aca08c8dffcf52797922cacc4d361c46e3b6e46bbdceca4874",
    "hardFails": [
      "topology-zone-centre:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.644,
      "ground_size3plus": 0.37
    }
  },
  "frost": {
    "seedId": "sc2_frost_le_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "475051d93070e49c03b4c9d1e53ff4619527f52f9021f5612c42bc93136cf5f1",
    "hardFails": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-tower_n:ground_size3plus",
      "topology-zone-tower_s:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 1,
      "ground_size3plus": 1
    }
  },
  "heartbreak-ridge": {
    "seedId": "sc1_heartbreak_ridge_2_2_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "53edff7f96fade76839f5089a23ebb5805bc5c0e150dec0b45f6acf36308ebdd",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size3plus"
    ],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.43,
      "ground_size3plus": 0.082
    }
  },
  "match-point": {
    "seedId": "sc1_match_point_1_4_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "8b5899fccae1acef389f387ffcfe1e9079a7c9148a617fae50c9462b7c6ab08f",
    "hardFails": [],
    "symmetricAbsence": [],
    "advisoryOut": [
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 1,
      "ground_size3plus": 1
    }
  },
  "metalopolis": {
    "seedId": "sc2_metalopolis_v1",
    "corpus": "r8-4",
    "status": "preview_passed",
    "bindingHash": "c9943e721df6d7da71ee919ce5bd22229336bbdbae1c868d7453e21d127079a9",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size2",
      "topology-zone-centre:ground_size3plus",
      "topology-zone-north_watch:ground_size2",
      "topology-zone-north_watch:ground_size3plus",
      "topology-zone-south_watch:ground_size2",
      "topology-zone-south_watch:ground_size3plus"
    ],
    "advisoryOut": [],
    "entryCapacityRatio": {
      "ground_size2": 0.966,
      "ground_size3plus": 0.964
    }
  },
  "ohana": {
    "seedId": "sc2_ohana_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "dce6b4cdb043463208b2f6d5b887c8b32c2a394b8e6ad4064b79221713bb66d8",
    "hardFails": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-tower_w:ground_size3plus",
      "topology-zone-tower_e:ground_size3plus"
    ],
    "symmetricAbsence": [],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.581,
      "ground_size3plus": 0.048
    }
  },
  "python": {
    "seedId": "sc1_python_1_3_v1",
    "corpus": "r8-4",
    "status": "preview_passed",
    "bindingHash": "b6a37208db1d5a479295f90365dd09494d467d55b4e0a5219d885c27ac4c9749",
    "hardFails": [],
    "symmetricAbsence": [],
    "advisoryOut": [],
    "entryCapacityRatio": {
      "ground_size2": 0.877,
      "ground_size3plus": 0.793
    }
  },
  "shakuras-plateau": {
    "seedId": "sc2_shakuras_plateau_2_0_v1",
    "corpus": "r8-4",
    "status": "isolated_hard_fail",
    "bindingHash": "0b95553672493920645c24e58fe8d8df73253b78274a9fe62cb42fdb1744d32d",
    "hardFails": [
      "topology-zone-north_corridor:ground_size2",
      "topology-zone-south_corridor:ground_size2"
    ],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size2",
      "topology-zone-centre:ground_size3plus",
      "topology-zone-north_corridor:ground_size3plus",
      "topology-zone-south_corridor:ground_size3plus"
    ],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.368,
      "ground_size3plus": null
    }
  },
  "tau-cross": {
    "seedId": "sc1_tau_cross_1_1_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "0a3ec8a7c15134e2ba09ceca78f8133da147be13fcaaacc7bb2701a9c7adc55b",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size3plus"
    ],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.575,
      "ground_size3plus": 0.288
    }
  },
  "whirlwind": {
    "seedId": "sc2_whirlwind_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "603dec040e57b962b09b9ddcdc27af4f50974421f0312d91acb953904838713b",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-centre:ground_size3plus",
      "topology-zone-centre_watch:ground_size3plus"
    ],
    "advisoryOut": [
      "traversalTurnDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.974,
      "ground_size3plus": null
    }
  },
  "xelnaga-caverns": {
    "seedId": "sc2_xelnaga_caverns_v1",
    "corpus": "r8-4",
    "status": "preview_passed_with_advisories",
    "bindingHash": "737628f53b76476d76d5072055674d8f2182618b53ff044bc58dbd94f73655dc",
    "hardFails": [],
    "symmetricAbsence": [
      "topology-zone-tower_e:ground_size3plus"
    ],
    "advisoryOut": [
      "entryCapacityRatioWithinAdvisory",
      "pathCostRatioWithinAdvisory",
      "traversalTurnDeltaWithinAdvisory",
      "exposureDeltaWithinAdvisory"
    ],
    "entryCapacityRatio": {
      "ground_size2": 0.753,
      "ground_size3plus": 0.611
    }
  }
});

export const R8_MAP_ACCEPTANCE_VERSION_V1 = "1.0.0";
export const R8_MAP_ACCEPTANCE_FAIL_CLOSED_V1 = true;
