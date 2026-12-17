import {T,world,group,mesh,box,tube,pole,canvasMat,panel,cos,sin} from './kit'
import {data,surface,footprint} from './land'
import {edge} from './structure'

const white=0xf9f3d9,steel=0x38565a,clay=0xbb7742
const turf={baseball:0x5f984c,softball:0x59934c,tennis:0x327c91,basketball:0xb37d59,
 skateboard:0xbab7ab,beachvolleyball:0xe6cb8a,american_football:0x478555}
const grass={course:0x7fa148,green:0x9dc258,tee:0x74af48,bunker:0xe9d6a1}
const net=canvasMat(64,64,c=>{
 c.strokeStyle='#374549';c.lineWidth=2
 c.beginPath();c.moveTo(0,0);c.lineTo(64,64);c.moveTo(64,0);c.lineTo(0,64);c.stroke()
})
net.map.wrapS=net.map.wrapT=T.RepeatWrapping
net.map.repeat.set(46,16)
net.side=T.DoubleSide
function circle(g,x,z,r,color){
 const m=mesh(g,new T.CircleGeometry(r,32),color,x,.048,z)
 m.rotation.x=-Math.PI/2
}
function collider(g,w,d,h){
 footprint([[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>{
  const {x,z}=g.localToWorld(new T.Vector3(u/2,0,v/2))
  return [x,z]
 }),h)
}
function fence(g,w,h){
 collider(g,w,.13,h)
 for(const j of [-1,0,1])tube(g,steel,j*w/2,h/2,0,.075,h)
 box(g,steel,0,h,0,w,.095,.095)
 panel(g,net,0,h/2,0,w,h)
}
function diamond(p,soft){
 // The home corner is furthest from the centroid of the fan. Face the
 // infield toward the outfield, with first and third on the foul lines.
 const shape=p.map(([x,z])=>new T.Vector2(x,z))
 let area=0,cx=0,cz=0
 for(const [i,a] of shape.entries()){
  const b=shape[(i+1)%shape.length],v=a.cross(b)
  area+=v;cx+=(a.x+b.x)*v;cz+=(a.y+b.y)*v
 }
 const mid=new T.Vector2(cx/(3*area),cz/(3*area))
 const home=shape.reduce((a,b)=>a.distanceTo(mid)>b.distanceTo(mid)?a:b)
 const dir=mid.clone().sub(home)
 if(dir.length()<24)return
 const g=group(world,home.x,0,home.y)
 g.rotation.y=Math.atan2(-dir.x,-dir.y)
 g.translateZ(-11)
 const base=soft?13:16
 circle(g,0,-base,base*1.3,clay)
 box(g,0x6a994b,0,.055,-base,base*1.05,.008,base*1.05).rotation.y=Math.PI/4
 for(const s of [-1,1]){
  box(g,white,s*19,.06,-19,.15,.016,57).rotation.y=-s*Math.PI/4
  box(g,white,s*base,.079,-base,.58,.07,.58).rotation.y=Math.PI/4
  const wing=group(g,8.6*s,0,3.2)
  wing.rotation.y=s*.62;fence(wing,8.9,3.7)
 }
 for(const z of [0,-base,-base*2])box(g,white,0,.084,z,.58,.07,.58).rotation.y=Math.PI/4
 fence(group(g,0,0,5.8),10,5.2)
 for(const s of [-1,1]){
  const shelter=group(g,s*19,0,-2);shelter.rotation.y=s*.78
  collider(shelter,8.2,.65,.6)
  box(shelter,steel,0,2.6,0,9,.2,2.9)
  for(const j of [-1,1])tube(shelter,steel,j*4,1.3,0,.09,2.6)
  box(shelter,0xb0a294,0,.48,0,8,.21,.59)
 }
}
function field(sport,[p]){
 const side=p.map((_,i)=>edge(p,i)).sort((a,b)=>b.w-a.w)[0]
 const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[1],0)/p.length
 const g=group(world,x,0,z)
 g.rotation.y=side.angle+Math.PI/2
 const w=2*Math.abs((side.x-x)*cos(g.rotation.y)-(side.z-z)*sin(g.rotation.y)),d=side.w
 if(sport==='skateboard'){
  for(const s of [-1,1]){
   box(g,0x93999c,0,.9,s*25,w*.82,.25,5.4).rotation.x=-s*.3
   box(g,0x8f969a,0,.7,s*28.45,w*.82,1.49,2)
   pole(g,steel,[-3,.55,s*2],[-3,.55,s*12],.075)
   for(const i of [2,7,12])tube(g,steel,-3,.27,s*i,.06,.55)
  }
  return
 }
 for(const s of [-1,1]){
  box(g,white,s*(w/2-.18),.047,0,.115,.012,d-.25)
  box(g,white,0,.047,s*(d/2-.18),w-.25,.012,.12)
 }
 box(g,white,0,.047,0,w,.012,.13)
 if(sport==='american_football'){
  for(let i=-9;i<=9;i++){
   box(g,white,0,.047,i*d/24,w,.012,.13)
   for(const s of [-1,1])box(g,white,s*7,.047,(i+.5)*d/24,1,.012,.13)
  }
  for(const s of [-1,1]){
   box(g,0x1f5894,0,.041,s*11*d/24,w,.009,d/12)
   tube(g,0xfec511,0,1.55,s*d/2,.15,3.1)
   box(g,0xfec511,0,3.05,s*d/2,5.7,.15,.15)
   for(const j of [-1,1])tube(g,0xfec511,j*2.82,6.25,s*d/2,.085,6.5)
  }
 }else if(sport==='tennis'||sport==='beachvolleyball'){
  const h=sport==='tennis'?1:2.25
  fence(g,w,h);box(g,white,0,h,0,w,.066,.09)
  if(sport==='tennis'){
   for(const s of [-1,1]){
    box(g,white,s*(w/2-1.3),.047,0,.08,.01,d-.25)
    box(g,white,0,.047,s*d*.268,w-2.6,.01,.09)
   }
   box(g,white,0,.047,0,.085,.01,d*.536)
  }
 }else if(sport==='basketball'){
  for(const s of [-1,1]){
   tube(g,steel,0,1.65,s*d/2,.095,3.3)
   box(g,white,0,3.43,s*d/2,1.86,1.08,.1)
   const hoop=mesh(g,new T.TorusGeometry(.24,.03,6,18),0xb94221,0,3.05,s*(d/2-.3))
   hoop.rotation.x=Math.PI/2
  }
 }else if(sport==='soccer'||sport==='field_hockey'){
  for(const s of [-1,1]){
   for(const j of [-1,1])tube(g,white,j*3.6,1.22,s*d/2,.07,2.44)
   box(g,white,0,2.44,s*d/2,7.35,.14,.14)
  }
 }
}
export function recreation(){
 for(const [kind,rings] of data.golf){
  surface(rings,grass[kind],kind==='course'?.002:.004)
  if(kind==='green'){
   const p=rings[0],x=p.reduce((s,v)=>s+v[0],0)/p.length,z=p.reduce((s,v)=>s+v[1],0)/p.length
   tube(world,white,x,1.2,z,.03,2.4);box(world,0xea4523,x+.3,2.2,z,.6,.4,.03)
  }
 }
 for(const [sport,rings] of data.fields){
  if(sport==='athletics')continue
  surface(rings,turf[sport]??0x639656,.032)
  if(sport==='baseball'||sport==='softball')diamond(rings[0],sport==='softball')
  else field(sport,rings)
 }
}
