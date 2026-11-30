// Exact official unit IDs from the frozen Wave3 roster. Shared channels affect presentation only.
export const wave3UnitMedia = {
  "adept": {
    "channel": "stalker",
    "voice": "adept"
  },
  "artanis": {
    "channel": "artanis",
    "voice": "artanis"
  },
  "auto_turret": {
    "channel": "raven",
    "voice": "raven"
  },
  "bile_launcher": {
    "channel": "swarm_queen",
    "voice": "queen"
  },
  "corpser__roach_": {
    "channel": "roach",
    "voice": "hydralisk"
  },
  "defiler": {
    "channel": "defiler",
    "voice": "defiler"
  },
  "goliath": {
    "channel": "goliath",
    "voice": "goliath"
  },
  "high_templar": {
    "channel": "high_templar",
    "voice": "high_templar"
  },
  "holo_decoy": {
    "channel": "nova",
    "voice": "nova"
  },
  "hydralisk": {
    "channel": "hydralisk",
    "voice": "hydralisk"
  },
  "immortal": {
    "channel": "dragoon",
    "voice": "immortal"
  },
  "jim_raynor": {
    "channel": "jim_raynor",
    "voice": "jim_raynor"
  },
  "kerrigan": {
    "channel": "kerrigan",
    "voice": "kerrigan"
  },
  "kerrigan_swarm_raptor__zergling_": {
    "channel": "zergling",
    "voice": "zergling"
  },
  "marauder": {
    "channel": "marauder",
    "voice": "marauder"
  },
  "marine": {
    "channel": "marine",
    "voice": "marine"
  },
  "medic": {
    "channel": "medic",
    "voice": "medic"
  },
  "nerazim_watchers__adept_": {
    "channel": "stalker",
    "voice": "adept"
  },
  "nova_assault_mode": {
    "channel": "nova",
    "voice": "nova"
  },
  "nova_stealth_mode": {
    "channel": "nova",
    "voice": "nova"
  },
  "omega_worm": {
    "channel": "nydus_worm",
    "voice": "hydralisk"
  },
  "point_defense_drone": {
    "channel": "raven",
    "voice": "raven"
  },
  "praetor_guard__zealot_": {
    "channel": "zealot",
    "voice": "zealot"
  },
  "pylon": {
    "channel": "probe",
    "voice": "pylon"
  },
  "queen": {
    "channel": "queen",
    "voice": "queen"
  },
  "raptor__zergling_": {
    "channel": "zergling",
    "voice": "zergling"
  },
  "ravager": {
    "channel": "roach",
    "voice": "hydralisk"
  },
  "raven": {
    "channel": "raven",
    "voice": "raven"
  },
  "raynor_s_raider__marine_": {
    "channel": "marine",
    "voice": "marine"
  },
  "roach": {
    "channel": "roach",
    "voice": "hydralisk"
  },
  "roachling": {
    "channel": "roach",
    "voice": "hydralisk"
  },
  "sabotage_drone": {
    "channel": "nova",
    "voice": "nova"
  },
  "sentry": {
    "channel": "sentry",
    "voice": "sentry"
  },
  "siege_tank": {
    "channel": "siege_tank",
    "voice": "siege_tank"
  },
  "spec_ops_marauder__marauder_": {
    "channel": "marauder",
    "voice": "marauder"
  },
  "stalker": {
    "channel": "stalker",
    "voice": "stalker"
  },
  "swarmling__zergling_": {
    "channel": "zergling",
    "voice": "zergling"
  },
  "tassadar": {
    "channel": "tassadar",
    "voice": "tassadar"
  },
  "twilight_templar__high_templar_": {
    "channel": "high_templar",
    "voice": "high_templar"
  },
  "vile__roach_": {
    "channel": "roach",
    "voice": "hydralisk"
  },
  "vileling__zergling_": {
    "channel": "zergling",
    "voice": "zergling"
  },
  "zagara": {
    "channel": "swarm_queen",
    "voice": "queen"
  },
  "zealot": {
    "channel": "zealot",
    "voice": "zealot"
  },
  "zeratul": {
    "channel": "zeratul",
    "voice": "zeratul"
  },
  "zergling": {
    "channel": "zergling",
    "voice": "zergling"
  }
};

// Presentation labels describe the portrait subject. The army record remains authoritative.
export const wave3PortraitSubjects = Object.freeze({
  adept: { kind: "unit", accent: "#67e8f9", sc2: "webp" },
  auto_turret: { kind: "summon", accent: "#fbbf24", silent: true },
  bile_launcher: { kind: "structure", accent: "#bef264", silent: true },
  corpser__roach_: { kind: "variant", accent: "#86efac" },
  holo_decoy: { kind: "summon", accent: "#a5f3fc", silent: true },
  immortal: { kind: "unit", accent: "#93c5fd", sc2: "webp", position: "top" },
  kerrigan_swarm_raptor__zergling_: { kind: "variant", accent: "#fbbf24" },
  nerazim_watchers__adept_: { kind: "variant", accent: "#c4b5fd" },
  nova_assault_mode: { kind: "assault", accent: "#fda4af", useCharacterClip: true },
  nova_stealth_mode: { kind: "stealth", accent: "#93c5fd", useCharacterClip: true },
  omega_worm: { kind: "structure", accent: "#fdba74" },
  point_defense_drone: { kind: "summon", accent: "#7dd3fc", silent: true },
  praetor_guard__zealot_: { kind: "variant", accent: "#fde68a" },
  pylon: { kind: "structure", accent: "#a5b4fc" },
  raptor__zergling_: { kind: "variant", accent: "#fda4af" },
  ravager: { kind: "unit", accent: "#f0abfc", sc2: "webp" },
  raynor_s_raider__marine_: { kind: "variant", accent: "#7dd3fc" },
  roachling: { kind: "summon", accent: "#86efac" },
  sabotage_drone: { kind: "summon", accent: "#fdba74", silent: true },
  spec_ops_marauder__marauder_: { kind: "variant", accent: "#c4b5fd" },
  swarmling__zergling_: { kind: "variant", accent: "#86efac" },
  twilight_templar__high_templar_: { kind: "variant", accent: "#f9a8d4" },
  vile__roach_: { kind: "variant", accent: "#d8b4fe" },
  vileling__zergling_: { kind: "variant", accent: "#c4b5fd" },
  zagara: { kind: "hero", accent: "#f0abfc", sc2: "png", position: "right", silent: true },
});

export const wave3VoiceEvents = {
  "marauder": {
    "selected": [
      "Marauder_What00.ogg",
      "Marauder_What01.ogg"
    ],
    "confirm": [
      "Marauder_Yes00.ogg",
      "Marauder_Yes01.ogg"
    ],
    "damaged": [
      "Marauder_Help00.ogg"
    ],
    "destroyed": [
      "Marauder_Death00.ogg",
      "Marauder_Death01.ogg"
    ]
  },
  "adept": {
    "selected": [
      "Adept_What00.ogg",
      "Adept_What01.ogg"
    ],
    "confirm": [
      "Adept_Yes00.ogg",
      "Adept_Yes01.ogg"
    ],
    "damaged": [
      "Adept_Help00.ogg",
      "Adept_Help01.ogg"
    ],
    "destroyed": [
      "Adept_Death00.ogg",
      "Adept_Death01.ogg"
    ]
  },
  "raven": {
    "selected": [
      "Raven_What00.ogg",
      "Raven_What01.ogg"
    ],
    "confirm": [
      "Raven_Yes00.ogg",
      "Raven_Yes01.ogg"
    ],
    "damaged": [
      "Raven_Help00.ogg"
    ]
  },
  "immortal": {
    "selected": [
      "Immortal_What00.ogg",
      "Immortal_What01.ogg"
    ],
    "confirm": [
      "Immortal_Yes00.ogg",
      "Immortal_Yes01.ogg"
    ],
    "damaged": [
      "Immortal_Help00.ogg"
    ]
  },
  "nova": {
    "selected": [
      "Nova_What00.ogg",
      "Nova_What01.ogg"
    ],
    "confirm": [
      "Nova_Yes00.ogg",
      "Nova_Yes01.ogg"
    ],
    "damaged": [
      "Nova_Help00.ogg"
    ],
    "destroyed": [
      "Nova_Death00.ogg",
      "Nova_Death01.ogg"
    ]
  },
  "sentry": {
    "selected": [
      "Sentry_What00.ogg",
      "Sentry_What01.ogg"
    ],
    "confirm": [
      "Sentry_Yes00.ogg",
      "Sentry_Yes01.ogg"
    ],
    "destroyed": [
      "Sentry_Death00.ogg",
      "Sentry_Death01.ogg"
    ]
  },
  "stalker": {
    "selected": [
      "Stalker_What00.ogg",
      "Stalker_What01.ogg"
    ],
    "confirm": [
      "Stalker_Yes00.ogg",
      "Stalker_Yes01.ogg"
    ],
    "damaged": [
      "Stalker_Help00.ogg"
    ],
    "destroyed": [
      "Stalker_Death00.ogg"
    ]
  },
  "pylon": {
    "selected": [
      "Pylon_What.ogg"
    ]
  },
  "probe": {
    "selected": [
      "ProtossProbeWhat00SC1.ogg",
      "ProtossProbeWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossProbeYes00SC1.ogg",
      "ProtossProbeYes01SC1.ogg"
    ],
    "destroyed": [
      "ProtossProbeDeath00SC1.ogg"
    ]
  },
  "defiler": {
    "selected": [
      "ZergDefilerWhat00SC1.ogg",
      "ZergDefilerWhat01SC1.ogg"
    ],
    "confirm": [
      "ZergDefilerYes00SC1.ogg",
      "ZergDefilerYes01SC1.ogg"
    ],
    "destroyed": [
      "ZergDefilerDeath00SC1.ogg"
    ]
  },
  "high_templar": {
    "selected": [
      "ProtossHighTemplarWhat00SC1.ogg",
      "ProtossHighTemplarWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossHighTemplarYes00SC1.ogg",
      "ProtossHighTemplarYes01SC1.ogg"
    ],
    "destroyed": [
      "ProtossHighTemplarDeath00SC1.ogg"
    ]
  },
  "tassadar": {
    "selected": [
      "ProtossTassadarHighTemplarWhat00SC1.ogg",
      "ProtossTassadarHighTemplarWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossTassadarHighTemplarYes00SC1.ogg",
      "ProtossTassadarHighTemplarYes01SC1.ogg"
    ],
    "destroyed": [
      "ProtossTassadarHighTemplarDeath00SC1.ogg"
    ]
  },
  "zeratul": {
    "selected": [
      "ProtossZeratulWhat00SC1.ogg",
      "ProtossZeratulWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossZeratulYes00SC1.ogg",
      "ProtossZeratulYes01SC1.ogg"
    ],
    "destroyed": [
      "ProtossZeratulDeath00SC1.ogg"
    ]
  },
  "zealot": {
    "selected": [
      "ProtossZealotWhat00SC1.ogg",
      "ProtossZealotWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossZealotYes00SC1.ogg",
      "ProtossZealotYes01SC1.ogg"
    ],
    "destroyed": [
      "ProtossZealotDeath00SC1.ogg"
    ]
  },
  "artanis": {
    "selected": [
      "ProtossArtanisWhat00SC1.ogg",
      "ProtossArtanisWhat01SC1.ogg"
    ],
    "confirm": [
      "ProtossArtanisYes00SC1.ogg",
      "ProtossArtanisYes01SC1.ogg"
    ]
  },
  "siege_tank": {
    "selected": [
      "TerranSiegeTankWhat00SC1.ogg",
      "TerranSiegeTankWhat01SC1.ogg"
    ],
    "confirm": [
      "TerranSiegeTankYes00SC1.ogg",
      "TerranSiegeTankYes01SC1.ogg"
    ],
    "destroyed": [
      "TerranSiegeTankDeath00SC1.ogg"
    ]
  },
  "jim_raynor": {
    "selected": [
      "TerranRaynorMarineWhat00SC1.ogg",
      "TerranRaynorMarineWhat01SC1.ogg"
    ],
    "confirm": [
      "TerranRaynorMarineYes00SC1.ogg",
      "TerranRaynorMarineYes01SC1.ogg"
    ],
    "destroyed": [
      "TerranRaynorMarineDeath00SC1.ogg",
      "TerranRaynorMarineDeath01SC1.ogg"
    ]
  },
  "kerrigan": {
    "selected": [
      "ZergInfestedKerriganWhat00SC1.ogg",
      "ZergInfestedKerriganWhat01SC1.ogg"
    ],
    "confirm": [
      "ZergInfestedKerriganYes00SC1.ogg",
      "ZergInfestedKerriganYes01SC1.ogg"
    ],
    "destroyed": [
      "ZergInfestedKerriganDeath00SC1.ogg"
    ]
  }
};
