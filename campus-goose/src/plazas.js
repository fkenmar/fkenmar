import {buffalo} from './buffalo'
import {T,world,mesh,group,box,ball,tube,panel,canvasMat,shadow,sin,cos,TAU} from './kit'
import {barrier,blocked,surface} from './land'
import {worksite} from './streetscape.json'
import {logo} from './campus'

const concrete=0xccc1a9,slate=0x374550
const flowers=[0xecd561,0xf3eee4,0xa970ba]
function planter(x,z,r,color){
 if(blocked(x,z,0,r+.25))return
 const g=group(world,x,0,z)
 tube(g,0x948a78,0,.19,0,r*.73,.34,r*.8,14)
 tube(g,concrete,0,.52,0,r*.8,.38,r,14)
 tube(g,0x61513e,0,.72,0,r*.92,.07,r*.92,14)
 for(let i=0;i<16;i++){
  const a=i*2.4,d=r*Math.sqrt(i/16)
  ball(g,i%2?0x657d32:0x477035,d*sin(a),.87,d*cos(a),.32,.28,.34)
  ball(g,flowers[color],d*sin(a),1.08+.15*sin(4*a),d*cos(a),.22,.17,.21)
 }
 shadow(g,0,0,3.8*r,3.8*r)
 barrier(x,z,r*1.77,r*1.77,1.13)
}
function gardenBed(x,z,w,d){
 const g=group(world,x,0,z)
 box(g,0x779244,0,.165,0,w,.31,d)
 for(const s of [-1,1]){
  box(g,concrete,w*s/2,.203,0,.31,.37,d+.31)
  box(g,concrete,0,.203,d*s/2,w,.37,.31)
 }
 const bed=tube(g,0x5c4b39,0,.32,0,1,.032,1,24)
 bed.scale.set(w*.38,.04,d*.39)
 for(let i=0;i<27;i++){
  const a=i*2.4,r=Math.sqrt(i/27)
  const u=.35*w*r*sin(a),v=.33*d*r*cos(a)
  ball(g,i%3?0x729433:0x346b39,u,.48,v,.52,.3,.47)
  if(i%3)ball(g,flowers[i%2],u,.71,v,.32,.19,.32)
 }
 barrier(x,z,w,d,.71)
}
function litterBin(x,z){
 const g=group(world,x,0,z)
 tube(g,slate,0,.55,0,.38,1.04,.38,16)
 for(let j=0;j<14;j++)box(g,0x57616a,.382*sin(j*TAU/14),.55,.382*cos(j*TAU/14),.048,.93,.047)
 tube(g,0x212e3a,0,1.09,0,.42,.13,.39,16)
 tube(g,0x10161d,0,1.16,0,.26,.018,.26,16)
 barrier(x,z,.79,.79,1.17)
}
function buildingSite(p){
 if(!p?.length)return
 surface([p],0xad9270,.04)
 const sign=canvasMat(768,192,c=>{
  c.fillStyle='#05408e';c.fillRect(0,0,768,192)
  c.fillStyle='#fff';c.font='bold 36px Arial';c.fillText('UNIVERSITY AT BUFFALO',36,62)
  c.font='bold 81px Arial';c.fillText('Agrusa Hall',31,153)
 })
 // Temporary screening along the surveyed perimeter. Leave a service gap
 // in the east side so that a goose that lands inside can also walk out.
 for(let i=0;i<p.length;i++){
  const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
  const a=Math.atan2(z-v,u-x),w=Math.hypot(u-x,v-z),n=Math.ceil(w/3.5)
  const g=group(world,x,0,z);g.rotation.y=a
  for(let j=0;j<n;j++){
   const t=(j+.5)/n
   if(i===1&&t>.53&&t<.61)continue
   const drawn=box(g,j%3?0x405973:0x485c70,w*t,1.11,0,w/n+.02,1.92,.089)
   tube(g,0xa6a9ac,w*j/n,1.07,0,.052,2.14)
   box(g,0xa8aaa6,w*t,2.09,0,w/n,.06,.074)
   const b=drawn.getWorldPosition(new T.Vector3())
   barrier(b.x,b.z,Math.abs(u-x)/n+.1,Math.abs(v-z)/n+.1,2.13)
   if(w>35&&j%9===4)panel(g,sign,w*t,1.17,.061,5.4,1.35)
  }
 }
 for(const [x,z] of [[-108,-262],[-110,-246],[-119,-218],[-108,-308]]){
  for(let i=0;i<4;i++)box(world,i%2?0xb36837:0x8a5034,x,.31+.6*i,z,16-i*.3,.53,3.2)
  for(const s of [-1,1])box(world,slate,x+5.3*s,1.22,z,.15,2.41,3.27)
  barrier(x,z,16,3.3,2.43)
 }
 for(const [x,z] of [[-94,-216],[-102,-286],[-119,-231],[-94,-247]]){
  tube(world,0xc3a57f,x,1.19,z,6.3,2.39,1.89,9)
  barrier(x,z,10,10,2.4)
 }
}
const stripes=canvasMat(480,260,c=>{
 for(let i=0;i<13;i++){
  c.fillStyle=i%2?'#fff':'#b32c38';c.fillRect(0,i*20,480,20)
 }
 c.fillStyle='#253965';c.fillRect(0,0,193,140)
 c.fillStyle='white'
 for(let j=0;j<9;j++)for(let i=0;i<6-j%2;i++){
  c.beginPath();c.arc(16+i*32+(j%2)*16,12+j*14.3,3.3,0,TAU);c.fill()
 }
})
export function flag(x,z){
 if(blocked(x,z,0,.19))return
 const plaza=x>210&&x<216,us=plaza?z<-10:x< -345
 const metal=plaza?slate:0xb9bdbb
 const g=group(world,x,0,z);g.rotation.y=-.38
 const h=plaza?13.2:11
 tube(g,metal,0,h/2,0,.091,h,.053)
 ball(g,0xd6ac57,0,h+.05,0,.104)
 if(plaza){
  box(g,concrete,0,.27,0,2.21,.5,2.21)
  box(g,0xe8dfca,0,.56,0,2.36,.11,2.36)
  tube(g,slate,0,.78,0,.31,.39,.18)
  barrier(x,z,2.25,2.25,.64)
 }else tube(g,slate,0,.21,0,.27,.42,.18)
 barrier(x,z,.15,.15,h)
 // Ripple both faces of the bunting so that the tips catch the sun.
 const cloth=new T.PlaneGeometry(3.08,1.7,18,2)
 const v=cloth.attributes.position
 for(let i=0;i<v.count;i++){
  const u=v.getX(i)+1.54
  v.setZ(i,.21*sin(u*3.1)+.054*cos(u*6.3));v.setY(i,v.getY(i)-.083*u)
 }
 cloth.computeVertexNormals()
 const m=us?stripes:canvasMat(480,256,c=>{
  c.fillStyle='#0353b3';c.fillRect(0,0,480,256)
  c.drawImage(logo.map.image,135,16,224,224)
 },true)
 m.side=T.DoubleSide
 mesh(g,cloth,m,1.59,h-1.1,0)
}
export function plazas(){
 buffalo()
 buildingSite(worksite)
 // West entrance of the arena. Keep the central crossing and doors clear.
 for(const z of [-18.87,12.8])gardenBed(225.85,z,13.64,5.44)
 for(const [x,z,r,c] of [[215.1,-14,1.16,2],[215.1,2.47,1.16,1],
  [149.4,-55.6,.97,1],[163.7,-55.6,.97,1],[-58.8,-150.1,.89,2],
  [-70.9,-148.8,.95,0],[-65.1,-159.5,.95,2],[-314.4,-88.8,.94,0],
  [-291.8,-86.4,.94,2],[-204.2,-81.1,.85,1],[-249,-87,.86,0],
  [-3,-243,.94,1],[14.3,-238,.94,2]])planter(x,z,r,c)
 for(const [x,z] of [[213.2,6.2],[150.3,-47],[-49.2,-115.7],[-62,-162],[-190,-91.3],[-103.8,-91.3]])litterBin(x,z)
}
