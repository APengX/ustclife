// 帖子规则：live.js（SQLite）与离线预览（localStorage）共用同一份逻辑
import {PLACES} from './places.js'
const HOUR=3600e3,PAGE=20
const text=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n):''
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
const safeLink=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}}
// 最热：点赞与评论加权，随时间衰减，避免旧帖长期霸榜
const heat=(p,now)=>(1+p.likes.length*2+new Set(p.comments.map(c=>c.uid||c.id)).size*3)/((now-p.time)/HOUR+2)**1.1

export function createForum({posts=[],save=()=>{},erase=()=>{},changed=()=>{}}={}){
 const all=new Map(posts.map(p=>[p.id,p])),last=new Map()
 const shown=p=>(p.reports?.length||0)<3
 const brief=(p,u)=>({id:p.id,place:p.place,cat:p.cat,title:p.title,excerpt:p.body.slice(0,90),course:p.course,link:!!p.link,color:p.anon?null:p.color,name:p.anon?'匿名同学':p.name,time:p.time,likes:p.likes.length,comments:p.comments.length,liked:p.likes.includes(u),mine:!!u&&p.uid===u,sample:!!p.sample})
 const full=(p,u)=>({...brief(p,u),body:p.body,link:p.link,replies:p.comments.map(c=>({id:c.id,color:p.anon&&p.uid===c.uid?null:c.color,name:c.name,body:c.body,time:c.time,mine:!!u&&c.uid===u,author:!!p.uid&&c.uid===p.uid&&!p.anon,sample:!!c.sample}))})
 const wait=(u,kind,ms)=>{const k=u+kind,now=Date.now();if(now-(last.get(k)||0)<ms)return true;if(last.size>5000)last.clear();last.set(k,now);return false}
 function counts(){
  const out={}
  for(const k in PLACES)out[k]={total:0,recent:[]}
  for(const p of all.values())if(shown(p)&&out[p.place]){out[p.place].total++;out[p.place].recent.push(p.time)}
  for(const k in out)out[k].recent=out[k].recent.sort((a,b)=>b-a).slice(0,99)
  return out
 }
 const commit=(p,event)=>{save(p);changed({event,id:p.id,place:p.place})}
 function handle({uid='',name='同学',color},q){
  if(!q||typeof q!=='object')return {error:'请求有误'}
  if(q.type==='counts')return {counts:counts()}
  if(q.type==='list'){
   const now=Date.now(),word=text(q.q,40).toLowerCase(),offset=Math.max(0,Math.min(5000,q.offset|0))
   const rows=[...all.values()].filter(p=>shown(p)&&(!q.place||p.place===q.place)&&(!q.cat||p.cat===q.cat)&&(!word||[p.title,p.body,p.course,p.cat].join('\n').toLowerCase().includes(word)))
   const score=q.sort==='hot'?new Map(rows.map(p=>[p,heat(p,now)])):null
   rows.sort((a,b)=>(score?score.get(b)-score.get(a):0)||b.time-a.time)
   return {total:rows.length,posts:rows.slice(offset,offset+PAGE).map(p=>brief(p,uid))}
  }
  const p=typeof q.id==='string'?all.get(q.id):null
  if(q.type==='get')return p&&shown(p)?{post:full(p,uid)}:{error:'帖子不存在或已删除'}
  if(!uid)return {error:'身份未就绪，请刷新页面'}
  if(q.type==='post'){
   const place=Object.hasOwn(PLACES,q.place)?PLACES[q.place]:null,title=text(q.title,60),body=text(q.body,2000),raw=text(q.link,500),link=raw&&safeLink(raw)
   if(!place||!place.cats.includes(q.cat))return {error:'请选择分类'}
   if(title.length<2)return {error:'标题至少 2 个字'}
   if(raw&&!link)return {error:'链接需要以 http:// 或 https:// 开头'}
   if(all.size>=3000)return {error:'帖子数量已达上限'}
   if(wait(uid,'post',5000))return {error:'发帖太快了，稍等几秒'}
   const post={id:newId(),uid,name,color,anon:!!(place.anon&&q.anon),place:q.place,cat:q.cat,title,body,link:link||'',course:place.course?text(q.course,30):'',time:Date.now(),likes:[],comments:[],reports:[]}
   all.set(post.id,post);commit(post,'post');return {post:full(post,uid)}
  }
  if(!p||!shown(p))return {error:'帖子不存在或已删除'}
  if(q.type==='like'){
   if(wait(uid,'like',200))return {error:'点得太快了'}
   const on=q.on===true,i=p.likes.indexOf(uid)
   if(on&&i<0)p.likes.push(uid);else if(!on&&i>=0)p.likes.splice(i,1)
   commit(p,'like');return {liked:on,likes:p.likes.length}
  }
  if(q.type==='comment'){
   const body=text(q.body,500)
   if(!body)return {error:'请输入评论'}
   if(p.comments.length>=300)return {error:'评论已达上限'}
   if(wait(uid,'comment',1500))return {error:'评论太快了，稍等一下'}
   p.comments.push({id:newId(),uid,color,name:p.anon&&p.uid===uid?'匿名楼主':name,body,time:Date.now()})
   commit(p,'comment');return {post:full(p,uid)}
  }
  if(q.type==='remove'){
   if(p.uid!==uid)return {error:'只能删除自己的帖子'}
   all.delete(p.id);erase(p.id);changed({event:'remove',id:p.id,place:p.place});return {removed:true}
  }
  if(q.type==='report'){
   if(p.uid===uid)return {error:'不能举报自己的帖子'}
   p.reports??=[];if(!p.reports.includes(uid)){p.reports.push(uid);commit(p,'report')}
   return {reported:true}
  }
  return {error:'暂不支持'}
 }
 function seed(){
  if(all.size)return
  const now=Date.now()
  SAMPLES.forEach(([place,cat,title,body,o={}],i)=>{
   const time=now-(i*2.7+.6)*HOUR
   const p={id:newId(),uid:'',name:'示例',sample:true,place,cat,title,body,link:o.link||'',course:o.course||'',time,likes:[],comments:(o.replies||[]).map((b,k)=>({id:newId(),uid:'',name:'示例',sample:true,body:b,time:time+(k+1)*9*60e3})),reports:[]}
   all.set(p.id,p);save(p)
  })
 }
 return {handle,counts,seed}
}
const SAMPLES=[
 ['library','电子图书','《动手学深度学习》中文版，官网免费在线看','作者公开的在线版本，每节都有可以运行的代码。适合学过一点 Python 和线性代数的同学。',{link:'https://zh.d2l.ai/',course:'深度学习',replies:['建议边看边跑代码，光看容易忘。']}],
 ['library','考试资料','期末复习提纲模板：一门课一页纸','按“核心概念、常考题型、易错点、自己不会的题”四栏整理，考前只看这一页。欢迎在评论里补充你的整理方法。',{course:'通用',replies:['易错点单独一栏很有用。','可以再加一栏“公式适用条件”。']}],
 ['library','电子图书','Linear Algebra Done Right 第四版（作者开放获取）','作者在个人网站提供免费电子版，适合想从线性映射角度重新理解线代的同学。英文。',{link:'https://linear.axler.net/',course:'线性代数'}],
 ['library','求资料','求概率论的复习思路，大题总是没头绪','条件概率和极限定理部分比较弱，大家是怎么练的？',{course:'概率论'}],
 ['library','经验面经','实验室面试前，我会准备这三件事','一、能用两分钟讲清一个做过的项目；二、读过导师近两年的一篇文章；三、准备两个真正想问的问题。'],
 ['sport','约球约跑','傍晚操场慢跑，配速随意，缺两个搭子','绕操场 3 公里左右，新手友好。想来的在下面回复。',{replies:['新手可以来吗？']}],
 ['food','美食推荐','来接龙：你心中食堂最值得排队的一道菜','格式：菜名 + 窗口 + 一句话理由。'],
 ['study','竞赛组队','黑客松组队：缺一位会前端的同学','已有产品和后端，想做校园方向的小工具。评论区聊聊你做过什么。'],
 ['study','选课交流','选课前大家最想知道一门课的什么信息？','给分、作业量、考核方式，还是老师的讲课风格？'],
 ['dorm','失物招领','失物招领发帖格式','物品、捡到的时间和大致地点即可。请保留一个细节用来核对失主，不要把证件照片直接发出来。'],
 ['lake','校园记忆','如果在湖边留一句话给明年的自己','我先来：希望你还记得今晚的风。'],
 ['service','活动','活动发布格式建议','时间、地点、人数、报名方式，再加一句“适合什么样的同学”。']
]
