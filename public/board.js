import {identity} from './entry.js'
// 地点版块窗口：浏览、搜索、发帖、点赞、评论
import {PLACES,ZONES,nearest} from './places.js'
import {createForum} from './forum.js'
const CSS=`
#board,#board *{box-sizing:border-box}
#board{--c:#145f54;position:fixed;z-index:20;right:0;top:0;bottom:0;width:clamp(400px,42vw,620px);background:#f5f8f7;color:#153e40;box-shadow:-12px 0 44px #0d2c3340;display:flex;flex-direction:column;transform:translateX(105%);visibility:hidden;transition:transform .24s ease,visibility .24s,width .2s;outline:0;font-size:15px;line-height:1.55}
#board.open{transform:none;visibility:visible}#board.wide{width:min(900px,74vw)}
#board button{box-shadow:none}#board button:focus-visible,#board input:focus-visible,#board textarea:focus-visible,#board select:focus-visible{outline:3px solid #2f9dd6;outline-offset:1px}
#board .top{display:flex;align-items:center;gap:8px;padding:14px 16px;background:var(--c);color:#fff}
#board .top h2{flex:1;margin:0;font-size:19px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#board .top button{background:#ffffff26;color:#fff;padding:7px 12px;border-radius:10px;min-height:38px}
#board .page{flex:1;min-height:0;display:flex;flex-direction:column}#board .page[hidden]{display:none}
#board .tools{padding:12px 16px 8px;background:#fff;border-bottom:1px solid #dfe8e5}
#board input,#board textarea,#board select{width:100%;font:inherit;font-size:16px;color:inherit;background:#fff;border:1px solid #c9d8d4;border-radius:11px;padding:10px 12px}
#board .sort{display:grid;grid-template-columns:1fr 1fr;background:#e8efed;border-radius:11px;padding:3px;margin:10px 0 8px}
#board .sort button{background:none;padding:8px;border-radius:9px;color:#47625f}#board .sort button[aria-pressed=true]{background:#fff;color:var(--c);box-shadow:0 1px 5px #123a}
#board .chips{display:flex;gap:7px;overflow-x:auto;padding:2px 0 5px;scrollbar-width:none}#board .chips button{flex:none;padding:6px 12px;border-radius:20px;background:#edf3f1;color:#375552;font-size:14px}
#board .chips button[aria-pressed=true]{background:var(--c);color:#fff}
#board .scroll{flex:1;min-height:0;overflow:auto;padding:12px 16px 24px;overscroll-behavior:contain}
#board .card{background:#fff;border:1px solid #e0e9e6;border-radius:14px;margin-bottom:10px;overflow:hidden}
#board .card>.go{display:block;width:100%;text-align:left;background:none;color:inherit;font-weight:400;padding:13px 15px 6px;border-radius:0}#board .card>.go:hover{background:#f3f8f6;color:inherit}
#board .card h3{margin:5px 0 3px;font-size:16.5px;line-height:1.4;overflow-wrap:anywhere}#board .card p{margin:0;color:#52696a;font-size:14px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#board .meta{display:flex;flex-wrap:wrap;gap:5px 8px;align-items:center;font-size:12.5px;color:#5c7270}
#board .pill{background:#e7efed;color:#2b5450;border-radius:7px;padding:1px 8px;font-weight:600}#board .pill.s{background:#fdf0cf;color:#785307}
#board .acts{display:flex;align-items:center;gap:4px;padding:2px 9px 8px}#board .acts .meta{flex:1;padding-left:6px}
#board .act{background:none;color:#47625f;padding:8px 10px;border-radius:10px;font-size:14px}#board .act:hover{background:#edf3f1;color:inherit}#board .act[aria-pressed=true]{color:#c8324a;background:#fdecef}
#board .foot{padding:10px 16px max(12px,env(safe-area-inset-bottom));background:#fff;border-top:1px solid #dfe8e5;display:flex;gap:8px;align-items:flex-end}
#board .main{background:var(--c);color:#fff;padding:12px 18px;border-radius:12px;white-space:nowrap}#board .foot>.main:only-child{width:100%}#board .main:disabled{opacity:.55}
#board .foot textarea{height:46px;resize:none}
#board article{background:#fff;border-radius:14px;padding:16px;border:1px solid #e0e9e6}#board article h3{font-size:21px;line-height:1.4;margin:8px 0;overflow-wrap:anywhere}#board .text{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0}
#board .link{display:block;padding:11px 13px;border-radius:11px;background:#e8f2f7;color:#135b84;font-weight:600;overflow-wrap:anywhere;margin:12px 0}
#board .reply{padding:11px 4px;border-bottom:1px solid #e0e9e6}#board .reply p{margin:3px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}#board .reply .act{padding:3px 8px;margin-left:auto;font-size:13px}
#board label{display:block;font-weight:600;margin:0 0 13px}#board label>input,#board label>textarea,#board label>select{margin-top:5px;font-weight:400}#board label.check{display:flex;gap:9px;align-items:center}#board label.check input{width:20px;height:20px;margin:0}
#board .note{font-size:13px;color:#5c7270;margin:0 0 14px}#board .empty{text-align:center;padding:44px 18px;color:#5c7270}
#board .fresh{width:100%;background:#e2f1ec;color:#14604f;margin-bottom:10px;padding:9px}
#boardmsg{position:fixed;z-index:30;left:50%;bottom:96px;transform:translateX(-50%);background:#12333b;color:#fff;padding:10px 18px;border-radius:12px;max-width:88vw;opacity:0;transition:opacity .2s;pointer-events:none}#boardmsg.on{opacity:1}
#feed{position:fixed;z-index:3;left:4%;top:calc(4% + 134px);background:#145f54;color:#fff}
#enter{position:fixed;z-index:5;left:50%;bottom:92px;transform:translateX(-50%);background:#fff;padding:12px 20px;border-radius:18px;box-shadow:0 6px 26px #0f333b47;font-size:15px;white-space:nowrap}#enter kbd{background:#145f54;color:#fff;border-radius:6px;padding:2px 8px;font:inherit;margin-right:5px}#enter:hover kbd{background:#fff;color:#145f54}
#spots{display:none}.walk #spots{display:block}#spots button{position:fixed;z-index:1;transform:translate(-50%,-100%);padding:7px 13px;border-radius:13px;font-size:13px;white-space:nowrap}#spots em,#labels em{font-style:normal;background:#e0452b;color:#fff;border-radius:9px;padding:1px 7px;margin-left:6px;font-size:12px}#spots em.old{background:#e3ecea;color:#35514f}
#spots .pop{animation:pop .5s 2}@keyframes pop{50%{scale:1.18}}
#labels button[data-new]:before{content:attr(data-new);position:absolute;right:-9px;top:-10px;background:#e0452b;color:#fff;font-size:11px;line-height:18px;min-width:18px;padding:0 5px;border-radius:9px}
@media(max-width:700px){#board,#board.wide{width:100%;top:auto;height:72dvh;border-radius:20px 20px 0 0;transform:translateY(105%);transition:transform .24s ease,visibility .24s,height .2s;overflow:hidden}#board.wide{height:100dvh;border-radius:0}#feed{top:212px;padding:8px 12px;font-size:13px}#enter{bottom:calc(13% + 140px)}#enter kbd{display:none}}
@media(prefers-reduced-motion:reduce){#board,#boardmsg{transition:none!important}#spots .pop{animation:none}}`
// 只用 textContent 写入用户内容，避免注入
function h(tag,props={},...kids){
 const e=document.createElement(tag)
 for(const [k,v] of Object.entries(props)){if(v===undefined||v===false)continue;if(k==='on')for(const n in v)e.addEventListener(n,v[n]);else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}
 e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e
}
const ago=t=>{const m=Math.max(0,(Date.now()-t)/60e3);return m<1?'刚刚':m<60?Math.floor(m)+' 分钟前':m<1440?Math.floor(m/60)+' 小时前':m<10080?Math.floor(m/1440)+' 天前':new Date(t).toLocaleDateString('zh-CN')}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}}

export function makeBoard({profile,T,campus,socket,stop,go}){
 document.head.append(h('style',{textContent:CSS}))
 // ---- 数据来源：联网走 socket，直接打开文件时用本机存储 ----
 let request
 if(socket)request=q=>new Promise(done=>{
  if(!socket.connected)return done({error:'网络未连接，正在重连'})
  socket.timeout(6000).emit('board',q,(err,res)=>done(err?{error:'网络超时，请重试'}:res))
 })
 else{
  const posts=store.get('gx-board',[]),all=new Map(posts.map(p=>[p.id,p])),flush=()=>store.set('gx-board',[...all.values()])
  const forum=createForum({posts,save:p=>{all.set(p.id,p);flush()},erase:id=>{all.delete(id);flush()},changed:e=>queueMicrotask(()=>changed({...e,counts:forum.counts()}))})
  forum.seed();request=async q=>structuredClone(forum.handle(profile,q))
 }
 // ---- 骨架 ----
 const msg=h('div',{id:'boardmsg',role:'status'})
 let msgTimer
 const say=t=>{msg.textContent=t;msg.classList.add('on');clearTimeout(msgTimer);msgTimer=setTimeout(()=>msg.classList.remove('on'),2600)}
 const back=h('button',{textContent:'‹ 返回',hidden:true,on:{click:()=>show('list')}}),title=h('h2'),wide=h('button',{textContent:'展开',on:{click:()=>{const w=panel.classList.toggle('wide');wide.textContent=w?'收起':'展开'}}})
 const pages={list:h('div',{className:'page'}),detail:h('div',{className:'page',hidden:true}),compose:h('div',{className:'page',hidden:true})}
 const panel=h('section',{id:'board',role:'dialog',tabIndex:-1,'aria-label':'校园版块'},h('div',{className:'top'},back,title,wide,h('button',{textContent:'✕','aria-label':'关闭',on:{click:close}})),...Object.values(pages))
 const feed=h('button',{id:'feed',textContent:'📰 全校动态',on:{click:()=>open(null)}}),enter=h('button',{id:'enter',hidden:true,on:{click:()=>enter.place&&open(enter.place,enter.spot)}}),spots=h('div',{id:'spots'})
 document.body.append(spots,feed,enter,panel,msg)
 const state={place:null,spot:'',cat:'',sort:'new',q:'',page:'list',post:null,token:0}
 let opener
 const isOpen=()=>panel.classList.contains('open')
 function show(page){
  state.page=page;for(const k in pages)pages[k].hidden=k!==page
  back.hidden=page==='list';title.textContent=page==='compose'?'发帖':state.place?PLACES[state.place].icon+' '+(state.spot||PLACES[state.place].name):'📰 全校动态'
 }
 function open(place,spot=''){
  stop();opener=document.activeElement
  Object.assign(state,{place,spot,cat:'',q:'',post:null});panel.style.setProperty('--c',place?PLACES[place].color:'#145f54')
  if(place)markSeen(place)
  buildList();show('list');panel.classList.add('open');document.body.classList.add('board-open');enter.hidden=true;panel.focus({preventScroll:true});load()
 }
 function close(){saveDraft();panel.classList.remove('open');document.body.classList.remove('board-open');if(opener?.isConnected&&opener!==document.body)opener.focus({preventScroll:true});else panel.blur()}
 // 窗口打开时键盘只作用于窗口，人物不会跟着动；Esc 逐级返回
 window.addEventListener('keydown',e=>{
  const typing=e.target.closest?.('input,textarea,select,[contenteditable]'),dialog=document.querySelector('dialog[open]')
  if(dialog)return
  if(isOpen()){
   if(typing&&!panel.contains(typing))return
   e.stopImmediatePropagation()
   if(e.key==='Escape'&&!e.isComposing){e.preventDefault();state.page==='list'?close():(saveDraft(),show('list'))}
  }else if(e.code==='KeyE'&&!typing&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!enter.hidden){e.preventDefault();e.stopImmediatePropagation();enter.click()}
 },true)

 // ---- 列表 ----
 let rows,more,fresh,sortBtns
 function buildList(){
  let timer
  const search=h('input',{type:'search',maxLength:40,placeholder:state.place==='library'?'搜课程、书名、关键词':'搜索帖子','aria-label':'搜索帖子',on:{input:()=>{clearTimeout(timer);timer=setTimeout(()=>{state.q=search.value;load()},260)}}})
  sortBtns=[['new','🕒 最新发布'],['hot','🔥 最热帖子']].map(([k,t])=>h('button',{textContent:t,'aria-pressed':String(state.sort===k),title:k==='hot'?'按点赞、评论人数和新鲜程度排序':'按发布时间排序',on:{click:()=>{state.sort=k;for(const b of sortBtns)b.setAttribute('aria-pressed',String(b===sortBtns[k==='new'?0:1]));load()}}}))
  const options=state.place?PLACES[state.place].cats.map(c=>[c,c]):Object.entries(PLACES).map(([k,p])=>[k,p.icon+' '+p.name])
  const chips=[['','全部'],...options].map(([k,t])=>h('button',{textContent:t,'aria-pressed':String(!k),on:{click:()=>{state.cat=k;chips.forEach(c=>c.setAttribute('aria-pressed',String(c.textContent===t)));load()}}}))
  fresh=h('button',{className:'fresh',textContent:'有新帖，点击查看',hidden:true,on:{click:load}});rows=h('div');more=h('button',{className:'fresh',textContent:'加载更多',hidden:true,on:{click:()=>load(true)}})
  pages.list.replaceChildren(h('div',{className:'tools'},search,h('div',{className:'sort'},sortBtns),h('div',{className:'chips'},chips)),h('div',{className:'scroll'},fresh,rows,more),h('div',{className:'foot'},h('button',{className:'main',textContent:'＋ 发帖',on:{click:compose}})))
 }
 async function load(append){
  append=append===true
  const token=++state.token,offset=append?rows.children.length:0
  if(!append){fresh.hidden=true;more.hidden=true;if(!rows.children.length)rows.replaceChildren(h('div',{className:'empty',textContent:'加载中…'}))}
  const res=await request({type:'list',place:state.place||state.cat,cat:state.place?state.cat:'',sort:state.sort,q:state.q,offset})
  if(token!==state.token)return
  if(res.error)return append?say(res.error):rows.replaceChildren(h('div',{className:'empty'},res.error,h('br'),h('button',{className:'act',textContent:'重试',on:{click:load}})))
  const cards=res.posts.map(card)
  if(append)rows.append(...cards)
  else{rows.replaceChildren(...(cards.length?cards:[h('div',{className:'empty',textContent:state.q?'没有找到相关帖子，换个关键词试试':'这里还没有帖子，来发第一条吧'})]));rows.parentElement.scrollTop=0}
  more.hidden=!cards.length||rows.children.length>=res.total
 }
 function likeButton(p){
  const b=h('button',{className:'act'}),draw=()=>{b.textContent=(p.liked?'❤️ ':'🤍 ')+p.likes;b.setAttribute('aria-pressed',String(p.liked));b.setAttribute('aria-label','点赞，当前 '+p.likes)}
  let busy=false
  b.onclick=async()=>{
   if(busy)return;busy=true
   const old=[p.liked,p.likes];p.liked=!p.liked;p.likes+=p.liked?1:-1;draw()
   const res=await request({type:'like',id:p.id,on:p.liked});busy=false
   if(res.error){[p.liked,p.likes]=old;say(res.error)}else{p.liked=res.liked;p.likes=res.likes}
   draw()
  }
  draw();return b
 }
 const badges=p=>[!state.place&&h('span',{className:'pill',textContent:PLACES[p.place].icon+' '+PLACES[p.place].name}),h('span',{className:'pill',textContent:p.cat}),p.course&&h('span',{className:'pill',textContent:'📘 '+p.course}),p.link&&h('span',{textContent:'🔗 链接'}),p.sample&&h('span',{className:'pill s',textContent:'示例'})]
 function card(p){
  return h('div',{className:'card','data-id':p.id},h('button',{className:'go',on:{click:()=>detail(p.id)}},h('div',{className:'meta'},badges(p)),h('h3',{textContent:p.title}),p.excerpt&&h('p',{textContent:p.excerpt})),
   h('div',{className:'acts'},h('div',{className:'meta'},identity(p,p.mine),' · '+ago(p.time)),likeButton(p),h('button',{className:'act',textContent:'💬 '+p.comments,'aria-label':p.comments+' 条评论',on:{click:()=>detail(p.id,true)}})))
 }
 // ---- 详情与评论 ----
 const inner=h('div',{className:'scroll'}),reply=h('textarea',{maxLength:500,placeholder:'友善评论…','aria-label':'评论内容'}),send=h('button',{className:'main',textContent:'发送'})
 pages.detail.append(inner,h('div',{className:'foot'},reply,send))
 async function detail(id,toReplies){
  if(state.post!==id){reply.value='';state.post=id}
  inner.replaceChildren(h('div',{className:'empty',textContent:'加载中…'}));show('detail')
  const res=await request({type:'get',id});if(state.post!==id)return
  if(res.error)return inner.replaceChildren(h('div',{className:'empty',textContent:res.error}))
  render(res.post);if(toReplies)inner.querySelector('.replies')?.scrollIntoView()
 }
 function render(p){
  const keep=inner.scrollTop
  let armed=false
  const remove=h('button',{className:'act',textContent:'删除',on:{click:async()=>{
   if(!armed){armed=true;remove.textContent='再点一次确认删除';setTimeout(()=>{armed=false;remove.textContent='删除'},3000);return}
   const r=await request({type:'remove',id:p.id});if(r.error)return say(r.error);say('已删除');show('list');load()}}})
  const report=h('button',{className:'act',textContent:'举报',on:{click:async()=>{const r=await request({type:'report',id:p.id});say(r.error||'已收到举报');if(!r.error)report.disabled=true}}})
  inner.replaceChildren(h('article',{},h('div',{className:'meta'},badges({...p,link:false})),h('h3',{textContent:p.title}),h('div',{className:'meta'},identity(p,p.mine),' · '+ago(p.time)),p.body&&h('div',{className:'text',textContent:p.body}),
    p.link&&/^https?:/.test(p.link)&&h('a',{className:'link',href:p.link,target:'_blank',rel:'noopener noreferrer nofollow',textContent:'🔗 '+p.link}),
    h('div',{className:'acts'},likeButton(p),h('button',{className:'act',textContent:'📍 去'+PLACES[p.place].name,on:{click:()=>visit(p.place)}}),p.mine?remove:report)),
   h('h3',{className:'replies',textContent:'评论 '+p.replies.length}),...(p.replies.length?p.replies.map(c=>h('div',{className:'reply'},h('div',{className:'meta'},identity(c,c.mine),c.author&&h('span',{className:'pill',textContent:'楼主'}),c.sample&&h('span',{className:'pill s',textContent:'示例'}),h('span',{textContent:ago(c.time)}),h('button',{className:'act',textContent:'回复',on:{click:()=>{reply.value='@'+c.name+' '+reply.value;reply.focus()}}})),h('p',{textContent:c.body}))):[h('div',{className:'empty',textContent:'还没有评论，来说第一句'})]))
  inner.scrollTop=keep
 }
 async function comment(){
  const id=state.post,body=reply.value.trim();if(!body||send.disabled)return
  send.disabled=true;const res=await request({type:'comment',id,body});send.disabled=false
  if(res.error)return say(res.error)
  if(state.post!==id)return
  reply.value='';render(res.post);inner.scrollTop=inner.scrollHeight;touch(id,res.post)
 }
 send.onclick=comment
 reply.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();comment()}}
 const touch=(id,p)=>{for(const c of rows.children)if(c.dataset.id===id)c.replaceWith(card({...p,excerpt:p.body.slice(0,90)}))}
 back.addEventListener('click',async()=>{const id=state.post;saveDraft();if(!id||!rows)return;const r=await request({type:'get',id});if(r.post)touch(id,{...r.post,link:!!r.post.link})})
 function visit(place){
  const zone=ZONES.find(z=>z[1]===place),[a,b,c,d]=zone[2];close();go((a+c)/2,(b+d)/2);say('正在前往'+zone[0])
 }
 // ---- 发帖 ----
 let form
 function saveDraft(){if(form&&state.page==='compose')store.set('gx-draft',{place:form.place.value,cat:form.cat.value,title:form.title.value,body:form.body.value,link:form.link.value,course:form.course.value})}
 function compose(){
  const d=store.get('gx-draft',{}),mine=!state.place||d.place===state.place?d:{}
  const f=form={place:h('select',{},Object.entries(PLACES).map(([k,p])=>h('option',{value:k,textContent:p.icon+' '+p.name}))),cat:h('select'),title:h('input',{maxLength:60,placeholder:'一句话说清楚'}),body:h('textarea',{maxLength:2000,rows:7,placeholder:'补充细节（可选）'}),link:h('input',{type:'url',maxLength:500,placeholder:'https://（可选）'}),course:h('input',{maxLength:30,placeholder:'例如 数学分析（可选）'}),anon:h('input',{type:'checkbox'})}
  const course=h('label',{},'相关课程',f.course),anon=h('label',{className:'check'},f.anon,'匿名发布'),note=h('p',{className:'note'})
  const sync=()=>{const p=PLACES[f.place.value];f.cat.replaceChildren(...p.cats.map(c=>h('option',{value:c,textContent:c})));course.style.display=p.course?'':'none';anon.style.display=p.anon?'':'none';note.textContent=p.hint}
  f.place.value=state.place||mine.place||state.cat||'library';sync();f.place.onchange=()=>{f.anon.checked=false;sync()}
  const want=mine.cat||(state.place&&state.cat);if(want&&PLACES[f.place.value].cats.includes(want))f.cat.value=want
  for(const k of ['title','body','link','course'])f[k].value=mine[k]||''
  const submit=h('button',{className:'main',textContent:'发布',on:{click:async()=>{
   submit.disabled=true;const res=await request({type:'post',place:f.place.value,cat:f.cat.value,title:f.title.value,body:f.body.value,link:f.link.value,course:f.course.value,anon:f.anon.checked});submit.disabled=false
   if(res.error)return say(res.error)
   store.set('gx-draft',{});form=null;if(state.place)markSeen(state.place)
   Object.assign(state,{cat:'',sort:'new',q:'',post:null});buildList();show('list');load();say('发布成功')}}})
  pages.compose.replaceChildren(h('div',{className:'scroll'},note,h('label',{},'发布到',f.place),h('label',{},'分类',f.cat),h('label',{},'标题',f.title),course,h('label',{},'正文',f.body),h('label',{},'链接',f.link),anon),h('div',{className:'foot'},submit))
  show('compose');f.title.focus({preventScroll:true})
 }
 // ---- 地图气泡与走近提示 ----
 const seen=store.get('gx-seen',{});let counts={}
 const unread=k=>(counts[k]?.recent||[]).filter(t=>t>(seen[k]||0)).length
 const marks=new Map()
 function markSeen(k){seen[k]=Math.max(Date.now(),counts[k]?.recent[0]||0);store.set('gx-seen',seen);paint()}
 function paint(pop){
  for(const [name,place] of ZONES){
   if(!place)continue
   let m=marks.get(name);if(!m){const tag=campus.tags.find(t=>t[0]===name);if(!tag)continue;const el=h('button',{hidden:true,on:{click:()=>open(place,name)}});spots.append(el);m={el,place,x:tag[1]-725,z:tag[2]-450,y:Math.min(tag[3],26)};marks.set(name,m)}
   const n=unread(place),total=counts[place]?.total||0
   m.el.replaceChildren(PLACES[place].icon+' '+name,h('em',{className:n?'':'old',textContent:n?n+' 新帖':total+' 帖'}))
   if(pop===place){m.el.classList.remove('pop');void m.el.offsetWidth;m.el.classList.add('pop')}
  }
  for(const b of document.querySelectorAll('#labels button')){const z=ZONES.find(q=>q[0]===b.textContent),n=z?.[1]?unread(z[1]):0;if(n)b.dataset.new=n;else delete b.dataset.new}
 }
 function changed(e){
  if(e.counts)counts=e.counts
  if(isOpen()&&state.place&&e.event==='post'&&e.place===state.place&&state.page==='list')markSeen(state.place)
  paint(e.event==='post'?e.place:null)
  if(!isOpen())return
  if(e.event==='post'&&rows&&(!state.place||state.place===e.place)&&!rows.querySelector(`[data-id="${CSS_ID(e.id)}"]`)&&state.page!=='compose')fresh.hidden=false
  if(state.page==='detail'&&state.post===e.id&&e.event!=='like')request({type:'get',id:e.id}).then(r=>{if(state.post===e.id&&state.page==='detail')r.post?render(r.post):inner.replaceChildren(h('div',{className:'empty',textContent:r.error}))})
 }
 const CSS_ID=s=>String(s).replace(/[^a-f0-9]/g,'')
 const refresh=()=>request({type:'counts'}).then(r=>{if(r.counts){counts=r.counts;paint()}})
 if(socket){socket.on('board',changed);socket.on('connect',refresh);if(socket.connected)refresh()}else refresh()
 function prompt(name,place){
  if(!place||isOpen()){enter.hidden=true;return}
  if(enter.spot!==name||enter.hidden){enter.spot=name;enter.place=place;enter.replaceChildren(h('kbd',{textContent:'E'}),'进入'+name+'版块');enter.hidden=false}
 }
 // 全校地图里点地标：聚焦的同时给出进入版块的按钮
 document.getElementById('labels').addEventListener('click',e=>{const z=ZONES.find(q=>q[0]===e.target.textContent);prompt(z?.[0],z?.[1])})
 const v=new T.Vector3()
 return {leave(){enter.hidden=true},tick(pos,camera,near){
  prompt(near.name,near.d<=32?near.place:null)
  // 每个版块只显示最近的一处，最多三个，避免遮挡画面
  const used=new Set(),list=[...marks.values()].map(m=>[Math.hypot(m.x-pos.x,m.z-pos.z),m]).sort((a,b)=>a[0]-b[0])
  const phone=innerWidth<=700,top=phone?292:150
  let n=0
  for(const [d,m] of list){
   let on=d<330&&n<3&&!used.has(m.place)
   if(on){v.set(m.x,m.y,m.z).project(camera);on=v.z<1&&Math.abs(v.x)<.9&&v.y>-.6&&v.y<1.6}
   const px=(v.x+1)*innerWidth/2,py=Math.max(top,(1-v.y)*innerHeight/2)
   if(on&&!phone&&px<340&&py<260)on=false // 让开左上角按钮
   m.el.hidden=!on;if(!on)continue
   used.add(m.place);n++;m.el.style.left=px+'px';m.el.style.top=py+'px'
  }
 }}
}
