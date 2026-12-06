export const scenario = process.env.POLAND_REPLAY_SCENARIO || 'acropolis';
if (!['acropolis','gauntlet'].includes(scenario)) throw Error('Unknown replay scenario');
export const out = new URL(scenario === 'acropolis' ? '../../build/poland-r1-acropolis/' : '../../build/poland-r1/',import.meta.url);
export const deploymentKey = scenario === 'acropolis' ? 'faction_cards:cW3aQQikqXLZlFEPLa4j' : 'faction_cards:2NdngLtIeZAprsWr25hM';
