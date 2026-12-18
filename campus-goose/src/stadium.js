import {T,world,box,group,pole,tube,mesh,panel,canvasMat,sin,cos} from './kit'
import {barrier,footprint,shape,surface,data} from './land'
import {track,lanes} from './streetscape.json'
import {logo} from './campus'

const chalk=0xfaf8eb,blue=0x1759ab
function stripe(p,y,color,w,h){
 for(let i=0;i<p.length;i++){
  const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
  box(world,color,(x+u)/2,y,(z+v)/2,Math.hypot(u-x,v-z)+.014,h,w).rotation.y=Math.atan2(z-v,u-x)
 }
}
function stadiumTrack(){
 surface(track,0x3f78a0,.03)
 surface([track[1]],0x4a8255,.021)
 for(const line of [...track,...lanes])stripe(line,.039,0xc0d5db,.067,.008)
 for(let i=0;i<8;i++){
  box(world,chalk,651.97-i*1.18,.042,131+i*3.9,1.17,.007,.098)
  box(world,chalk,567.98+i*1.2,.042,54-i*3.9,1.17,.007,.098)
 }
}
// Follow the five surveyed facets at both the lower and upper edge.
// Each terrace has its own height for geese flying over the seats.
function southStand(){
 const p=data.structures.find(([name])=>name==='South Grandstand')[3]
 const row=t=>p.slice(0,6).map(([x,z],i)=>{
  const [u,v]=p[p.length-1-i]
  return [x+(u-x)*t,z+(v-z)*t]
 })
 const count=36
 for(let j=0;j<count;j++){
  const a=row(j/count),b=row((j+1)/count),slab=[...a,...b.reverse()],h=1+j*.46
  const geo=new T.ExtrudeGeometry(shape([slab]),{depth:h,bevelEnabled:false})
  mesh(world,geo,0xa0a4a6).rotation.x=-Math.PI/2
  footprint(slab,h+.34)
  const line=row((j+.65)/count)
  for(let i=0;i<5;i++){
   const [x,z]=line[i],[u,v]=line[i+1]
   const g=group(world,(x+u)/2,h,(z+v)/2);g.rotation.y=Math.atan2(z-v,u-x)
   const width=Math.hypot(u-x,v-z)-1.44
   box(g,j%12?blue:chalk,0,.19,0,width,.39,.26)
   box(g,0x3c76a8,0,.16,-.21,width,.13,.46)
  }
 }
 for(const s of [-1,1]){
  const x=s>0?657:564
  floodlight(world,x,214)
 }
}
function floodlight(g,x,z){
 tube(g,0x8b8986,x,17,z,.56,34,.28)
 box(g,0x545e64,x,35,z,11.4,3.1,.39)
 for(let j=-5;j<=5;j++)for(let i=-1;i<=1;i++){
  box(g,0xe9e6da,x+j,35+i,z,.78,.83,.46)
 }
 const pos=g.localToWorld(new T.Vector3(x,0,z))
 barrier(pos.x,pos.z,1.12,1.12,34)
}
function stenciled(text){
 return canvasMat(768,160,c=>{
  c.fillStyle='#fff';c.font='900 159px sans-serif';c.textAlign='center'
  c.fillText(text,384,139,740)
 },true)
}
function markings(field){
 const yard=[10,20,30,40,50].map(n=>stenciled(n))
 const buffalo=stenciled('B U F F A L O')
 for(const side of [-1,1]){
  const title=panel(field,buffalo,0,.062,side*50.29,39.5,7.9)
  title.rotation.set(-Math.PI/2,0,side>0?Math.PI:0)
  for(let j=-4;j<=4;j++){
   const label=panel(field,yard[4-Math.abs(j)],side*16,.065,j*9.144,10.43,2.05)
   label.rotation.set(-Math.PI/2,0,side*Math.PI/2)
  }
 }
 const center=panel(field,logo,0,.069,0,9,9)
 center.rotation.set(-Math.PI/2,0,Math.PI/2)
}
export function stadium(){
 const field=group(world,610,0,93);field.rotation.y=.005
 stadiumTrack()
 southStand()
 markings(field)
 for(let i=0;i<20;i++){
  box(field,i%2?0x52905c:0x4e8855,0,.024,(i-9.5)*4.572,49,.01,4.575)
  box(field,chalk,0,.032,(i-10)*4.572,49,.008,.124)
 }
 for(const s of [-1,1]){
  box(field,blue,0,.037,s*50.29,49,.01,9.1)
  box(field,chalk,s*24.38,.052,0,.14,.007,109.76)
  for(const z of [45.72,54.86])box(field,chalk,0,.052,z*s,49,.009,.138)
  for(let j=-50;j<50;j++)box(field,chalk,6*s,.037,j*.914,.6,.006,.085)
  const post=field.localToWorld(new T.Vector3(0,0,s*56))
  barrier(post.x,post.z,.34,.34,3.4)
  for(const j of [-1,1]){
   const arm=field.localToWorld(new T.Vector3(j*2.84,0,s*56))
   footprint([[arm.x-.1,arm.z-.1],[arm.x+.1,arm.z-.1],[arm.x+.1,arm.z+.1],[arm.x-.1,arm.z+.1]],11,3.3)
  }
  tube(field,0xf4cc24,0,1.7,s*56,.16,3.4)
  pole(field,0xffd231,[-2.84,3.4,s*56],[2.84,3.4,s*56],.111)
  for(let j of [-1,1])tube(field,0xffd231,2.84*j,7.2,s*56,.082,7.62)
 }
 for(const [x,z,a,w,d,n] of [[560,101,Math.PI/2,136,41,41],[661,93,-Math.PI/2,137,43,42]]){
  const g=group(world,x,0,z);g.rotation.y=a
  const step=d/n
  for(let i=0;i<n;i++){
   const h=i*.47+1
   const offset=i*step
   barrier(x-offset*sin(a),z-offset*cos(a),step,w,h+.41)
   box(g,i%3?0x888b93:0xa3a6a8,0,h/2,-i*step,w,h,step)
   for(let j=-4;j<=4;j++)box(g,i%12?blue:chalk,j*w/9,h+.19,-i*step-.23,w/9-1.35,.44,.25)
  }
  const press=x===560
  if(press){
   barrier(x-39,z,10,74,26)
   for(let j=-8;j<=8;j++)box(g,chalk,j*4.28,24,-33.84,.18,3.14,.18)
   box(g,0x8a5944,0,22,-39,74,9,10)
   box(g,0x46677b,0,24,-33.97,70,3,.17)
   box(g,chalk,0,26,-38,77,.44,13)
  }
  for(const j of [-1,1])floodlight(g,44*j,-d)
 }
 for(let i=0;i<6;i++){
  const x=500+i*14.75+(i>=3?17:0)
  box(world,0x388797,x,.026,-135,11,.018,24)
  for(const j of [-1,1]){
   box(world,chalk,x+5.33*j,.041,-135,.08,.006,24)
   box(world,chalk,x,.041,-135+11.9*j,10.8,.006,.08)
  }
  box(world,0x354140,x,.55,-135,11.4,1,.053)
  box(world,chalk,x,1.04,-135,11.4,.06,.076)
 }
}
