export function joystick(cancel){
 const pad=document.createElement('div')
 pad.id='stick'
 pad.innerHTML=`<style>
 #stick{display:none;touch-action:none;user-select:none;-webkit-user-select:none;position:fixed;left:6%;bottom:max(104px,16%);width:114px;height:114px;background:#173c4755;border:2px solid #ffffffbd;border-radius:50%;z-index:3;box-shadow:inset 0 0 18px #1228}
 #stick i{display:block;position:absolute;left:30px;top:30px;width:50px;height:50px;border-radius:50%;background:#fff;box-shadow:0 4px 10px #173c4755;pointer-events:none}
 @media(pointer:coarse),(max-width:850px){.walk #stick{display:block}}
 @media(max-height:500px){.walk #stick{bottom:72px;scale:.8;transform-origin:left bottom}.walk #mini{bottom:70px;width:115px;height:70px}.walk header{display:none}.walk #status{top:10px}.walk nav{top:10px;left:auto}.walk #out{top:58px}}
 </style><i></i>`
 document.body.append(pad)
 const knob=pad.querySelector('i')
 let id=null
 const axis={x:0,z:0,reset(){id=null;axis.x=axis.z=0;knob.style.transform=''}}
 function move(e){
 if(id!==e.pointerId)return
 const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2
 const len=Math.hypot(x,z),k=Math.min(1,33/Math.max(len,1))
 axis.x=len<5?0:x*k/33;axis.z=len<5?0:z*k/33
 knob.style.transform='translate('+x*k+'px,'+z*k+'px)'
 }
 pad.onpointerdown=e=>{if(id!==null)return;cancel();id=e.pointerId;pad.setPointerCapture(id);move(e)}
 pad.onpointermove=move
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(id===e.pointerId)axis.reset()}
 return axis
}
