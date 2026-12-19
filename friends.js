import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'

export function friends(io,accounts){
 const db=new DatabaseSync(process.env.DB||'life.db')
 db.exec(`CREATE TABLE IF NOT EXISTS gx_profiles(uid TEXT PRIMARY KEY,name TEXT,color INTEGER);
 CREATE TABLE IF NOT EXISTS gx_links(id TEXT PRIMARY KEY,sender TEXT,recipient TEXT,accepted INTEGER DEFAULT 0);
 CREATE UNIQUE INDEX IF NOT EXISTS gx_pair ON gx_links(min(sender,recipient),max(sender,recipient));`)
 const save=db.prepare('INSERT INTO gx_profiles VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET name=excluded.name,color=excluded.color')
 const list=db.prepare(`SELECT l.id,l.accepted,l.sender=:me AS outgoing,p.uid,p.name,p.color
 FROM gx_links l JOIN gx_profiles p ON p.uid=CASE WHEN sender=:me THEN recipient ELSE sender END
 WHERE sender=:me OR recipient=:me ORDER BY l.rowid DESC`)
 const find=db.prepare('SELECT * FROM gx_links WHERE id=?')
 const insert=db.prepare('INSERT OR IGNORE INTO gx_links(id,sender,recipient) VALUES(?,?,?)')
 const accept=db.prepare('UPDATE gx_links SET accepted=1 WHERE id=?')
 const erase=db.prepare('DELETE FROM gx_links WHERE id=?')
 function notify(uid){
 const socket=accounts.get(uid)
 if(!socket)return
 const rows=list.all({me:uid})
 socket.emit('relationships',rows.map(({uid,...r})=>({...r,online:accounts.get(uid)?.id||null})))
 }
 function presence(uid){
 notify(uid)
 for(const row of list.all({me:uid}))notify(row.uid)
 }
 const linked=db.prepare('SELECT 1 FROM gx_links WHERE accepted=1 AND min(sender,recipient)=min(?,?) AND max(sender,recipient)=max(?,?)')
 return {presence,areFriends(a,b){return !!b&&!!linked.get(a,b,a,b)},connect(s,p){
 const uid=s.handshake.auth.uid
 save.run(uid,p.name,p.color)
 presence(uid)
 let last=0
 s.on('friend',(q,ack)=>{
 if(typeof ack!=='function'||typeof q?.id!=='string'||accounts.get(uid)!==s)return
 if(Date.now()-last<300)return ack('请稍后再试')
 last=Date.now()
 let other
 if(q.action==='add'){
 other=io.sockets.sockets.get(q.id)?.handshake.auth.uid
 if(!other||other===uid)return ack('该同学已离线')
 if(!insert.run(randomUUID(),uid,other).changes)return ack('已有好友关系或申请')
 }else{
 const link=find.get(q.id)
 if(!link||![link.sender,link.recipient].includes(uid))return ack('申请已失效')
 other=link.sender===uid?link.recipient:link.sender
 if(q.action==='accept'&&uid===link.recipient&&!link.accepted)accept.run(link.id)
 else if(q.action==='remove')erase.run(link.id)
 else return ack('无法处理此请求')
 }
 notify(uid);notify(other);ack('')
 })
 }}
}
