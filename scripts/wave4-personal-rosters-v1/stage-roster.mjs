// Applied once to the frozen Expo sources by stage-web's checked transforms.
export const unitEdits=[
  ['function Portrait({src,', "import {unitArt,profileLabel} from '@/personal/UnitArt'\nfunction Portrait({src,"],
  ['src={rosterData?.rosterPortraits?.[ru.unitId]}','src={rosterData?.rosterPortraits?.[ru.unitId] ?? unitArt(ru.unitId)?.portrait}'],
  ['contentFit="cover" style={{width:size,height:size','contentFit="contain" style={{width:size,height:size'],
  ['const uri = portraits?.[item.id] && mediaUri(portraits[item.id]);',[
    'const bundled=unitArt(item.id);',
    '          const path=portraits?.[item.id] ?? bundled?.portrait;',
    '          const uri=path && mediaUri(path);',
    '          const cardUri=bundled && mediaUri(bundled.card);',
    '          const card=media?.unitCard || (cardUri ? {uri:cardUri} : null);'].join('\n')],
  ['const expandedImage = media?.unitCard || photo || portrait;', 'const expandedImage = card || photo || portrait;'],
  ['portrait && !media?.unitCard && !photo', 'portrait && !card && !photo'],
  ['!media?.identityPortrait && photo','!card && photo'],
  ['{thumbnail && <Pressable accessibilityRole="button"','{thumbnail && <Pressable testID={"unit-preview-"+item.id} accessibilityRole="button"'],
  ['<ExpoImage source={thumbnail} contentFit="cover" style={{width:44,height:44,borderRadius:5}} />',
    '<ExpoImage source={thumbnail} contentFit="contain" style={{width:64,height:74,borderRadius:6,backgroundColor:"#071827"}} /><Text style={s.topBtnText}>{card?"看单位卡":"查看大图"}</Text>'],
  ['{item.releaseMedia && (','{!card && item.releaseMedia && ('],
  ['<ExpoImage source={expandedImage}', '<ExpoImage testID={"unit-art-"+item.id} source={expandedImage}'],
  ['maxWidth:media?.unitCard ? 640 : 480, aspectRatio:media?.unitCard ?', 'maxWidth:card ? 640 : 480, aspectRatio:card ?'],
  ['unitPickName: { fontSize: 15', 'unitPickName: { flexShrink:1, fontSize: 15'],
  ['unitPickActions: { flexDirection: \'row\', gap: 8', 'unitPickActions: { flexDirection: "row", flexWrap:"wrap", gap: 8'],
  ['sizeBtn: { paddingHorizontal: 14, paddingVertical: 6', 'sizeBtn: { flexGrow:1, alignItems:"center", paddingHorizontal: 10, paddingVertical: 10'],
  ['rosterSub: { fontSize: 11, color: \'#64748b\'','rosterSub: { fontSize: 12, color: "#a8c3d9"'],
  ['<Pressable onPress={() => onTabChange(\'roster\')}', '<Pressable testID="open-roster" onPress={() => onTabChange(\'roster\')}'],
  ['onPress={onAddUnit}', 'testID="add-roster-unit" onPress={onAddUnit}'],
  ['{ru.supply} slot/supply','{ru.supply} {uiText(lang,"supply","人口")}'],
  ['label={t(\'supplyLabel\')}','label={uiText(lang,"Supply","人口")}'],
  ['onPress={() => handleSizeSwitch(idx)}','testID={"switch-profile-"+idx} onPress={() => handleSizeSwitch(idx)}'],
  ['{ru.size === \'small\' ? t(\'toLarge\') : t(\'toSmall\')}',
    '{ru.size === "small" ? t("toLarge") : t("toSmall")} · {(ru.size==="small"?unit?.largeProfile:unit?.smallProfile)?.supply??"?"} {uiText(lang,"supply","人口")}'],
  ...['small','large'].flatMap(size=>[
    ["onPress={() => onAdd(createRosterUnit(item, '"+size+"'))}",'testID={"add-'+size+'-"+item.id} onPress={() => onAdd(createRosterUnit(item, "'+size+'"))}'],
    ["{t('"+size+"Label')} {item."+size+"Profile!.models} {t('models')} {item."+size+"Profile!.cost}",
     "{t('"+size+"Label')} · {profileLabel(item."+size+"Profile!,lang==='zh')}"]
  ])
]

// Only the unsent selection is copied. Each candidate still crosses the
// standard offer validator. No new library row, account write or room type.
export const copyEdits=[
  ['return raw as {lists:string[];', 'return raw as {copyOf?:string;lists:string[];'],
  ['  const [lists,choose]', '  const [copyOf,copy]=useState<string|undefined>(typeof saved?.copyOf==="string"?saved.copyOf:undefined)\n  const [lists,choose]'],
  ['JSON.stringify({lists,choices})','JSON.stringify({lists,choices,copyOf})'],
  ['},[lists,choices,d.step','},[lists,choices,copyOf,d.step'],
  ['  const pools:Pool[]=',[
    '  const mirrored=lists.length===1 && selected.length===1 && selected[0].id===copyOf',
    '  const pair=mirrored?[selected[0],{...selected[0],name:"副本 · "+selected[0].name}]:selected',
    '  const pools:Pool[]='].join('\n')],
  ['选择两份同族军表。','选择两份同族军表，或选一份后点「复制为第二表」。'],
  ['()=>choose(toggle(inView,a.id))','()=>{copy(undefined);choose(toggle(inView,a.id))}'],
  ['      {selected.map(a=><View key={a.id}',[
    '      {selected.length===1&&<View style={s.row}>',
    '        {button("copy",mirrored?"取消复制":"复制为第二表",()=>copy(mirrored?undefined:selected[0].id),mirrored)}',
    '        {mirrored&&<Text testID="draft-copy-note" style={s.t}>两表共用「{selected[0].name}」和下方选牌。只需选一次，本局有效，不会写入军表库。选择另一份军表可分别选牌。</Text>}',
    '      </View>}',
    '      {selected.map(a=><View key={a.id}'].join('\n')],
  ['candidates:selected.map(army=>','candidates:pair.map(army=>'],
  ['true,selected.length!==2||selected.some(', 'true,pair.length!==2||pair.some(']
]
