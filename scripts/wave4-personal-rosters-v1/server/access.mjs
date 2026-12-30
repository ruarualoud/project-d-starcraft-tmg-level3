import {openVault,prefix,digest} from './vault.mjs'
export const loginMarkup = '<details><summary>已有指挥官账号？用户名和身份 Key 登录</summary><form id="returning"><input required maxlength="32" placeholder="用户名" autocomplete="username"><input type="password" required maxlength="64" autocomplete="current-password" placeholder="身份 Key"><button>登录</button></form></details>'
export const loginScript = 'document.getElementById("returning").onsubmit=async e=>{e.preventDefault();const [u,k,b]=e.target.elements;b.disabled=true;try{const r=await fetch("'+prefix+'/vault/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:u.value,identityKey:k.value.trim()})});if(r.ok){location.reload();return}document.querySelector("em").textContent=r.status===429?"操作过于频繁":"请核对用户名和身份 Key"}catch{document.querySelector("em").textContent="暂时无法登录"}finally{k.value="";b.disabled=false}};'
export function createAccess(file) {
  const vault=openVault(file)
  return async function access({q,p,sid,gate,send,allow,ip,invitation}) {
    const session=vault.readSession(q.headers.cookie)
    const owner=session?.uid||(gate?digest('guest/'+sid):null)
    const base=prefix+'/vault/'
    if(!p.startsWith(base))return {owner}
    const action=p.slice(base.length)
    if(q.method!=='POST'||!q.headers['content-type']?.startsWith('application/json')){send(405);return}
    const auth=['login','rotate','claim'].includes(action)
    if(!allow(ip,auth?'account':'vault',auth?15:300,60)){send(429);return}
    if(!owner && action!=='login'){send(401);return}
    let size=0
    const chunks=[]
    for await(const chunk of q){
      size+=chunk.length
      if(size>(auth?1024:600*1024)){send(413);return}
      chunks.push(chunk)
    }
    let body
    try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{send(400);return}
    if(!body||typeof body!=='object'||Array.isArray(body)){send(400);return}
    const r=vault.execute(action,body,q.headers.cookie,gate?digest('claim/'+(invitation||sid)):null)
    send(r.status,JSON.stringify(r.body),{'content-type':'application/json;charset=utf-8',...r.headers})
  }
}
