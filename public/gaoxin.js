// 高新校区模型。坐标：x 向东、z 向南，原点在左上角；建筑轮廓与高度按 map.ustc.edu.cn 的轴测图量取。
export const GRID={cell:2.5,cols:581,rows:361}
const GRASS=0,ROAD=1,BUILDING=2,WATER=3,PAVE=4,SPORT=5
export function buildGaoxin(T,scene){
const {cell,cols,rows}=GRID,N=cols*rows
const blocked=new Uint8Array(N),shade=new Uint8Array(N),cover=new Uint8Array(N),floor=new Float32Array(N).fill(.4),tall=new Float32Array(N),kind=new Uint8Array(N)
const OX=725,OZ=450

// ---------- 碰撞网格 ----------
const inside=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)r=!r}return r}
const segT=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b;return Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))}
const segD=(x,z,a,b)=>{const t=segT(x,z,a,b);return Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t)}
const edgeD=(p,x,z)=>p.reduce((m,a,i)=>Math.min(m,segD(x,z,a,p[(i+1)%p.length])),1e9)
function cells(pts,pad,fn){
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),lo=(v,n)=>Math.max(0,Math.min(n,v))
 for(let j=lo(Math.floor((Math.min(...zs)-pad)/cell),rows-1);j<=lo(Math.ceil((Math.max(...zs)+pad)/cell),rows-1);j++)
 for(let i=lo(Math.floor((Math.min(...xs)-pad)/cell),cols-1);i<=lo(Math.ceil((Math.max(...xs)+pad)/cell),cols-1);i++)fn(j*cols+i,i*cell,j*cell)
}
// 铺面高于草地时同步抬高站立面，人物不会陷进跑道和草皮
const paint=(p,k,y=0)=>cells(p,2,(i,x,z)=>{if(inside(p,x,z))kind[i]=k;if(inside(p,x,z)||edgeD(p,x,z)<2)floor[i]=Math.max(floor[i],y)})
function solidArea(p,h,holes=[]){
 cells(p,2,(i,x,z)=>{
  if(!inside(p,x,z)&&edgeD(p,x,z)>1.7)return
  if(holes.some(q=>inside(q,x,z)&&edgeD(q,x,z)>1.7))return
  blocked[i]=1;tall[i]=Math.max(tall[i],h);if(inside(p,x,z))kind[i]=BUILDING
 })
}

// ---------- 几何：纯色合并为一个网格，立面按贴图分组 ----------
const solid={pos:[],nor:[],rgb:[]},roofTop={pos:[],nor:[],rgb:[]};let col=solid
const tex=new Map(),C=new T.Color()
function tri(g,a,b,c,n){for(const p of [a,b,c]){g.pos.push(p[0]-OX,p[1],p[2]-OZ);g.nor.push(...n)}}
function normal(a,b,c){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)}
function face(c,...p){C.set(c);const n=normal(p[0],p[1],p[2]);for(let i=2;i<p.length;i++){tri(col,p[0],p[i-1],p[i],n);for(let k=0;k<3;k++)col.rgb.push(C.r,C.g,C.b)}}
function texFace(name,p,uv){
 if(!tex.has(name))tex.set(name,{pos:[],nor:[],uv:[]})
 const g=tex.get(name),n=normal(p[0],p[1],p[2])
 tri(g,p[0],p[1],p[2],n);tri(g,p[0],p[2],p[3],n);for(const i of [0,1,2,0,2,3])g.uv.push(...uv[i])
}
const area=p=>p.reduce((s,[a,b],i)=>{const [c,d]=p[(i+1)%p.length];return s+a*d-c*b},0)
function cap(p,y,c,holes=[]){
 const v=q=>q.map(([a,b])=>new T.Vector2(a,b)),all=[p,...holes].flat()
 for(const [a,b,d] of T.ShapeUtils.triangulateShape(v(p),holes.map(v))){
  let t=[all[a],all[b],all[d]];if(area(t)>0)t.reverse()
  face(c,...t.map(([x,z])=>[x,y,z]))
 }
}
// 朝外的一圈墙；w 为颜色、贴图名，或按边给出的数组
function walls(p,y0,y1,w,inner=false){
 const flip=(area(p)>0)===inner
 p.forEach((a,i)=>{
  const b=p[(i+1)%p.length],m=Array.isArray(w)?w[i%w.length]:w,[s,e]=flip?[a,b]:[b,a]
  const q=[[s[0],y0,s[1]],[e[0],y0,e[1]],[e[0],y1,e[1]],[s[0],y1,s[1]]]
  if(typeof m==='number')return face(m,...q)
  const [tw,th]=FACADE[m].size,len=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.round(len/tw)),k=Math.max(1,Math.round((y1-y0)/th))
  texFace(m,q,[[0,0],[n,0],[n,k],[0,k]])
 })
}
const prism=(p,y0,y1,c,top=c)=>{walls(p,y0,y1,c);cap(p,y1,top)}
const R=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
const box=(x,z,w,d,y,h,c,top)=>prism(R(x-w/2,z-d/2,x+w/2,z+d/2),y,y+h,c,top)
const disc=(x,z,r,n=28,rz=r)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*rz])
const strip=(a,b,w)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[1]-a[1])/l*w/2,v=-(b[0]-a[0])/l*w/2;return [[a[0]+u,a[1]+v],[b[0]+u,b[1]+v],[b[0]-u,b[1]-v],[a[0]-u,a[1]-v]]}
const bar=(a,b,w,y,h,c)=>prism(strip(a,b,w),y,y+h,c)
const smooth=(pts,step=7,closed=false)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[2]||0,p[1])),closed,'centripetal');return c.getSpacedPoints(Math.max(2,Math.ceil(c.getLength()/step))).map(v=>[v.x,v.z,v.y])}
// 连续带状面：左右边点共用，转弯处不会裂开或重叠
function sides(pts,w){
 return pts.map((p,i)=>{
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=-(b[1]-a[1])/l*w/2,v=(b[0]-a[0])/l*w/2
  return [[p[0]+u,p[1]+v],[p[0]-u,p[1]-v]]
 })
}
function ribbon(pts,w,y,c,k){
 const s=sides(pts,w)
 for(let i=1;i<pts.length;i++){
  const [a,b]=s[i-1],[d,e]=s[i]
  face(c,[a[0],y,a[1]],[d[0],y,d[1]],[e[0],y,e[1]],[b[0],y,b[1]])
  if(k!==undefined)cells([a,b,d,e],2,(n,x,z)=>{if(segD(x,z,pts[i-1],pts[i])<=w/2&&kind[n]!==BUILDING)kind[n]=k})
 }
}
// 桥面与廊桥。walk=true 时按桥面插值写入地面高度；否则从桥下通行，只有桥墩挡路。
function deck(pts,w,{thick=1.2,c=0xe9ebe8,rail=1.5,walk=false,pier=0,edge=0xffffff}={}){
 const s=sides(pts,w)
 for(let i=1;i<pts.length;i++){
  const y0=pts[i-1][2],y1=pts[i][2],[a,b]=s[i-1],[d,e]=s[i],P=(q,y)=>[q[0],y,q[1]]
  face(c,P(a,y0),P(d,y1),P(e,y1),P(b,y0))
  face(0xb9bfc0,P(b,y0-thick),P(e,y1-thick),P(d,y1-thick),P(a,y0-thick))
  for(const [m,n] of [[a,d],[e,b]]){
   const [ya,yb]=m===a?[y0,y1]:[y1,y0]
   face(edge,P(m,ya-thick),P(n,yb-thick),P(n,yb+rail),P(m,ya+rail));face(edge,P(m,ya+rail),P(n,yb+rail),P(n,yb-thick),P(m,ya-thick))
  }
  cells([a,b,d,e],7,(n,x,z)=>{if(segD(x,z,pts[i-1],pts[i])<w/2+5)shade[n]=1})
  if(walk)cells([a,b,d,e],2,(n,x,z)=>{
   const off=segD(x,z,pts[i-1],pts[i]),y=y0+(y1-y0)*segT(x,z,pts[i-1],pts[i])
   if(off>w/2-1.6){if(y>.9&&off<w/2+2&&kind[n]!==PAVE)blocked[n]=1;return} // 栏杆
   blocked[n]=0;kind[n]=PAVE;floor[n]=Math.max(.4,y0+(y1-y0)*segT(x,z,pts[i-1],pts[i]))
  })
 }
 if(pier)for(let i=pier;i<pts.length-1;i+=pier){
  const [x,z,y]=pts[i],n=Math.round(z/cell)*cols+Math.round(x/cell)
  if(blocked[n]||kind[n]===ROAD)continue
  prism(disc(x,z,1.1,10),0,y-thick,0xd8dcda);solidArea(disc(x,z,1.1,10),0);kind[n]=PAVE
 }
}

// ---------- 立面贴图 ----------
const FACADE={
 brick:{size:[10,8],draw(g){g('#a9452f',0,0,128,128);for(const x of [10,52,94]){g('#26435f',x,34,16,72);g('#5f8fb5',x+3,38,5,64);g('#7f3021',x+20,0,4,128)}g('#d9c9bd',0,0,128,5)}},
 brickLine:{size:[12,7],draw(g){g('#a3412d',0,0,128,128);for(let x=4;x<128;x+=16)g('#5d2519',x,30,7,80);for(const x of [24,88])g('#4d83ad',x,36,12,70);g('#f3f1ec',0,0,128,16)}},
 fins:{size:[12,46],draw(g){g('#a3412d',0,0,128,128);for(const x of [6,70]){g('#cfcabf',x,4,34,120);g('#8f8a82',x+30,4,5,120);g('#33536f',x+42,8,8,112)}}},
 admin:{size:[8,12],draw(g){g('#612a2b',0,0,128,128);for(let x=0;x<128;x+=32){g('#8a3b39',x,0,12,128);g('#38628c',x+18,6,7,116)}g('#4b2022',0,0,128,4)}},
 xzRed:{size:[6,6],draw(g){g('#b92f36',0,0,128,128);for(let i=0;i<128;i+=32){g('#8f1f29',i,0,6,128);g('#d4555a',i+6,0,4,128);g('#9c2530',0,i,128,5)}}},
 xzWhite:{size:[9,8],draw(g){g('#f4f5f3',0,0,128,128);g('#c9d0d4',18,20,92,88);g('#2d5f93',26,30,76,70);g('#6fa3cf',26,30,30,70);g('#dfe4e6',0,112,128,16)}},
 glassTower:{size:[14,9],draw(g){g('#a3bfd8',0,0,128,128);for(let y=0;y<128;y+=32){g('#bcd2e5',0,y,128,4);for(let x=0;x<128;x+=32)g('#94b2cd',x+(y/32%2)*16,y,2,32)}g('#4d7398',14,74,44,6);g('#4d7398',72,74,40,6)}},
 atrium:{size:[8,8],draw(g){g('#8d2233',0,0,128,128);for(const x of [10,74])for(const y of [12,76]){g('#34445d',x,y,44,42);g('#6583a3',x+4,y+4,14,34)}}},
 libFin:{size:[8,20],draw(g){g('#8c1c29',0,0,128,128);for(let x=0;x<128;x+=16){g('#6a121d',x,0,5,128);g('#a82c38',x+5,0,3,128)}}},
 louver:{size:[6,22],draw(g){g('#c9cfcf',0,0,128,128);for(let x=0;x<128;x+=16){g('#f4f6f4',x,0,8,128);g('#8d989c',x+12,0,4,128)}g('#23313d',0,112,128,16)}},
 dormBalcony:{size:[12,6],draw(g){g('#4a3a33',0,0,128,128);g('#c8702f',12,26,20,60);g('#c8702f',76,26,20,60);g('#7c4e36',36,26,20,60);g('#e3dfd6',60,0,8,128);g('#e9e6de',0,78,128,50);g('#cfcac0',0,116,128,12)}},
 dormSide:{size:[14,6],draw(g){g('#eceef0',0,0,128,128);g('#2e5fa3',44,0,40,128);g('#547fba',48,10,14,108);g('#c8cdd2',0,0,128,8)}},
 dormHigh:{size:[11,6],draw(g){g('#ded8cc',0,0,128,128);g('#5b4034',12,18,46,84);g('#a65a35',16,40,16,60);g('#8fb7cc',70,24,36,66);g('#f1ede4',8,84,54,26);g('#bdb5a7',0,0,6,128);g('#bdb5a7',62,0,4,128)}},
 dormCurve:{size:[9,6],draw(g){g('#4b5a69',0,0,128,128);g('#4f8dc4',10,40,42,42);g('#77736d',66,40,48,42);g('#f3f4f3',0,78,128,50);g('#d5d9da',0,118,128,10);g('#e8eaea',56,0,8,128)}},
 hotel:{size:[9,7],draw(g){g('#b3472c',0,0,128,128);for(const x of [14,74]){g('#27374c',x,30,30,62);g('#59789a',x+4,34,9,54)}g('#96381f',0,0,128,5)}},
 hotelFrame:{size:[9,7],draw(g){g('#f3f2ee',0,0,128,128);g('#2b3d52',16,20,96,86);g('#6a8fae',20,24,32,78);g('#f3f2ee',60,20,8,86)}},
 glass:{size:[8,9],draw(g){g('#4e8fbe',0,0,128,128);for(let x=0;x<128;x+=32)g('#d7e3ea',x,0,5,128);g('#d7e3ea',0,0,128,6);g('#7db4d8',10,14,16,104);g('#3a75a4',74,14,20,104)}},
 base:{size:[9,10],draw(g){g('#b9bdbc',0,0,128,128);g('#3f6b8c',14,18,40,92);g('#3f6b8c',74,18,40,92);g('#6f9dbb',18,22,12,84)}},
 pv:{size:[9,9],draw(g){g('#1d2c50',0,0,128,128);for(let i=0;i<128;i+=32){g('#5c6f9c',i,0,3,128);g('#5c6f9c',0,i,128,3)}g('#dde3ea',0,0,128,7)}},
 gymWall:{size:[9,32],draw(g){g('#8a3a30',0,0,128,128);for(const x of [8,72]){g('#2f5d6c',x,8,30,112);g('#5d9aa8',x+4,8,9,112);g('#a84c3d',x+34,0,12,128)}}},
 wood:{size:[7,16],draw(g){g('#8f4133',0,0,128,128);for(let x=0;x<128;x+=16)g('#6d2d24',x,0,6,128)}}
}
function pixels(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d')
 draw((f,...r)=>{x.fillStyle=f;x.fillRect(...r)},x)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
}

// ---------- 楼体 ----------
const white=0xf1f3f1,roofs=0xe4e8e8
function build(p,h,wall,{y=0,roof=roofs,holes=[],rim=white,court=0x9aa39c,rimH=1.8,hole='brick'}={}){
 walls(p,y,h,wall);cap(p,h,roof,holes)
 for(const q of holes){walls(q,.5,h,hole,true);cap(q,.5,court)}
 if(rimH)for(const q of [p,...holes])q.forEach((a,i)=>bar(a,q[(i+1)%q.length],1.8,h,rimH,rim))
 solidArea(p,h+rimH,holes)
}
const pv=(x0,z0,x1,z1,y)=>{
 const t=1.1;prism(R(x0,z0,x1,z1),y,y+t-.1,0x8f99a3)
 texFace('pv',[[x0,y+t,z1],[x1,y+t,z1],[x1,y+t,z0],[x0,y+t,z0]],[[0,0],[Math.round((x1-x0)/8)||1,0],[Math.round((x1-x0)/8)||1,Math.round((z1-z0)/8)||1],[0,Math.round((z1-z0)/8)||1]])
}
const hut=(x,z,w,d,y,h=5)=>box(x,z,w,d,y,h,0xdfe4e6,0xf4f6f5)

// ---------- 地面 ----------
const grass=0x5b9440,lawn=0x6fa84b,asphalt=0x555b60,brickPave=0xa9665a,blue=0x7896ad,stone=0xcfd3ce
prism(R(8,-12,1438,900),-14,-.1,0x49703c,grass)
cap(R(8,-12,1438,900),0,grass)
const area2=(p,y,c,k)=>{cap(p,y,c);if(k!==undefined)paint(p,k,y)}
const road=(pts,w=15,mark=true)=>{
 const s=smooth(pts,6);ribbon(s,w+2.4,.22,0xc4c9c5,ROAD);ribbon(s,w,.3,asphalt,ROAD)
 if(mark)for(let i=1;i<s.length-1;i+=2)ribbon([s[i],s[i+1]],.7,.38,0xe2c667)
}
const walk=(pts,w=5,c=blue,y=.16)=>ribbon(smooth(pts,6),w,y,c,PAVE)
// 校外道路
for(const [p,w] of [[[[8,6],[1438,6]],24],[[[8,884],[1438,884]],22],[[[28,-12],[33,400],[66,900]],24],[[[1422,-12],[1422,900]],22]]){
 const s=smooth(p,20);ribbon(s,w+7,.1,0xc9cdca,ROAD);ribbon(s,w,.18,asphalt,ROAD);ribbon(s,1.2,.26,0x6da04c)
 for(const k of [-.28,.28])for(let i=1;i<s.length-1;i+=2)ribbon(sides(s,w*k*2).map(q=>q[0]).slice(i,i+2),.8,.27,0xf2f2ee)
}
// 南北中轴、信智楼东广场、学科楼铺装
area2(R(656,56,750,302),.12,blue,PAVE);area2(R(674,58,732,296),.2,lawn,GRASS);area2(R(680,160,724,202),.3,0x8fb0c4,PAVE);area2(R(690,200,716,222),.34,stone,PAVE)
area2(R(738,566,802,822),.12,blue,PAVE);area2([...disc(768,604,20,24).filter(p=>p[1]<604.1),...disc(768,800,20,24).filter(p=>p[1]>799.9)],.18,brickPave,PAVE);area2(R(752,604,784,692),.24,lawn,GRASS);area2(R(752,706,784,800),.24,lawn,GRASS)
area2(R(736,549,792,572),.2,stone,PAVE)
area2([[1207,400],[1240,330],[1268,330],[1268,612],[1240,612],[1240,545],[1207,510]],.12,0xd9cdbf,PAVE)
for(const p of [[[1214,424],[1256,424],[1256,520],[1214,520]],[[1214,434],[1246,434],[1246,510],[1214,510]]])p.slice(0,3).forEach((a,i)=>ribbon([a,p[i+1]],1.3,.2,0x3a3c3e))
area2(R(1268,438,1326,492),.14,stone,PAVE)
for(const p of [R(1312,86,1350,200),R(1316,650,1345,780),R(966,86,984,108),R(1206,290,1224,312),R(842,60,876,132)])area2(p,.14,brickPave,PAVE)
area2(R(1200,96,1242,196),.12,0xb7bfb4,PAVE)
// 人行道与环路
for(const p of [[[160,84],[560,84]],[[93,130],[93,560],[108,650],[116,760],[132,840]],[[1100,324],[1320,331]],[[1317,340],[1317,600]],[[190,831],[690,831]],[[830,831],[1330,831]],[[920,300],[1200,306]]])walk(p,6,brickPave)
road([[150,71],[560,70],[592,66],[622,50],[700,48],[860,49],[890,60],[930,72],[1280,72],[1325,78],[1354,102],[1363,150],[1363,265],[1346,300],[1334,335],[1333,600],[1352,630],[1370,690],[1370,800],[1352,835],[1300,845],[870,845],[825,830],[790,821],[740,821],[700,838],[660,845],[205,845],[168,830],[153,765],[145,674],[131,615],[116,520],[108,430],[108,140],[118,95],[150,71]])
road([[492,310],[600,310],[1000,311],[1180,319],[1334,324]],14)
road([[495,82],[503,180],[499,250],[490,310],[474,338],[490,385],[502,450],[494,520],[506,575],[552,640],[580,672],[640,680],[742,684]],12)
road([[645,312],[638,350],[637,468],[648,491],[678,493],[690,508],[691,556],[704,577],[740,582]],12)
road([[948,614],[1100,616],[1210,606],[1334,603]],12)
road([[1276,322],[1276,438]],9);road([[1276,492],[1276,604]],9)
road([[1326,465],[1412,465]],18);road([[58,388],[108,388]],16);road([[554,28],[554,70]],20);road([[893,28],[893,62]],18);road([[768,821],[768,872]],18)
road([[150,733],[290,733],[385,743],[555,743],[569,765],[570,844]],10,false)
road([[337,78],[338,320],[350,360],[378,384],[386,460],[372,486],[300,492],[262,486]],8,false)
road([[780,208],[756,236],[756,310]],8,false);road([[890,290],[1000,290]],7,false)
for(const [x,z] of [[592,756],[612,756],[1342,355],[1362,355],[1342,546],[1362,546]]){area2(R(x,z,x+14,z+(x<700?66:40)),.32,asphalt,ROAD);for(let i=3;i<(x<700?66:40);i+=6)ribbon([[x+1,z+i],[x+13,z+i]],.5,.4,0xf0f0ec)}
// 花园小径
for(const p of [[[490,92],[512,122],[533,152],[552,180],[562,205],[552,232],[524,272]],[[528,155],[540,180],[545,210],[538,245]],[[656,180],[637,190],[610,180],[588,155],[576,125]],[[637,190],[640,245]],[[504,322],[497,372],[512,440],[524,492],[530,512]],[[522,330],[526,380],[543,440]],[[545,560],[575,562],[605,590],[622,630],[642,662]],[[560,600],[575,628],[602,640]],[[734,600],[734,662],[660,668]],[[928,322],[937,380],[929,470],[933,572]],[[937,380],[958,330]],[[940,490],[975,524],[1005,570],[1022,606]],[[985,322],[1000,360],[985,382],[955,392]],[[800,573],[930,574],[1020,588]],[[158,735],[200,700],[186,675]],[[196,740],[205,756],[222,775],[240,812],[255,838]],[[200,756],[160,790]],[[270,760],[240,775]]])walk(p,5)
walk([[212,560],[255,557],[276,549],[292,562],[300,588],[330,590]],9);walk([[245,440],[245,556],[240,600]],9);walk([[384,690],[372,710],[374,770]],8)
// 穿过食堂通道，连接宿舍区与赵九章路
walk([[330,590],[366,585],[405,570],[438,561]],7);walk([[460,561],[478,561],[494,558]],7)
// 宿舍区圆形庭院
for(const [r,c] of [[20,stone],[15,0x86acc2],[9,white]])area2(disc(278,580,r),.2+(20-r)*.01,c,PAVE)

// ---------- 永怀湖与水景 ----------
const water=0x3f87ad
function pool(p,c=water,rim=true){
 if(rim)p.forEach((a,i)=>ribbon([a,p[(i+1)%p.length]],2.6,.18,0xaeb7a6))
 cap(p,.26,c);cells(p,2,(i,x,z)=>{if(inside(p,x,z)||edgeD(p,x,z)<1.4){blocked[i]=1;if(inside(p,x,z))kind[i]=WATER}})
}
const bank=p=>smooth(p,7,true).slice(0,-1).map(([x,z])=>[x,z])
pool(bank([[543,98],[541,135],[559,170],[576,205],[573,240],[553,265],[548,290],[565,297],[588,290],[600,264],[621,240],[625,224],[612,195],[590,168],[575,142],[565,120],[555,98]]))
pool(bank([[550,324],[538,345],[538,375],[547,398],[549,430],[545,460],[540,490],[543,515],[562,540],[592,553],[615,585],[627,612],[631,640],[646,655],[672,662],[720,659],[728,643],[720,629],[662,621],[655,590],[650,560],[640,538],[622,512],[610,490],[606,465],[612,435],[611,398],[601,362],[590,337],[575,324]]))
pool([[958,425],[972,430],[985,455],[993,500],[976,510],[960,500]]);pool([[1098,552],[1202,552],[1202,571],[1102,562]],0x2f7580);pool(R(924,292,978,299),0x78a6c2)
pool(R(842,157,866,196),0x6f9fc0)
// 湖上白桥：两端落到岸上，桥面高度连续
deck(smooth([[512,525,.4],[528,523,1.4],[546,520,3.6],[575,515,4.2],[604,505,3.2],[620,499,1.2],[632,494,.4]],4),13,{walk:true,thick:1.1})

// ---------- 体育区 ----------
const oval=(rx,c,y,k)=>area2([...Array.from({length:25},(_,i)=>[243-Math.cos(i/24*Math.PI)*rx,163-Math.sin(i/24*Math.PI)*rx]),...Array.from({length:25},(_,i)=>[243+Math.cos(i/24*Math.PI)*rx,305+Math.sin(i/24*Math.PI)*rx])],y,c,k)
oval(76,0xb5473b,.14,SPORT);for(let i=0;i<8;i++){oval(74-i*2.2,0xf0d9d2,.16+i*.04);oval(73.6-i*2.2,0xb5473b,.18+i*.04)}
area2(R(187,145,301,323),.54,0x3f9a48,SPORT);for(let i=0;i<9;i++)area2(R(187,145+i*19.8,301,154.9+i*19.8),.58,0x55b054)
const line=(p,c=0xf3f6f1,y=.64,w=.8)=>p.slice(1).forEach((b,i)=>ribbon([p[i],b],w,y,c)),frame=(x0,z0,x1,z1,...o)=>line([...R(x0,z0,x1,z1),[x0,z0]],...o)
frame(191,148,298,320);frame(213,148,277,173);frame(230,148,259,157);frame(213,295,277,320);frame(230,311,259,320);line([[191,234],[298,234]]);line([...disc(244,234,15),[259,234]])
for(const k of [-1,1])area2([[243+k*11,120],[243+k*45,138],[243+k*9,138]],.54,0x2f7d40)
// 看台
for(let i=0;i<5;i++)prism(R(146+i*4,135,150+i*4,330),0,11-i*2,i%2?0xb9c0c2:0xc0554a);solidArea(R(142,133,166,332),12)
prism(R(138,130,152,334),15,16.2,0xdde2e3);for(let z=134;z<334;z+=22)box(141,z,1.2,1.2,0,15,white)
hut(152,122,18,12,0,8);solidArea(R(143,116,161,128),8)
// 球场
function court(x0,z0,x1,z1,c,type){
 area2(R(x0,z0,x1,z1),.3,c,SPORT);frame(x0+1.5,z0+1.5,x1-1.5,z1-1.5,0xf3f6f1,.36,.6);line([[x0+1.5,(z0+z1)/2],[x1-1.5,(z0+z1)/2]],0xf3f6f1,.36,.6)
 const m=(x0+x1)/2,q=(z0+z1)/2
 if(type==='b'){line([...disc(m,q,3.4,16),[m+3.4,q]],0xf3f6f1,.36,.5);for(const [z,k] of [[z0+3,1],[z1-3,-1]]){box(m,z,.5,.5,.3,7,0x46555e);cells(disc(m,z,1,8),0,i=>blocked[i]=1);box(m,z+k*.8,4,.3,6,2.6,white)}}
 else{cells([[x0+1.5,q],[x1-1.5,q]],.1,(i,x,z)=>{if(Math.abs(z-q)<1.3)blocked[i]=1});for(const k of [x0+1.5,m,x1-1.5])box(k,q,k===m?x1-x0-3:.4,.25,.3,k===m?1.9:2.4,k===m?0xdfe6e2:0x46555e)}
}
area2(R(384,757,487,812),.22,0x24628f,SPORT);for(let i=0;i<4;i++)court(389+i*24.4,762,411+i*24.4,806,0x3f93d8,'b')
area2(R(488,757,548,820),.22,0xb35242,SPORT);court(494,768,512,810,0x2f9b7e);court(524,768,542,810,0x2f9b7e)
area2(R(124,424,172,520),.2,0xb35242,SPORT);court(128,428,168,448,0x2f9b7e);court(130,456,148,490,0x2f9b7e);court(152,456,170,490,0x2f9b7e)
area2(R(212,384,262,416),.2,0x24628f,SPORT);court(214,386,236,414,0x3f93d8,'b');court(238,386,260,414,0x3f93d8,'b')
// 体育馆：红色格栅馆身、东侧弧墙、橙色拱形屋面
const arc=smooth([[476,138],[488,165],[494,205],[489,245],[474,282]],8).map(([x,z])=>[x,z])
build([[370,138],...arc,[370,282]],31,'gymWall',{roof:0xd9dfe0})
walls(R(372,142,476,249),31,39,['glass',0xe9edee,'glass',0xe9edee])
for(const x of [386,410,434,458])hut(x,262,5,5,31,3)
{
 const n=20,vault=[],uv=[],idx=[],y=u=>39.4+9*(1-(u*2-1)**2)
 for(let i=0;i<=n;i++)for(const v of [0,1]){vault.push(369+i/n*110-OX,y(i/n),140+v*112-OZ);uv.push(i/n,1-v);if(i<n&&!v){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vault,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const map=pixels(1024,(f,x)=>{
  f('#f0a56c',0,0,1024,1024);x.fillStyle='#5b8fc4'
  for(const [a,b] of [[7,2],[7,3],[5,4],[6,4],[7,4],[4,5],[5,5],[7,5],[3,6],[4,6],[6,6],[7,6],[8,6],[3,7],[5,7],[6,7],[7,7],[4,8],[6,8],[5,3]]){const X=a*72+110+(b%2)*36,Y=b*62+150;x.beginPath();x.moveTo(X,Y-60);x.lineTo(X+68,Y);x.lineTo(X,Y+60);x.lineTo(X-68,Y);x.fill()}
  x.strokeStyle='#fff1df';x.lineWidth=5;for(let i=-1024;i<2048;i+=72){x.beginPath();x.moveTo(i,0);x.lineTo(i+1180,1024);x.moveTo(i,0);x.lineTo(i-1180,1024);x.stroke()}
  x.lineWidth=26;x.strokeStyle='#ffffff';x.strokeRect(0,0,1024,1024)
 })
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;scene.add(m)
 for(const z of [142,249])for(let i=0;i<n;i++){const a=372+i/n*104,b=372+(i+1)/n*104,q=[[a,39,z],[b,39,z],[b,y((i+1)/n),z],[a,y(i/n),z]];face(0x2f6aa5,...(z>200?q:q.reverse()))}
 solidArea(R(370,140,478,251),48)
}

// ---------- 图书教育中心 ----------
const podium=20
build([[661,373],[716,373],[716,371],[919,371],[919,549],[716,549],[716,478],[661,478]],podium,'libFin',{roof:0x6f8c3c,rim:0xa32a35,holes:[R(757,430,871,496)],hole:'louver',court:0x6a9a46})
for(const [a,b] of [[774,806],[822,863],[874,905]]){prism(R(a,386,b,398),podium,podium+.5,0x8c1c29,0x4b1a24);for(let x=a+3;x<b;x+=5)box(x,392,1,12,podium+.5,.7,0xb5323f)}
// 屋顶花园白色步道与圆环
for(const p of [[[760,388],[766,408],[785,414],[800,410],[815,416],[850,410],[885,404],[893,420],[889,440]],[[880,478],[893,505],[905,525]],[[762,506],[800,501],[880,503],[898,506]],[[728,480],[728,512],[722,528]]])ribbon(smooth(p,5),6,podium+.35,white)
cap(disc(890,460,19),podium+.5,white);cap(disc(890,460,12),podium+.7,0x8c1c29);walls(disc(890,460,12),podium,podium+2.2,white);walls(disc(890,460,12),podium,podium+2.2,white,true)
for(const p of [[[768,440],[790,470],[800,492]],[[800,460],[830,450],[865,470]]])walk(p,4,stone,.6)
// 南侧白色展厅
walls(R(750,516,886,556),0,27,['louver','louver','louver','louver']);cap(R(750,516,886,556),27,white);for(let i=0;i<3;i++)pv(762,520+i*11,876,528+i*11,27);solidArea(R(750,516,886,556),28)
// 塔楼：架空层、玻璃幕墙、中庭与屋顶构架
const TW=[661,373,758,475],tower=R(...TW),top=105,atr=R(677,405,744,446)
for(const x of [664,683,702,721,740,755])for(const z of [376,472])box(x,z,1.6,1.6,podium,6,white)
prism(R(667,379,752,469),podium,26,0x5c2028)
walls(tower,26,top,'glassTower');face(0xdfe6ea,[661,26,373],[758,26,373],[758,26,475],[661,26,475])
cap(tower,97,0xdde2e2,[atr]);walls(tower,97,top,0xe9eeef,true);walls(atr,52,97,'atrium',true);cap(atr,52,0xa3242f)
tower.forEach((a,i)=>bar(a,tower[(i+1)%4],2.2,top-.5,2,white));atr.forEach((a,i)=>bar(a,atr[(i+1)%4],1.6,97,2,white))
const inner=R(674,386,745,462);inner.forEach((a,i)=>bar(a,inner[(i+1)%4],1.8,top-.5,1.8,white))
for(let x=674;x<=746;x+=11.8){bar([x,373],[x,386],1.4,top-.3,1.4,white);bar([x,462],[x,475],1.4,top-.3,1.4,white)}
for(let z=386;z<=463;z+=12.6){bar([661,z],[674,z],1.4,top-.3,1.4,white);bar([745,z],[758,z],1.4,top-.3,1.4,white)}
for(const p of inner)box(p[0],p[1],1.6,1.6,97,7.5,white)
hut(690,392,18,9,97,5);solidArea(tower,top+2)
// 东立面错落的白色空中平台
{const z0=405;face(0x8c1c29,[758.4,26,z0+12],[758.4,26,z0],[758.4,top-12,z0],[758.4,top-12,z0+12]);for(let y=30;y<top-14;y+=9)box(760.5,z0+6,5,10,y,1.6,white)}

// ---------- 学科楼 ----------
// 1 号
build(R(1043,93,1238,126),28,'brick');pv(1056,98,1088,106,28);pv(1056,109,1088,117,28);pv(1092,109,1124,117,28);pv(1162,109,1196,117,28);pv(1199,109,1231,117,28);hut(1146,108,6,10,28)
build(R(1242,93,1308,126),30,[0x983c2b,0xa4432f,0xa4432f,0x983c2b]);hut(1280,106,16,11,30)
build(R(1078,174,1203,279),34,['brick','brick','brick','brick'],{holes:[R(1098,203,1180,249)]});walls(R(1077.6,173.6,1203.4,279.4),0,13,'glass')
pv(1128,193,1160,200,34);for(let i=0;i<3;i++)pv(1081,212+i*13,1096,222+i*13,34);pv(1138,254,1170,262,34);pv(1122,267,1155,275,34);pv(1158,267,1190,275,34);hut(1118,181,36,9,34,6);hut(1104,260,14,8,34);hut(1190,246,6,10,34)
build(R(1237,197,1312,290),40,[0x983c2b,0x9c3e2c,0xa4432f,0x983c2b]);walls(R(1236.6,196.6,1312.4,290.4),0,12,'base');for(let x=1250;x<1285;x+=8)bar([x,290.6],[x+3,292],1,12,24,0xd8d2c6)
for(const x of [1250,1259,1275,1284]){prism(disc(x,227,3.8,14),40,46,0x9aa5a6);prism(disc(x,227,2.2,12),46,46.6,0x4b5658)}hut(1298,204,16,8,40)
// 2 号
build(R(1128,637,1238,680),44,['brickLine',0xdcdcd6,'brickLine',0xdcdcd6]);hut(1142,668,14,8,44);hut(1222,654,9,9,44)
build([[1238,657],[1253,657],[1253,637],[1313,637],[1313,788],[1217,788],[1217,754],[1268,754],[1268,680],[1238,680]],44,['brick','brick','brick',0xa4432f,'fins','fins','brick','brick','brick','brick'])
hut(1300,742,14,10,44);hut(1284,650,12,8,44)
build(R(1096,698,1193,737),32,['brickLine',0xdcdcd6,'brickLine',0xdcdcd6]);pv(1100,724,1142,734,32);pv(1146,724,1188,734,32);hut(1172,706,12,9,32)
build(R(1073,770,1194,801),38,['brick',0x9c3e2c,'brick',0x9c3e2c]);pv(1096,790,1130,798,38);pv(1134,790,1168,798,38);hut(1168,777,10,9,38);walls(R(1072.6,769.6,1194.4,801.4),0,9,'base')
prism(R(1140,801.5,1146,802.2),0,38,0x35516e)
for(let i=0;i<2;i++){pv(1222,802+i*15,1305,811+i*15,3);for(let x=1226;x<1305;x+=15)box(x,806+i*15,.6,.6,0,3,0x8b949a)}pv(1130,815,1190,824,3);cells(R(1222,802,1305,826),0,i=>blocked[i]=1);cells(R(1130,815,1190,824),0,i=>blocked[i]=1)
// 3 号
build([[817,635],[948,635],[948,688],[977,683],[977,721],[940,726],[856,739],[817,739]],28,['brickLine','brickLine','brick','brick','brick','brick','brick','brick'],{holes:[R(852,669,922,699)]})
build([[846,763],[831,763],[831,799],[977,799],[977,728],[942,731],[942,763],[856,763],[856,739],[846,739]],28,['brick','brick','brickLine','brick','brick','brick','brick','brick','brick','brick'])
pv(862,704,900,712,28);pv(862,716,900,724,28);for(const [x,z] of [[846,645],[926,648],[836,726],[846,772],[948,768],[966,744]])hut(x,z,9,7,28)
build(disc(970,653,16.5),13,'glass',{roof:0xd5dcde})

// ---------- 信智楼：折线形红色格栅 + 白色折窗 ----------
build([[1080,370],[1205,359],[1207,359],[1207,533],[1085,520],[1089,491],[1180,505],[1180,392],[1092,402]],55,['xzRed','xzRed','xzRed','xzRed','xzRed','xzWhite','xzWhite','xzWhite','xzWhite'],{rim:0xc53a42,rimH:2.4})
build([[1068,512],[1085,520.5],[1206,533.5],[1206,546],[1072,544]],41,'xzWhite',{roof:0x7f9a4c})
build([[1069,366],[1080,370],[1091,402],[1082,400]],55,'xzWhite')
pv(1130,368,1196,380,55);pv(1184,384,1203,402,55);pv(1184,480,1203,498,55);pv(1136,509,1180,522,55);hut(1194,440,8,12,55);hut(1104,504,12,9,55)
for(let i=0;i<9;i++)bar([1086+i*12,370-i*1.05],[1089+i*12,376-i*1.05],1,55.5,1.6,0xc53a42)
walls(R(1208,432,1230,500),0,14,'glass');cap(R(1208,432,1230,500),14,0x2f70b8);solidArea(R(1208,432,1230,500),15);for(let z=436;z<500;z+=7)box(1219,z,22,.5,14,.6,0xbfd5e6)
{
 const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.font='italic 700 112px Arial';x.textAlign='center';x.fillText('USTC',256,104)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(34,8.5),new T.MeshBasicMaterial({map:t,transparent:true}));m.rotation.y=Math.PI/2;m.position.set(1207.6-OX,45,512-OZ);scene.add(m)
}

// ---------- 行政、教工食堂、人才公寓 ----------
build(R(879,110,984,140),32,'admin');for(let x=884;x<982;x+=5)box(x,114,1.4,6,32,2.2,white);hut(912,126,8,9,32)
build([[957,140],[988,140],[988,285],[910,285],[910,250],[957,250]],34,'admin',{roof:0xcfd6d6});walls([[956.6,139.6],[988.4,139.6],[988.4,285.4],[909.6,285.4],[909.6,249.6],[956.6,249.6]],0,12,'glass')
for(let z=146;z<284;z+=12)bar([957,z],[988,z],1.2,36,1.2,white);for(let x=916;x<957;x+=10)bar([x,250],[x,285],1.2,36,1.2,white);bar([972,140],[972,285],1.2,36,1.2,white);bar([910,267],[988,267],1.2,36,1.2,white)
build([[768,92],[772,80],[790,78],[800,72],[826,74],[838,86],[838,118],[833,130],[833,226],[778,226],[778,130],[768,122]],25,['hotel','hotel','hotel','hotel','hotel','hotel','hotel',0xe4e4de,0xe4e4de,0xe4e4de,'hotel','hotel'],{roof:0xeceeec})
build(R(778,226,873,258),68,['hotelFrame','hotelFrame','hotelFrame','hotelFrame']);walls(R(787,225.6,864,258.6),8,58,['hotel',white,'hotel',white]);prism(R(823,258,828,259.4),0,58,0x2b3d52);pv(792,243,868,255,68);hut(856,233,14,9,68,7)

// ---------- 学生公寓 ----------
for(const [x,z] of [[177,420],[297,388]]){ // 7、8 号
 const h=119,p=[[x,z],[x+70,z],[x+70,z+58],[x+48,z+58],[x+48,z+54],[x+46,z+54],[x+46,z+58],[x+24,z+58],[x+24,z+54],[x+22,z+54],[x+22,z+58],[x,z+58]]
 build(p,h,'dormHigh');for(let i=0;i<3;i++)pv(x+2+i*24,z+40,x+20+i*24,z+54,h);hut(x+35,z+20,20,26,h,9);hut(x+11,z+15,12,14,h,5);hut(x+59,z+15,12,14,h,5)
}
for(const [x,z] of [[307,747],[206,659],[146,547]]){ // 4、5、6 号
 const h=105,p=R(x,z,x+60,z+57);build(p,h,['dormBalcony','dormSide','dormBalcony','dormSide'],{y:6})
 walls(R(x+3,z+3,x+57,z+54),0,6,'base');hut(x+30,z+32,18,26,h,8);hut(x+12,z+24,13,18,h,4);hut(x+49,z+22,12,18,h,5)
 for(const [a,b] of [[2,44],[42,44],[42,4]])pv(x+a,z+b,x+a+16,z+b+9,h)
}
for(const [x,z] of [[410,690],[350,607],[318,514]]){ // 1、2、3 号：折弧形板楼
 const h=64,p=[[x,z],[x+50,z-1],[x+74,z-4],[x+97,z-13],[x+113,z+12],[x+92,z+26],[x+73,z+34],[x,z+35]]
 build(p,h,['dormCurve','dormCurve','dormCurve',white,'dormCurve','dormCurve','dormCurve',white],{y:5})
 walls([[x+3,z+3],[x+72,z],[x+95,z-8],[x+108,z+11],[x+72,z+31],[x+3,z+32]],0,5,'base')
 hut(x+30,z+14,28,14,h,7);hut(x+10,z+10,10,10,h,5);pv(x+54,z+19,x+69,z+31,h);pv(x+70,z+2,x+84,z+12,h);pv(x+74,z+15,x+88,z+25,h)
}

// ---------- 学生食堂（屋顶花园长廊）与师生活动中心 ----------
const east=smooth([[402,311],[435,344],[467,388],[482,420],[480,449],[475,489],[467,529],[463,564],[475,589],[493,611],[550,683],[564,695],[627,702]],9),west=smooth([[627,740],[545,734],[529,712],[526,684],[505,657],[478,625],[453,592],[435,560],[434,520],[421,490],[425,459],[424,417],[396,388],[363,324],[361,300]],9)
const hall=[...east,...west].map(([x,z])=>[x,z])
// 底层：东侧退进 13 做通长檐廊，粉色顶棚下方是可横穿的开敞大厅；二者相连，屋面连续覆盖
const PASS=[549,604]
const core=[...east.map(([x,z])=>[z>405&&z<675?x-13:x,z]),...west.map(([x,z])=>[x,z])]
const cut=(p,keep,z)=>p.flatMap((a,i)=>{const b=p[(i+1)%p.length],out=keep(a[1])?[a]:[];if(keep(a[1])!==keep(b[1]))out.push([a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z]);return out})
cap(hall,.3,0xd9d4c6);cells(hall,0,(i,x,z)=>{if(inside(hall,x,z)){kind[i]=PAVE;cover[i]=1}})
for(const p of [cut(core,z=>z<PASS[0],PASS[0]),cut(core,z=>z>PASS[1],PASS[1])]){
 walls(p,0,14,p.map((a,i)=>{const b=p[(i+1)%p.length],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return edgeD(hall,x,z)>2?'glass':'wood'}))
 solidArea(p,18);cells(p,0,(i,x,z)=>{if(inside(p,x,z))cover[i]=0})
}
const post=(x,z)=>{prism(disc(x,z,.8,10),.3,14,0xf1f3f1);cells(disc(x,z,1.2,8),0,i=>blocked[i]=1)}
east.forEach(([x,z],i)=>{if(i%2===0&&z>410&&z<670&&(z<PASS[0]-4||z>PASS[1]+4))post(x-.8,z)})
west.forEach(([x,z],i)=>{if(i%2===0&&z>PASS[0]&&z<PASS[1]&&Math.abs(z-561)>6)post(x+1,z)})
// 屋面单独成组：人物走到檐下时由 tour.js 调成半透明
col=roofTop
walls(hall,14,16,white);cap(hall,14,0xe6e1d4);cap(hall,16,0x8fbb45);hall.forEach((a,i)=>bar(a,hall[(i+1)%hall.length],1.8,16,2.2,white))
for(const p of [[[378,312],[405,350],[425,385],[455,405],[462,440],[450,490],[450,540]],[[455,580],[485,615],[520,660],[545,700],[600,718]]])ribbon(smooth(p,5),7,16.3,0xbfc5c3)
for(const [x,z,a,b] of [[392,338,11,9],[418,362,14,8],[466,470,5,10],[448,505,6,10],[470,600,6,6],[540,700,7,8]])cap(disc(x,z,a,18,b),16.45,0x8a3f35)
for(const p of [[[430,424],[444,422],[448,434],[446,474],[432,478],[427,468]],[[456,462],[465,458],[467,490],[458,494]],[[478,612],[486,606],[520,646],[516,654],[506,650]],[[418,392],[430,398],[438,414],[428,414]]]){prism(p,16,24,0xb9c4c7,0xdfe6e6);cells(p,0,(i,x,z)=>{if(inside(p,x,z)&&tall[i])tall[i]=25})}
{const n=9;for(let i=0;i<n;i++){const a=i/n*Math.PI*1.5-.6,b=(i+1)/n*Math.PI*1.5-.6,P=(t,r,y)=>[450+Math.cos(t)*r,y,566+Math.sin(t)*r*.9];face(i%2?0xe59ac0:0xd97fae,P(a,13,17),P(a,4,29),P(b,4,28-i%2*2),P(b,13,17))}}
col=solid
pv(566,708,592,730,16)
build(R(627,709,707,789),24,['brick','glass','brick','glass'],{holes:[R(648,730,684,758)],hole:'glass'});walls(R(645,789.2,690,790),3,20,'glass');for(const y of [10,18])box(667,749,83,83,y,1,white);hut(640,778,9,7,24);box(667,795,22,12,9,1,white);for(const x of [658,676])box(x,799,1,1,0,9,white)
hut(716,706,24,10,0,9);solidArea(R(704,701,728,711),9)

// ---------- 架空廊桥（人从桥下走） ----------
const H=11
for(const p of [[[1088,281],[1085,300],[1072,328],[1058,352],[1044,372],[1040,402],[1050,440],[1058,480],[1048,510],[1043,540],[1041,600],[1041,655]],[[1041,655],[1012,668],[984,682],[978,690]],[[1041,655],[1060,668],[1080,690],[1096,705]],[[1058,352],[1070,366]],[[989,184],[1006,184],[1048,212],[1077,230]]])deck(smooth(p.map(q=>[...q,H]),6),9,{pier:4})
prism(disc(1041,655,9),H-1.2,H+.1,0xe9ebe8);prism(disc(1041,655,3.5),H,H+1.6,white,0x6fa84b)

// ---------- 校门 ----------
const gate=(x,z,w,d)=>{for(const k of [-1,1]){box(x+k*(w/2-3),z,6,d,0,10,0xe6dccb);solidArea(R(x+k*(w/2-3)-3,z-d/2,x+k*(w/2-3)+3,z+d/2),0)}box(x,z,w+4,d+3,10,2.4,white)}
gate(768,848,48,8)
for(const [x,z] of [[537,40],[571,40],[879,42],[907,42],[1374,481],[78,401]]){box(x,z,8,5,0,6,0xc23a36,white);solidArea(R(x-4,z-2.5,x+4,z+2.5),0)}

// ---------- 树木 ----------
let seed=20261219;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const trees=[],at=(x,z)=>Math.round(z/cell)*cols+Math.round(x/cell)
function tree(x,z,tone,s=1){const i=at(x,z);if(blocked[i]||shade[i])return;trees.push([x,z,(.8+rnd()*.5)*s,tone??(rnd()<.07?4:rnd()<.1?5:rnd()<.02?6:Math.floor(rnd()*4))]);blocked[i]=1}
for(let z=74;z<294;z+=9)for(const x of [668,680,726,741])if(z<156||z>226)tree(x,z,1+x%2,.85)
for(let z=612;z<798;z+=9)if(z<688||z>710)for(const x of [756,780])tree(x,z,z%2+1,.85)
for(const [a,b] of [[338,424],[512,586]])for(let z=a;z<b;z+=11)for(const x of [1252,1262,1287,1297])tree(x,z,5,.8)
const open=[[612,112,32],[612,582,0],[1140,588,38],[225,775,14],[700,110,0],[278,580,26]]
for(let x=70;x<1405;x+=10)for(let z=34;z<866;z+=10){
 const a=x+rnd()*8-4,b=z+rnd()*8-4,edge=z<62||z>852||x<96||x>1385
 const dense=.56+.34*Math.sin(a*.031+b*.017)*Math.cos(b*.041-a*.013)+(edge?.2:0)
 if(rnd()>dense||open.some(([p,q,r])=>Math.hypot(a-p,b-q)<r))continue
 let ok=true;for(const [u,v] of [[0,0],[4,0],[-4,0],[0,4],[0,-4]])if(kind[at(a+u,b+v)]!==GRASS||blocked[at(a+u,b+v)]&&(u||v)===0)ok=false
 if(ok&&!tall[at(a,b)])tree(a,b)
}
{
 const tones=[0x2f6b35,0x3d7a3a,0x4d8a3f,0x5c9646,0xc23b27,0xe08a26,0xefc3cf],o=new T.Object3D(),blob=new T.IcosahedronGeometry(1,1),trunk=new T.CylinderGeometry(.5,.7,1,5)
 const leaf=new T.InstancedMesh(blob,new T.MeshLambertMaterial(),trees.length*2),stem=new T.InstancedMesh(trunk,new T.MeshLambertMaterial({color:0x6e4d35}),trees.length)
 trees.forEach(([x,z,s,t],i)=>{
  o.rotation.set(0,x,0);o.position.set(x-OX,3.5*s,z-OZ);o.scale.set(s,7*s,s);o.updateMatrix();stem.setMatrixAt(i,o.matrix)
  for(const k of [0,1]){
   o.position.set(x-OX+(k?.9:0)*s,(k?13:9.6)*s,z-OZ-(k?.6:0)*s);o.scale.set((k?2.8:4)*s,(k?3.6:4)*s,(k?2.8:4)*s);o.updateMatrix();leaf.setMatrixAt(i*2+k,o.matrix)
   leaf.setColorAt(i*2+k,C.set(tones[t]).multiplyScalar(k?1.15:.95))
  }
 })
 for(const m of [leaf,stem]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
}

// ---------- 提交网格 ----------
const mesh=(g,m)=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(g.pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(g.nor,3));if(g.rgb)b.setAttribute('color',new T.Float32BufferAttribute(g.rgb,3));if(g.uv)b.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));const o=new T.Mesh(b,m);o.castShadow=o.receiveShadow=true;scene.add(o);return o}
mesh(solid,new T.MeshLambertMaterial({vertexColors:true}))
const canopy=mesh(roofTop,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
for(const [n,g] of tex)mesh(g,new T.MeshLambertMaterial({map:pixels(128,FACADE[n].draw)}))

const tags=[['图书教育中心',709,424,112,'main'],['永怀湖',575,430,4,'lake'],['体育场',243,234,4],['体育馆',424,195,52],['信智楼',1194,440,62],['1号学科楼',1140,226,40],['2号学科楼',1284,720,50],['3号学科楼',885,685,34],['学生食堂',450,566,32],['师生活动中心',667,749,30],['行政服务中心',972,200,40],['教工食堂',805,110,30],['人才公寓',825,242,76],['1号学生公寓',465,705,72],['2号学生公寓',405,622,72],['3号学生公寓',373,529,72],['4号学生公寓',337,775,114],['5号学生公寓',236,687,114],['6号学生公寓',176,575,114],['7号学生公寓',212,448,130],['8号学生公寓',332,416,130],['南门',768,848,14],['东门',1374,478,8],['西门',78,398,8],['北1门',554,38,8],['北2门',893,40,8],['篮球场',437,784,8],['网球场',518,788,6]]
return {blocked,floor,tall,kind,cover,canopy,tags,...GRID}
}
