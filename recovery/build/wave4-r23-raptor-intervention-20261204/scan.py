import json,gzip,math,sys
from pathlib import Path
D=Path(__file__).resolve().parent
p=json.load(gzip.open(D.parent/'wave4-r23-bound-deployment-20261204/planning/first-prompt.private.gz'));n={x['nodeId']:x['content'] for x in p['nodes']};obs=n['current-spatial-observation'];rap='player1-exact-repair-3'
models=[(m['unitId'],m['modelId'],m['position']['xMilliInches']/1000,m['position']['yMilliInches']/1000,m['footprint']['radiusMilliInches']/1000) for m in obs['models'] if 'radiusMilliInches' in m['footprint']]
forms=[]
for q in n['current-query-receipts']:
 if q.get('queryKind')=='space.solve_formation':
  o=q['result']['formationOptions'][0]; forms.append([(a['position']['xMilliInches']/1000,a['position']['yMilliInches']/1000,float(a['baseSignature'].split(':')[1])/2000) for a in o['slots']])
def gap(x,y,ex,ey,b):
 bx,by,br=b;vx,vy=ex-x,ey-y;t=max(0,min(1,((bx-x)*vx+(by-y)*vy)/(vx*vx+vy*vy)));return math.hypot(bx-x-t*vx,by-y-t*vy)-br-.63
found={};counts={}
for dx in range(-5250,10001,500):
 for dy in range(0,1501,500):
  X,Y=dx/1000,dy/1000
  other=[m for m in models if m[0]!=rap]; rats=[(m[1],m[2]+X,m[3]+Y) for m in models if m[0]==rap]
  if any(y+.63>36 or any(math.hypot(x-z[2],y-z[3])<.63+z[4] for z in other) for _,x,y in rats):continue
  for t in [m for m in models if m[0] in ('slayer','player2-exact-repair-5')]:
   blocks=[z[2:] for z in other if z[1]!=t[1]]
   for mid,x,y in rats:
    for ang in range(0,360,10):
     a=math.radians(ang);rr=t[4]+.63+.75;ex=t[2]+rr*math.cos(a);ey=t[3]+rr*math.sin(a);length=math.hypot(x-ex,y-ey)
     if length>11 or not .63<=ey<=35.37 or gap(x,y,ex,ey,t[2:])<-.001:continue
     if any(gap(x,y,ex,ey,b)<0 for b in blocks):continue
     ds=[min(min(gap(x,y,ex,ey,z),math.hypot(ex-z[0],ey-z[1])-z[2]-.63-1) for z in f) for f in forms]
     key=(ds[0]>=0,ds[1]>=0);ks=str(key);counts[ks]=counts.get(ks,0)+1
     if not any(key):continue
     rec={'dx':dx,'dy':dy,'leader':mid,'target':t[0],'targetModel':t[1],'angle':ang,'end':[round(ex*1000),round(ey*1000)],'minClearance':ds,'length':length,'both':all(key),'favoured':'B' if key==(False,True) else 'A' if key==(True,False) else 'both'}
     tag=(dx,dy,t[1],mid,ang);found[tag]=rec
print(counts)
(D/'asymmetric.json').write_text(json.dumps([x for x in found.values() if not x['both']]))
results=[]
for k,a in found.items():
 if a['both']:continue
 controls=[found.get((dx,dy,*k[2:])) for dx in range(-5250,10001,500) for dy in range(0,1501,500)]
 controls=[b for b in controls if b and b['both']]
 if controls:
  b=max(controls,key=lambda v:min(*v['minClearance'],11-v['length']))
  results.append({'positive':a,'control':b,'score':min(abs(c) for c in a['minClearance'])})
results.sort(key=lambda v:v['score'],reverse=True)
(D/'shortlist.json').write_text(json.dumps(results));print('pairs',len(results),results[:1])
