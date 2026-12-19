import express from 'express'
import {Server} from 'socket.io'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import QR from 'qrcode'
import {randomUUID} from 'node:crypto'
const app=express(), server=createServer(app), io=new Server(server,{maxHttpBufferSize:8192})
app.use(express.static('public'))
app.use('/three',express.static('node_modules/three/build'))
app.get('/qr',async(req,res)=>res.type('png').send(await QR.toBuffer(process.env.PUBLIC_URL||req.protocol+'://'+req.get('host')+'/')))
const db=new DatabaseSync(process.env.DB||'life.db')
db.exec('CREATE TABLE IF NOT EXISTS feed(id TEXT PRIMARY KEY,data TEXT)')
const items=db.prepare('SELECT data FROM feed ORDER BY rowid DESC LIMIT 300').all().map(r=>JSON.parse(r.data))
const people=new Map()
const txt=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const clip=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(-max,n)):0
const view=()=>items.map(({likes,members,...x})=>({...x,likes:likes.length,count:members.length}))
io.on('connection',s=>{
 const uid=/^[a-f0-9]{32}$/.test(s.handshake.auth.uid)?s.handshake.auth.uid:randomUUID()
 const p={id:s.id,name:txt(s.handshake.auth.name,12)||'同学',x:0,z:0}
 people.set(s.id,p)
 s.emit('feed',view())
 s.emit('init',[...people.values()])
 s.broadcast.emit('person',p)
 let last=0,move=0
 s.on('move',v=>{
 if(!v||Date.now()-move<40)return
 move=Date.now()
 p.x=clip(v.x,38);p.z=clip(v.z,28)
 s.broadcast.emit('person',p)
 })
 s.on('action',(v,ack)=>{
 if(typeof ack!=='function'||!v)return
 if(Date.now()-last<350)return ack('稍等一下')
 last=Date.now()
 const body=txt(v.body,800),name=p.name
 if(v.kind==='chat'&&body){
 for(const q of people.values())if(Math.hypot(p.x-q.x,p.z-q.z)<16)io.to(q.id).emit('bubble',p.id,body.slice(0,60))
 return ack('')
 }
 let a=items.find(i=>i.id===v.id)
 if(['post','flag','flower'].includes(v.kind)&&body){
 const url=txt(v.url,500)
 if(url&&(!URL.canParse(url)||!/^https?:\/\//i.test(url)))return ack('请填写有效的 http 或 https 链接')
 a={id:randomUUID(),kind:v.kind,name:v.kind==='flower'&&v.anon?'匿名':name,body,title:txt(v.title,50),url,place:txt(v.place,12),tag:txt(v.tag,10),x:p.x,z:p.z,time:Date.now(),max:Math.max(2,Math.min(30,parseInt(v.max)||4)),members:v.kind==='flag'?[uid]:[],likes:[],comments:[]}
 items.unshift(a);items.splice(300)
 }else if(!a)return ack('请填写内容')
 else if(v.kind==='like')a.likes=a.likes.includes(uid)?a.likes.filter(i=>i!==uid):[...a.likes,uid]
 else if(v.kind==='join'&&a.kind==='flag'){
 if(a.members.includes(uid))return ack('你已经在队里了')
 if(a.members.length>=a.max)return ack('已满员')
 a.members.push(uid)
 }else if(v.kind==='reply'&&body&&a.comments.length<50)a.comments.push({name,body:body.slice(0,200)})
 else return ack('无法提交')
 db.prepare('INSERT INTO feed VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(a.id,JSON.stringify(a))
 io.emit('feed',view());ack('')
 })
 s.on('disconnect',()=>{people.delete(s.id);io.emit('gone',s.id)})
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')
