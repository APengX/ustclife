import {identity} from './entry.js'
export function privateChat({socket,peers,avatar,stop,container}){
 const root=document.createElement('div')
 root.innerHTML=`<style>
 .tag small[data-near="yes"]{pointer-events:auto;cursor:pointer;padding:6px 10px;background:#085e56;border:1px solid #fff9;font-size:13px}
 .tag small[data-near="yes"]:after{content:" · 私聊";color:#c3ffe6}
 #dm{width:min(390px,92vw);padding:18px;border:0;border-radius:22px;color:#17443c;box-shadow:0 14px 60px #1235}
 #dm::backdrop{background:#102d3952}
 #dm form,#dm div{display:flex;align-items:center;gap:8px}
 #dm div{justify-content:space-between}
 #dm h3{display:flex;align-items:center;gap:6px;margin:0;overflow-wrap:anywhere}
 #dm p{font-size:13px;color:#42675e}
 #dm ol{padding:12px;margin:12px 0;background:#eff5f2;overflow:auto;height:min(34dvh,270px);border-radius:15px;list-style:none}
 #dm ol:empty:before{content:"在这里打个招呼吧";color:#56796d;font-size:13px}
 #dm li{margin:6px 0;width:fit-content;max-width:84%;padding:9px 12px;border-radius:14px;background:white;overflow-wrap:anywhere}
 #dm .mine{margin-left:auto;background:#17635d;color:white}
 #dm input{flex:1;min-width:0;padding:11px;border-radius:12px;border:1px solid #bed6cc;font-size:16px}
 #dm button{white-space:nowrap}#dm form button{background:#17635d;color:white}
 #dm button:disabled{opacity:.5}
 #inbox{position:fixed;z-index:12;top:29%;right:4%;max-width:90vw;background:#17443c;color:white}
 </style><button id="inbox" hidden></button>
 <dialog id="dm" aria-labelledby="who"><div><h3 id="who"></h3><button aria-label="关闭私聊">关闭</button></div>
 <p></p><ol aria-live="polite"></ol>
 <form><input maxlength="300" placeholder="输入私信" autocomplete="off" aria-label="私信"><button>发送</button></form></dialog>`
 container.append(root)
 const get=sel=>root.querySelector(sel)
 const dlg=get('dialog'),list=get('ol'),notice=get('p'),input=get('input'),inbox=get('#inbox')
 const logs=new Map(),unread=new Set()
 let friends=new Set()
 socket.on('relationships',links=>{
 friends=new Set(links.filter(l=>l.accepted&&l.online).map(l=>l.online))
 available=null
 refresh()
 })
 let current=null,available=false
 function near(id){
 const p=peers.get(id)?.p
 return !!p&&Math.hypot(avatar.position.x-p.x,avatar.position.z-p.z)<=45
 }
 function badge(){
 const id=unread.values().next().value
 inbox.hidden=!id
 if(id)inbox.textContent='来自 '+peers.get(id).p.name+' 的私信 · 查看'
 }
 function display(){
 list.replaceChildren()
 for(const {mine,body} of logs.get(current)||[]){
 const row=document.createElement('li')
 const user=peers.get(mine?socket.id:current)?.p
 if(user)row.append(identity(user,mine))
 const message=document.createElement('div');message.textContent=body
 row.append(message);if(mine)row.className='mine'
 list.append(row)
 }
 list.scrollTop=list.scrollHeight
 }
 function refresh(){
 for(const [id,peer] of peers){
 if(id===socket.id)continue
 const label=peer.tag.lastChild,ok=near(id)
 if(label.dataset.near!==(ok?'yes':'no')){
 label.dataset.near=ok?'yes':'no';label.tabIndex=ok?0:-1
 }
 }
 if(!current)return
 const ok=near(current)||friends.has(current)
 if(ok===available)return
 available=ok
 input.disabled=get('form button').disabled=!ok
 notice.textContent=ok?'仅双方可见 · 离线后清空 · HTTP 未加密':'相距超过 15 米，靠近后可继续发送'
 }
 function open(id){
 if(!peers.has(id))return
 stop();current=id;unread.delete(id);badge();input.value=''
 get('h3').replaceChildren(identity(peers.get(id).p),' 私聊')
 available=null;refresh();display();dlg.showModal()
 }
 function append(id,body,mine){
 if(!peers.has(id))return
 const messages=logs.get(id)||[]
 messages.push({body,mine});logs.set(id,messages.slice(-80))
 if(id===current)display()
 else if(!mine){unread.add(id);badge()}
 }
 inbox.onclick=()=>open(unread.values().next().value)
 get('div button[aria-label]').onclick=()=>dlg.close()
 dlg.onclose=()=>{current=null;list.replaceChildren();input.value=''}
 dlg.onkeydown=e=>e.stopPropagation()
 get('form').onsubmit=e=>{
 e.preventDefault()
 const id=current,body=input.value.trim()
 if(!body||!available||!socket.connected)return
 socket.timeout(4000).emit('whisper',id,body,(err,msg)=>{
 if(err||msg){if(current===id)notice.textContent=msg||'发送未确认';return}
 append(id,body,true)
 if(current===id&&input.value.trim()===body){input.value='';available=null;refresh();input.focus()}
 })
 }
 socket.on('whisper',(id,text)=>append(id,text,false))
 return {open,refresh,bind(label,id){
 label.setAttribute('role','button')
 label.onclick=()=>{if(near(id))open(id)}
 label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();label.click()}}
 },leave(id){
 logs.delete(id);unread.delete(id);badge()
 if(current===id){dlg.close();current=null;list.replaceChildren()}
 }}
}
