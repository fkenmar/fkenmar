import {T,scene,world,box,tube,mesh,batch,canvasMat,cos,sin,TAU} from './kit'
import {data,bounds,footprint,blocked,inside,edgeDist} from './land'
import {edge} from './structure'
import survey from './amherst-roofs.json'

// The distant facade already depicts the windows. Stream dimensional trim,
// glass and planting beds only near the player, keeping the same bay spacing.
const styles={
 clapboard:[.36,.51],sage:[.36,.51],bluegray:[.4,.51],
 russet:[.4,.53],buff:[.44,.51],house:[.43,.47]
}
const homes=new Map(),surfaces=[],pools=[]
const key=(x,z)=>x*65536+z
const tile=x=>Math.floor(x/64)
const ivory=0xf1e7d3,iron=0x32414a,bronze=0x7f5739
const crown=new T.IcosahedronGeometry(1)
const leaf=(g,c,x,y,z,w,h,d)=>mesh(g,crown,c,x,y,z,w,h,d)
const dot=(face,x,z)=>[face.x+face.u*x+face.v*z,face.z-face.v*x+face.u*z]

// Reuse each mesh and its instance buffer across neighborhoods. One draw
// call per type, regardless of the number of houses in range.
function model(create,cast=true){
 const g=new T.Group()
 create(g)
 batch(g)
 const {geometry,material}=g.children[0]
 let obj,used=0
 const pool={
  reset(){used=0},
  draw(){
   if(!obj)return
   obj.visible=used>0
   obj.count=used
   if(!used)return
   obj.instanceMatrix.clearUpdateRanges()
   obj.instanceMatrix.addUpdateRange(0,16*used)
   obj.instanceMatrix.needsUpdate=true
  }
 }
 pools.push(pool)
 return (f,x,y,z,w=1,h=1,d=1)=>{
  if(!obj||used===obj.instanceMatrix.count){
   const old=obj
   obj=new T.InstancedMesh(geometry,material,Math.max(64,used*2))
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
   obj.frustumCulled=false
   obj.receiveShadow=true;obj.castShadow=cast
   if(old){
    obj.instanceMatrix.array.set(old.instanceMatrix.array)
    old.removeFromParent();old.dispose()
   }
   scene.add(obj)
  }
  const a=obj.instanceMatrix.array,i=16*used++
  a[i]=w*f.u;a[i+2]=-w*f.v;a[i+5]=h;a[i+8]=d*f.v;a[i+10]=d*f.u
  a[i+12]=f.x+f.u*x+f.v*z;a[i+13]=y;a[i+14]=f.z-f.v*x+f.u*z
 }
}

// A cool upper sky and dark tree line behind a partly drawn blind. Reserve
// an alternate pane for a few warm windows so the block looks occupied.
function glazing(warm){
 const glass=canvasMat(256,320,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h)
  for(const [p,color] of [[0,'#2f4956'],[.34,'#8ab0bd'],[.62,'#748c8f'],[1,'#1f3240']])sky.addColorStop(p,color)
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  for(let i=0;i<46;i++){
   const x=i*71%260,y=190+36*sin(i*2.86),r=15+12*cos(i)
   c.fillStyle=i%4?'#21414475':'#60482766'
   c.fillRect(x,y,3,h-y)
   c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  if(warm){
   const lamp=c.createRadialGradient(190,210,13,190,210,175)
   lamp.addColorStop(0,'#ffe491e6');lamp.addColorStop(.38,'#efa3529e');lamp.addColorStop(1,'#9d513800')
   c.fillStyle=lamp;c.fillRect(0,0,w,h)
   c.fillStyle='#ffeac5';c.beginPath();c.moveTo(171,180);c.lineTo(206,180);c.lineTo(227,219);c.lineTo(151,219);c.fill()
   c.fillStyle='#604334';c.fillRect(186,219,6,101)
  }
  for(let i=0;i<(warm?15:6);i++){
   c.fillStyle='#e5dacaaf';c.fillRect(0,i*8,w,6)
   c.fillStyle='#3e404252';c.fillRect(0,i*8+6,w,2)
  }
  c.fillStyle='#e1f7ff23';c.beginPath();c.moveTo(0,0);c.lineTo(50,0);c.lineTo(206,h);c.lineTo(144,h);c.fill()
  c.fillStyle='#10171f40';c.fillRect(0,0,w,13);c.fillRect(0,0,8,h)
 },true)
 glass.transparent=false;glass.depthWrite=true
 return model(g=>mesh(g,new T.PlaneGeometry(),glass,0,0,.019),false)
}
const panes=[glazing(false),glazing(true)]
function frame(shutters){
 return model(g=>{
  for(const s of [-1,1]){
   box(g,ivory,s*.5,0,.039,.049,1.06,.093)
   if(shutters){
    box(g,iron,s*.699,0,.024,.223,1.05,.062)
    for(const k of [-1,1])box(g,0x48525a,s*.699,k*.46,.06,.223,.045,.036)
   }
  }
  box(g,ivory,0,.52,.056,1.12,.065,.125)
  box(g,0xdccfb7,0,-.52,.085,1.14,.063,.195)
  box(g,ivory,0,0,.04,1,.029,.046)
  box(g,ivory,0,0,.037,.023,1,.041)
  box(g,0xc7baa1,0,-.564,.045,1.051,.042,.101)
 })
}
const frames=[frame(false),frame(true)]
const flowerbox=model(g=>{
 box(g,0x795043,0,0,.236,1.02,.2,.26)
 box(g,0xa96647,0,.091,.236,1.066,.051,.29)
 for(let i=0;i<7;i++){
  const x=(i-3)*.14
  leaf(g,i%2?0x416134:0x597541,x,.138,.26,.133,.10,.157)
  leaf(g,[0xd0772a,0xe9aa33,0xa43c44][i%3],x,.222+.026*sin(i),.31,.078,.06,.076)
 }
})
const hardware=model(g=>{
 box(g,0x34454b,0,0,.036,.134,.29,.12)
 box(g,0xffdfa0,0,0,.16,.16,.248,.16)
 box(g,iron,0,.144,.16,.23,.055,.23)
 box(g,iron,0,-.144,.16,.21,.048,.21)
 for(const s of [-1,1])box(g,bronze,s*.073,0,.238,.014,.25,.02)
})
const gutter=model(g=>{
 box(g,0xb7aa91,0,.5,.19,1,.08,.12)
 box(g,0xefe6d7,0,.514,.235,1,.042,.046)
 box(g,0xddd7c5,-.477,0,.112,.01,1,.097)
})
const bed=model(g=>{
 box(g,0x634332,0,.025,0,1,.05,.94)
 box(g,0x997e60,0,.066,.462,1,.092,.055)
 for(let i=-2;i<=2;i++){
  const c=[0x567449,0x5b6d35,0x39533a,0x465f34,0x596436][i+2]
  leaf(g,c,i*.185,.28,.048*sin(i*4),.147,.275+.082*cos(i*4),.406)
  leaf(g,i%2?0x728947:0x648050,i*.185+.031,.406,.114,.101,.17,.28)
 }
})
const mailbox=model(g=>{
 box(g,0x9f8869,0,.49,0,.11,.98,.11)
 box(g,0xdacba9,0,.959,.083,.17,.078,.47)
 box(g,0x374550,0,1.115,.115,.25,.245,.49)
 tube(g,0x475764,0,1.21,.115,.126,.49,.126,10).rotation.x=Math.PI/2
 box(g,0xe9e7dc,0,1.112,.364,.185,.08,.015)
 box(g,0xc33e2d,.132,1.255,.097,.025,.294,.034)
 box(g,0xd34b31,.132,1.386,.151,.028,.071,.116)
})
const paving=model(g=>{
 box(g,0xb2aa9c,0,.008,.5,1,.019,1)
 for(const s of [-1,1])box(g,0xc8bfb1,s*.48,.013,.5,.04,.024,1)
 for(let j=1;j<5;j++)box(g,0x877f73,0,.017,j/5,.92,.003,.0036)
},false)

// Use the same polygons as the terrain to reserve curbs and walkways.
// A small player-local raster replaces a full map-sized occupancy image.
const mask=document.createElement('canvas')
mask.width=mask.height=512
const ctx=mask.getContext('2d',{willReadFrequently:true})
let ox,oz,pixels
function surveyGround(x,z){
 if(pixels&&Math.abs(x-ox-128)<32&&Math.abs(z-oz-128)<32)return
 ox=Math.floor(x)-128;oz=Math.floor(z)-128
 ctx.setTransform(2,0,0,2,-2*ox,-2*oz)
 ctx.clearRect(ox,oz,256,256)
 for(const {l,t,r,b,loops,color} of surfaces){
  if(l>ox+256||t>oz+256||r<ox||b<oz)continue
  ctx.fillStyle=color;ctx.beginPath()
  for(const loop of loops){
   ctx.moveTo(loop[0][0],loop[0][1])
   for(let i=1;i<loop.length;i++)ctx.lineTo(loop[i][0],loop[i][1])
   ctx.closePath()
  }
  ctx.fill('evenodd')
 }
 pixels=ctx.getImageData(0,0,512,512).data
}
function ground(f,x,z){
 const i=Math.floor(2*(f.x+f.u*x+f.v*z-ox)),j=Math.floor(2*(f.z-f.v*x+f.u*z-oz))
 if(i<0||j<0||i>=512||j>=512)return 2
 const k=4*(i+j*512)
 return !pixels[k+3]?0:pixels[k]>230?1:2
}

// A short concrete apron beside the house only when a clear strip
// reaches the actual street edge. Never bridge over paths or waterways.
function driveway(f,side){
 const x=side*(f.w*.5+1.79)
 let length=24
 for(let i=-3;i<=3;i++){
  const u=x+i*.46
  let z=-3.5
  for(;z<24;z+=.4){
   const what=ground(f,u,z)
   if(what===2)return false
   if(what===1)break
   const [wx,wz]=dot(f,u,z)
   if(blocked(wx,wz,0,.26))return false
  }
  if(z<5||z>=24||i&&i>-3&&Math.abs(length-z)>1.1)return false
  length=Math.min(length,z)
 }
 paving(f,x,0,-3.45,2.78,1,length+3.16)
 const offset=x-side*1.866
 const [wx,wz]=dot(f,offset,length-.94)
 if(!ground(f,offset,length-.94)&&!blocked(wx,wz,0,.41))mailbox(f,offset,0,length-.94,1,1,side===1?1:.94)
 return true
}

function chimney(p,holes,id){
 const slope=survey.slopes[id]
 if(!slope||holes.length)return
 const [eave,peak,ridges]=slope
 const [x,z]=ridges.find(r=>r[2]===1)??[]
 if(x===undefined||!inside(x,z,p)||edgeDist(x,z,p)<1.5)return
 const height=peak-eave+.61
 box(world,0x914e38,x,eave+height/2,z,.66,height,.54)
 box(world,0x62483d,x,peak+.57,z,.76,.105,.635)
 box(world,0xdecdb4,x,peak+.661,z,.79,.094,.65)
 for(const s of [-1,1])tube(world,0x82462e,x+s*.16,peak+.771,z,.094,.19,.094,8)
 footprint([[x-.39,z-.32],[x+.39,z-.32],[x+.39,z+.32],[x-.39,z+.32]],peak+.86,eave)
}

// One continuous set of connected courses per footprint. A shared strip
// texture gives the stone plinth, soffit and drip edge their own finishes
// without creating four individual boxes on every wall of every house.
const courses=canvasMat(8,128,c=>{
 for(const [i,col] of ['#8b8075','#51483f','#cfc5af','#f8f1dc'].entries()){
  c.fillStyle=col;c.fillRect(0,i*32,8,32)
 }
},true)
courses.transparent=false;courses.depthWrite=true
function fascia(p,h){
 const points=[],uv=[],ix=[]
 const normals=p.map(([x,z],i)=>{
  const [u,v]=p[(i+1)%p.length],d=Math.hypot(u-x,v-z)||1
  return [(v-z)/d,(x-u)/d]
 })
 // Miter the offset at corners. Limit spikes on the acute bay windows.
 const corners=normals.map(([a,b],i)=>{
  const [u,v]=normals[(i+p.length-1)%p.length]
  const k=Math.max(.54,1+u*a+v*b)
  return [(a+u)/k,(b+v)/k]
 })
 const band=(y,d,top,out,color)=>{
  const start=points.length/3
  for(let j=0;j<p.length;j++){
   const [x,z]=p[j],[u,v]=corners[j]
   points.push(x+u*d,y,z+v*d,x+u*out,top,z+v*out)
   uv.push(.5,color,.5,color)
   const a=start+2*j,b=start+2*((j+1)%p.length)
   ix.push(a,a+1,b+1,a,b+1,b)
  }
 }
 band(.005,.06,.35,.06,.875)
 band(.35,.06,.37,0,.625)
 band(h-.23,0,h-.23,.21,.625)
 band(h-.23,.21,h-.161,.21,.375)
 band(h-.161,.21,h+.019,.21,.125)
 band(h+.019,.21,h+.032,0,.375)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 mesh(world,geo,courses)
}

export function residentialDetail(p,holes,id,kind,floors,eave,variation,style){
 const size=styles[style]
 if(!size||!floors||eave<=1.6)return
 fascia(p,eave)
 const seed=Number(id)%997||1
 const cottage=style==='clapboard'||style==='bluegray'||style==='sage'
 const detached=cottage&&kind!=='apartments'
 if(detached&&seed%4===1)chimney(p,holes,id)
 const home={p,floors,eave,seed,cottage,detached,size}
 const {x,z,w,d}=bounds(p)
 for(let i=tile(x-w/2);i<=tile(x+w/2);i++)for(let j=tile(z-d/2);j<=tile(z+d/2);j++){
  const k=key(i,j)
  if(!homes.has(k))homes.set(k,[])
  homes.get(k).push(home)
 }
}
export function finishResidential(){
 for(const name of ['roads','lots','paving','lake','woods']){
  for(const loops of data[name]){
   const {x,z,w,d}=bounds(loops[0])
   surfaces.push({l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2,loops,color:name==='roads'?'#f00':'#000'})
  }
 }
}

function trim(home,pos){
 const {p,floors,eave,seed,cottage,detached,size}=home
 const h=eave/floors,winH=h*size[1]
 let front,nearest=24
 for(let i=0;i<p.length;i++){
  const f=edge(p,i)
  if(f.w<2.5)continue
  const d=Math.hypot(pos.x-f.x,pos.z-f.z)-f.w*.5
  if(d>71)continue
  f.u=cos(f.angle);f.v=sin(f.angle)
  if(d<50&&detached&&f.w>4){
   for(let a=1;a<nearest;a++){
    const what=ground(f,0,a)
    if(what===1&&a>=5){front=f;nearest=a}
    if(what)break
   }
  }
  const count=Math.max(1,Math.round(f.w/3.52)),step=f.w/count,winW=step*size[0]
  if(cottage&&f.w>5)gutter(f,0,eave/2-.094,0,f.w,eave-.23,1)
  for(let j=0;j<count;j++){
   const x=step*(j+.5-count*.5),k=seed*17+i*31+j*37
   for(let level=0;level<floors;level++){
    const y=(level+.51)*h
    frames[+cottage](f,x,y,0,winW,winH,1)
    panes[+(k%13===level)](f,x,y,0,winW,winH,1)
    if(!level&&d<38&&k%4===1&&h>=2.44)flowerbox(f,x,y-winH*.5-.209,0,winW,1,1)
   }
   if(!j&&d<36&&f.w>4)hardware(f,x-step*.418,Math.min(2.04,h*.67),0)
   if(d>64||k%5===3)continue
   const w=Math.min(3.7,step*.88)
   const [wx,wz]=dot(f,x,.69)
   if(!ground(f,x,.69)&&!ground(f,x-w*.5,1.16)&&!ground(f,x+w*.5,1.16)&&!ground(f,x,1.16)
       &&!blocked(wx,wz,0,.52))bed(f,x,0,.69,w,.72+.21*(k%4),1)
  }
 }
 if(front){
  const sign=seed%2?1:-1
  if(!driveway(front,sign))driveway(front,-sign)
 }
}

let cx=-1e6,cz=-1e6,stamp=0
export function showResidential(pos){
 if(Math.hypot(pos.x-cx,pos.z-cz)<8)return
 cx=pos.x;cz=pos.z;stamp++
 for(const pool of pools)pool.reset()
 let ready=false
 for(let i=tile(cx-74);i<=tile(cx+74);i++)for(let j=tile(cz-74);j<=tile(cz+74);j++){
  const rows=homes.get(key(i,j))
  if(!rows)continue
  if(!ready){surveyGround(cx,cz);ready=true}
  for(const home of rows)if(home.stamp!==stamp){
   home.stamp=stamp;trim(home,pos)
  }
 }
 for(const pool of pools)pool.draw()
}
