import {T,world,group,mesh,box,pole,tube,canvasMat,panel,cos,sin,marking} from './kit'
import {blocked,barrier,footprint,stops,checkpoints} from './land'
import {crossings,kerbs,dividers,racks,platforms,flags,recycling} from './streetscape.json'
import {logo} from './campus'
import {flag,plazas} from './plazas'

const steel=0x43515b,blue=0x0650a5,silver=0xb9bdbb,white=0xfaf8ec,glass=0x314553
function clearance(x,z,r){
 return !blocked(x,z,0,r)&&!stops.some(([,a,b])=>Math.hypot(a-x,b-z)<r+12)
  &&!checkpoints.some(([a,b])=>Math.hypot(a-x,b-z)<r+1.2)
}
function solid(g,w,d,h,x=0,z=0,base=0){
 const a=g.rotation.y
 footprint([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
  const u=x+i*w/2,v=z+j*d/2
  return [g.position.x+u*cos(a)+v*sin(a),g.position.z-u*sin(a)+v*cos(a)]
 }),h,base)
}
function label(text,color,bg){
 return canvasMat(512,96,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,96)
  c.font='bold 66px sans-serif';c.textAlign='center';c.fillStyle=color
  c.fillText(text,256,71,481)
 })
}
const busBrand=label('UB STAMPEDE','#ffffff','#0053b6')
// Coach body, local +Z forward. The traffic renderer adds axles and lights.
export function stampede(name){
 const destination=label(name,'#ffce66','#1f252a')
 const g=new T.Group()
 box(g,0x313743,0,.55,0,2.39,.39,11.91)
 box(g,blue,0,1.13,0,2.54,1.22,12)
 box(g,glass,0,2.31,0,2.51,1.35,11.95)
 box(g,white,0,3.07,0,2.56,.27,12.03)
 box(g,0xcdd2d1,0,3.32,-1.4,1.97,.26,5.2)
 for(let j=0;j<12;j++)box(g,steel,0,3.46,-3.45+j*.16,1.71,.04,.081)
 for(const s of [-1,1]){
  box(g,white,1.271*s,1.57,0,.035,.09,12)
  for(let j=-5;j<=5;j++)box(g,0x17222a,s*1.26,2.32,j*1.07,.08,1.34,.085)
  box(g,0x7493a3,s*1.261,2.71,0,.032,.091,11.88)
  panel(g,busBrand,s*1.286,1.08,1.2,3.2,.6,s*Math.PI/2)
  panel(g,logo,s*1.286,1.03,-2.44,.73,.73,s*Math.PI/2)
  box(g,0xe7e4d8,s*1.239,2.32,5.94,.1,1.33,.15)
  box(g,steel,s*1.35,2.7,5.66,.56,.061,.06)
  box(g,glass,s*1.58,2.42,5.66,.16,.59,.24)
  box(g,white,s*.91,1.06,6.01,.43,.22,.05)
  box(g,0x93abb8,s*.63,2.47,5.985,1.15,.094,.024)
  box(g,0x1a222c,s*.61,1.86,6.017,.84,.049,.033).rotation.z=.22
  box(g,0xffad42,s*.99,3.08,6.024,.17,.09,.037)
  for(const z of [-5.65,-2.65,2.65,5.65])box(g,0xffac3c,s*1.292,.81,z,.035,.082,.185)
  box(g,0xdc6538,s*1.14,1.37,6.01,.16,.11,.05)
  for(const y of [.88,1.18,1.48])box(g,0xc93523,s*1.06,y,-6.02,.15,.19,.054)
 }
 for(const v of [-.95,5.2]){
  box(g,0x182733,-1.299,1.62,v,.057,2.49,1.33)
  for(const s of [-1,1])box(g,0x597888,-1.33,1.66,v+s*.32,.023,2.13,.54)
 }
 for(let j=0;j<7;j++)box(g,steel,0,1+j*.12,-6.02,1.45,.07,.05)
 box(g,steel,0,.62,6.02,2.56,.31,.13)
 box(g,0x17222a,0,2.15,5.99,.069,1.01,.08)
 panel(g,logo,0,1.23,6.02,.48,.48)
 box(g,0xf6c65a,0,.61,6.103,.38,.17,.032)
 box(g,0xf6c65a,0,.69,-6.03,.38,.17,.032)
 for(const x of [-.25,0,.25])box(g,0xffad42,x,3.08,6.024,.12,.09,.037)
 panel(g,destination,0,2.76,6.01,2.2,.37)
 return g
}
const stopSign=canvasMat(160,208,c=>{
 c.fillStyle='#fffdf6';c.fillRect(0,0,160,208)
 c.fillStyle='#0754a7';c.fillRect(6,6,148,144);c.fillRect(27,164,106,22)
 c.fillStyle='white';c.fillRect(36,26,88,94)
 c.fillRect(43,120,15,11);c.fillRect(102,120,15,11)
 c.fillStyle='#0754a7';c.fillRect(44,45,72,46)
 c.fillRect(44,99,11,11);c.fillRect(105,99,11,11)
})
const shelterGlass=new T.MeshLambertMaterial({color:0x76adc5,transparent:true,opacity:.29,depthWrite:false})
function platform(x,z,a,name,shelter){
 if(!clearance(x,z,.31))return
 const g=group(world,x,0,z);g.rotation.y=a
 const offset=shelter?3.39:0
 tube(g,steel,offset,1.62,0,.059,3.24)
 solid(g,.14,.14,3.24,offset)
 const board=label(name,'#fff','#154369')
 box(g,steel,offset,2.5,0,1.38,.32,.07)
 for(const s of [-1,1]){
  panel(g,stopSign,offset,2.98,s*.02,.46,.6,s<0?Math.PI:0)
  panel(g,board,offset,2.5,s*.04,1.34,.27,s<0?Math.PI:0)
 }
 if(!shelter)return
 solid(g,6.3,2.42,3.18,0,0,2.82)
 solid(g,5.8,.1,2.9,0,-1)
 solid(g,3.84,.54,.94,0,-.53)
 for(const s of [-1,1]){
  solid(g,.1,2,2.9,2.88*s)
  for(const v of [-1,1])box(g,steel,2.88*s,1.43,v,.12,2.86,.12)
  box(g,shelterGlass,2.88*s,1.56,0,.053,2.41,2)
  box(g,steel,2.88*s,1.19,0,.12,.081,2)
  box(g,steel,1.54*s,.26,-.53,.095,.52,.44)
 }
 box(g,shelterGlass,0,1.56,-1,5.76,2.41,.058)
 box(g,steel,0,1.19,-1,5.76,.081,.12)
 for(let j=-1;j<=1;j++)box(g,steel,j*1.45,1.44,-1,.087,2.9,.1)
 box(g,steel,0,.49,-.53,3.84,.097,.54)
 box(g,steel,0,.75,-.77,3.84,.46,.071)
 box(g,0x54636b,0,2.9,0,6.33,.23,2.47)
 box(g,blue,0,3.05,0,6.35,.13,2.51)
 panel(g,board,0,2.92,1.27,2,.36)
}
const wheel=new T.TorusGeometry(.324,.029,5,16)
function bicycle(g,u,c){
 const bike=group(g,u,0,0);bike.rotation.y=Math.PI/2
 for(const s of [-1,1]){
  mesh(bike,wheel,0x262f34,s*.54,.36,0)
  for(let i=0;i<4;i++){
   const x=.32*cos(i*.785),y=.32*sin(i*.785)
   pole(bike,silver,[s*.54-x,.36-y,0],[s*.54+x,.36+y,0],.006,.006,4)
  }
 }
 const a=[-.54,.36,0],b=[-.19,.82,0],d=[.36,.81,0],e=[0,.34,0]
 for(const [p,q] of [[a,b],[b,d],[d,e],[b,e],[a,e],[[.54,.36,0],[.3,1.06,0]]])pole(bike,c,p,q,.029,.029,6)
 box(bike,steel,.3,1.075,0,.042,.041,.48)
 box(bike,0x342d29,-.21,.876,0,.24,.079,.16)
}
function rack(x,z,n){
 if(!clearance(x,z,1.25))return
 const g=group(world,x,0,z)
 if(Math.abs(x+54.47)<.1||Math.abs(x+72)<.1)g.rotation.y=.71
 else if(n%2===0&&Math.abs(z)>250)g.rotation.y=Math.PI/2
 const count=Math.min(6,Math.ceil(n/2))
 for(let j=0;j<count;j++){
  const u=(j-(count-1)/2)*.81
  for(const s of [-1,1])tube(g,steel,u,.4,s*.34,.033,.8,.033,6)
  box(g,steel,u,.79,0,.061,.063,.74)
  if(j===0||j===3)bicycle(g,u+.11,j?0xc05236:blue)
 }
 solid(g,(count-1)*.81+.28,.81,.95)
}
export function streetscape(){
 // Continue the dash spacing through bends on mapped divided roads.
 for(const line of dividers){
  let offset=0
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],w=Math.hypot(u-x,v-z)
   for(let d=offset;d<w;d+=10){
    const end=Math.min(w,d+3.2),start=Math.max(d,0)
    if(end<=start)continue
    const mid=(start+end)/(2*w)
    marking(world,x+(u-x)*mid,.022,z+(v-z)*mid,.165,end-start,Math.atan2(u-x,v-z))
   }
   offset=(offset-w)%10
  }
 }
 for(const line of kerbs)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],w=Math.hypot(u-x,v-z)
  if(w>.25)box(world,0xbebbb1,(x+u)/2,.057,(z+v)/2,.22,.124,w+.035).rotation.y=Math.atan2(u-x,v-z)
 }
 for(const [x,z,a,w,lines] of crossings){
  const g=group(world,x,.029,z);g.rotation.y=a
  if(!lines){
   const n=Math.ceil(w/.94)
   for(let j=0;j<n;j++)marking(g,w*((j+.5)/n-.5),0,0,w/n*.54,3.28)
  }
  for(const s of [-1,1])marking(g,0,0,s*1.74,w,.16)
 }
 plazas()
 for(const pt of platforms)platform(...pt)
 // The Ellicott boarding area is on the covered section of Lee Road.
 platform(-71,-969.38,Math.PI/2,'Ellicott Complex',false)
 for(let z=-1000;z<=-820;z+=10){
  const x=-74.83+(z+969.38)*.012
  if(!blocked(x,z,4.8,.04)||blocked(x,z,4,.04))continue
  for(const side of [-1,1]){
   box(world,steel,x+side*2.94,4.57,z,.52,.15,3.2)
   box(world,0xfff4c8,x+side*2.94,4.47,z,.4,.06,3)
  }
 }
 for(const pt of flags)flag(...pt)
 for(const pt of racks)rack(...pt)
 for(const [x,z] of recycling){
  if(!clearance(x,z,1.12))continue
  for(const s of [-1,1]){
   box(world,s===1?0x305f52:blue,x+s*.6,.58,z,1.12,1.16,.88)
   box(world,steel,x+s*.6,1.19,z,1.17,.13,.92)
  }
  barrier(x,z,2.37,.92,1.27)
 }
}
