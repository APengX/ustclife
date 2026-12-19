import {identity} from './entry.js'

export function contacts({container,socket,peers,stop,dm}){
 const status=container.querySelector('#status')
 const pane=document.createElement('dialog')
 pane.id='contacts'
 pane.innerHTML=`<style>
 #status{display:flex;align-items:center;border-radius:17px;background:white;box-shadow:0 3px 14px #11393418}
 #status button{background:none;color:#145f54;padding:9px 11px;font-size:13px;box-shadow:none}
 #status button+button{border-left:1px solid #ddd;border-radius:0}
 #status button:hover{color:#002f21}
 #contacts{border:0;border-radius:23px;width:min(400px,94vw);padding:18px;color:#183d3a}
 #contacts::backdrop{background:#16373260}
 #contacts h3,#contacts .row,#contacts .tabs{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0}
 #contacts button{box-shadow:none;padding:9px;font-size:13px;white-space:nowrap}
 #contacts .tabs{background:#eff5f3;border-radius:14px;margin:14px 0;padding:4px}
 #contacts .tabs button{flex:1;background:transparent}
 #contacts button.active{background:#14695c;color:white}
 #contacts .row{border-bottom:1px solid #edf2f1;padding:12px 0}
 #contacts .row>span{flex:1;min-width:0}
 #contacts small{white-space:nowrap;color:#647779}
 #contacts small.here{color:#088358}
 #contacts .items{max-height:53dvh;overflow:auto}
 #contacts p{color:#49635d;font-size:13px;text-align:center}
 #contacts output{font-size:13px;color:#a43821}
 </style><h3>校园通讯录<button>关闭</button></h3>
 <div class="tabs"><button>在线</button><button>好友</button><button>申请</button></div>
 <div class="items"></div><output></output>`
 container.append(pane)
 const online=status.firstElementChild
 const tabs=[...pane.querySelectorAll('.tabs button')],items=pane.querySelector('.items'),note=pane.querySelector('output')
 let tab=0,links=[]
 function action(action,id){
 if(!socket.connected)return
 socket.timeout(5000).emit('friend',{action,id},(err,msg)=>note.textContent=err?'请求超时':msg)
 }
 function button(title,click,primary=false){
 const btn=document.createElement('button')
 btn.textContent=title;btn.onclick=click;if(primary)btn.className='active'
 return btn
 }
 function render(){
 const pending=links.filter(r=>!r.accepted&&!r.outgoing).length
 online.textContent=socket.connected?'● '+peers.size+' 人在线 ▾'+(pending?' · '+pending+' 申请':''):'连接中…'
 if(!pane.open)return
 const friends=links.filter(r=>r.accepted)
 tabs[0].textContent='在线 '+peers.size
 tabs[1].textContent='好友 '+friends.length
 tabs[2].textContent='申请'+(pending?' '+pending:'')
 tabs.forEach((b,i)=>b.classList.toggle('active',i===tab))
 items.replaceChildren()
 const rows=tab===0?[...peers.values()].map(({p})=>({user:p,link:links.find(r=>r.online===p.id)})):
 (tab===1?friends:links.filter(r=>!r.accepted)).map(link=>({user:link,link}))
 for(const {user,link} of rows){
 const row=document.createElement('div'),state=document.createElement('small')
 row.className='row'
 const me=user.id===socket.id
 row.append(identity(user,me),state)
 if(me)state.textContent='本人'
 else if(!link)row.append(button('加好友',()=>action('add',user.id),true))
 else if(link.accepted){
 state.textContent=tab===0?'已是好友':link.online?'在线':'离线'
 if(link.online)state.className='here'
 if(link.online)row.append(button('私聊',()=>{
 if(!peers.has(link.online)){note.textContent='对方已离线';return}
 pane.close();dm.open(link.online)
 },true))
 if(tab===1)row.append(button('移除',e=>{
 const btn=e.currentTarget
 if(btn.textContent==='确认移除')action('remove',link.id)
 else btn.textContent='确认移除'
 }))
 }else if(link.outgoing){
 state.textContent='已申请'
 if(tab===2)row.append(button('撤回',()=>action('remove',link.id)))
 }else row.append(button('同意',()=>action('accept',link.id),true),button('拒绝',()=>action('remove',link.id)))
 items.append(row)
 }
 if(!rows.length){
 const empty=document.createElement('p')
 empty.textContent=tab===1?'还没有好友，去在线列表认识同学吧':'暂无好友申请'
 items.append(empty)
 }
 }
 online.onclick=()=>{stop();tab=0;note.textContent='';pane.showModal();render()}
 pane.querySelector('h3 button').onclick=()=>pane.close()
 pane.onkeydown=e=>e.stopPropagation()
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;note.textContent='';render()})
 socket.on('relationships',rows=>{links=rows;render()})
 socket.on('disconnect',()=>{links=[];pane.close();render()})
 return render
}
