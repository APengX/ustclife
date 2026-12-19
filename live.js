import {friends} from './friends.js'
import express from 'express'
import {Server} from 'socket.io'
import {createServer} from 'node:http'
import QR from 'qrcode'
import {openBoard} from './board-store.js'
const app=express(),server=createServer(app)
const io=new Server(server,{maxHttpBufferSize:16384,pingInterval:8000,pingTimeout:7000})
app.use(express.static('public',{maxAge:0}))
app.get('/qr',async(req,res)=>res.type('png').send(await QR.toBuffer(process.env.PUBLIC_URL||req.protocol+'://'+req.get('host')+'/',{width:480})))
const board=openBoard(io)
const players=new Map(),accounts=new Map()
const contacts=friends(io,accounts)
io.use((s,next)=>{
 if(typeof s.handshake.auth?.uid!=='string'||!/^[a-f0-9]{64}$/.test(s.handshake.auth.uid))return next(new Error('refresh-required'))
 next()
})
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=45
io.on('connection',s=>{
 const uid=s.handshake.auth.uid
 const old=accounts.get(uid)
 const previous=old&&players.get(old.id)
 if(old){
 old.emit('replaced')
 old.disconnect(true)
 }
 accounts.set(uid,s)
 const slots=new Set([...players.values()].map(p=>p.slot))
 let slot=0
 while(slots.has(slot))slot++
 const name=String(s.handshake.auth?.name||'').trim()
 const p={id:s.id,slot,name:/^[\p{L}][\p{L} ·.'-]{1,29}$/u.test(name)?name:'访客',color:[0,1,2,3,4,5].includes(s.handshake.auth.color)?s.handshake.auth.color:0,x:55+[0,-10,10,-20,20,-15,15][slot%7],z:135+5*(Math.floor(slot/7)%3),yaw:0}
 if(previous)Object.assign(p,{x:previous.x,z:previous.z,yaw:previous.yaw})
 players.set(s.id,p)
 board(s,{uid,name:p.name,color:p.color})
 s.emit('welcome',[...players.values()])
 s.broadcast.emit('player',p)
 contacts.connect(s,p)
 let motion=0,last=0
 s.on('move',v=>{
 if(!v||![v.x,v.z,v.yaw].every(Number.isFinite)||Math.abs(v.x)>646||Math.abs(v.z)>401||Date.now()-motion<30)return
 motion=Date.now()
 Object.assign(p,{x:v.x,z:v.z,yaw:v.yaw,jump:Number.isFinite(v.jump)?Math.min(4,Math.max(0,v.jump)):0})
 s.broadcast.volatile.emit('player',p)
 })
 s.on('say',(message,ack)=>{
 if(typeof ack!=='function')return
 const body=typeof message==='string'?message.trim().slice(0,80):''
 if(!body||Date.now()-last<500)return ack('请稍后再试')
 last=Date.now()
 for(const q of players.values())if(near(p,q))io.to(q.id).emit('speech',p.id,body)
 ack('')
 })
 let lastPrivate=0
 s.on('whisper',(id,text,ack)=>{
 if(typeof ack!=='function')return
 const q=players.get(id)
 if(!q||q===p)return ack('对方已离开')
 if(!near(p,q)&&!contacts.areFriends(uid,io.sockets.sockets.get(id)?.handshake.auth.uid))return ack('请靠近到 15 米内')
 const body=typeof text==='string'?text.trim().slice(0,300):''
 if(!body||Date.now()-lastPrivate<300)return ack('请稍后再试')
 lastPrivate=Date.now()
 io.to(q.id).emit('whisper',p.id,body)
 ack('')
 })
 s.on('disconnect',()=>{if(accounts.get(uid)===s)accounts.delete(uid);players.delete(p.id);contacts.presence(uid);s.broadcast.emit('left',p.id)})
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1')
