import {sha256} from 'js-sha256'
const account=(id,n)=>sha256(JSON.stringify(['ustclife-v1',id.trim().toUpperCase(),n.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()]))
export const looks=['#1647c4','#f15a29','#8b46c9','#008367','#d14174','#207a99']
export const shirts=['#fa642a','#244761','#dcbbfc','#f1c03b','#9cddce','#eff5f4']
export function entry(){
 const gate=document.createElement('dialog')
 gate.id='entry'
 gate.innerHTML=`<style>
 #entry{padding:28px;border:0;border-radius:26px;width:min(390px,92vw);color:#153e40;box-shadow:0 16px 60px #152f3850;max-height:92dvh}
 #entry::backdrop{background:#102d3980;backdrop-filter:blur(6px)}
 #entry h2{margin:12px 0 18px;font-size:25px}
 #entry input{display:block;width:100%;border:1px solid #dce5e3;padding:13px;border-radius:13px;margin:6px 0 14px;font-size:16px;background:#f6f9f8}
 #entry p{font-size:13px;line-height:1.6;color:#5c7374}
 #entry form button,#join{width:100%;background:#126655;color:white;padding:14px}
 #looks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}
 #looks button{padding:8px;background:#f1f6f5;border:2px solid transparent;box-shadow:none}
 #looks .picked{border-color:#18826e;background:#ddf4e9}
 #entry svg{width:100%}#back{display:block;margin:10px auto 0;box-shadow:none}
 #out{position:fixed;right:4%;top:calc(4% + 52px);font-size:12px;z-index:3}
 @media(max-width:700px){#out{top:168px}#entry{padding:20px}}
 </style><b>USTC LIFE　/　高新校区</b>
 <form autocomplete="off"><h2>进入校园</h2><label>学号<input id="sid" required maxlength="18" placeholder="例如 PB00000001"></label>
 <label>姓名<input id="realname" required maxlength="30" placeholder="请输入姓名"></label>
 <p>演示登录，本机保存学号与姓名并核对，30 天内自动登录，未接入学校认证。姓名将公开显示在人物、普通帖子和评论中，学号原文仅留在本机，同一账号新登录会接管原角色。当前连接为 HTTP，请勿输入敏感信息。</p>
 <button>下一步 · 选择形象</button></form>
 <div id="pick" hidden><h2>选一个喜欢的形象</h2><div id="looks"></div><button id="join">加入校园</button><button id="back">返回</button></div>`
 document.body.append(gate)
 const $=id=>gate.querySelector('#'+id),form=gate.querySelector('form')
 let color=0
 looks.forEach((c,i)=>{
 const b=document.createElement('button');b.ariaLabel=['蓝莓','橘子','紫藤','松柏','玫瑰','海风'][i]
 b.append(portrait(i,56))
 b.onclick=()=>{color=i;for(const el of $('looks').children)el.classList.toggle('picked',el===b)}
 $('looks').append(b)
 })
 $('looks').firstChild.click()
 gate.oncancel=e=>e.preventDefault()
 const logout=document.createElement('button')
 logout.id='out';logout.textContent='退出换号';document.body.append(logout)
 logout.onclick=()=>{localStorage.removeItem('gx-session');location.reload()}
 function load(){try{return JSON.parse(localStorage.getItem('gx-session'))}catch{return null}}
 const saved=load()
 if(saved?.name&&saved.until>Date.now()&&looks[saved.color]){
 if(/^[a-f0-9]{8}$/.test(saved.uid)){
 const key=Object.keys(localStorage).find(k=>{
 if(!k.startsWith('gx-local-'))return false
 try{return JSON.parse(localStorage.getItem(k)).uid===saved.uid}catch{return false}
 })
 if(key){
 saved.uid=account(key.slice('gx-local-'.length),saved.name)
 localStorage.setItem(key,JSON.stringify({uid:saved.uid,name:saved.name,color:saved.color}))
 localStorage.setItem('gx-session',JSON.stringify(saved))
 }
 }
 if(/^[a-f0-9]{64}$/.test(saved.uid))return Promise.resolve(saved)
 }
 if(saved?.uid&&!saved.name){
 const local=Object.keys(localStorage).filter(k=>k.startsWith('gx-local-')).map(k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}).find(v=>v?.uid===saved.uid)
 if(local&&saved.until>Date.now()){
 const review=document.createElement('div')
 const title=document.createElement('h2')
 title.textContent='以「'+local.name+'」进入校园？'
 review.append(title,form.querySelector('p').cloneNode(true))
 const agree=document.createElement('button'),change=document.createElement('button')
 agree.textContent='显示姓名并进入';agree.className='active';change.textContent='换账号'
 review.append(agree,change);form.hidden=true;gate.append(review)
 agree.onclick=()=>{saved.name=local.name;localStorage.setItem('gx-session',JSON.stringify(saved));location.reload()}
 change.onclick=()=>{localStorage.removeItem('gx-session');review.remove();form.hidden=false}
 }
 }
 gate.showModal()
 $('back').onclick=()=>{form.hidden=false;$('pick').hidden=true}
 return new Promise(resolve=>{
 const sid=$('sid'),name=$('realname')
 for(const field of [sid,name])field.oninput=()=>field.setCustomValidity('')
 form.onsubmit=e=>{
 e.preventDefault()
 const id=sid.value.trim().toUpperCase(),n=name.value.trim()
 if(!/^(?=.*\d)[A-Z0-9]{6,18}$/.test(id))sid.setCustomValidity('请填写 6 至 18 位学号，含数字，可含字母')
 else if(!/^[\p{L}][\p{L} ·.'-]{1,29}$/u.test(n))name.setCustomValidity('请填写有效姓名')
 else{
 const existing=JSON.parse(localStorage.getItem('gx-local-'+id)||'null')
 if(existing&&account(id,existing.name)!==account(id,n))name.setCustomValidity('与本机该学号首次登记的姓名不符')
 else{
 form.hidden=true;$('pick').hidden=false
 $('looks').children[existing?.color||0].click()
 $('join').onclick=()=>{
 const uid=account(id,n)
 const session={uid,color,name:n,until:Date.now()+30*86400000}
 localStorage.setItem('gx-local-'+id,JSON.stringify({name:n,color,uid}))
 localStorage.setItem('gx-session',JSON.stringify(session))
 gate.close();form.reset();resolve(session)
 }
 return
 }
 }
 form.reportValidity()
 }
 })
}

export function portrait(index,size=30){
 const i=Number.isInteger(index)&&looks[index]?index:-1
 const c=looks[i]||'#849592'
 const icon=document.createElement('span')
 icon.className='portrait'
 icon.setAttribute('aria-hidden','true')
 icon.style.cssText='display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;border-radius:50%;background:#e4f0ea;width:'+size+'px;height:'+size+'px'
 icon.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 80 86"><ellipse cx="40" cy="78" rx="24" ry="4" fill="#153e4020"/><path d="M32 60v15m16-15v15" stroke="#19324a" stroke-width="10" stroke-linecap="round"/><rect x="21" y="39" width="38" height="27" rx="13" fill="${shirts[i]||'#b8c6c6'}"/><circle cx="40" cy="31" r="20" fill="#ffeac1"/><path d="M19 26a21 21 0 0 1 42 0Z" fill="${c}"/><rect x="18" y="22" width="48" height="7" rx="4" fill="${c}"/><circle cx="34" cy="35" r="2"/><circle cx="47" cy="35" r="2"/></svg>`
 return icon
}
export function identity(user,mine=false){
 const row=document.createElement('span')
 row.style.cssText='display:inline-flex;align-items:center;gap:7px;font-weight:600;overflow-wrap:anywhere;max-width:100%'
 row.append(portrait(user.color),document.createTextNode((mine?'我 · ':'')+user.name))
 return row
}
