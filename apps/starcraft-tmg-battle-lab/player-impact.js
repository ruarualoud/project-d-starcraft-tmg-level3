'use strict';
function fraction(value){
  const [top,bottom]=value.split('/').map(BigInt);
  return {top,bottom};
}
function order(left,right){
  const a=fraction(left),b=fraction(right);
  const difference=a.top*b.bottom-b.top*a.bottom;
  return difference===0n?0:difference<0n?-1:1;
}
function difference(left,right){
  const a=fraction(left),b=fraction(right);
  return (a.top*b.bottom-b.top*a.bottom)+'/'+(a.bottom*b.bottom);
}
function outward(value,up){
  const {top,bottom}=fraction(value),scaled=top*10000n,rest=scaled%bottom;
  const step=up&&rest>0n?1n:!up&&rest<0n?-1n:0n;
  return Number(scaled/bottom+step)/100;
}
function boundsLabel(v){
  if(order(v[0],'0/1')===0&&order(v[1],'1/1')===0)return '未知（0%–100%）';
  const lo=outward(v[0],false),hi=outward(v[1],true);
  return lo===hi?lo+'%':lo+'%–'+hi+'%';
}
function overlap(a,b){
  const lo=order(a[0],b[0])>=0?a[0]:b[0],hi=order(a[1],b[1])<=0?a[1]:b[1];
  if(order(lo,hi)>0)throw Error('同一前态的两份证据区间冲突');
  return [lo,hi];
}
function beforeChoice(base,rows,side){
  let [lo,hi]=base;
  for(const r of rows){
    if(side==='player1'&&order(r.interval[0],lo)>0)lo=r.interval[0];
    if(side==='player2'&&order(r.interval[1],hi)<0)hi=r.interval[1];
  }
  return overlap(base,[lo,hi]);
}
function impactLabel(after,before,owner){
  let lo=difference(after[0],before[1]),hi=difference(after[1],before[0]);
  if(owner==='player1'&&order(hi,'0/1')>0)hi='0/1';
  if(owner==='player2'&&order(lo,'0/1')<0)lo='0/1';
  const low=outward(lo,false),high=outward(hi,true);
  if(low===high)return (low>0?'+':'')+low+' 个百分点';
  if(low===-100&&high===100)return '未知';
  if(low===-100&&high===0)return '损失幅度未知（0–100 个百分点）';
  if(low===0&&high===100)return '增加幅度未知（0–100 个百分点）';
  return '['+(low>0?'+':'')+low+', '+(high>0?'+':'')+high+'] 个百分点';
}
function strongestReplies(group,side){
  if(!group.length||group.length!==group[0].alternatives)return [];
  const maximize=group[0].side===side;
  return group.filter(candidate=>group.every(other=>candidate===other||
    (maximize?order(candidate[side][0],other[side][1])>=0:order(candidate[side][1],other[side][0])<=0)));
}
