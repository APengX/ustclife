// 版块数据的服务端存储：SQLite 持久化，规则见 public/forum.js
import {DatabaseSync} from 'node:sqlite'
import {createForum} from './public/forum.js'
export function openBoard(io,file=process.env.DB||'life.db'){
 const db=new DatabaseSync(file)
 db.exec('CREATE TABLE IF NOT EXISTS board(id TEXT PRIMARY KEY,data TEXT NOT NULL)')
 const put=db.prepare('INSERT INTO board VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),del=db.prepare('DELETE FROM board WHERE id=?')
 const forum=createForum({
  posts:db.prepare('SELECT data FROM board ORDER BY rowid').all().map(r=>JSON.parse(r.data)),
  save:p=>put.run(p.id,JSON.stringify(p)),erase:id=>del.run(id),
  changed:e=>{if(e.event!=='report')io.emit('board',{...e,counts:e.event==='post'||e.event==='remove'?forum.counts():undefined})}
 })
 forum.seed()
 return (socket,user)=>socket.on('board',(q,ack)=>{
  if(typeof ack!=='function')return
  try{ack(forum.handle(user,q))}catch(e){console.error('board',e);ack({error:'服务器出错，请稍后再试'})}
 })
}
