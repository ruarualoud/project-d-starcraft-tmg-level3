// A rendered outline can contain thousands of tiny rectangles. Only the
// visible strategy prompt uses approximate bounds. Never feed them to Rules.
export function visiblePosition(view) {
  const terrain=view?.board?.terrain
  if(!Array.isArray(terrain)||!terrain.length)return view
  const grouped=new Map(),other=[]
  for(const t of terrain){
    const f=t?.footprint,m=typeof t?.id==='string'&&/^(.+):profile-cell-\d+$/.exec(t.id)
    if(!m||f?.shape!=='axis_aligned_rectangle'||
      ![f.minXMilliInches,f.minYMilliInches,f.maxXMilliInches,f.maxYMilliInches].every(Number.isFinite)){
      other.push(t);continue
    }
    const key=JSON.stringify([m[1],t.type])
    if(!grouped.has(key))grouped.set(key,{id:m[1],type:t.type,approximateBoundsInches:[Infinity,Infinity,-Infinity,-Infinity]})
    const a=grouped.get(key).approximateBoundsInches
    a[0]=Math.min(a[0],Math.floor(f.minXMilliInches/10)/100)
    a[1]=Math.min(a[1],Math.floor(f.minYMilliInches/10)/100)
    a[2]=Math.max(a[2],Math.ceil(f.maxXMilliInches/10)/100)
    a[3]=Math.max(a[3],Math.ceil(f.maxYMilliInches/10)/100)
  }
  if(!grouped.size)return view
  return {...view,board:{...view.board,terrain:[...grouped.values(),...other],
    terrainNote:'Approximate envelopes [minX,minY,maxX,maxY], in board inches only. Never infer legality, cover, path or LOS from envelopes. Use current menu and referee.'}}
}
