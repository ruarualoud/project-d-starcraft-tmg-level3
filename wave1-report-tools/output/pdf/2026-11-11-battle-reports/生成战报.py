import json, os, html, math
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from PIL import Image
BASE=Path(__file__).parent
D=json.loads((BASE/'战报核对数据.json').read_text())
pdfmetrics.registerFont(TTFont('STSong-Light','/System/Library/Fonts/Supplemental/Songti.ttc',subfontIndex=0))
W,H=842,595
INK='#112238'; MUTED='#52677B'; BLUE='#0786BC'; RED='#CF4F62'; GOLD='#B78013'; BG='#F3F6FA'
def p(c,text,x,y,width=760,size=11,color=INK,leading=None):
    st=ParagraphStyle('p',fontName='STSong-Light',fontSize=size,leading=leading or size*1.5,textColor=HexColor(color),wordWrap='CJK')
    q=Paragraph(text,st); _,h=q.wrap(width,1000)
    q.drawOn(c,x,H-y-h)
    return y+h

def rect(c,x,y,w,h,fill):
    c.setFillColor(HexColor(fill)); c.rect(x,H-y-h,w,h,fill=1,stroke=0)

def start(c,title,kicker):
    rect(c,0,0,W,H,'#FFFFFF');rect(c,0,0,W,8,BLUE)
    p(c,kicker,40,21,760,9,MUTED)
    p(c,title,40,42,760,23)

def footer(c,label):
    c.setStrokeColor(HexColor('#D7E1EA'));c.line(40,28,802,28)
    p(c,'PROJECT D  /  '+label,40,H-23,700,8,MUTED)
    p(c,str(c.getPageNumber()),775,H-23,25,8,MUTED)
    c.showPage()

def img(c,path,x,y,w,h):
    im=Image.open(path); iw,ih=im.size;sc=min(w/iw,h/ih); ww,hh=iw*sc,ih*sc
    c.drawImage(ImageReader(im),x+(w-ww)/2,H-y-hh,ww,hh,mask='auto')

def table(c,headers,rows,x=40,y=100,widths=None,size=10):
    widths=widths or [760/len(headers)]*len(headers)
    def line(vals,yy,header=False,idx=0):
        heights=[]
        for v,w in zip(vals,widths):
            st=ParagraphStyle('t',fontName='STSong-Light',fontSize=size,leading=size*1.4,wordWrap='CJK')
            heights.append(Paragraph(str(v),st).wrap(w-14,1000)[1]+12)
        rh=max(heights)
        rect(c,x,yy,sum(widths),rh,'#123A54' if header else ('#EDF3F8' if idx%2==0 else '#FAFCFE'))
        xx=x
        for v,w in zip(vals,widths):p(c,str(v),xx+7,yy+6,w-14,size,'#FFFFFF' if header else INK);xx+=w
        return yy+rh
    y=line(headers,y,True)
    for i,r in enumerate(rows):y=line(r,y,False,i)
    return y

def name(tag,id):
    special={'player1-branch-a778b39cffc2':'Goliath','player1-branch-9a9a5c9c2009':'Medic 2','player1-branch-9a9a5c9c2009-2':'Medic 3','player1-branch-1a15f2f25a04':'Marine 4'}
    if id in special:return special[id]
    if not id:return '-'
    if id.startswith('marine_') or id.startswith('medic_') or id.startswith('marauder_'):return id.replace('_',' ').title()
    id=id.replace('player2-','').replace('summoned:','召唤 ').replace('-',' ')
    return id.title()

NARR={
'Daelaam':[
('双方完成第一轮铺开，尚无火力交换','本回合62个有效动作，没有已结算的射击或近战攻击，双方0:0。场上位置为后续争点与接战做准备；第一回合没有产生占点分，不能从屏幕上的单位数量推断已经得分。','看图重点：人族位于上半场，神族从下半场展开，中央与两翼任务点尚有大段空白。'),
('阿塔尼斯开始接战，比分仍持平','人族完成7次射击批次和1次近战；神族完成1次近战及1次冲击伤害。Marauder 的 Quad K12 对阿塔尼斯造成4点伤害但未击杀；阿塔尼斯随后通过近战移除1名 Marauder。Goliath 的机炮击杀1名 Zealot。','本轮双方各获得1分占点分，没有击杀 Supply 得分。Adept 6 的冲锋失败，阿塔尼斯的冲锋成功。'),
('中路交换升级，人族以火力换取领先','阿塔尼斯的冲击与横扫合计移除4名 Marine 1；Adept 6 的射击另移除1名 Marine 2。人族集中火力，Marine 2 终结 Zealot 5，Marine 3 终结 Adept 6。双方都付出了真实伤亡。','人族本轮得4分：占点1＋击杀Supply 3；神族得3分：占点2＋击杀Supply 1。累计5:4，差距尚小。'),
('阿塔尼斯阵亡，人族建立决定性分差','Goliath 的 Haywire Missiles 击杀阿塔尼斯；Marine 2 的射击与 Marauder 的近战共同清除 Zealot 4。神族仍由 Stalker 3 射杀1名 Marauder，但未换回等量 Supply 得分。','累计10:6。人族本轮同时取得2分占点和3分击杀Supply；神族各1分。此时差距主要来自交换效率，不只是站点数量。'),
('人族收尾；神族的南部调位没有翻盘','Stalker 3 再移除1名 Marauder，随后被 Marine 4 与 Marine 1 的射击共同清除。Adept 8 成功冲锋 Marine 2，但后续两方近战均未产生模型移除。','神族的 Stalker 2、两队 Sentry 仍向南部集结；公开理由承认本次动作不能争夺 marker 4。终局14:8，人族获胜。')],
'Daybreak':[
('双方部署展开，没有发生攻击','48个有效动作完成第一回合，双方0:0。双方并未在首回合发生已结算的射击或近战，地形与路线仍主要体现为部署、进场和前移约束。','本局与达拉姆局共用相同人族军表，但对手改为凯瑞甘虫群，地图也改为 Daybreak；不能把后续差异只归因于地图。'),
('人族开始远程消耗，虫群未反击','Marauder 射杀1只 Roachling；Marine 1 的 C14 射击移除3只 Swarmling。本轮人族4次射击、虫族0次攻击，没有近战结算。','双方各获得1分占点分，累计1:1。模型已经死亡，但本轮尚无击杀Supply得分，说明伤亡数量不等于得分数量。'),
('Swarmling 承受连续射击，虫族仍未形成交换','Marauder、Goliath、Marine 1 连续攻击 Swarmling，本轮累计18次模型移除，最后由火箭筒终结该单位。记录同时存在该单位的3模型恢复，不能把移除总数直接当成净损失。','人族7次射击，虫族仍为0；累计3:2。人族只多拿到1分击杀Supply，双方占点都只增加1分。'),
('凯瑞甘仅有的一次反击，随后阵亡','凯瑞甘以 Energy Blast 移除1名 Marine 1，这是本局虫族唯一已结算的射击批次。Marine 1 的 C14 随后击杀凯瑞甘；Marauder 同轮移除2只 Corpser。','Corpser 的冲锋失败。累计6:3；人族本轮2分击杀Supply＋1分占点，虫族仍只有1分占点。'),
('虫群尝试向中点移动，但没有赶上争夺','Marine 2 的 C14 与火箭筒共移除7只 Raptor；Marauder 终结 Corpser。Hydralisk、Vile、Roachling 仍向 marker 5 方向移动，但公开理由明确本次不能达成争夺。','最终8:4。双方连续四轮都只获得1分占点；人族第4队 Marine 仍在预备队。远程优势已经成立，但人族并未充分扩大占点面。')]
}

def scorechart(c,tag,x=50,y=185,w=370,h=230):
    rs=D['battles'][tag]['rounds']; maxv=16 if tag=='Daelaam' else 10
    for v in range(0,maxv+1,2):
        yy=H-y-h+h*v/maxv;c.setStrokeColor(HexColor('#DDE5ED'));c.line(x,yy,x+w,yy);p(c,str(v),x-18,H-yy-7,18,8,MUTED)
    for side,col in [('player1',BLUE),('player2',RED)]:
        pts=[(x+i*w/4,H-y-h+h*r['score'][side]/maxv) for i,r in enumerate(rs)]
        c.setStrokeColor(HexColor(col));c.setLineWidth(2)
        for (a,b),(cc,dd) in zip(pts,pts[1:]):c.line(a,b,cc,dd)
        c.setFillColor(HexColor(col))
        for i,(a,b) in enumerate(pts):c.circle(a,b,3,fill=1,stroke=0);p(c,str(rs[i]['score'][side]),a-10,H-b-20,30,9,col)
    for i in range(5):p(c,'R'+str(i+1),x+i*w/4-8,y+h+8,35,9,MUTED)

def overview(tag,filename):
    b=D['battles'][tag];opp='达拉姆神族' if tag=='Daelaam' else '凯瑞甘虫群';score='14 : 8' if tag=='Daelaam' else '8 : 4';mp='Official TMG Standard 1' if tag=='Daelaam' else 'Daybreak / 星际争霸 II'
    c=canvas.Canvas(str(BASE/filename),pagesize=(W,H));c.setTitle('AI对战战报 - '+opp);c.setAuthor('Project D')
    start(c,'人族 vs '+opp,'AI 对战战报  /  2026-11-11  /  2000 分 · 五回合终局')
    rect(c,40,88,762,49,'#E9F3FA');p(c,'人族获胜  '+score,55,94,360,24,BLUE);p(c,mp+'<br/>Hold Position · Standard 54 × 36 英寸',465,95,320,11)
    img(c,b['rounds'][-1]['endScreenshot'],40,150,762,378)
    p(c,'终局实图：蓝色为人族，红色为对手，黄色为任务点。图像来自本次有效对局，没有重画单位位置。',40,532,762,9,MUTED)
    footer(c,'终局概览')
    start(c,'实际参战军表','军表与配装 / 读取本局冻结军表，不以之后版本替换')
    p(c,'人族：2000 矿 / 120 气 · 9单位 / 38模型',40,90,365,14,BLUE)
    p(c,opp+'：2000 矿 / '+('160' if tag=='Daelaam' else '140')+' 气',432,90,365,14,RED)
    yy=[120,120]
    for side,col in [('player1',0),('player2',1)]:
        rec=b['rosters'][side]
        for u in rec['units']:
            piece=next((q for q in b['pieces'] if q['id']==u['unitInstanceId']),{})
            label=name(tag,u['unitInstanceId'])+' ×'+str(piece.get('start','?'))
            up='；'.join(u['upgradeNames']) or '无购买升级'
            yy[col]=p(c,label+'<br/><font color="#52677B">'+html.escape(up)+'</font>',40+392*col,yy[col],365,10,leading=13)+7
        cards=' / '.join(k.split(':')[-1].replace('__',' ').replace('_',' ').title() for k in rec['tacticalCardRecordKeys'])
        yy[col]=p(c,'战术卡：'+html.escape(cards),40+392*col,yy[col]+3,365,10,leading=14)
    p(c,'注：本次人族军表实际为120气；这里如实列出参战版本，不将后续补卡结果倒填进历史。模型规模按真实数量列示。',40,528,760,9,MUTED)
    footer(c,'军表')
    start(c,'预设取胜路线与实际得分','计划是意图；实际动作与结算决定结果')
    p(c,'人族预设',40,88,380,14,BLUE)
    p(c,'先以 Marine＋Medic 建立争点与火力位置，再投入 Marauder 和 Goliath。通过占点和削减敌方 Supply 两条路径得分。后续部队补充防守与火力，依据分差调整进攻目标。',40,115,360,11)
    p(c,'计划累计分数：'+('第2回合2分、第3回合5分、第4回合9分、第5回合14分。' if tag=='Daelaam' else '第2回合2分、第3回合5分、第4回合9分、第5回合13分。'),40,206,360,11)
    p(c,'实际兑现：'+('R2比计划少1分；R3追平目标，R4领先计划1分，终局达到14分。火力交换补上了早期占点缺口。' if tag=='Daelaam' else '最终8分低于计划13分。射击持续奏效，但占点始终每轮仅1分，且第4队Marine未上场，扩张与增援并未完全兑现。'),40,268,360,11)
    table(c,['回合','累计比分','本轮人族：点 / 击杀','本轮对手：点 / 击杀'],[[str(r['round']),str(r['score']['player1'])+':'+str(r['score']['player2']),str(r['breakdown']['player1']['objectiveVp'])+' / '+str(r['breakdown']['player1']['destroyedEnemySupplyVp']),str(r['breakdown']['player2']['objectiveVp'])+' / '+str(r['breakdown']['player2']['destroyedEnemySupplyVp'])] for r in b['rounds']],x=430,y=92,widths=[45,65,130,130],size=10)
    p(c,'计分口径',430,365,350,14)
    p(c,'“击杀”列为实际结算的击杀 Supply 胜利分，不是死亡模型数。第1回合双方0分。控制任务点以规则结算为准，不能以截图中心距离代替。',430,394,365,11)
    p(c,'战场数据：双方均使用同一权威房间动作链路。正式中断恢复前缀已拼回；被回退的动作没有计入本报告。',40,503,760,10,MUTED)
    footer(c,'计划与计分')
    for i,r in enumerate(b['rounds']):
        title,story,lesson=NARR[tag][i]
        start(c,'第'+str(i+1)+'回合  /  '+title,'回合实录  /  累计比分 '+str(r['score']['player1'])+' : '+str(r['score']['player2']))
        img(c,r['endScreenshot'],40,92,608,324)
        sx=665; yy=96
        for text in ['本回合结算','人族 '+str(r['breakdown']['player1']['roundVp'])+' 分','对手 '+str(r['breakdown']['player2']['roundVp'])+' 分','', '射击批次',str(r['attacks'][0].get('ranged_attack',0))+' : '+str(r['attacks'][1].get('ranged_attack',0)), '近战批次',str(r['attacks'][0].get('close_combat_attack',0))+' : '+str(r['attacks'][1].get('close_combat_attack',0)), '移除敌方模型',str(r['attacks'][0].get('kills',0))+' : '+str(r['attacks'][1].get('kills',0))]:
            yy=p(c,text,sx,yy,130,11)+7
        p(c,story,40,428,760,11)
        p(c,lesson,40,485,760,10,MUTED)
        footer(c,'回合 '+str(i+1)+' / 截图取本回合结算附近，R1为随后开场边界')
    start(c,'终局盘点：谁真正参与了交换','按最终状态与已结算攻击统计，区分单位与模型')
    rows=[]
    for u in b['pieces']:
        if u['side']!='player1':continue
        eng=[e for e in b['engagements'] if e['piece']==u['id']]
        rows.append([name(tag,u['id']),str(u['start'])+' → '+str(u['end']),str(sum(e['type']=='ranged_attack' for e in eng)),str(sum(e['type']=='close_combat_attack' for e in eng)),str(sum(e['kills'] for e in eng)), '仍在预备队' if u['reserve'] else '在场'])
    table(c,['人族单位','模型数','射击','近战','移除敌模','终局'],rows,y=96,widths=[150,100,75,75,100,260],size=10)
    if tag=='Daelaam':
        txt='神族终局14个模型存活，阿塔尼斯、两队Zealot、Adept 6与Stalker 3整队被消灭。人族38→30模型，9个单位均未整队消灭。人族得分中6分来自任务点，8分来自击杀Supply；神族分别5分、3分。'
        obs='这局存在真实的反击和近战，但神族末轮仍在做无法当轮争点的调位。它未能把落后局面转化成有效的抢分或交换，不应只用“有动作”判断策略质量。'
    else:
        txt='虫族本军表52→23模型；终局另有Omega Worm与Roachling召唤单位。人族38→37模型，其中6个Marine仍在预备队。人族33次敌模移除包含恢复后再被移除及召唤单位，不能直接当作净损失。双方占点各4分，人族另获4分击杀Supply。'
        obs='虫族全局只有1次射击、没有已结算近战；人族虽以远程火力获胜，第4队Marine没有上场，几个空点也未被有效利用。该局应作为学习“何时扩张、何时交换、何时停止无效调位”的样本。'
    yy=p(c,txt,40,414,760,11)
    p(c,obs,40,yy+14,760,11)
    footer(c,'终局盘点')
    start(c,'记录口径与关键骰子','让战报可追溯，同时不把技术日志混成叙事')
    bullets=[
      '覆盖：第1至第5回合，共'+str(len(b['actions']))+'个已应用的有效动作。原前缀保留至r'+str(b['prefixThrough'])+'，之后接入恢复分支，未重复累计。',
      '射击/近战次数按原生“攻击已结算”事件统计；预览、反应窗口、分伤和确认不会重复计作一次攻击。',
      '本报告引用模型公开的行动理由，不展示隐藏思维链。未进行额外对局或模型调用来补写战报。',
      '地图按本局配置读取；截图中的可视地形不能单独证明所有碰撞或视线规则正确。本次交付是运行记录战报，不是地图全量规则认证。'
    ]
    y=95
    for q in bullets:y=p(c,'• '+q,40,y,760,11)+12
    e=next((e for e in b['engagements'] if e.get('dice') and e['kills']>0),None)
    if e:
      y=p(c,'一条真实攻击记录',40,y+5,760,14,BLUE)+9
      y=p(c,'R'+str(e['round'])+' / '+name(tag,e['piece'])+' → '+name(tag,e['target'])+' / '+e['weapon']+'；移除模型 '+str(e['kills'])+'。',40,y,760,11)+7
      y=p(c,'保存的掷骰序列：'+', '.join(map(str,e['dice'])),40,y,760,10)+8
      p(c,'序列可能包含命中、伤害、防御等多个步骤，不能将全部数字当作命中骰。完整公开行动理由、逐动作截图与攻击记录见同目录的《逐动作记录.html》。',40,y,760,10,MUTED)
    footer(c,'数据说明与追溯')
    c.save()

for tag,fn in [('Daelaam','AI对战战报-达拉姆.pdf'),('Daybreak','AI对战战报-Daybreak.pdf')]:overview(tag,fn)

c=canvas.Canvas(str(BASE/'AI对战对比战报-达拉姆与Daybreak.pdf'),pagesize=(W,H));c.setTitle('达拉姆与Daybreak对比战报及三路复盘结果')
start(c,'两局对比：胜利相同，交战质量不同','PROJECT D  /  对比战报  /  三路复盘结果快照')
p(c,'达拉姆 14:8',40,90,370,18,BLUE);p(c,'Daybreak 8:4',432,90,370,18,BLUE)
for tag,x in [('Daelaam',40),('Daybreak',432)]:img(c,D['battles'][tag]['rounds'][-1]['endScreenshot'],x,128,370,210)
table(c,['指标','达拉姆局：人族 / 神族','Daybreak局：人族 / 虫族'],[
 ['射击批次','29 / 3','23 / 1'],['近战批次','4 / 3（另有神族3次冲击）','0 / 0'],['移除敌方模型事件','13 / 8','33 / 1（含恢复及召唤模型）'],['最终任务点分 / 击杀Supply分','人族6＋8；神族5＋3','人族4＋4；虫族4＋0']],y=354,widths=[200,280,280],size=11)
footer(c,'两局均打满五回合；攻击次数按结算事件去重')
start(c,'人族靠什么把比分拉开？','每回合累计比分；蓝=人族，红=对手')
p(c,'达拉姆：第三回合后扩大交换优势',40,100,370,14);p(c,'Daybreak：单向消耗，争点不扩张',432,100,370,14)
scorechart(c,'Daelaam',65,156,330,230);scorechart(c,'Daybreak',457,156,330,230)
p(c,'14分中，8分来自击杀Supply。神族的近战反击确实造成伤亡，但人族持续清除完整高价值目标，第四回合形成10:6。',40,435,365,11)
p(c,'8分中，4分来自击杀Supply。双方从R2起始终每轮各1分占点；虫族未能用反击或扩张追回分差，人族也没有充分扩大控制面。',432,435,365,11)
footer(c,'胜利分不等于死亡模型数')
start(c,'对局中段：一局形成互换，一局单向受击','第3回合结算附近实图')
for tag,x in [('Daelaam',40),('Daybreak',432)]:img(c,D['battles'][tag]['rounds'][2]['endScreenshot'],x,100,370,220)
p(c,'达拉姆',40,335,365,15,BLUE)
p(c,'阿塔尼斯在中部制造实质伤亡，人族则清除Zealot与Adept。双方有近距离接触及补火力，不能简单归为“都在家里不动”。',40,370,365,12)
p(c,'Daybreak',432,335,365,15,BLUE)
p(c,'虫族群体在左下及中部承受火力，第三回合18次模型移除仍没有换回攻击。到终局，虫族全局仅1次射击；聚集并不等于形成有效进攻。',432,370,365,12)
p(c,'比较边界：两局人族军表相同，但对手和地图同时变化，计划也分别生成。这是描述性对比，不是能单独识别地图或Skill效果的受控A/B实验。',40,493,760,10,MUTED)
footer(c,'中段交互')
start(c,'公开理由暴露了什么策略问题？','以下是行动理由的中文转述，不是隐藏思维链')
y=96
for title,body in [
 ('达拉姆末轮：明知当轮无法争点，仍将单位向同一侧移动','Stalker 2和Sentry 10的理由都承认：抽样队形无法在本次激活争夺marker 4，选择仅提供位置改善。问题是这已是第5回合；仅“位置更近”不等于能改变最终分数。'),
 ('Daybreak末轮：行动理由仍说为未来争点铺路','Hydralisk向marker 5移动时明确承认本次不能争点，却称是“future-contest positioning”。Roachling的理由也承认Supply为0且本次不能争夺。需要在复盘中检查终局时间视野与目标价值。'),
 ('保守是否来自工具，不能仅凭结果断言','Daybreak的理由多次提到“位于火力圈外”“避免Supply暴露”；SkillOpt新补丁甚至要求已占点单位保持静止。这些是可检查的输入与决策线索，但没有对照试验就不能把责任全部归给求解器、Skill或模型。'),
 ('明确可观察的资源利用缺口','Daybreak人族有一整队6模型Marine直到终局仍在预备队。达拉姆局9个人族单位都上场，但Marine与Medic的射击、近战贡献并不均匀。报告记录这种差异，不把“存活很多”自动当成执行完备。')]:
 y=p(c,title,40,y,760,14,BLUE)+7;y=p(c,body,40,y,760,11)+20
footer(c,'值得复盘的实际决策')
start(c,'三路复盘：学到候选，不等于学出收益','结果截至报告生成时；未发布候选保持隔离')
table(c,['路线','实际完成','本轮输出','效果结论'],[
 ['RW / WikiSkill','两轮总结与局部实验；事实修订','按Supply阈值分配火力','独立评价中断，尚无提升结论'],
 ['RS / SkillOpt','一次补丁生成＋实战比较＋版本选择','保留站点、避免无效交互等补丁','新补丁被拒绝，原版保留'],
 ['RMV / Memento2＋VISTA','一次记忆反馈、候选程序、配对窗口','火力风险、路线检查、场景记忆','有正向分差，但未满足策略覆盖与有效证据要求']
],y=95,widths=[135,210,205,210],size=11)
p(c,'WikiSkill：开始触及一个具体策略点',40,300,760,15,BLUE)
p(c,'从原第三回合98个动作总结：不要只按能杀多少模型选目标，而要看达到下一档Supply下降需要多少伤亡、是否能影响争点，再安排武器批次。该候选有条件化策略内容，但仍可能过度强调本回合Supply，忽略未来火力与机会成本。',40,333,760,11)
p(c,'本轮独立评价未完成：基线在26动作处遇到Provider等待超时；候选在9动作处Planner不收敛。它们不能算作完整同条件收益比较，也不是“WikiSkill证明无效”。',40,412,760,11)
p(c,'RW开发窗口曾出现候选损失更多模型与Supply的记录；短窗内分数相同。现阶段应保留候选和实验结果，不能自动发布。',40,484,760,10,MUTED)
footer(c,'WikiSkill现状')
start(c,'SkillOpt：纠错恢复了，但优化没有被采用','原版优化器完成了一次真实修改与选择')
p(c,'补丁实际写了什么？',40,96,760,16,BLUE)
p(c,'要求决策依据精确规则回执；不强行执行不合法或无目标的交互；保护占点模型；已占点单位保持静止，由未激活单位射击或调位；无效果的反应窗口选择pass。',40,134,760,12)
table(c,['指标','实际记录'],[['生成补丁','1个追加补丁；来源为1条成功轨迹'],['执行选择','1次候选评价；0次接受、1次拒绝'],['选择指标','基线hard=0，候选hard=0；没有提高'],['最终保留版本','initial_skill，即原版'],['额外测试集','test_env_num=0，本轮没有独立测试集结果']],y=215,widths=[220,540],size=11)
p(c,'如何看这个结果',40,418,760,16,BLUE)
p(c,'链路这次确实做到“提出修改→运行→拒绝未改进版本”。但补丁内容仍偏执行纪律，还包含“占点后静止”的宽泛规则，可能强化保守。不能把完成一次优化流程等同于获得了新的兵种克制或地图打法。',40,454,760,12)
footer(c,'SkillOpt现状')
start(c,'Memento2 / VISTA：有候选，证据仍未闭合','局部记忆、可执行策略程序与评价必须分别看')
p(c,'记忆层',40,94,760,15,BLUE)
p(c,'已保存1次反馈及其前后场景；该条反馈reward=0，lesson字段为空。因此目前能证明的是“经验记录链路有输出”，还不能说它已经沉淀出一条有用的中文战术经验。',40,125,760,11)
p(c,'策略程序层',40,196,760,15,BLUE)
p(c,'候选先观察棋盘、读取己方/敌方射程和任务点关系、召回经验，再决策。正文强调单模型高Supply单位的暴露风险、冲锋要查路径、占点看Supply。它也将某些Swarmling条件泛化为“适合前压占点”，这仍需适用域与反例检验。',40,228,760,11)
p(c,'实测结果与限制',40,309,760,15,BLUE)
p(c,'首版一次配对窗口记录得分＋2、Supply＋1、存活模型＋1，但评价因未注册策略覆盖而无定论，版本选择保留原版。最新第二版新增“优先能清零Supply的目标、优先已激活敌军”，现正评价；其一次伤亡清零的说法必须绑定具体残余模型场景，尚不能发布。',40,341,760,11)
p(c,'下一步顺序',40,435,760,15,BLUE)
p(c,'先处理RW评价停止与RMV证据覆盖，保留已购回复；再让三个路线在同样的明确场景中完成一次独立评价；只在确有收益或有依据保留原案后，继续总结→实验→再总结。当前三路尚无可宣布“已验证策略提升”的新版本。',40,467,760,11)
footer(c,'三路结果与后续边界')
c.save()

# Public trace appendix: no private model reasoning and no credentials.
parts=['<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>两局逐动作公开记录</title><style>body{font:16px system-ui;background:#eef3f8;color:#123;max-width:1100px;margin:30px auto}h1,h2{color:#075c87}details{background:white;margin:8px 0;padding:12px;border-radius:8px}img{max-width:100%}pre{white-space:pre-wrap;font:14px system-ui}summary{cursor:pointer}a{color:#0876ab}nav{position:sticky;top:0;background:#e4edf5;padding:10px}</style><h1>达拉姆与Daybreak：逐动作公开记录</h1><p>有效前缀＋恢复后继；仅保留公开理由、规则事件与截图，不含隐藏思维链。骰子序列在攻击记录中。此HTML引用本机原截图，PDF已内嵌关键图片。</p><nav><a href="#Daelaam">达拉姆</a> | <a href="#Daybreak">Daybreak</a></nav>']
for tag,b in D['battles'].items():
 parts.append('<h2 id="'+tag+'">'+tag+'</h2>')
 for i,a in enumerate(b['actions']):
  info=f"{i+1:03d} · R{a['round']} · {a['side']} · {a['phase']} · {name(tag,a['piece'])} · {a['type']}"
  parts.append('<details><summary>'+html.escape(info)+'</summary><p>'+html.escape(a.get('reason') or '规则确定性后继')+'</p>')
  for e in b['engagements']:
   if e['revision']==a['revision'] and e['dir']==a['dir']:
    parts.append('<pre>'+html.escape(json.dumps({k:e.get(k) for k in ['type','piece','target','weapon','kills','damage','dice']},ensure_ascii=False,indent=2))+'</pre>')
  if a.get('screenshot'):
   pp=Path(a['dir'])/a['screenshot'];parts.append('<img loading="lazy" src="'+pp.as_uri()+'">')
  parts.append('</details>')
parts.append('</html>')
(BASE/'逐动作记录.html').write_text(''.join(parts))
print(json.dumps({'outputs':[str(x) for x in BASE.glob('*.pdf')],'trace':str(BASE/'逐动作记录.html')},ensure_ascii=False))
