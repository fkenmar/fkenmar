import {T,scene,group,tube,pole,box,ball,canvasMat,panel,shadow,batch,mesh,TAU} from './kit'
import {venues,hoops,nest,hatchlings,landing,pitch,distanceTo} from '../shared/arcade.js'

const ink=0x112e50,chalk=0xfffbea,gold=0xffc42b,orange=0xff7539
const teams=[0x1675f0,0xf24362],colors=['#1356bb','#c3254c']
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide})
function ring(g,x,y,z,r,width,c){
 const o=mesh(g,new T.RingGeometry(r-width,r,56),c,x,y,z)
 o.rotation.x=-Math.PI/2
 return o
}
function badge(g,x,y,z,text,w,bg='#112e50',h=.64){
 const mat=canvasMat(Math.ceil(144*w/h),144,(ctx,a)=>{
  ctx.fillStyle=bg;ctx.strokeStyle='#fffef0';ctx.lineWidth=9
  ctx.beginPath();ctx.roundRect(5,5,a-10,134,65);ctx.fill();ctx.stroke()
  ctx.fillStyle='white';ctx.font='900 78px "Nunito Variable",sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,a/2,76,a-42)
 })
 mat.side=T.DoubleSide
 return panel(g,mat,x,y,z,w,h)
}
function flag(g,x,z,c,direction){
 tube(g,chalk,x,1.2,z,.035,2.4)
 ball(g,gold,x,2.42,z,.075)
 const cloth=group(g,x,2.03,z)
 for(let i=0;i<8;i++)box(cloth,c,(i+.5)*.103*direction,0,.05*Math.sin(.85*i),.116,.57-.065*i,.066)
}
function sideline(g,game){
 const v=venues[game],p=landing(game),x=p.x-v.x+(game===1?2:1),z=p.z-v.z+2
 const base=group(g,x,0,z)
 const c=parseInt(v.color.slice(1),16)
 tube(base,ink,0,.06,0,1.1,.14,1.1,28)
 tube(base,c,0,.15,0,1.05,.055,1.05,28)
 tube(base,chalk,0,.205,0,.89,.022,.89,28)
 tube(base,c,0,.223,0,.78,.022,.78,28)
 const title=badge(g,x,2.66,z,v.name,4.8,undefined,.92)
 const live=badge(g,x,3.54,z,'LIVE',1.65,'#c62449')
 const pad=group(g,x,1.53,z)
 for(const s of [-1,1]){
  ball(pad,ink,.47*s,0,0,.34,.56,.24,2).rotation.z=s*.28
  ball(pad,chalk,.45*s,.075,.05,.30,.42,.24,2).rotation.z=s*.28
 }
 box(pad,chalk,0,.112,.04,.95,.66,.37)
 box(pad,ink,-.39,.12,.30,.34,.10,.055)
 box(pad,ink,-.39,.12,.30,.10,.34,.055)
 ball(pad,orange,.5,.21,.31,.092)
 ball(pad,teams[0],.29,.04,.29,.09)
 batch(pad);batch(base)
 return (t,camera,active,pos)=>{
  // A billboard behind the goose can fill the entire camera on arrival.
  const visible=distanceTo(pos,p)>9&&distanceTo(camera.position,p)>10
  pad.visible=title.visible=visible
  live.visible=visible&&active
  if(!visible)return
  pad.position.y=1.6+.13*Math.sin(t*2.4)
  for(const o of [pad,title,live])o.quaternion.copy(camera.quaternion)
 }
}
// The twelve vertices of an icosahedron mark the centers of the dark panels.
function football(g){
 const root=group(g)
 ball(root,chalk,0,0,0,.53,.53,.53,3)
 const ico=new T.IcosahedronGeometry(1),v=ico.attributes.position,seen=[]
 for(let i=0;i<v.count;i++){
  const n=new T.Vector3().fromBufferAttribute(v,i)
  if(seen.some(a=>a.distanceTo(n)<.01))continue
  seen.push(n)
  const face=tube(root,ink,n.x*.5,n.y*.5,n.z*.5,.176,.063,.183,5)
  face.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n)
 }
 ico.dispose();batch(root)
 return root
}
function soccer(g){
 const lines=group(g),w=pitch.width/2,l=pitch.length/2,r=pitch.goal/2
 for(let i=0;i<10;i++)box(lines,i%2?0x64ac66:0x59a560,0,.012,-l+(i+.5)*2.6,18,.018,2.605)
 box(lines,chalk,0,.034,0,18,.014,.105)
 ring(lines,0,.042,0,3,.105,chalk)
 tube(lines,chalk,0,.038,0,.19,.02,.19,24)
 const boards=[]
 for(const [i,s] of [[0,1],[1,-1]]){
  const z=s*l,c=teams[i]
  box(lines,chalk,s*w,.033,0,.12,.016,26.14)
  box(lines,chalk,0,.033,z,18,.016,.12)
  box(lines,chalk,0,.032,z-3.7*s,10,.016,.1)
  for(const j of [-1,1]){
   box(lines,chalk,5*j,.032,z-1.85*s,.1,.016,3.8)
   flag(lines,j*w,z,c,j)
  }
  const goal=group(lines,0,0,z);if(s>0)goal.rotation.y=Math.PI
  for(const j of [-1,1]){
   for(let k=0;k<7;k++)tube(goal,k%2?chalk:c,j*r,.2+.4*k,0,.125,.4,.125,12)
   pole(goal,c,[j*r,0,-1.7],[j*r,2.72,0],.08)
   for(let k=1;k<8;k++)pole(goal,chalk,[j*r,.33*k,0],[j*r,.33*k,-1.7+.204*k],.018)
  }
  for(let k=0;k<21;k++){
   const x=-r+2*r*k/20
   pole(goal,chalk,[x,.08,-1.68],[x,2.74,-.02],.018)
  }
  for(let k=0;k<8;k++)box(goal,chalk,0,.08+k*.335,-1.68+k*.208,6.62,.035,.036)
  box(goal,c,0,2.77,0,6.86,.24,.24)
  box(goal,c,0,.075,-1.68,6.76,.14,.13)
  for(let k=-3;k<=3;k++)box(goal,c,k,.048,.32,.69,.015,.18)
  const label=badge(g,0,3.65,z,i?'RED GOAL':'BLUE GOAL',4.15,colors[i],.87)
  const target=badge(g,0,3.65,z,'SHOOT HERE',4.8,colors[i],.87)
  boards.push({label,target,i})
 }
 batch(lines)
 const orb=football(g),shade=shadow(g,0,0,2,2,.053)
 const halo=ring(g,0,.055,0,.95,.066,flat(0xffed76))
 const pulse=ring(g,0,.065,0,1,.10,flat(chalk,.8))
 return (t,dt,camera,s,seat,cut)=>{
  for(const {label,target,i} of boards){
   const clear=Math.hypot(camera.position.x-venues[0].x,camera.position.z-venues[0].z-label.position.z)>6
   target.visible=clear&&seat===1-i;label.visible=clear&&!target.visible
   label.quaternion.copy(camera.quaternion);target.quaternion.copy(camera.quaternion)
  }
  const b=s?.ball||{x:0,z:0,h:0},v=orb.position
  const ease=cut||Math.hypot(v.x-b.x,v.z-b.z)>5?1:1-Math.exp(-dt*22)
  const dx=(b.x-v.x)*ease,dz=(b.z-v.z)*ease
  orb.rotation.x+=dz/.53;orb.rotation.z-=dx/.53
  v.set(v.x+dx,.56+b.h,v.z+dz)
  shade.position.set(v.x,.055,v.z);halo.position.set(v.x,.059,v.z)
  halo.scale.setScalar(1+.05*Math.sin(t*4))
  const age=s?(s.elapsed-s.at)/580:2
  pulse.visible=s?.kind==='kick'&&age<1
  if(pulse.visible){
   pulse.position.set(v.x,.063,v.z);pulse.scale.setScalar(1+1.6*age);pulse.material.opacity=.96*(1-age)
  }
 }
}
function swim(g){
 const list=hoops.map(({x,z},i)=>{
  const frame=group(g,x,0,z)
  for(const side of [-1,1]){
   tube(frame,orange,side*2.78,.12,0,.5,.42,.43,18)
   tube(frame,chalk,side*2.78,.28,0,.44,.12,.4,18)
   tube(frame,ink,side*2.78,.04,0,.54,.09,.54,18)
   if(i===hoops.length-1)flag(frame,side*3.46,0,orange,side)
  }
  const arch=group(frame)
  for(let j=0;j<16;j++){
   const point=a=>[2.78*Math.cos(a*Math.PI/16),.25+2.78*Math.sin(a*Math.PI/16),0]
   pole(arch,j%2?chalk:0x2184b9,point(j),point(j+1),.169,.169,12)
  }
  batch(frame)
  const glow=mesh(frame,new T.TorusGeometry(2.77,.215,12,48,Math.PI),flat(0xffc620),0,.25,0)
  const tag=badge(frame,0,3.22,0,i===6?'FINISH':String(i+1),i===6?3.7:1.09,'#133c6c',1.08)
  const rim=ring(frame,0,.018,0,2.9,.086,flat(0xffe252))
  const marks=group(g,x,0,z)
  for(const side of [-1,1])for(let j=1;j<=3;j++){
   const bx=side*3.8+(hoops[i+1]?.x-x||0)*j/4
   if(i<6)ball(marks,j===2?orange:chalk,bx,.05,-1.75*j,.156,.143,.156,1)
  }
  batch(marks)
  return {frame,glow,rim,tag}
 })
 return (t,dt,camera,s,seat)=>{
  list.forEach(({frame,glow,rim,tag},i)=>{
   frame.position.y=.042+.064*Math.sin(t*2.2+i)
   glow.visible=rim.visible=s?seat<0?s.scores.includes(i):s.scores[seat]===i:i===0
   tag.quaternion.copy(camera.quaternion)
   rim.scale.setScalar(1+.05*Math.sin(t*4))
  })
 }
}
function gosling(g){
 const root=group(g),body=group(root)
 const feet=[-1,1].map(i=>ball(root,orange,i*.11,.065,-.09,.095,.049,.144,1))
 ball(body,0xffc43d,0,.27,.08,.25,.215,.349,2)
 ball(body,0xffdf67,0,.55,-.14,.275,.263,.267,2)
 ball(body,0xffe772,.01,.797,-.097,.067,.116,.064,1).rotation.x=.45
 ball(body,orange,0,.498,-.38,.144,.066,.137,2)
 for(const i of [-1,1]){
  ball(body,0xffe89c,i*.212,.295,.096,.091,.12,.236,1)
  ball(body,ink,i*.162,.585,-.341,.048,.062,.046,2)
  ball(body,chalk,i*.167,.609,-.378,.016)
  ball(body,0xff9d39,i*.186,.515,-.313,.049,.025,.019,1)
 }
 batch(body)
 const band=tube(root,teams[0],0,.385,-.103,.235,.082,.229,18)
 shadow(root,0,0,.92,1)
 return {root,body,feet,band}
}
function roundup(g){
 const home=group(g,nest.x,0,nest.z)
 for(let i=0;i<48;i++){
  const a=i*TAU/48
  box(home,[0xc58333,0xdd9d40,0x9d5727][i%3],Math.sin(a)*2.2,.19,Math.cos(a)*2.2,.86,.26,.31).rotation.set(.13,a,.24)
  box(home,0xffda71,Math.sin(a)*2.2,.36,Math.cos(a)*2.2,.62,.078,.15).rotation.set(-.125,a,-.21)
 }
 tube(home,0xe7b357,0,.018,0,2.13,.036,2.13,46)
 for(const s of [-1,1])flag(home,s*2.68,0,0x09916b,s)
 batch(home)
 const label=badge(home,0,2.81,0,'NEST',2.17,'#08775f',.77)
 const birds=hatchlings.map(()=>gosling(g))
 const mats=teams.map(c=>new T.MeshLambertMaterial({color:c}))
 return (t,dt,camera,s,seat,cut)=>{
  label.visible=Math.hypot(camera.position.x-venues[2].x,camera.position.z-venues[2].z-nest.z)>7
  label.quaternion.copy(camera.quaternion)
  birds.forEach(({root,body,feet,band},i)=>{
   const b=s?.birds[i]??{x:hatchlings[i][0]+.6*Math.sin(t+i),z:hatchlings[i][1]+.55*Math.cos(.6*t+i),owner:-1}
   const v=root.position,dx=b.x-v.x,dz=b.z-v.z,d=Math.hypot(dx,dz)
   if(d>.025){
    const a=Math.atan2(-dx,-dz)-root.rotation.y
    root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*13)
   }
   const ease=cut||d>6?1:1-Math.exp(-dt*16)
   v.x+=dx*ease;v.z+=dz*ease
   const stride=t*(b.owner>=0&&!b.home?18:7)+i*1.27
   body.rotation.z=.065*Math.sin(stride)
   v.y=.035+Math.abs(Math.cos(stride))*(d>.06?.095:.012)
   feet.forEach((f,j)=>f.position.z=-.08+.08*Math.sin(stride+j*Math.PI))
   band.visible=b.owner>=0
   if(band.visible)band.material=mats[b.owner]
  })
 }
}

export function courts(){
 const fields=venues.map((v,i)=>{
  const g=group(scene,v.x,i===1?-.245:0,v.z)
  const sign=sideline(g,i),draw=[soccer,swim,roundup][i](g)
  const rings=teams.map(c=>ring(g,0,.066,0,.96,.12,flat(c)))
  const bits=Array.from({length:26},(_,j)=>box(g,[gold,chalk,teams[0],teams[1]][j%4],0,0,0,.107,.19,.057))
  let previous,visible=false
  function frame(t,dt,pos,camera,m,actor){
   g.visible=distanceTo(v,pos)<(i===1?125:88)
   if(!g.visible){visible=false;return}
   sign(t,camera,!!m,pos)
   const s=m?.state
   draw(t,dt,camera,s,m?.seat??-1,!visible||previous!==m?.id)
   visible=true;previous=m?.id
   rings.forEach((o,j)=>{
    const a=m?.roster[j]&&actor(m,j)
    o.visible=!!a
    if(a)o.position.set(a.x-v.x,.074,a.z-v.z)
   })
   const elapsed=s?(s.elapsed-s.at)/1350:5
   const burst=elapsed<1&&['goal','gate','home'].includes(s.kind)
   const center=burst?[s.ball,hoops[s.scores[s.who]-1],nest][i]:null
   bits.forEach((bit,j)=>{
    bit.visible=!!center
    if(!center)return
    const a=j*2.4,d=.19+elapsed*(1.9+j%4)
    bit.position.set(center.x+d*Math.cos(a),.5+(9+j%5)*elapsed-10*elapsed**2,center.z+d*Math.sin(a))
    bit.rotation.set(t*6+j,t*9,j)
   })
  }
  return {g,frame}
 })
 return {
  hide(){for(const f of fields)f.g.visible=false},
  frame(t,dt,pos,camera,matches,actor){fields.forEach((f,i)=>f.frame(t,dt,pos,camera,matches[i],actor))}
 }
}
