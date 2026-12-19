import {joystick} from './joystick.js'
import {looks,shirts} from './entry.js'
import {social} from "./social.js"
import {makeBoard} from "./board.js"
import {nearest} from "./places.js"
export function makeTour({profile,T,scene,r,ctl,campus,focus,resize}){
 const {blocked,floor,tall,kind,cover,canopy,tags,cell:SIZE,cols,rows}=campus
 const at=(x,z)=>Math.round((z+450)/SIZE)*cols+Math.round((x+725)/SIZE)
 // 行走范围与 live.js 的坐标校验一致
 const walkable=i=>{const c=i%cols*SIZE,d=Math.floor(i/cols)*SIZE;return !blocked[i]&&c>=80&&c<=1370&&d>=50&&d<=850}
 const $=s=>document.getElementById(s),mini=$('mini'),ctx=mini.getContext('2d'),canvas=r.domElement
 const camera=new T.PerspectiveCamera(39,1,1,4200),avatar=new T.Group(),target=new T.Vector3()
 const pos=avatar.position
 avatar.scale.setScalar(5.2/26)
 pos.set(780-725,1.2,585-450)
 scene.add(avatar)
 function part(x,y,z,w,h,d,color,round=true){
 const mesh=new T.Mesh(round?new T.SphereGeometry(.5,18,12):new T.BoxGeometry(),new T.MeshStandardMaterial({color}))
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;avatar.add(mesh);return mesh
 }
 const navy=0x18304d,cream=0xfff3cc
 const legs=[-1,1].map(k=>part(k*2.2,4,0,3.7,8,4.1,navy))
 for(const k of [-1,1])part(k*5.1,10,0,3.8,7,4,cream)
 part(0,10,0,11,12,9,0xff501e)
 part(0,18,0,13,13,12,cream)
 part(0,22,0,14,8,14,0x1647c4)
 part(0,21,5,13,1.7,10,0x1647c4)
 part(0,11,-4,8,8,4,0x194bc5,false)
 for(const k of [-1,1])part(k*2.4,17,5.6,1.3,2,1,navy)
 avatar.children[4].material.color.set(shirts[profile.color])
 for(const i of [6,7])avatar.children[i].material.color.set(looks[profile.color])
 const ring=new T.Mesh(new T.RingGeometry(1.8,2.25,40),new T.MeshBasicMaterial({color:0xff4c19,side:T.DoubleSide,depthTest:false}))
 ring.rotation.x=-Math.PI/2;ring.visible=false;ring.renderOrder=10;scene.add(ring)
 const base=document.createElement('canvas');base.width=580;base.height=360
 const map=base.getContext('2d')
 const palette=['#8fbf6f','#6d757a','#f4efe6','#4b9bc4','#bccbd2','#c9685a']
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){map.fillStyle=palette[kind[j*cols+i]];map.fillRect(i,j,1,1)}
 const here=document.createElement('div');here.id='here';document.body.append(here)
 let spot=''
 function pin(){
 const x=(pos.x+725)*.4,y=(pos.z+450)*.4,a=avatar.rotation.y
 ctx.drawImage(base,0,0)
 // 视野扇形
 ctx.fillStyle='#ff471b55';ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,62,-heading-Math.PI/2-.5,-heading-Math.PI/2+.5);ctx.fill()
 // 人物朝向
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI-a);ctx.fillStyle='#ff471b';ctx.strokeStyle='white';ctx.lineWidth=5;ctx.lineJoin='round'
 ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(15,15);ctx.lineTo(0,7);ctx.lineTo(-15,15);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
 ctx.font='bold 30px system-ui';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='white';ctx.fillStyle='#c22d08'
 const ty=y>60?y-30:y+52;ctx.strokeText('我',x,ty);ctx.fillText('我',x,ty)
 const near=nearest(pos.x+725,pos.z+450)
 if(near.name!==spot){spot=near.name;here.textContent='📍 我在'+spot}
 board.tick(pos,camera,near)
 mini.dataset.pos=pos.x.toFixed(1)+','+pos.z.toFixed(1);mini.dataset.view=heading.toFixed(2)+','+pitch.toFixed(2)
 }
 let path=[],heading=.43,pitch=.61,distance=1,active=false,last=0,drag,step=0,reach=1
 const coords=i=>new T.Vector3(i%cols*SIZE-725,floor[i]+.3,Math.floor(i/cols)*SIZE-450)
 function route(x,z,instant=false){
 keys.clear()
 const start=at(pos.x,pos.z)
 const prev=new Int32Array(blocked.length).fill(-1),queue=[start]
 prev[start]=start
 let end=start,best=Infinity
 for(let j=0;j<queue.length;j++){
 const i=queue[j],dx=i%cols*SIZE-x,dz=Math.floor(i/cols)*SIZE-z,dist=dx*dx+dz*dz
 if(dist<best){best=dist;end=i}
 if(best<3.2)break
 for(const k of [i-1,i+1,i-cols,i+cols]){
 if(prev[k]!==-1||!walkable(k))continue
 prev[k]=i;queue.push(k)
 }
 }
 path=[]
 if(instant){
 stop();altitude=vy=0
 pos.copy(coords(end));baseY=pos.y;target.copy(pos);reach=1
 return
 }
 for(let i=end;i!==start;i=prev[i])path.push(coords(i))
 ring.position.copy(coords(end));ring.visible=!!path.length
 }
 mini.onclick=e=>route(e.offsetX/mini.clientWidth*1450,e.offsetY/mini.clientHeight*900)
 const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),-1)
 const keys=new Set()
 let sprint=false,altitude=0,vy=0,baseY=pos.y
 const stick=joystick(()=>{path=[];keys.clear();document.activeElement?.blur()})
 const speed=()=>sprint?33:15
 const dest=document.createElement('select')
 dest.id='dest';dest.ariaLabel='自动寻路'
 dest.add(new Option('自动寻路',''))
 tags.forEach(([name],i)=>dest.add(new Option(i===0?'图书馆 · 图书教育中心':name,String(i))))
 const choice=document.createElement('dialog')
 choice.id='travel'
 choice.style.cssText='border:0;border-radius:22px;padding:22px;color:#154a46;max-width:94vw'
 choice.innerHTML='<h3></h3><form method="dialog"><button value="walk">步行寻路</button> <button class="active" value="jump">快速传送</button> <button value="cancel">取消</button></form>'
 document.body.append(choice)
 choice.onkeydown=e=>e.stopPropagation()
 dest.onchange=()=>{
 if(dest.value==='')return
 const [name,x,z]=tags[Number(dest.value)]
 stop();dest.value='';dest.blur()
 choice.querySelector('h3').textContent='前往'+name
 choice.returnValue='cancel'
 choice.onclose=()=>{
 if(choice.returnValue!=='cancel')route(x,z,choice.returnValue==='jump')
 }
 choice.showModal()
 }
 document.querySelector('nav').append(dest)
 const css=document.createElement('style')
 css.textContent='#dest{display:none}.walk #dest{display:block;background:white;border:none;border-radius:14px;color:#154a46;font-weight:600;padding:7px;width:100px}@media(max-width:700px){.walk #dest{width:87px}}'
 document.head.append(css)

 // 方向键移动，WASD 转动视角
 const turns={KeyA:[1,0],KeyD:[-1,0],KeyW:[0,-1],KeyS:[0,1]}
 const tilt=v=>pitch=T.MathUtils.clamp(v,.16,1.35)
 const bindings={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
 function stop(){stick.reset();sprint=false;keys.clear();drag=null;path=[];ring.visible=false}
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('keydown',e=>{
 if(!active||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){sprint=true;return}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat&&altitude===0)vy=14;return}
 if(e.code==='Escape')return stop()
 if(!bindings[e.code]&&!turns[e.code])return
 e.preventDefault()
 if(e.repeat)return
 keys.add(e.code);if(bindings[e.code])path=[]
 })
 window.addEventListener('keyup',e=>{keys.delete(e.code);sprint=e.shiftKey})
 function steer(dt){
 let x=stick.x,z=stick.z
 for(const code of keys){
 if(turns[code]){heading+=turns[code][0]*dt*1.7;tilt(pitch+turns[code][1]*dt*.9);continue}
 x+=bindings[code][0];z+=bindings[code][1]
 }
 const length=Math.hypot(x,z)
 if(!length)return false
 const angle=heading+Math.atan2(x,z)
 const stride=dt*speed()*Math.min(1,length)
 const dx=Math.sin(angle)*stride,dz=Math.cos(angle)*stride
 const clear=(x,z)=>walkable(at(x,z))
 const oldX=pos.x,oldZ=pos.z
 if(clear(pos.x+dx,pos.z))pos.x+=dx
 if(clear(pos.x,pos.z+dz))pos.z+=dz
 avatar.rotation.y=angle
 return oldX!==pos.x||oldZ!==pos.z
 }
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()})
 canvas.addEventListener('pointerdown',e=>{
 if(!active||drag)return
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:heading,v:pitch}
 })
 canvas.addEventListener('pointermove',e=>{
 if(!active||drag?.id!==e.pointerId)return
 drag.mx=e.clientX;drag.my=e.clientY
 if(Math.hypot(drag.mx-drag.x,drag.my-drag.y)>=5)drag.moving=true
 if(drag.moving){heading=drag.h-(drag.mx-drag.x)*.007;tilt(drag.v+(drag.my-drag.y)*.005)}
 })
 canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null})
 canvas.addEventListener('pointerup',e=>{
 if(!active||drag?.id!==e.pointerId)return
 if(!drag.moving&&e.button===0){
 keys.clear()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const hit=ray.ray.intersectPlane(ground,new T.Vector3())
 if(hit)route(hit.x+725,hit.z+450)
 }
 drag=null
 })
 const zoom=n=>distance=T.MathUtils.clamp(distance*n,.55,6)
 canvas.addEventListener('wheel',e=>{if(active)zoom(Math.exp(e.deltaY*.001))})
 for(const id of ['plus','minus'])$(id).addEventListener('click',e=>{if(active){e.stopImmediatePropagation();zoom(id==='plus'?.8:1.25)}},true)
 const sync=social({profile,T,avatar,scene,campus,camera,stop,target})
 const board=makeBoard({profile,T,campus,socket:sync.socket,stop,go:(x,z)=>{if(!active)enter();route(x,z)}})
 function frame(t){
 if(!active)return
 const dt=Math.min(.06,(t-last)/1000);last=t
 const walking=steer(dt)
 let amount=dt*speed()
 while(path.length&&amount>0){
 const v=path.at(-1).clone().sub(pos).setY(0),len=v.length()
 avatar.rotation.y=Math.atan2(v.x,v.z)
 pos.addScaledVector(v.normalize(),Math.min(len,amount))
 if(len<=amount)path.pop()
 amount-=len
 }
 step+=dt*(sprint?22:14)
 legs.forEach((leg,i)=>leg.rotation.x=(walking||path.length)?Math.sin(step)*(i?1:-1)*.65:0)
 ring.visible=!!path.length
 baseY=T.MathUtils.lerp(baseY,floor[at(pos.x,pos.z)]+.12,1-Math.exp(-dt*22))
 vy-=35*dt;altitude=Math.max(0,altitude+vy*dt)
 if(!altitude)vy=0
 pos.y=baseY+altitude
 avatar.userData.jump=altitude
 mini.dataset.jump=altitude.toFixed(2)
 target.lerp(pos,1-Math.exp(-dt*8))
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 const scale=distance*(camera.aspect<1?1.26:1)
 camera.position.set(Math.sin(heading)*Math.cos(pitch)*83,Math.sin(pitch)*83,Math.cos(heading)*Math.cos(pitch)*83).multiplyScalar(scale).add(target)
 // 镜头被楼体挡住时向人物拉近，避免穿进建筑
 const dx=camera.position.x-target.x,dy=camera.position.y-target.y-3,dz=camera.position.z-target.z
 // 走到食堂檐下：屋面淡出，镜头可以越过它
 const under=cover[at(pos.x,pos.z)]===1,m=canopy.material
 m.opacity=T.MathUtils.lerp(m.opacity,under?.16:1,1-Math.exp(-dt*9))
 if(m.transparent!==m.opacity<.98){m.transparent=!m.transparent;m.depthWrite=!m.transparent;m.needsUpdate=true}
 let free=1
 for(let k=.04;k<=1;k+=.02){const i=at(target.x+dx*k,target.z+dz*k);if(target.y+3+dy*k<(cover[i]&&!under?18:tall[i])+2){free=Math.max(.1,k-.04);break}}
 reach=free<reach?free:T.MathUtils.lerp(reach,free,1-Math.exp(-dt*4))
 camera.position.sub(target).multiplyScalar(reach).add(target);camera.position.y+=3*(1-reach)
 camera.lookAt(target.x,target.y+3,target.z);sync(dt,t);r.render(scene,camera);pin()
 requestAnimationFrame(frame)
 }
 const hint=$('hint').textContent
 function enter(){
 active=true;avatar.visible=true;ctl.enabled=false;mini.style.display='block';document.body.classList.add('walk')
 $('hint').textContent=matchMedia('(pointer:coarse)').matches?'点地行走 · 拖动转视角 · 点小地图导航':'方向键移动 · WASD 或拖动鼠标转视角 · 点地行走 · 滚轮缩放'
 $('walk').textContent='全校地图';target.copy(pos);last=performance.now();requestAnimationFrame(frame)
 }
 $('walk').onclick=()=>{
 if(!active)return enter()
 stop();board.leave();active=false;canopy.material.opacity=1;canopy.material.transparent=false;canopy.material.depthWrite=true;canopy.material.needsUpdate=true;avatar.visible=ring.visible=false;ctl.enabled=true;mini.style.display='none';document.body.classList.remove('walk')
 $('walk').textContent='漫游';$('hint').textContent=hint;resize();focus()
 }
 return {enter,get active(){return active}}
}
