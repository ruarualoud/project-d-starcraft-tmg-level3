// The compact tuples in persisted surveys predate explicit shooter/target IDs.
// Decode their direction from the measured column, never from faction or prose.
const columns = [
  ['stationary', 'stationary', false], ['afterMoveBand', 'after_move_band', false],
  ['exposedStationary', 'stationary', true], ['exposedAfterMoveBand', 'after_move_band', true],
  ['unresolved', 'unresolved_stationary', false], ['unresolvedIncoming', 'unresolved_stationary', true],
];

export function deploymentFireRelations(row) {
  return columns.flatMap(([key, measurement, incoming]) =>
    (row.weapons?.[key] ?? []).map(([opponent, profileKeys]) => ({
      shooterUnitId: incoming ? opponent : row.unit, targetUnitId: incoming ? row.unit : opponent,
      measurement, profileKeys,
    })));
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function identifier(text) {
  // A short instance ID must not match its numbered sibling.
  return '(?<![\\w-])' + escape(text) + '(?![\\w-])';
}

function mentions(text, ids, observation, own) {
  const named = ids.filter(id => {
    const unit = observation?.units?.find(u => u.unitId === id);
    const aliases = [id, id.replaceAll('_', ' '), unit?.unitName].filter(Boolean);
    return aliases.some(alias => new RegExp(identifier(alias), 'iu').test(text));
  });
  if (named.length) return named;
  const side = own ? /己方|我方|\b(?:own|friendly)\b/iu : /敌方|敌军|对方|对手|\b(?:enemy|opposing|opponent)\b/iu;
  return side.test(text) ? ids : [];
}

function statedRoles(clause, knownWeapons) {
  // Passive wording has its own role order. "Measure the gap from X" does
  // not identify X as a shooter.
  const from = /(?:\b(?:fire|band|shot|shots|threat|attack)s?\s+from\s+|火力来自|射击来自)(.+)$/iu.exec(clause);
  if (from) return {shooter: from[1], target: ''};
  const passive = /^(.+?)\s+(?:may |can |could |might )?be (?:hit|shot|targeted|threatened) by (.+)$/iu.exec(clause);
  if (passive) return {shooter: passive[2], target: passive[1]};
  const active = /^(.+?)(?:\b(?:shoots?(?:\s+at)?|hits?|fires?\s+(?:at|on)|targets?|threatens?|can\s+reach)\b|打到|打击|射击|攻击|威胁到)(.+)$/iu.exec(clause);
  if (active) return {shooter:active[1],target:active[2]};
  for (const weapon of knownWeapons) {
    const owner = new RegExp("([^,;]+?)(?:['’]s\\s+|的)" + escape(weapon), 'iu').exec(clause);
    if (owner) return {shooter:owner[1],target:''};
  }
  return null;
}

export function deploymentFireDirectionConflict(input, row, description) {
  const facts = deploymentFireRelations(row);
  if (!facts.length) return null;
  const opponents = [...new Set(facts.flatMap(f => [f.shooterUnitId,f.targetUnitId]).filter(id => id !== row.unit))];
  const weapons = [...new Set(facts.flatMap(f => f.profileKeys.map(k => k.split('::').at(-1))))];
  const idsIn = text => [...mentions(text,[row.unit],input.spatialObservation,true),
    ...mentions(text,opponents,input.spatialObservation,false)];
  for (const clause of description.split(/[;。；！？!?]|\.(?=\s|$)|,\s*(?:but|whereas|while)\b|，(?:但|而)/iu)) {
    if (/\b(?:not|never|cannot|can't|no evidence of|no (?:incoming |outgoing )?(?:fire|band|shot|threat))\b|无法|不能|没有|并非|不是|未证实/iu.test(clause)) continue;
    const named = weapons.filter(w => clause.toLowerCase().includes(w.toLowerCase()));
    const roles = statedRoles(clause,named);
    if (!roles) continue;
    const shooters=idsIn(roles.shooter), targets=idsIn(roles.target);
    if (!shooters.length || (!targets.length && !named.length)) continue;
    const matching = facts.filter(f => !named.length || named.some(w => f.profileKeys.some(k => k.split('::').at(-1) === w)));
    const fits = (from,to) => shooters.includes(from) && (!targets.length || targets.includes(to));
    if (matching.some(f => fits(f.shooterUnitId,f.targetUnitId))) continue;
    const opposite = matching.find(f => f.measurement !== 'unresolved_stationary' && fits(f.targetUnitId,f.shooterUnitId));
    if (opposite) return 'Receipt '+row.evidenceRef+' identifies '+opposite.shooterUnitId+' as the shooter and '+
      opposite.targetUnitId+' as its target ('+opposite.profileKeys.join(', ')+', '+opposite.measurement+'). Correct the direction of this measured claim.';
  }
  return null;
}
