import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-800,800,550,-550,1,6500)
scene.background=new T.Color(0xe6f3ee)
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setPixelRatio(Math.min(devicePixelRatio,2));document.body.append(r.domElement)
const ctl=new OrbitControls(cam,r.domElement)
ctl.enableRotate=true;ctl.maxPolarAngle=1.35;ctl.mouseButtons.RIGHT=T.MOUSE.ROTATE;ctl.mouseButtons.LEFT=T.MOUSE.PAN;ctl.touches.ONE=T.TOUCH.ROTATE
ctl.minZoom=.65;ctl.maxZoom=8
const sun=new T.DirectionalLight(0xfff3dc,2.05);sun.position.set(-500,950,460);scene.add(sun,new T.HemisphereLight(0xffffff,0xbad9e1,1.75))
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-920,right:920,top:900,bottom:-900,near:10,far:2400});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=1;sun.shadow.bias=-.00035
import {buildGaoxin} from './gaoxin.js'
import {makeTour} from './tour.js'
const campus=buildGaoxin(T,scene)
let tour
const $=id=>document.getElementById(id)
let topView=false,show=true
// 与科大虚拟校园相同的观察方向：自东南偏南、仰角 35° 的正轴测
function focus(x=740,z=455,zoom=1){
 ctl.target.set(x-725,0,z-450);cam.position.copy(ctl.target).add(topView?new T.Vector3(0,2400,1):new T.Vector3(1126,1378,1613));cam.zoom=zoom;cam.updateProjectionMatrix();ctl.update();draw()
}
const tags=campus.tags.map(([n,x,z,h,k],i)=>{
 const el=document.createElement('button');el.textContent=n;el.className=k||'';$('labels').append(el);el.onclick=()=>focus(x,z,innerWidth<700?4:2.4)
 return {el,p:new T.Vector3(x-725,h,z-450),i}
})
function draw(){
 $('north').style.transform='rotate('+ctl.getAzimuthalAngle()+'rad)'
 if(tour?.active)return
 r.render(scene,cam)
 const boxes=[]
 for(const {el,p,i} of tags){
 const v=p.clone().project(cam),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const w=el.textContent.length*(innerWidth<700?10:13)/2+12
 el.hidden=!show||y<(innerWidth<700?169:95)||y>innerHeight-64||x<w||x>innerWidth-w||boxes.some(([a,b,c])=>Math.abs(a-x)<c+w&&Math.abs(b-y)<33)
 if(!el.hidden){boxes.push([x,y,w]);el.style.left=x+'px';el.style.top=y+'px'}
 }
}
ctl.addEventListener('change',draw)
function resize(){
 const scale=Math.max(1550/innerWidth,(topView?1160:980)/innerHeight)
 cam.left=-(cam.right=innerWidth*scale/2);cam.bottom=-(cam.top=innerHeight*scale/2)
 cam.updateProjectionMatrix();r.setSize(innerWidth,innerHeight);draw()
}
$('home').onclick=()=>focus()
$('mode').onclick=()=>{topView=!topView;$('mode').textContent=topView?'立体':'俯视';resize();focus()}
$('names').onclick=()=>{show=!show;draw()}
for(const id of ['plus','minus'])$(id).onclick=()=>{cam.zoom=T.MathUtils.clamp(cam.zoom*(id==='plus'?1.4:1/1.4),.65,8);cam.updateProjectionMatrix();draw()}
import {entry} from './entry.js'
window.onresize=resize;resize();focus();entry().then(profile=>{
tour=makeTour({profile,T,scene,r,ctl,campus,focus,resize})
window.onresize=resize;resize();focus()

tour.enter()

})
