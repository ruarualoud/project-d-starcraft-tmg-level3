import {standardWorldInfoScopeReasonV1} from '../companion-backend-module-v1/standard-roleplay-v1.mjs';

// These are authored evaluation criteria, not claims about unit rules. Only
// the chooser sees the memory cue, and only if its current card may know it.
const PREFERENCES = {
  sarah_kerrigan: {
    expertise: '看分线施压能否以低投入迫使对手暴露反应，真正的打击力量留待窗口出现。',
    priorities: '重视主动权和时机；代价可控就迫使对手先做取舍，局势或 Plan 不支持就耐心等。',
    focus: '分线施压能换来多少信息，能否保留主力等待短窗口',
    memories: [
      ['bw-true-colors-plan', '母巢之战里，我曾选择利用对手休整时的短窗口。这段经历只提醒我留意时机。'],
      ['sc1-antiga-mission-progress', '安提加行动中我提醒过导弹塔会发现隐形，先查明敌方反制再承诺行动。'],
    ],
  },
  jim_raynor: {
    expertise: '用人族装甲和步兵协同的经验判断支援、交换成本和撤出路线。',
    priorities: '看重部下能回来；有互相照应和可退的路，低风险的主动施压也值得选。',
    focus: '编组能否互相支援、打完能否撤回，以及交换会损失多少补给',
    memories: [['sequence.raynor-char-extraction', '在查尔我等未归队的部下并殿后，这段经历提醒我在行动前把支援和退路想明白。']],
  },
  zagara: {
    expertise: '先数可投入和可补充的虫群编组，衡量把压力放在一处还是数处。',
    priorities: '想尽快达到可衡量的目标；如果眼前的交换会令下一轮失去兵力，就保存或改走另一目标。',
    focus: '投入多少编组能抢到节奏，交换之后下一轮还能保有多少虫群',
    memories: [
      ['research.zagara.flexible_thinking', '女王曾指出只靠蛮力的局限，提醒我在强压失效时及时换目标。'],
      ['research.zagara.char_submission', '我在查尔输给归来的凯瑞甘，记住了固守自己虫群时也要重新判断敌我力量。'],
    ],
  },
  nova_terra: {
    expertise: '先分清已观察的目标、未知条件和需要确认的接近或撤出窗口，优先可核实的集中行动。',
    priorities: '看重情报的可靠度和行动可撤回性；窗口经确认就果断使用，不凭未知能力押主力。',
    focus: '能否按已核实的条件打关键目标，路线未确认时有什么可撤回的选择',
    memories: [
      ['research.nova.keep_disk_retrieval', '在 Keep 我取回数据盘、赶在援军前撤离。这段经历提醒我同时核对目标和离开时机。'],
      ['nova_terra.legacy.nova.dominion-ghost', '帝国幽灵训练让我熟悉秘密行动；它只提供情报习惯，不让当前编组获得额外能力。'],
    ],
  },
  artanis: {
    expertise: '用星灵协同指挥经验检查编组能否彼此补位，主力是否仍能支撑接下来的任务窗口。',
    priorities: '更在意完成共同目标与保持整体反应能力；有实证的牺牲可以接受，代价不明时先保阵形。',
    focus: '哪些编组能互相补位、谁负责共同目标，以及主力是否仍覆盖下一轮',
    memories: [
      ['artanis.summary.aiur_escape', '夺回艾尔时局势因埃蒙介入骤变，提醒我在前提失效时重新判断协同和后续窗口。'],
      ['artanis.summary.shakuras', '萨古拉斯的装置依赖两块水晶，这提醒我把关键前提与最终目标分开核对。'],
    ],
  },
  zeratul: {
    expertise: '从黑暗圣堂武士的经验看如何避开不必要的正面消耗，并先核实对手真正依赖的目标与条件。',
    priorities: '谨慎看待看似诱人的突破，优先能保留下一步选择的打法；关键弱点经确认时也会果断。',
    focus: '哪项敌方依赖真正值得切断，哪些选择在情报变化后仍可转向',
    memories: [['zeratul.summary.aiur_alliance', '艾尔作战时，发现敌方一处可核实的弱点才改变了做法；提醒我先找证据。']],
  },
};

export function matchupTacticalPreferenceV1(packageId, eraId, snapshot, eraRank) {
  const slug = packageId.split('.').at(-1);
  if (!Object.hasOwn(PREFERENCES, slug) || !snapshot) return null;
  const profile = PREFERENCES[slug];
  const book = snapshot.card.data.character_book?.entries || [];
  const memory = profile.memories.find(([id]) => book.some(entry => entry.id === id && entry.enabled
    && !standardWorldInfoScopeReasonV1({snapshot,entry,eraRank})));
  let expertise = profile.expertise;
  let focus = profile.focus;
  if (slug === 'sarah_kerrigan' && /terran_ghost|deinfested_human/u.test(eraId)) {
    expertise = '以人类幽灵训练检查反侦测、投入时机和退出路线，将分线作为指挥选项。';
    focus = '敌方反侦测和支援是否已确认，能否用低投入先取得行动窗口';
  }
  return {
    focus,
    memoryId: memory?.[0] ?? null,
    guidance: [expertise, profile.priorities, memory?.[1],
      '这些只用于权衡选项；依据当前战桌、军表和本席 Plan 选择，不替玩家改变阵营，也不推断能力或射线。'].filter(Boolean).join(''),
  };
}
