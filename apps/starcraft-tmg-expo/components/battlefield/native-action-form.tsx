import {useInteraction,useGuidedLocation} from '@/lib/level3/table-interactions';
import {controls,formLabels} from '../../../../packages/client-domain/table-interactions-v1.mjs';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { describeNativeActionFormV1, nativeActionFormDefaultsV1,
  compileNativeActionFormValuesV1, nativeCasualtyOptionLabelsV1 } from '../../../../packages/client-domain/native-action-form-v1.mjs';
import { canAssignCloseCombatDiceV1, closeCombatAllocationBudgetV1 } from '../../../../packages/product-composition/official-selected-roster-attack-allocation-contract-v1.mjs';

type Descriptor = { type?: string; const?: unknown; enum?: unknown[];
  properties?: Record<string, Descriptor>; required?: string[]; items?: Descriptor;
  minItems?: number; maxItems?: number; minimum?: number; title?: string;
  conditionalRequiredFields?: {when: {field: string; value: unknown}; required: string[]}[] };
type Point = { xMilliInches: number; yMilliInches: number };
const labels: Record<string, string> = formLabels;
const choices: Record<string, string> = { top: '上边', bottom: '下边', left: '左边', right: '右边',
  place: '摆位', skip: '跳过',
  success: '成功', failure: '失败', distance_shortfall: '距离不足', declared_target_spread: '已声明目标相距过远',
  decline: '不整队', move: '整队移动', placed: '摆位', casualty: '无法摆位（交规则验证）', accept: '接受', decline_correction: '拒绝', true: '是', false: '否' };

export const BROODMOTHER_EFFECT_LABELS: Readonly<Record<string, readonly [string, string]>> = {
  impact: ["体型 1 · IMPACT 掷骰 +1", "Size 1 · IMPACT rolls +1"],
  critical_hit: ["体型 2 · 所有武器获得 CRITICAL HIT (1)", "Size 2 · all weapons gain CRITICAL HIT (1)"],
  tough: ["体型 3 及以上 · 获得 TOUGH (1)", "Size 3+ · gain TOUGH (1)"],
};
function Button({ text, onPress, active = false, disabled = false, testID, uiKey, order, reason }: {
  uiKey?: string; order?: number; reason?:string;
  text: string; onPress: () => void; active?: boolean; disabled?: boolean; testID?: string;
}) {
  const guided=useInteraction(uiKey,text,disabled,undefined,order,reason);
  const location=useGuidedLocation(guided);
  return <Pressable ref={location} accessibilityRole="button" accessibilityLabel={text} disabled={disabled} onPress={onPress}
    testID={guided?'teacher-focus':testID}
    style={[styles.button, active && styles.active, guided && styles.guided, disabled && { opacity: .4 }]}>
    <Text style={styles.text}>{text}</Text></Pressable>;
}
function RequiredHeading({name,order,disabled,children}:React.PropsWithChildren<{name:string;order?:number;disabled:boolean}>) {
  const guided=useInteraction(order==null?undefined:'form:'+name,labels[name],disabled,'field:'+name,order);
  const location=useGuidedLocation(guided);
  return <Text ref={location} style={[styles.title,guided && styles.guided]} testID={guided?'teacher-field':undefined}>
    {labels[name]} · {children}
  </Text>;
}

function Field({ name, descriptor: d, value, onChange, names, pickPoint, guideOrder, locked }: {
  guideOrder?:number; locked?:boolean;
  name: string; descriptor: Descriptor; value: any; onChange: (value: any) => void;
  names: Record<string, string>; pickPoint: (callback: (point: Point) => void) => void;
}) {
  const title = d.title || labels[name] || name;
  const guided=useInteraction(guideOrder==null?undefined:'form:'+name,title,
    Boolean(locked || d.enum?.length===0),Object.hasOwn(formLabels,name) && labels[name]===title?'field:'+name:'field',guideOrder);
  const location=useGuidedLocation(guided);
  const heading=<Text ref={location} style={[styles.title,guided && styles.guided]} testID={guided?'teacher-field':undefined}>{title}</Text>;
  const describeFriendlyDamage = (choice: string) => {
    const [donor, ...removed] = choice.split(' / ');
    const casualty = removed.map(id => names[id] || id).join(' → ');
    return (names[donor] || donor) + ' · 承受 2 点伤害' + (casualty ? ' · 移除 ' + casualty : '');
  };
  const renderValue = (v: any): string => name === "decision" && v === "decline" ? "拒绝" : Array.isArray(v)
    ? (v.length ? v.map(renderValue).join(' + ') : '无需支付 / 空选择')
    : name === 'friendlyDamagePayment' && typeof v === 'string' ? describeFriendlyDamage(v)
    : name === 'convertedFailedArmourDieIndices' && Number.isSafeInteger(v) ? `第${v + 1}颗护甲骰`
    : name === 'convertedFailedHitDieIndices' && Number.isSafeInteger(v) ? `第${v + 1}颗命中骰`
    : v && typeof v === 'object' && 'kind' in v ? renderValue(v.kind)
    : (name === "broodmotherEffect" ? BROODMOTHER_EFFECT_LABELS[String(v)]?.[0] : undefined)
      || names[String(v)] || choices[String(v)] || String(v ?? '无');
  if (Object.hasOwn(d, 'const')) return <Text style={styles.hint}>{title}：{renderValue(d.const)}</Text>;
  if (d.enum) return <View style={styles.field}>{heading}
    <View style={styles.row}>{d.enum.map((v, i) => <Button key={i} text={renderValue(v)} testID={`native-choice-${name}-${i}`}
      active={JSON.stringify(value) === JSON.stringify(v)} onPress={() => onChange(v)} />)}</View>
    {!d.enum.length && <Text style={styles.hint}>当前没有可选项</Text>}</View>;
  if (d.type === 'array') {
    const rows = Array.isArray(value) ? value : [];
    return <View style={styles.field}><Text ref={location} style={[styles.title,guided && styles.guided]} testID={guided?'teacher-field':undefined}>{title} · {rows.length}
      {d.minItems != null ? ` / 至少 ${d.minItems}` : ''}</Text>
      {rows.map((row, i) => <View key={i} style={styles.nested}>
        <Text style={styles.hint}>第 {i + 1} 项</Text>
        <Field name={name === 'casualtyModelIds' ? 'modelId' : name} descriptor={d.items!}
          value={row} names={names} pickPoint={pickPoint}
          onChange={next => onChange(rows.map((old, n) => n === i ? next : old))} />
        <Button text="移除此项" onPress={() => onChange(rows.filter((_, n) => n !== i))} />
      </View>)}
      <View style={styles.row}><Button text={`添加${title}`} disabled={d.maxItems != null && rows.length >= d.maxItems}
        onPress={() => onChange([...rows, d.items?.type === 'object' ? {} : undefined])} />
        {!d.minItems && <Button text="选择空列表" active={Array.isArray(value) && !rows.length} onPress={() => onChange([])} />}
      </View></View>;
  }
  if (d.type === 'object') {
    const visible=(key: string)=>!(d.conditionalRequiredFields || []).some(row=>
      row.required.includes(key) && value?.[row.when.field] !== row.when.value);
    const templateCenter = name === 'templateCenter' && d.properties?.xInches && d.properties.yInches;
    return <View style={styles.nested}>
    {guided && heading}
    {d.properties?.xMilliInches && d.properties?.yMilliInches && visible('xMilliInches') && visible('yMilliInches') &&
      <Button text={controls.pickPoint.label} onPress={() => pickPoint(point => onChange({ ...value, ...point }))} />}
    {templateCenter && <Button text="在战桌上选择盖板中心" onPress={() => pickPoint(point => onChange({
      xInches: point.xMilliInches / 1000, yInches: point.yMilliInches / 1000,
    }))} />}
    {Object.entries(d.properties || {}).filter(([key])=>visible(key)).map(([key, child]) => <Field key={key} name={key}
      descriptor={child} value={value?.[key]} names={names} pickPoint={pickPoint}
      onChange={next => onChange({ ...value, [key]: next })} />)}</View>;
  }
  if (d.type === 'boolean') return <View style={styles.row}>{heading}
    {[true, false].map(v => <Button key={String(v)} text={choices[String(v)]}
      active={v === value} onPress={() => onChange(v)} />)}</View>;
  const numeric = d.type === 'integer' || d.type === 'number';
  const milli = name.endsWith('MilliInches');
  return <View style={styles.field}>{heading}
    <TextInput accessibilityLabel={title} style={styles.input} keyboardType={numeric ? 'decimal-pad' : 'default'}
      value={value === undefined ? '' : String(milli ? value / 1000 : value)}
      onChangeText={text => onChange(text.trim() === '' ? undefined : numeric
        ? (milli ? Math.round(Number(text) * 1000) : Number(text)) : text)} /></View>;
}

export function NativeActionForm({ domain, names, modelIds, reserveModelIds, tokenIds, wave4Pvp, disabled, onPreview, onPickPoint, onPickTarget }: {
  domain: Record<string, unknown>; names: Record<string, string>; modelIds?: string[]; reserveModelIds?: string[];
  tokenIds?: string[]; wave4Pvp?: boolean; disabled: boolean;
  onPreview: (parameters: Record<string, unknown>) => void;
  onPickPoint: (callback: (point: Point) => void) => void;
  onPickTarget?: (eligible: string[], callback: (pieceId: string) => void) => void;
}) {
  const form = useMemo(() => describeNativeActionFormV1(domain, {modelIds, reserveModelIds, tokenIds, wave4Pvp}),
    [domain, modelIds, reserveModelIds, tokenIds, wave4Pvp]);
  const displayNames = useMemo(() => {
    const summonModels: string[] = form.fields.placementPlan?.properties?.leadingModelId?.enum ?? [];
    const modelLabel = form.reserveBeaconPlacement ? '预备队模型' : form.roundEndPlacement ? '模型' : '召唤模型';
    const summonNames = Object.fromEntries(summonModels.map((id, index) => [id,
      (form.roundEndPlacement && names[id]) || `${modelLabel} ${index + 1}`]));
    return {...names, ...summonNames, ...nativeCasualtyOptionLabelsV1(form, names)};
  }, [form, names]);
  const actionKind = (domain.constraints as {delegateDomain?:Record<string,unknown>}|undefined)?.delegateDomain ?? domain;
  const flamerFight = actionKind.parameterKind === 'official_firebat_flamer_fight_v1'
    || actionKind.actionType === 'firebat_flamer_fight';
  const [values, setValues] = useState<Record<string, any>>(() => ({
    ...nativeActionFormDefaultsV1(form), ...(flamerFight ? {allocations:[]} : {}),
  }));
  const [optional, setOptional] = useState<string[]>([]);
  const required = [...new Set([...form.required, ...form.conditional.flatMap((row: any) =>
    values[row.when?.field] === row.when?.value ? row.required : [])])];
  const compiled = compileNativeActionFormValuesV1(form, values);
  const constraints = domain.constraints as {
    declineCloseRanksAttackDice?: number;
    declineCloseRanksEffectiveRateOfAttack?: number;
    declineCloseRanksContributingModelIds?: string[];
    bloodshardTargetUnitIds?: string[];
    bloodshardBonusPerContributingModel?: number;
    declineCloseRanksTargetRanks?: { modelId: string; targetUnitIds: string[] }[];
    targetPlans?: { targetUnitId: string; eligibleAttackerModelIds: string[]; requiredAttackerModelIds?: string[] }[];
  } | undefined;
  const flamerModel = flamerFight ? values.attackerModelId : undefined;
  const contributingModels = constraints?.declineCloseRanksContributingModelIds ?? [];
  const dicePerModel = constraints?.declineCloseRanksEffectiveRateOfAttack ?? 0;
  const baseBudget = closeCombatAllocationBudgetV1(constraints, values.closeRanksMode, flamerModel);
  const allocations: { targetUnitId: string; dice: number }[] = Array.isArray(values.allocations) ? values.allocations : [];
  const bloodshardTargets = new Set(constraints?.bloodshardTargetUnitIds);
  const targetChoices = (form.fields.allocations as Descriptor | undefined)?.items?.properties?.targetUnitId?.enum ?? [];
  const bonusDice = contributingModels.filter(id => id !== flamerModel).length
    * (constraints?.bloodshardBonusPerContributingModel ?? 0);
  const markedAllocation = allocations.find(row => bloodshardTargets.has(row.targetUnitId));
  const flexibleBonus = targetChoices.length > 1 ? bonusDice : 0;
  const budget = baseBudget == null ? undefined : baseBudget + (markedAllocation ? flexibleBonus : 0);
  const budgetFor = (targetUnitId: string) => baseBudget == null ? undefined
    : baseBudget + ((markedAllocation || bloodshardTargets.has(targetUnitId)) ? flexibleBonus : 0);
  const rankOptions = constraints?.declineCloseRanksTargetRanks?.filter(row => row.modelId !== flamerModel);
  const allocated = allocations.reduce((sum, row) => sum + row.dice, 0);
  const currentDice = (targetUnitId: string) => allocations.find(row => row.targetUnitId === targetUnitId)?.dice ?? 0;
  const canAddDice = (targetUnitId: string, added: number) => {
    const available = budgetFor(targetUnitId);
    return available != null && added > 0 && allocated + added <= available
      && (!rankOptions || canAssignCloseCombatDiceV1(rankOptions, dicePerModel, [
        ...allocations.filter(row => row.targetUnitId !== targetUnitId),
        { targetUnitId, dice: currentDice(targetUnitId) + added },
      ]));
  };
  const allocatedTargets = new Set(allocations.map(row => row.targetUnitId));
  const changeTarget = (targetUnitId: string) => setValues(old => {
    if (old.targetUnitId === targetUnitId) return old;
    const next: Record<string, any> = { ...old, targetUnitId };
    delete next.attackerModelIds;
    delete next.pointDefenseSourcePieceIds;
    delete next.pointDefenseRemovedDieIds;
    return next;
  });
  const setTargetDice = (targetUnitId: string, dice: number) => setValues(old => {
    const other = (old.allocations ?? []).filter((row: { targetUnitId: string }) => row.targetUnitId !== targetUnitId);
    const next: Record<string, any> = { ...old, allocations: dice > 0
      ? [...other, { targetUnitId, dice }] : other };
    for (const key of ["surgeTargetUnitId", "criticalTargetUnitId"]) {
      if (next[key] && !next.allocations.some((row: { targetUnitId: string }) => row.targetUnitId === next[key])) delete next[key];
    }
    return next;
  });
  const casualty = domain.constraints as { casualtyCount?: number } | undefined;
  const hasCasualties = form.required.includes("casualtyModelIds") || form.required.includes("casualtySelectionHash");
  const diceBlocked=(budget != null && allocated !== budget) || Boolean(markedAllocation && markedAllocation.dice < bonusDice);
  const reason=disabled?'disabled':diceBlocked?'dice':compiled.invalid.length?'invalid':'missing';
  const needs=(key:string)=>compiled.missing.includes(key) ||
    compiled.invalid.some((path:string)=>path===key || path.startsWith(key+'.') || path.startsWith(key+'['));
  return <View style={styles.form} testID="native-action-form">
    <Text style={styles.title}>设置行动</Text>
    <Text style={styles.hint}>{hasCasualties && casualty?.casualtyCount != null
      ? `本批需移除 ${casualty.casualtyCount} 个模型。选定后预览，再确认。`
      : form.fields.broodmotherEffect
        ? "选一项增益，再按表单选择支付卡并预览。效果按体型覆盖符合条件的在场友军，持续到本轮结束，无需选目标或检查视线。上一轮用过的效果本轮不能重复。"
        : "选择本步骤需要的目标、支付或站位，再预览。"}</Text>
    {form.disengageRemoval && <Text style={styles.hint}>选定领队和其他模型的结果。请求移除时，规则器会验证是否确实无法合法摆位。</Text>}
    {form.groundPoint && <Button text={controls.pickPoint.label} disabled={disabled}
      uiKey={needs('xMilliInches') || needs('yMilliInches')?'form:point':undefined} order={-1}
      onPress={() => onPickPoint(point => setValues(old => ({ ...old, ...point })))} />}
    {Object.entries(form.fields).map(([key, original], order) => {
      if (form.placeFields.includes(key) && values.choice !== 'place') return null;
      const forOutcome = form.chargeFieldOutcomes?.[key];
      if (forOutcome && values.outcome !== forOutcome) return null;
      if (form.roundEndPlacement && key === 'placementPlan' && values.choice !== 'place') return null;
      if(form.disengageRemoval && values.leadingOutcome === 'casualty' && ['path','placements'].includes(key))return null;
      let d: Descriptor = key === 'paymentCardInstanceIds' && form.paymentsByChoice
        ? { enum: form.paymentsByChoice[values.choice ?? 'default'] || [] } : original as Descriptor;
      if (values.closeRanksMode === "decline" && (form.conditional.some((row: any) =>
        row.when?.field === "closeRanksMode" && row.required.includes(key))
        || ["elevationTransitions", "gapMouths", "coherencyGapMouths"].includes(key))) return null;
      if (["surgeTargetUnitId", "criticalTargetUnitId"].includes(key) && d.enum?.every(id => !id)) return null;
      const enabled = required.includes(key) || Object.hasOwn(d, 'const') || optional.includes(key);
      if (key === "targetUnitId" && enabled && Array.isArray(d.enum)) {
        const eligible = d.enum.filter((id): id is string => typeof id === "string");
        return <View key={key} style={styles.field}>
          {onPickTarget && <Button text={controls.pickTarget.label} disabled={disabled || !eligible.length}
            uiKey={needs(key)?'form:target':undefined} order={order}
            onPress={() => onPickTarget(eligible, changeTarget)} />}
          <Field name={key} descriptor={d} names={displayNames} value={values[key]} pickPoint={onPickPoint}
            guideOrder={!onPickTarget && needs(key)?order:undefined} locked={disabled} onChange={changeTarget} />
        </View>;
      }
      if (["convertedFailedArmourDieIndices", "convertedFailedHitDieIndices"].includes(key)
        && d.type === "array" && d.items?.enum) {
        const selected: number[] = values[key] ?? [];
        const facts = domain.constraints as { armourRolls?: number[]; hitRolls?: number[]; armourFacts?: {armourRolls?: number[]} } | undefined;
        const faces = key === "convertedFailedArmourDieIndices" ? facts?.armourRolls ?? facts?.armourFacts?.armourRolls
          : facts?.hitRolls;
        const setDice = (dice: number[]) => setValues(old => ({ ...old, [key]: dice }));
        return <View key={key} style={styles.field}>
          <RequiredHeading name={key} order={needs(key)?order:undefined} disabled={disabled}>
            {selected.length}/{d.maxItems ?? d.items.enum.length}
          </RequiredHeading>
          <View style={styles.row}>{d.items.enum.filter((value): value is number => typeof value === "number").map(index => (
            <Button key={index} text={`第 ${index + 1} 颗${faces?.[index] != null ? ` · ${faces[index]} 点` : ""}`}
              active={selected.includes(index)} disabled={disabled || (!selected.includes(index) && d.maxItems != null && selected.length >= d.maxItems)}
              onPress={() => setDice(selected.includes(index) ? selected.filter(value => value !== index) : [...selected, index])} />
          ))}<Button text="不转换" active={!selected.length} disabled={disabled} onPress={() => setDice([])} /></View>
        </View>;
      }
      if (key === "attackerModelIds" && d.type === "array") {
        const plan = constraints?.targetPlans?.find(plan => plan.targetUnitId === values.targetUnitId);
        const allowed = plan?.eligibleAttackerModelIds ?? [];
        if (!allowed.length) return null;
        const requiredModels = new Set(plan?.requiredAttackerModelIds ?? []);
        const selected: string[] = values.attackerModelIds ?? allowed;
        const hasChoices = allowed.length > 1 && allowed.some(id => !requiredModels.has(id));
        return <View key={key} style={styles.field} testID="ranged-batch-members">
          <RequiredHeading name={key} order={needs(key)?order:undefined} disabled={disabled || !hasChoices}>
            {selected.length}/{allowed.length}
          </RequiredHeading>
          {allowed.length > 1 && <Text style={styles.hint}>{hasChoices
            ? "同一武器档案共用一个目标。可将有其他普通武器的模型留到下一批，或取消可选的副武器射击。"
            : "对该目标合格的模型都使用本档武器，共用一个目标。"}</Text>}
          <View style={styles.row}>{allowed.map(id => <Button key={id} text={names[id] || id}
            disabled={disabled || requiredModels.has(id) || (selected.length === 1 && selected.includes(id))} active={selected.includes(id)}
            onPress={() => setValues(old => ({ ...old, attackerModelIds: selected.includes(id)
              ? selected.filter(modelId => modelId !== id) : [...selected, id], pointDefenseRemovedDieIds: [] }))} />)}</View>
        </View>;
      }
      if (key === "allocations" && budget != null && d.items?.properties?.targetUnitId?.enum) {
        const targets = d.items.properties.targetUnitId.enum.filter((id): id is string => typeof id === "string");
        const addableTargets = targets.filter(id => canAddDice(id, 1));
        return <View key={key} style={styles.field} testID="fight-target-allocations">
          <Text style={styles.title}>攻击骰已分配 {allocated}/{budget}</Text>
          <Text style={styles.hint}>只有对该目标具备战斗列或支援列资格的模型才能贡献骰子。掷骰前分完。</Text>
          {bloodshardTargets.size > 0 && bonusDice > 0 && <Text style={styles.hint}>
            Bloodshard Blink 提供 {bonusDice} 颗额外骰，须分给标记目标。
          </Text>}
          {onPickTarget && <Button text={controls.addDie.label} disabled={disabled || !addableTargets.length}
            uiKey={diceBlocked && addableTargets.length?'form:dice':undefined} order={order}
            onPress={() => onPickTarget(addableTargets, id => setTargetDice(id, currentDice(id) + 1))} />}
          {targets.map(id => {
            const dice = currentDice(id);
            const remaining = (budgetFor(id) ?? budget) - allocated;
            const cap = rankOptions?.filter(row => row.targetUnitIds.includes(id)).length;
            return <View key={id} style={styles.row}>
              <Text style={styles.text}>{names[id] ?? id} · {dice} 骰{cap != null ? ` / 最多 ${cap * dicePerModel}` : ""}</Text>
              <Button text={`${names[id] ?? id} 减 1 骰`} disabled={disabled || dice === 0}
                onPress={() => setTargetDice(id, dice - 1)} />
              <Button text={`${names[id] ?? id} 加 1 骰`} disabled={disabled || !canAddDice(id, 1)}
                onPress={() => setTargetDice(id, dice + 1)} />
              <Button text={`余骰给 ${names[id] ?? id}`} disabled={disabled || !canAddDice(id, remaining)}
                onPress={() => setTargetDice(id, dice + remaining)} />
            </View>;
          })}
        </View>;
      }
      if (budget != null && ["surgeTargetUnitId", "criticalTargetUnitId"].includes(key) && d.enum) {
        d = { ...d, enum: d.enum.filter(id => !id || allocatedTargets.has(String(id))) };
      }
      return enabled ? <Field key={key} name={key} guideOrder={needs(key)?order:undefined} locked={disabled} descriptor={d} value={values[key]}
        names={displayNames} pickPoint={onPickPoint} onChange={next => setValues(old => {
          const updated = { ...old, [key]: next };
          if (key === 'choice') delete updated.paymentCardInstanceIds;
          if (flamerFight && key === 'attackerModelId' && old.attackerModelId !== next) {
            updated.allocations = [];
            delete updated.surgeTargetUnitId;
            delete updated.criticalTargetUnitId;
          }
          if (key === "closeRanksMode" && old.closeRanksMode !== next) {
            updated.allocations = [];
            delete updated.surgeTargetUnitId;
            delete updated.criticalTargetUnitId;
            if (next === "decline") {
              const moveFields = form.conditional.filter((row: any) => row.when?.field === "closeRanksMode")
                .flatMap((row: any) => row.required);
              for (const field of [...moveFields, "elevationTransitions", "gapMouths", "coherencyGapMouths"]) {
                delete updated[field];
              }
            }
          }
          return updated;
        })} /> : <Button key={key} text={`设置${labels[key] || key}（可选）`}
          onPress={() => setOptional(old => [...old, key])} />;
    })}
    {!form.supported && <Text style={styles.hint}>尚缺字段界面：{form.missing.join('、')}</Text>}
    <Button uiKey="form" reason={reason} text={controls.formPreview.label} disabled={disabled || !compiled.complete || diceBlocked}
      onPress={() => onPreview(compiled.parameters)} />
  </View>;
}
const styles = StyleSheet.create({
  guided:{borderWidth:2,borderColor:'#79fff0',backgroundColor:'#154b52'},
  form: { gap: 12, padding: 12, backgroundColor: '#091b29', borderRadius: 10, borderWidth: 1, borderColor: '#27627a' },
  field: { gap: 7 }, nested: { gap: 8, marginVertical: 4, paddingLeft: 10, borderLeftWidth: 1, borderColor: '#244b61' },
  title: { color: '#d9f3ff', fontSize: 12, fontWeight: '600' }, text: { color: '#c4e8f6', fontSize: 12, flexShrink: 1 },
  hint: { color: '#91afbf', fontSize: 11, lineHeight: 17 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  button: { maxWidth: '100%', flexShrink: 1, minHeight: 40, justifyContent: 'center', padding: 10, borderWidth: 1, borderColor: '#315366', borderRadius: 7, backgroundColor: '#102737' },
  active: { backgroundColor: '#16465b', borderColor: '#63bbd6' },
  input: { color: '#e1f5ff', backgroundColor: '#061420', borderWidth: 1, borderColor: '#315366', borderRadius: 6, padding: 10, minHeight: 42 },
});
