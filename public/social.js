import {contacts} from './contacts.js'
import {privateChat} from './private-chat.js'
import {shirts} from './entry.js'
import {io} from 'socket.io-client'
export function social({profile,T,avatar,scene,campus,camera,stop,target}){
 if(location.protocol==='file:')return ()=>{}
 const container=document.createElement('section')
 container.id='social'
 container.innerHTML=`<style>
 #social{display:none}.walk #social{display:block}.walk footer{display:none}
 #peers{position:fixed;inset:0;pointer-events:none;overflow:hidden}
 .tag{position:absolute;transform:translate(-50%,-100%);display:grid;justify-items:center;gap:5px;white-space:nowrap}
 .tag small{background:#102f39df;color:white;padding:3px 9px;border-radius:14px;font-weight:600}
 .tag strong{white-space:pre-wrap;overflow-wrap:anywhere;width:max-content;max-width:min(230px,50vw);background:white;padding:9px 14px;border-radius:14px;box-shadow:0 4px 18px #1233;font-size:16px}
 .tag strong:empty{display:none}
 #bar{position:fixed;bottom:max(18px,env(safe-area-inset-bottom));left:4%;display:flex;align-items:center;background:#fff;border-radius:22px;padding:6px;box-shadow:0 4px 22px #1233;max-width:92%;z-index:4}
 #bar button{box-shadow:none;padding:9px;font-size:17px}
 #bar #send{background:#17635d;color:white;font-size:14px;padding:10px 15px;white-space:nowrap}
 #bar input{border:0;background:#eff6f4;min-width:0;width:245px;padding:11px;border-radius:16px;font-size:16px;margin-right:5px;color:#153e40}
 #status{position:fixed;left:4%;top:calc(4% + 88px);font-size:13px;color:#16665c}
 #invite{border:none;color:#17443c;text-align:center;padding:24px;border-radius:24px}
 #invite img{display:block;width:min(63vw,270px)}
 #invite::backdrop{background:#103b4266}
 @media(max-width:700px){#status{top:168px}#bar button{padding:5px}#bar #send{padding:9px}#bar input{width:44vw}.tag small{font-size:10px}}
 </style><div id="peers"></div><div id="status"><button id="online">连接中</button><button id="qrbutton">扫码加入</button></div>
 <form id="bar"><input aria-label="附近聊天" maxlength="80" placeholder="附近聊天 · 15 米内" autocomplete="off"><button id="send">发送</button></form>
 <dialog id="invite"><b>扫码加入高新校区</b><img src="/qr" alt="校园二维码"><button>关闭</button></dialog>`
 document.body.append(container)
 const el=id=>container.querySelector('#'+id)
 const input=el('bar').querySelector('input')
 const colors=[0x1647c4,0xf15a29,0x8b46c9,0x008367,0xd14174,0x207a99,0xe0a221,0x34385c]
 const {uid,color}=profile
 const socket=io({auth:{uid,color,name:profile.name}}),peers=new Map()
 const dm=privateChat({socket,peers,avatar,stop,container})
 const update=contacts({container,socket,peers,stop,dm})
 function remove(id){
 const peer=peers.get(id)
 if(!peer)return
 clearTimeout(peer.timer);peer.tag.remove()
 if(peer.model!==avatar){scene.remove(peer.model);peer.model.children[4].material.dispose();peer.model.children.slice(6,8).forEach(c=>c.material.dispose())}
 peers.delete(id);dm.leave(id);update()
 }
 function player(p){
 let peer=peers.get(p.id)
 if(!peer){
 const me=p.id===socket.id,model=me?avatar:avatar.clone()
 if(!me)scene.add(model)
 if(!me){model.children[4].material=model.children[4].material.clone();model.children[4].material.color.set(shirts[p.color])}
 model.children.slice(6,8).forEach(c=>{if(!me)c.material=c.material.clone();c.material.color.setHex(colors[p.color])})
 const tag=document.createElement('div');tag.className='tag'
 tag.innerHTML='<strong></strong><small></small>'
 tag.lastChild.textContent=me?'我 · '+p.name:p.name
 if(!me)dm.bind(tag.lastChild,p.id)
 el('peers').append(tag)
 model.position.set(p.x,1.2,p.z)
 peer={model,tag};peers.set(p.id,peer);update()
 }
 peer.p=p
 }
 function replaced(){
 stop();socket.disconnect()
 const dlg=document.createElement('dialog')
 dlg.style.cssText='max-width:min(360px,90vw);border:0;border-radius:22px;padding:24px;color:#153e40'
 dlg.innerHTML='<h3>账号已在其他设备登录</h3><p>当前窗口已下线。重新进入后，这台设备将接管角色。</p><button class="active">重新进入</button> <button>换账号</button>'
 dlg.oncancel=e=>e.preventDefault()
 dlg.querySelector('button').onclick=()=>location.reload()
 dlg.lastChild.onclick=()=>document.getElementById('out').click()
 document.body.append(dlg);dlg.showModal()
 }
 socket.on('replaced',replaced)
 socket.on('welcome',list=>{
 for(const id of peers.keys())remove(id)
 stop();list.forEach(player);target.copy(avatar.position);update()
 })
 window.addEventListener('pagehide',()=>socket.disconnect())
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 socket.on('disconnect',()=>{for(const id of peers.keys())remove(id);update()})
 socket.on('player',player);socket.on('left',remove)
 socket.on('speech',(id,text)=>{
 const peer=peers.get(id);if(!peer)return
 peer.tag.firstChild.textContent=text;clearTimeout(peer.timer)
 peer.timer=setTimeout(()=>peer.tag.firstChild.textContent='',5200)
 })
 el('qrbutton').onclick=()=>{stop();el('invite').showModal()}
 el('invite').querySelector('button').onclick=()=>el('invite').close()
 function send(text){
 if(!socket.connected||!text.trim())return
 socket.emit('say',text,error=>{if(error){el('online').textContent=error;setTimeout(update,900)}})
 }
 for(const emoji of ['👋','❤️','😂','👍']){
 const btn=document.createElement('button');btn.type='button';btn.textContent=emoji;btn.onclick=()=>send(emoji);el('bar').append(btn)
 }
 el('bar').onsubmit=e=>{e.preventDefault();if(socket.connected){send(input.value);input.value='';input.blur()}}
 input.onfocus=stop
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')input.blur()}
 window.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&document.body.classList.contains('walk')&&!el('invite').open&&e.target===document.body){e.preventDefault();input.focus()}
 })
 const point=new T.Vector3()
 let last=0,previous=''
 return Object.assign((dt,t)=>{
 if(!socket.connected)return
 const {x,z}=avatar.position,yaw=avatar.rotation.y,jump=avatar.userData.jump||0,key=[x,z,yaw,jump].join()
 if(t-last>65&&(key!==previous||t-last>1500)){socket.emit('move',{x,z,yaw,jump});last=t;previous=key}
 dm.refresh()
 camera.updateMatrixWorld()
 for(const {model,tag,p} of peers.values()){
 const v=model.position
 if(model!==avatar){
 const moving=Math.hypot(v.x-p.x,v.z-p.z)>.18
 const alpha=1-Math.exp(-dt*16)
 if(Math.hypot(v.x-p.x,v.z-p.z)>60)v.set(p.x,v.y,p.z)
 else{v.x+=(p.x-v.x)*alpha;v.z+=(p.z-v.z)*alpha}
 v.y=(campus.floor[Math.round((v.z+450)/campus.cell)*campus.cols+Math.round((v.x+725)/campus.cell)]||0)+.12+(p.jump||0)
 model.rotation.y=p.yaw
 for(let i=0;i<2;i++)model.children[i].rotation.x=moving?Math.sin(t*.014)*(i?1:-1)*.65:0
 }
 point.copy(v);point.y+=6;point.project(camera)
 tag.style.display=point.z>1||point.z< -1||v.distanceTo(avatar.position)>125?'none':'grid'
 tag.style.left=(point.x+1)*50+'%';tag.style.top=(1-point.y)*50+'%'
 }
 },{socket})
}
