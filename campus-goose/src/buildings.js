import survey from './amherst-roofs.json'
import {pitchedRoof,roofPlant,rinkRoof} from './amherst-roofs'
import passage from './passage.json'
import profiles from './roof-profiles.json'
import {membrane,unionRoof} from './roofs'
import roofHeights from './roof-heights.json'
import {streets} from './streets'
import {recreation} from './recreation'
import {stadium} from "./stadium"
import {T,world,group,mesh,box,ball,tube,pole,panel,canvasMat,rand,sin,cos,TAU,hypot} from './kit'
import {logo} from './campus'
import {cap,sides,edge} from './structure'
import {data,structures,footprint,barrier,bounds,inside} from './land'

const white=0xeeeae0,teal=0x376574,brick=0x904f39,glass=0x345666,dark=0x283842
const styles={
 clapboard:['#ddd1b9',.36,.51],sage:['#a6b2a4',.36,.51],bluegray:['#a3afbd',.4,.51],
 russet:['#a3634a',.4,.53],buff:['#c7ac85',.44,.51],ribbon:['#c8bda9',.96,.58],
 metal:['#c3c7c5',0,0],
 brick:['#94583e',.5,.43],enamel:['#e6e4df',0,0],dorm:['#a86a46',.48,.53],
 gray:['#8b776d',.49,.52],limestone:['#dbd8c9',.86,.32],ochre:['#bd764c',.55,.51],
 sandstone:['#b69a73',.52,.52],lobby:['#26404a',.98,.64],warm:['#b2623f',.58,.49],plain:['#8c5241',0,0],patina:['#89af9f',0,0],tan:['#be9e7a',.34,.44],rust:['#ac7355',1,.46],
 dark:['#704b3d',.98,.32],library:['#94583c',.39,.49],plaza:['#b26949',.8,.56],
 pale:['#c8b393',0,0],knox:['#71534b',0,0],concrete:['#d8d1bd',.78,.36],
 davis:['#ac5737',1,.21],steel:['#99acb1',1,.79],glass:['#557588',1,.94],
 union:['#efece4',0,0],house:['#c29c74',.43,.47],arena:['#925946',.77,.36]
}
const mats={}
function cladding(key){
 if(mats[key])return mats[key]
 const [base,width,height]=styles[key]
 const m=canvasMat(768,384,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const masonry=!['concrete','pale','glass','steel','davis','knox','union'].includes(key)
  const size=key==='enamel'?32:masonry?9:key==='pale'?24:key==='union'?96:48
  for(let y=0;y<h;y+=size)for(let x=(y/size%2&&masonry?-size:0);x<w;x+=size*2){
   c.fillStyle='rgba(255,245,210,'+rand(.02,.1)+')'
   c.fillRect(x,y,size*2,size)
   c.fillStyle='rgba(50,30,28,'+rand(.024,masonry?.16:.07)+')'
   c.fillRect(x+.7,y+.8,size*2-1,size-1)
  }
  if(key==='enamel')for(let y=0;y<384;y+=32)for(let x=0;x<768;x+=32){
   c.fillStyle=['#e9e9e8','#cacdd1','#f5f3ee','#dedfdf','#eeece6'][Math.floor(rand(0,5))]
   c.fillRect(x+1,y+1,31,31)
  }
  if(key==='knox')for(let x=0;x<w;x+=4){c.fillStyle='#3f302c44';c.fillRect(x,0,1.8,h)}
  if(key==='metal'){
   for(let j=0;j<w;j+=24){
    c.fillStyle='#c4c8c8';c.fillRect(j,0,24,h)
    c.fillStyle='#989ea1';c.fillRect(j,0,4,h)
    c.fillStyle='#d9dddd';c.fillRect(j+4,0,3,h)
   }
  }
  const siding=['clapboard','bluegray','sage'].includes(key)
  const sash=siding||key==='russet'||key==='buff'
  if(siding||key==='ribbon'){
   c.fillStyle=base;c.fillRect(0,0,w,h)
   const step=siding?19.2:96
   for(let y=0;y<h;y+=step){
    c.fillStyle='#17282847';c.fillRect(0,y,w,2.4)
    c.fillStyle='#ffffff4a';c.fillRect(0,y+3,w,1.8)
   }
  }
  if(key==='ribbon'){
   c.fillStyle='#243948';c.fillRect(0,64,w,246)
   c.fillStyle='#ddd1be';c.fillRect(0,315,w,12)
  }
  if(!width)return
  for(let i=0;i<2;i++){
   const a=w/2*width,b=h*height,x=w*(i+.5)/2-a/2,y=h*.49-b/2
   if(key==='concrete'){
    c.fillStyle='#aa9c85';c.fillRect(i*384+8,8,368,368)
    c.fillStyle='#e9dfc9';c.beginPath();c.moveTo(x-34,y-98);c.lineTo(x+a+34,y-98);c.lineTo(x+a,y+4);c.lineTo(x,y+4);c.fill()
    c.fillStyle='#ded1b6';c.fillRect(x-11,y+b,a+22,101)
   }
   c.fillStyle='#543e3999';c.fillRect(x-3,y-4,a+6,b+14)
   c.fillStyle='#25343c';c.fillRect(x,y,a,b)
   const grad=c.createLinearGradient(0,y,0,y+b)
   grad.addColorStop(0,'#25343c');grad.addColorStop(.14,'#517384');grad.addColorStop(.59,i?'#516875':'#485e69');grad.addColorStop(1,'#2c4046')
   c.fillStyle=grad;c.fillRect(x+6,y+8,a-12,b-14)
   c.fillStyle='#95c9e62e';c.fillRect(x+6,y+9,a*.43,b-15)
   c.fillStyle='#23373e';c.fillRect(x+a/2-2,y,5,b)
   if(['house','dorm','warm','gray','ochre','brick','library','sandstone'].includes(key)){
    c.fillStyle='#171d2488';c.fillRect(x+4,y+4,a-8,10)
    c.fillStyle='#f4e6ce73';c.fillRect(x+7,y+7,a-14,b*(i?.12:.29))
    c.fillStyle='#413e3b';c.fillRect(x-4,y+b+4,a+8,6)
    c.strokeStyle='#c2ad93';c.lineWidth=3;c.strokeRect(x-1,y-1,a+2,b+2)
   }
   if(key==='steel'||key==='glass'||key==='house'||key==='plaza'||key==='lobby'){c.fillStyle='#243641';c.fillRect(x,y+b*.29,a,6)}
   if(sash){
    if(siding){
     for(const u of [x-43,x+a+12]){
      c.fillStyle=key==='clapboard'?'#3c4b42':'#323d4f';c.fillRect(u,y-5,32,b+11)
      for(let j=6;j<b-2;j+=7){c.fillStyle='#15142554';c.fillRect(u+4,y+j,24,2)}
     }
    }
    c.fillStyle='#1826327a';c.fillRect(x,y,a,19)
    c.fillStyle='#fff5e4';c.fillRect(x,y+b*.49,a,6)
    c.fillStyle='#f5ead7';c.fillRect(x+a*.5-2,y,4,b)
    c.strokeStyle='#eee6d7';c.lineWidth=8;c.strokeRect(x-1,y-2,a+2,b+4)
    c.fillStyle='#50352259';c.fillRect(x-13,y+b+8,a+27,7)
    c.fillStyle='#fcf2dd';c.fillRect(x-12,y+b+4,a+24,6)
    c.fillStyle='#e4d6bd';c.fillRect(x-9,y-11,a+18,6)
   }
   c.fillStyle='#dfdbca';c.fillRect(x-2,y+b,a+4,4)
  }
 },true)
 m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.transparent=false;m.depthWrite=true
 return mats[key]=m
}
function section(a,b){
 const u=b[0]-a[0],v=b[1]-a[1]
 const g=group(world,a[0]+u/2,0,a[1]+v/2);g.rotation.y=Math.atan2(v,-u);return g
}
function facade(p,i,offset=0){
 const {a,b,w}=edge(p,i)
 const face=section(a,b)
 face.translateX(offset);face.width=w
 return face
}
// Register actual rotated wall returns, piers and overhangs in map space.
function solid(g,c,x,y,z,w,h,d){
 const o=box(g,c,x,y,z,w,h,d)
 const p=rect(x,z,w,d).map(([x,z])=>{
  const v=g.localToWorld(new T.Vector3(x,0,z))
  return [v.x,v.z]
 })
 const base=g.getWorldPosition(new T.Vector3()).y+y-h/2
 footprint(p,base+h,base)
 return o
}
function bays(type,w){
 return Math.max(1,Math.round(w/({concrete:3,glass:2.5,steel:2.6,lobby:2.5,knox:4,dorm:3.15}[type]||3.52)))
}
function shell(p,h,key,levels=1,base=0,custom,holes=[],openTop=false){
 // Register each volume at its real base and roof, including stepped roofs
 // and penthouses. Camera and flight collisions follow the rendered mesh.
 footprint(p,base+h,base,holes)
 if(!openTop)mesh(world,cap(p,holes),key==='plaza'||key==='patina'?0x73a39b:membrane,0,base+h,0)
 if(base)mesh(world,cap(p,holes,true),0xa8a196,0,base,0)
 const faces=sides(p,holes,h,base,levels,(i,a,b,w,j)=>custom?.(i,a,b,w,j)??key,
  (type,w)=>styles[type][1]===0?w/8:bays(type,w)*.5)
 for(const [kind,{points,uv,idx}] of faces){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  const o=mesh(world,geo,cladding(kind));o.castShadow=true
 }
}
function rect(x,z,w,d){
 return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
}
function textSign(g,label,x,y,z,w,h,color='#fff',background='#0753ab'){
 const mat=canvasMat(1024,128,c=>{
  if(background){c.fillStyle=background;c.fillRect(0,0,1024,128)}
  c.fillStyle=color;c.font='bold 85px Arial, sans-serif';c.textAlign='center';c.fillText(label,512,94,954)
 })
 panel(g,mat,x,y,z,w,h)
}
// Floor-to-ceiling curtain wall with reflected sky, trees, and warm interior lighting.
const visionGlass=canvasMat(512,512,(c,w,h)=>{
 const sky=c.createLinearGradient(0,0,0,h)
 for(const [stop,color] of [[0,'#6295ae'],[.4,'#87abb5'],[.69,'#6d9297'],[.86,'#334a50'],[1,'#283d44']])sky.addColorStop(stop,color)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 for(let i=0;i<45;i++){
  const x=(i*72.91)%530,y=306+59*sin(i*1.4),r=23+23*cos(i*1.8)
  c.fillStyle=i%2?'#183e403e':'#31524665'
  c.beginPath();c.arc(x,y,r+14,0,TAU);c.fill()
  c.fillStyle='#2133395c';c.fillRect(x,y+42,4,104)
 }
 for(const x of [42,235,416]){c.fillStyle='#ffe3a6ac';c.fillRect(x,352,63,5)}
 c.fillStyle='#d7f7ff15';c.beginPath();c.moveTo(50,0);c.lineTo(185,0);c.lineTo(391,512);c.lineTo(254,512);c.fill()
},true)
visionGlass.transparent=false;visionGlass.depthWrite=true
function glazing(g,x,y,z,w,h,m,n,c=dark){
 const bottom=g.getWorldPosition(new T.Vector3()).y+y-h/2
 if(!g.userData.exteriorDoor&&bottom<.76){
  const rise=.76-bottom
  y+=rise/2;h-=rise
 }
 // Extend each glazed bay back through its host plane, including corners.
 const depth=Math.max(.12,z+.065)
 box(g,glass,x,y,z+.05-depth/2,w,h,depth)
 const pane=panel(g,visionGlass,x,y,z+.066,w-.1,h-.1);pane.receiveShadow=true
 for(let j=0;j<=m;j++)box(g,c,x+w*(j/m-.5),y,z+.083,.082,h,.088)
 for(let k=0;k<=n;k++)box(g,c,x,y+h*(k/n-.5),z+.085,w,.092,.091)
}
// Only these photographed elevations have exterior doors. Each entry names
// a specific wall, never a nearest-wall match. See the photos in README.
const photographedDoors=new Map([
 // Building, [wall, offset along wall, depth, width, leaves, frame]
 ['Student Union',       [6, 0,    .48,  4.9,   4,dark]],  // below the Lee Road bridge
 ['Center for the Arts', [2, 0,   1.31,  5.39,  4,white]], // south portico
 ['Broadview Arena',     [2,-3.05, .16, 31.66, 18,dark]]   // west marquee
])
function exteriorDoors(name,p){
 const spec=photographedDoors.get(name)
 if(!spec)return
 const [i,offset,z,w,n,c]=spec,g=facade(p,i,offset)
 g.userData.exteriorDoor=name
 glazing(g,0,1.5,z,w,3,n,1,c)
 solid(g,c,0,1.49,z-.01,w,2.98,.11)
 box(g,c,0,2.35,z+.16,w,.11,.13)
 for(let j=0;j<n;j++)box(g,c,(j+.5-n/2)*w/n,1,z+.2,w/n*.74,.068,.06)
}
// Coping and plinths wrap even the short edges of a footprint. Narrow returns
// use solid masonry rather than a window stretched across the whole wall.
function trim(p,h,top=0xc5beaf,base=0,plinth=true){
 for(let i=0;i<p.length;i++){
  const g=facade(p,i),w=g.width
  box(g,top,0,h-.035,0,w+.13,.19,.29)
  if(plinth)box(g,0x948b7d,0,base+.22,0,w+.072,.44,.16)
 }
}
function union(p){
 const [flat,shoulder,,eave]=profiles.union
 shell(p,flat,'brick',2,0,(i,a,b,w)=>i>=1&&i<=11?'union':w<3?'plain':undefined)
 unionRoof(p)
 // The brick wings continue behind the raised green roof.
 for(const r of [rect(-132.65,-157,8.6,32.9),rect(-60.26,-112,5.98,32.7)]){
  shell(r,shoulder-flat,'brick',1,flat)
  trim(r,shoulder,teal,flat,false)
 }
 // White curved entrance and deep upper loggias along the Lee Road arc.
 for(let i=1;i<=11;i++){
  const g=section(p[i],p[i+1]),w=hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])
  box(g,teal,0,eave,0,w+.11,.24,.46)
  box(g,0xaaa49d,0,1.3,.02,w,2.6,.12)
  if(i===1)continue
  if(i===11){glazing(g,0,4,.17,3.7,7.99,2,4);continue}
  const width=w*.73
  glazing(g,0,4,.17,width,7.99,2,4)
  box(g,0x4f504e,0,11.45,.05,width,3.25,.24)
  box(g,0x8e8d81,0,12.3,.26,width,1.51,.2)
  for(const s of [-1,1])box(g,white,s*width/2,11.44,.38,.24,3.44,.8)
  box(g,0xdedbd2,0,13.07,.37,width+.15,.22,.83)
  box(g,white,0,9.8,.34,width+.12,.23,.91)
  box(g,dark,0,10.77,.69,width,.091,.1)
  for(let j=0;j<17;j++)box(g,dark,width*(j/16-.5),10.32,.69,.037,.94,.05)
  if(i===6){
   solid(g,0x304859,0,3.27,.74,w+.08,.55,1.6)
   textSign(g,'STUDENT UNION',0,3.27,1.56,4.91,.58,'#ffffff',null)
  }
 }
 const east=facade(p,13)
 glazing(east,0,4,.09,9.4,7.91,5,4)
}
function arts(p){
 const [measured,tall,fly,returnHeight]=profiles.arts
 // The portico extends above the roof of the low wings.
 const h=measured
 shell(p,h,'pale',3)
 trim(p,h,white)
 // North stage block, taller east end and short south projection.
 for(const [x,z,w,d,top] of [[188.55,-138.2,42.9,31.5,tall],[217.2,-138.5,14.4,33,fly],[201,-111.7,12.7,21.5,returnHeight],[138.3,-148,27,12.1,h+2.2]]){
  plantRoom(rect(x,z,w,d),h,top,'pale')
 }
 for(const i of [2,14]){
  const g=facade(p,i)
  glazing(g,0,6.1,.07,g.width,12.2,6,5,white)
  for(const j of [-1,1]){
   solid(g,white,j*4.68,8,.71,.63,16,2.66)
   if(i===2)solid(g,white,2.86*j,1.52,.68,.32,3.04,1.52)
   if(i===2)box(g,white,j*3.76,3.99,.29,1.76,.26,.65)
  }
  solid(g,white,0,14.31,.77,10.05,4.38,2.57)
  for(let j=-4;j<=4;j++)box(g,0xb9b8b3,j*1.07,14.37,2.062,.026,4.2,.024)
  if(i===2)textSign(g,'CENTER FOR THE ARTS',0,14.43,2.1,9.2,1.05,'#242d33',null)
  if(i===2)solid(g,white,0,3.55,.64,6.04,1.15,1.53)
 }
 // The north lobby projects 14 m past its wings. Each bay belongs to
 // the corresponding wing edge, independent of how far the entry projects.
 for(const [i,x] of [[4,4.6],[0,-22.9],[12,-6.6],[16,1.3]]){
  const g=facade(p,i,x)
  box(g,white,0,8.83,.4,4.66,7.89,1.1)
  glazing(g,0,8.96,.94,4.18,6.76,3,4,white)
  box(g,0x8c9396,0,2.46,.06,.14,4.92,.19)
 }
 for(const [i,xs] of [[4,[-6]],[0,[-14,-6,6,17,25]],[9,[-22,0,22]],[21,[-35,-28,23,30,37]],[12,[6]],[18,[-8,0,8]]]){
  const g=facade(p,i)
  for(const x of xs)glazing(g,x,1.75,.018,4.08,3,3,2,white)
 }
 for(const i of [1,3,13,15]){
  const g=facade(p,i)
  glazing(g,0,6,.015,g.width-.26,11.9,Math.round(g.width/1.7),5,white)
 }
 // One solid triangular prism, with both gables and a continuous curb.
 const front=edge(p,2),back=edge(p,14)
 const length=hypot(front.x-back.x,front.z-back.z)+4.04
 const g=group(world,(front.x+back.x)/2,h,(front.z+back.z)/2)
 g.rotation.y=Math.atan2(front.x-back.x,front.z-back.z)
 box(g,white,0,.4,0,10.14,.83,length)
 const profile=new T.Shape([new T.Vector2(-5,0),new T.Vector2(5,0),new T.Vector2(0,5)])
 mesh(g,new T.ExtrudeGeometry(profile,{depth:length,bevelEnabled:false}),0x62919e,0,.75,-length/2)
 for(const j of [-1,1]){
  for(let k=0;k<=46;k++)box(g,white,j*2.5,3.29,length*(k/46-.5),7.26,.14,.12).rotation.z=-j*Math.PI/4
  for(let k=0;k<=5;k++)box(g,white,j*(k+.018),5.81-k,0,.11,.11,length+.16)
  const z=j*(length/2+.07)
  box(g,white,0,3.27,z,.17,5.08,.25)
  box(g,white,0,3.27,z,5.11,.11,.21)
  for(const side of [-1,1]){
   box(g,white,side*2.51,3.3,z,7.25,.24,.31).rotation.z=-side*Math.PI/4
   pole(g,white,[0,.78,z],[2.5*side,3.28,z],.07)
  }
 }
}
function baird(p){
 shell(p,.72,'knox')
 const g=group(world,285.87,0,-346.18);g.rotation.y=-Math.PI/4
 const marble=0xf6efda
 for(let i=-1;i<=1;i++){
  const x=i*4.33
  solid(g,0x837765,x,1.12,0,3.58,1.31,3.92)
  box(g,marble,x,1.96,0,2.02,.42,2.06)
  tube(g,0xd8d0bc,x,2.37,0,1.03,.39,.95,24)
  tube(g,marble,x,9.33,0,.86,13.76,.69,28)
  for(let j=0;j<20;j++){
   const a=j*TAU/20
   pole(g,0xefe6cc,[x+.85*sin(a),2.51,.85*cos(a)],[x+.68*sin(a),16.16,.68*cos(a)],.062,.052,5)
  }
  tube(g,marble,x,16.31,0,.77,.57,1.07,20)
  box(g,marble,x,16.75,0,2.43,.43,2.41)
  for(const j of [-1,1])for(const k of [-1,1]){
   const o=tube(g,0xede6d3,x+j*.89,16.41,k*1.01,.386,.59,.386,16);o.rotation.x=Math.PI/2
   ball(g,0xc9c1af,x+j*.89,16.41,k*1.31,.17,.17,.079,1)
  }
 }
 box(g,marble,0,17.58,0,9.29,1.41,1.73)
 box(g,0xe0d7be,0,18.29,0,8.85,.22,1.94)
 box(g,marble,0,18.93,0,3.42,1.22,1.8)
 for(const [x,z,h] of [[-5,5,2.1],[-7,-2,1.6],[7,2,1.9],[1,6,2.2]]){
  solid(g,0x96897b,x,.64,z,3.11,1.77,3.1)
  tube(g,marble,x,1.52+h/2,z,.9,h,.92,16)
 }
}
function commons(p){
 shell(p,9.1,'plaza',2,0,(i,a,b,w)=>w<2.8||i===11?'plain':undefined)
 // A continuous low copper roof replaces intersecting sloped edge strips.
 shell(p,1.03,'patina',1,9.1)
 trim(p,10.13,0x8fb5a7)
 for(let i=0;i<p.length;i++){
  const g=facade(p,i),w=g.width
  box(g,white,0,8.74,.03,w+.22,.82,.52)
  box(g,0x95604b,0,4.36,.01,w+.16,.25,.4)
  if(w<6||i===11)continue
  const bays=Math.max(1,Math.round(w/5.7))
  for(let k=0;k<=bays;k++){
   const x=(k/bays-.5)*(w-.52)
   box(g,0xa96045,x,2.16,.09,.49,4.32,.38)
   box(g,0x796759,x,.41,.1,.51,.82,.44)
  }
  if([7,9,14,15,45,46].includes(i))glazing(g,0,2,.09,w-.98,3.53,bays*3,2,dark)
 }
 const g=facade(p,11)
 glazing(g,0,5.87,.14,9.66,3.61,6,3,white)
 box(g,white,0,8.04,.03,10.35,1.31,.5)
 textSign(g,'THE COMMONS',0,8.04,.31,8.97,1.08,'#a42027',null)
 for(const side of [-1,1])glazing(g,side*3.83,1.99,.082,1.86,2.14,2,1,dark)
 glazing(g,0,1.99,.12,4.17,2.14,3,2,dark)
 // Brick arcade, keystones, fanlight and radial glazing bars.
 for(const x of [-4.83,-2.46,2.46,4.83])solid(g,brick,x,2.11,.32,.62,4.22,1.13)
 for(const x of [-3.65,0,3.65]){
  const r=x?1.26:2.41
  const point=u=>[x+r*u,3.03+.69*(1-u*u),.51]
  for(let j=0;j<16;j++)pole(g,j===8?white:0xa75d3e,point(j/8-1),point((j+1)/8-1),.31,.31,6)
 }
 box(g,brick,0,4.16,.43,10.22,.56,1.11)
 const fan=new T.Shape()
 fan.moveTo(-3.25,0);fan.quadraticCurveTo(0,4.31,3.25,0);fan.closePath()
 mesh(g,new T.ExtrudeGeometry(fan,{depth:1.4,bevelEnabled:false}),0x739ca5,0,8.94,-.92)
 const point=u=>[3.25*u,8.94+2.16*(1-u*u),.54]
 for(let j=-8;j<8;j++){
  pole(g,white,point(j/8),point((j+1)/8),.096)
  if(j%2===0&&j>-8)pole(g,white,[0,8.94,.54],point(j/8),.049)
 }
 const tower=group(world,6,0,-227.6)
 solid(tower,0x756554,0,.24,0,11,.48,11)
 for(const x of [-2.25,2.25])for(const z of [-2.25,2.25]){
  solid(tower,brick,x,2.45,z,1.49,4.9,1.49)
  box(tower,dark,x,11,z,.23,15.76,.23)
  pole(tower,dark,[x,18.8,z],[0,23,0],.143)
  for(let i=0;i<7;i++)pole(tower,dark,[x,5+i*1.88,z],[x,6.88+i*1.88,-z],.055)
 }
 for(let y=5;y<19;y+=1.88)for(const s of [-1,1]){
  box(tower,dark,0,y,s*2.27,4.74,.126,.12)
  box(tower,dark,s*2.27,y,0,.12,.126,4.74)
 }
 const clock=canvasMat(256,256,c=>{
  c.fillStyle='#e6e2cf';c.beginPath();c.arc(128,128,123,0,TAU);c.fill()
  c.translate(128,128);c.fillStyle='#273646'
  for(let j=0;j<12;j++){c.fillRect(-3,94,6,23);c.rotate(TAU/12)}
  c.fillRect(-5,-83,10,88);c.rotate(.91);c.fillRect(-5,-63,10,68)
 })
 for(let y=19;y<22.91;y+=.69)for(const s of [-1,1]){
  const r=2.26*(23-y)/4;box(tower,dark,0,y,s*r,2*r,.1,.11);box(tower,dark,s*r,y,0,.11,.1,2*r)
 }
 for(let i=0;i<4;i++){
  const face=group(tower);face.rotation.y=i*Math.PI/2
  panel(face,clock,0,16.2,2.51,3.78,3.78)
 }
 footprint(rect(6,-227.6,5.86,5.86),19,4.86)
}
function arena(p){
 const [court,west,pool]=profiles.arena,h=13.41
 // Lower rear wing, intermediate elevation behind the marquee, high court at the south.
 const middle=[...p.slice(0,9),...p.slice(11)]
 shell(p,pool,'arena',2,0,i=>i===2?'plain':undefined)
 shell(middle,h-pool,'plain',1,pool)
 trim(p,pool,0xb89074,0,false);trim(middle,h,0xb89074)
 plantRoom(rect(287,-40.9,52.5,42.6),h,west,'plain')
 const main=rect(304.8,20.9,88,80.8)
 shell(main,court-h,'plain',1,h)
 trim(main,court,0xb89074,h,false)
 for(const i of [1,3]){
  const face=facade(main,i)
  for(let j=-6;j<=6;j++)box(face,0xa5644b,j*6.55,(court+h)/2,.085,.52,court-h,.4)
  box(face,0xc4b19a,0,court-1.6,.1,face.width,.34,.4)
 }
 const g=facade(p,2,-3.05)
 solid(g,0x485863,0,6.94,1.62,36,6.76,3.55)
 glazing(g,0,6.96,3.39,35.45,6.62,18,2)
 // Sloped transom with enclosed end returns.
 box(g,0xb2b5af,0,11.22,1.66,36.5,.31,4.11).rotation.x=.53
 for(const s of [-1,1]){
  const end=new T.Shape([new T.Vector2(0,0),new T.Vector2(0,2),new T.Vector2(3.45,0)])
  mesh(g,new T.ExtrudeGeometry(end,{depth:.11,bevelEnabled:false}),0x758089,s*18,10.26,0).rotation.y=-Math.PI/2
  solid(g,brick,s*17,1.8,1.61,1.38,3.6,3.51)
 }
 for(let i=-3;i<=3;i++)solid(g,dark,i*4.57,1.8,.39,.19,3.6,.69)
 box(g,0x154678,0,3.83,3.59,35.92,.58,.3)
 textSign(g,'H O M E   O F   T H E   B U L L S',0,3.83,3.76,15,.57,'#ffffff',null)
 textSign(g,'BUFFALO',0,7.31,3.59,14,3.25,'#f6f6ef','#155692')
}
function davis(p){
 // The projecting copper bar and low laboratory wing share a lobby.
 // Keep the slanted north and south ends in the actual upper footprint.
 const west=[p[0],p[1],p[2],p[3],p[4],p[5],[-203.76,-327.19]]
 const east=p.slice(9).concat([p[0]])
 const base=3.75
 shell(p,base,'lobby')
 shell(west,profiles.davis[0]-base,'davis',4,base,i=>i===5?'plain':undefined)
 shell(east,10.88,'limestone',3,base,(i,a,b,w)=>w<9?'pale':undefined)
 trim(west,profiles.davis[0],0x73493a,base,false);trim(east,14.63,0xe6e0d2,base,false)
 const g=facade(west,5),w=g.width
 box(g,0xaa694a,0,12.07,0,w,16.64,.19)
 for(let i=0;i<105;i++)box(g,0x89543d,0,3.87+.158*i,.1,w,.023,.051)
 for(const [y,h] of [[5.49,1],[9.8,.48],[15.04,.55],[18.29,2.24]]){
  box(g,0x6f463a,0,y,.142,w-.06,h,.082)
  if(h>2)for(let i=0;i<16;i++)box(g,0x483835,0,y-1+i*.13,.192,w-.36,.041,.09)
 }
 for(const y of [7.72,12.19]){
  glazing(g,-1.58,y,.17,w-3.23,1.42,12,1)
  box(g,0x6c412f,-1.57,y+.8,.24,w-3.18,.15,.52)
 }
 for(const side of [-1,1])box(g,0x744734,side*(w/2-.066),12.09,.104,.17,16.7,.28)
 // Glazing faces the street along the short facet at ground level.
 const ground=facade(p,5)
 glazing(ground,0,1.85,.04,ground.width-.32,3.58,8,2)
 const north=facade(p,10)
 glazing(north,25.9,7.2,.14,7.15,14.32,4,7)

 box(north,0xdcd6c6,19.02,5.24,.111,6.5,2.45,.28)
 textSign(north,'Barbara and Jack',19,5.56,.27,4.52,.62,'#212933',null)
 textSign(north,'Davis Hall',19,4.85,.27,3.32,.81,'#212933',null)
 for(let j=0;j<11;j++)box(north,0xf1ede2,11.61-j*3.84,8.96,0,.23,11.22,.56)
 const south=facade(p,18)
 glazing(south,0,7.29,.12,south.width-.38,14.52,22,7)
}
// Enclosed rooftop service volumes, with coping, louver blades and side returns.
// Height and flight clearance use the same local datum as the parent roof.
function plantRoom(r,base,top,style='plain'){
 shell(r,top-base,style,1,base)
 trim(r,top,0xbdb9ab,base,false)
 const height=(top-base)*.59
 for(const i of [0,2]){
  const g=facade(r,i),w=g.width*.76,y=(base+top)*.5
  const n=Math.ceil(w/5)
  for(let j=0;j<n;j++){
   const x=w*((j+.5)/n-.5)
   box(g,0x39454a,x,y,.04,w/n-.27,height,.16)
   for(let k=0;k<height/.26;k++)box(g,0x78807c,x,top-(top-base)*.21-.26*k,.16,w/n-.22,.074,.14).rotation.x=.34
  }
 }
}
function engineering(name,p,levels){
 const tower=name==='Furnas Hall',bell=name==='Bell Hall'
 const base=tower||bell?5.12:0,floors=levels-(base?1:0)
 const h=roofHeights[name]??base+4.03*floors
 const story=(h-base)/floors
 const frame=0xd8d1bd
 if(base)shell(p,base,tower?'lobby':'knox',1,0,(i,a,b,w)=>w<10?'plain':undefined)
 shell(p,h-base,'concrete',floors,base,(i,a,b,w)=>w<(tower?24:13)?'plain':undefined)
 trim(p,h,frame)
 for(let i=0;i<p.length;i++){
  const {w}=edge(p,i)
  if(w<(tower?24:13))continue
  const g=facade(p,i),n=bays('concrete',w)
  for(let j=0;j<=n;j++){
   box(g,frame,w*(j/n-.5),(h+base)/2,.106,.152,h-base,.43)
  }
  for(let floor=0;floor<=floors;floor++){
   const y=base+floor*story
   box(g,frame,0,y,.062,w+.16,.21,.5)
   if(y>base){
    // Sloped sills, deep lintels and vertical mullions in the precast grid.
    box(g,0xb8b09c,0,y-.30*story,.13,w,.18,.48).rotation.x=.34
    box(g,0xe4dcc8,0,y-.70*story,.11,w,.14,.49).rotation.x=-.41
   }
  }
  if(tower){
   for(let j=0;j<=n;j+=2)solid(g,frame,w*(j/n-.5),base/2,-.02,.57,base,.86)
  }else if(bell){
   // Open concrete block screens across the first floor.
   for(let j=0;j<=n*4;j++){
    const x=w*(j/(n*4)-.5)
    box(g,frame,x,base/2,.046,j%8?.112:.28,base,.28)
   }
   for(let j=0;j<8;j++)box(g,frame,0,j*base/8,.073,w,.12,.34)
  }
 }
 const plant={'Furnas Hall':[-152,-214,7.6,10.7,profiles.furnas[0]],
  'Bell Hall':[-177,-170,19,19,profiles.bell[0]],
  'Jarvis Hall':[-170.4,-251,32.5,13.2,profiles.jarvis[0]],
  'Ketter Hall':[-265.2,-308.6,29,22.9,profiles.ketter[0]]}[name]
 if(plant)plantRoom(rect(...plant),h,plant[4])
}
function arcades(name,p,levels){
 const library=name.startsWith('Lockwood')
 const i=library?2:0,base=5.4,h=base+(levels-1)*3.82
 const lower=p.map(([x,z],j)=>[x,z+(j===i||j===i+1?3.65:0)])
 const g=facade(p,i),width=g.width
 shell(lower,base,'plain',1,0,j=>j===i?'lobby':undefined)
 shell(p,h-base,library?'library':'tan',levels-1,base,(j,a,b,w)=>w<8?'plain':undefined)
 trim(p,h,0xb9ae99,base,false)
 box(g,0x784333,0,base+.16,0,width,.55,.31)
 const count=library?8:12
 for(let j=0;j<=count;j++){
  const x=(width-.86)*(j/count-.5)
  solid(g,library?0x88482f:0xb69c76,x,base/2,-.39,.77,base+.06,.81)
  box(g,0xbab0a2,x,.32,-.39,.83,.64,.87)
  box(g,0x81614c,x,base-.19,-1.87,.71,.38,3.76)
 }
 for(let j=0;j<count;j++)box(g,0xf7e7bf,(width-.86)*((j+.5)/count-.5),base-.053,-1.91,1.45,.12,.35)
 if(library)plantRoom(rect(-105.85,-44.8,9.8,38.2),h,profiles.lockwood[0])
 else plantRoom(rect(-188,-44,7.4,31.2),h,profiles.baldy[0])
}
function knox(p){
 shell(p,9.91,'knox',2,0,i=>[24,25,26,27].includes(i)?'lobby':undefined)
 trim(p,9.91)
 for(let i=0;i<p.length;i++){
  const g=facade(p,i)
  if(g.width<4||i>=24&&i<=27)continue
  for(let j=0;j<g.width/2.9;j++)box(g,0x57473f,j*2.9-g.width/2,5,.008,.053,9.6,.067)
 }
 const sign=facade(p,28)
 textSign(sign,'Knox Lecture Hall',0,7.77,.09,5.47,.57)
 const g=facade(p,27)
 glazing(g,0,4.33,.12,g.width-.46,8.52,7,4)
 // Raised lecture rooms follow the facets on the original floor plan.
 for(const [x,z,r] of [[-238,-119,14],[-217,-109,10],[-217,-130,10]]){
  const ring=Array.from({length:8},(_,j)=>[x+r*cos((j+.5)*TAU/8),z+r*sin((j+.5)*TAU/8)])
  shell(ring,1.8,'knox',1,9.91)
  trim(ring,11.71,0x918b83,9.91,false)
 }
}
function capen(p){
 // Terraced brick library, inset reading rooms, service penthouse.
 const [skirt,stair,upper,plant]=profiles.capen
 shell(p,skirt,'dark',3);trim(p,skirt)
 // The two longer terraces run east-west. The service core runs north-south.
 for(const [r,y,top] of [
  [rect(-370.8,-100,63.8,70.2),skirt,stair],
  [rect(-370.8,-99.5,61.4,64.7),stair,upper]]){
  shell(r,top-y,'dark',1,y);trim(r,top,0xc1b7a8,y,false)
  for(const j of [0,2]){
   const g=facade(r,j)
   for(let k=-4;k<=4;k++)box(g,0x84513e,k*(g.width-.6)/8,(y+top)/2,.02,.51,top-y,.39)
  }
 }
 plantRoom(rect(-370.9,-99.5,27.5,46.1),upper,plant)
 // Flint Loop faces the last south edge of the joined perimeter.
 const front=facade(p,p.length-2)
 solid(front,0x894e39,0,8.14,-5.78,10.82,16.28,15.16)
 panel(front,logo,0,11.15,1.84,3.7,3.7)
 textSign(front,'CAPEN HALL',0,8.8,1.84,4.9,.58,'#ffffff',null)
 for(const side of [-1,1]){
  const x=side*18.56
  box(front,0x975940,x,8.29,.07,25.99,.81,.43)
  solid(front,0x965940,x,6.08,1.92,26.1,.67,4.23)
  for(const k of [-1,0,1])solid(front,0x894e39,x+k*12.66,2.88,3.54,.57,5.76,.61)
  glazing(front,x,2.34,.05,21,3.88,12,2)
 }
 // One World Café is inside Capen. The white tile and clock sit on the
 // existing plaza wall at the Norton junction, with no extra footprint.
 const g=facade(p,p.length-3),returnWall=facade(p,p.length-4)
 for(const [face,h] of [[g,10.56],[returnWall,4.92]]){
  const tiles=new T.BoxGeometry(face.width,h,.18)
  const uv=tiles.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*face.width/5,uv.getY(j)*h/2.5)
  mesh(face,tiles,cladding('enamel'),0,h/2,.05)
  box(face,white,0,h,.05,face.width,.12,.31)
 }
 glazing(g,2,5.57,.18,16.2,9.32,10,5)
 for(const x of [-4.2,4.2])glazing(returnWall,x,2.04,.18,6.7,2.56,5,2)
 for(let i=0;i<12;i++){
  const a=i*TAU/12
  box(g,dark,-8.6+1.08*sin(a),7.15+1.08*cos(a),.24,.105,.25,.16).rotation.z=-a
 }
 pole(g,dark,[-8.6,7.15,.28],[-7.95,7.35,.28],.075)
 pole(g,dark,[-8.6,7.15,.29],[-8.87,8.09,.29],.05)
}
// Lee Road continues below Ellicott. The upper storeys span the road,
// while only the separated lower wings meet the ground.
function coveredRoad(p,id,top,levels,trimColor){
 const base=4.65
 for(const r of passage[id]){
  shell(r,base,'lobby',1,0,(i,a,b,w)=>w<7?'plain':undefined)
  trim(r,base,trimColor)
 }
 shell(p,top-base,'dorm',levels,base,(i,a,b,w)=>w<4?'plain':undefined)
 trim(p,top,trimColor,base,false)
}
function academicCenter(p,id){
 // Low cross-campus wings, courtyards and the covered walks around the
 // inside of Ellicott. Keep the six residential towers distinct above them.
 coveredRoad(p,id,11.08,2,0xe2c9a6)
 for(const [x,z,w,d] of [[-63,-944,15,92],[3,-1007,101,14]]){
  const r=rect(x,z,w,d)
  shell(r,2.11,'dark',1,11.08)
  trim(r,13.19,0xd1c7b9,11.08,false)
 }
 for(const i of [24,28]){
  const g=facade(p,i),w=g.width
  const bays=Math.round(w/6)
  solid(g,0xa46d4b,0,3.7,1.19,w,.72,2.79)
  box(g,0xeadabd,0,4.1,1.24,w,.15,2.84)
  for(let j=0;j<=bays;j++){
   const x=(w-.7)*(j/bays-.5)
   solid(g,0x986145,x,1.74,2.11,.64,3.48,.68)
   box(g,0x85563e,x,7.39,.01,.65,7.3,.62)
  }
  for(let j=0;j<bays;j++){
   const x=(w-.7)*((j+.5)/bays-.5)
   box(g,0x9d694d,x,10.86,.27,3.8,.53,.99)
   for(const s of [-1,1])box(g,0x65473b,x+s*.93,7.48,.086,.21,5.92,.33)
  }
 }
}
function housing(p,id,holes){
 const level=3.14
 if(passage[id])coveredRoad(p,id,4*level,3,0xd2b69a)
 else{
  shell(p,level,'lobby',1,0,(i,a,b,w)=>w<7?'plain':undefined,holes)
  shell(p,level*3,'dorm',3,level,(i,a,b,w)=>w<3?'plain':undefined,holes)
  trim(p,4*level,0xd2b69a)
  for(const ring of holes)trim(ring,4*level,0xd2b69a)
 }
 for(const [quad,n,r] of data.towers){
  if(quad!==id)continue
  const base=(n===2?4:n===4?6:10)*level,h=n===1?2.2:n*level
  shell(r,h,n===1?'plain':'dorm',n,base,(i,a,b,w)=>w<4.3?'plain':undefined)
  trim(r,base+h,0xd7bd9e,base,false)
  if(n>1)for(let i=0;i<r.length;i++){
   const g=facade(r,i)
   if(g.width<9)continue
   for(const side of [-1,1])box(g,0x965d44,side*(g.width/2-.43),base+h/2,.046,.82,h,.32)
   if(n===4&&g.width>17){
    // Stagger the brick stair cores, vertical slots and paired projecting bays.
    box(g,0xa47050,0,base+h*.53,.63,3.56,h*1.06,1.83)
    for(const s of [-1,1]){
     box(g,0x61483b,2.19*s,base+h*.5,.03,.92,h,.21)
     box(g,0xb27c59,4.4*s,base+h*.77,.64,3.65,h*.46,1.63)
     for(let j=0;j<2;j++){
      const y=base+h*.65+j*level
      box(g,0x304351,4.4*s,y,1.45,1.22,1.93,.15)
      box(g,0x75695e,4.4*s,y,1.54,1.25,.071,.094)
     }
    }
   }
  }
 }
 for(const r of passage[id]??[p])for(let i=0;i<r.length;i++){
  const g=facade(r,i)
  if(g.width<11)continue
  const count=Math.ceil(g.width/5.4)
  for(let j=0;j<=count;j++)box(g,0x995738,(j/count-.5)*(g.width-.63),1.6,0,.61,3.2,.52)
  box(g,0xa16c51,0,level,.06,g.width,.36,.44)
 }
}
function greiner(p){
 shell(p,3.86,'lobby')
 shell(p,16.42,'warm',5,3.86,(i,a,b,w)=>w<13?'plain':[5,8,17].includes(i)?'sandstone':undefined)
 trim(p,20.28,0xd1c4af)
 for(const i of [3,5,6,8,11,17]){
  const g=facade(p,i),w=g.width
  for(const j of [-1,1])glazing(g,j*(w/2-2),10.11,.034,3.8,19.99,2,12)
  const n=Math.round(w/6)
  for(let j=0;j<n;j++)solid(g,0xc2b8a6,w*((j+.5)/n-.5),1.91,.08,.42,3.94,.48)
  box(g,0xbcb6a9,0,3.86,.06,w,.34,.38)
 }
}
// Find an oriented roof rectangle without rounding off the mapped wall bays.
function axis(p){
 let best
 for(let i=0;i<p.length;i++){
  const {angle}=edge(p,i)
  const u=cos(angle),v=sin(angle)
  const {x,z,w,d}=bounds(p.map(([x,z])=>[u*x-v*z,v*x+u*z]))
  if(!best||w*d<best.area)best={area:w*d,x:u*x+v*z,z:-v*x+u*z,w:Math.max(w,d),d:Math.min(w,d),a:angle+(d>w?Math.PI/2:0)}
 }
 return best
}
function pitched(g,w,d,h,c){
 const profile=new T.Shape([new T.Vector2(-d/2,0),new T.Vector2(d/2,0),new T.Vector2(0,h)])
 const end=mesh(g,new T.ExtrudeGeometry(profile,{depth:w,bevelEnabled:false}),c,-w/2)
 end.rotation.y=Math.PI/2
 const slope=Math.atan2(2*h,d)
 for(const s of [-1,1]){
  box(g,0x766558,0,h/2,s*d/4,w+.24,.18,hypot(d/2,h)+.34).rotation.x=s*slope
  box(g,0xe0d7c8,0,0,s*d/2,w+.32,.23,.31)
 }
}
function village(p){
 const h=6.67
 shell(p,h,'house',2,0,(i,a,b,w)=>w<2.8?'pale':undefined)
 const {x,z,w,d,a}=axis(p),g=group(world,x,h-.03,z)
 g.rotation.y=a
 pitched(g,w+.27,d+.19,3.74,0xc09d78)
 for(const s of [-1,1])for(const k of [-1,0,1]){
  const dormer=group(g,k*w*.342,0,s*(d/2-2.06))
  dormer.rotation.y=s*Math.PI/2
  pitched(dormer,5.34,5.16,2.39,0xe5dfd4)
  const face=group(g,k*w*.342,0,s*(d/2+.61))
  face.rotation.y=s>0?0:Math.PI
  solid(face,0xb9aa92,0,-3.34,-1.65,5.14,6.68,3.31)
  for(const y of [-1.51,-4.94])glazing(face,0,y,.023,3.33,1.92,3,2,white)
  for(const j of [-1,1])box(face,white,j*1.25,1.22,.075,3.62,.16,.27).rotation.z=-j*.744
 }
}
function clemens(p){
 const band=[0,4,11,13,15,17,19,24]
 shell(p,3.92,'lobby',1,0,i=>band.includes(i)?undefined:'plain')
 shell(p,34.65,'rust',9,3.92,i=>band.includes(i)?undefined:'plain')
 trim(p,38.57)
 for(const i of band){
  const g=facade(p,i)
  for(let j=0;j<9;j++)box(g,0x915b46,0,4.95+3.85*j,.053,g.width,.13,.23)
  for(const s of [-1,1])box(g,0xb17c5d,s*(g.width/2-.21),19.25,.055,.43,38.47,.34)
 }
 shell(rect(-6,-26,9,13),2.34,'plain',1,38.57)
}
function offices(name,p,floors,id,holes){
 const {w,d}=bounds(p)
 const annex=!name&&(Math.min(w,d)<8||Math.max(w,d)<19)
 const governor=['Roosevelt Hall','Dewey Hall','Clinton Hall','Lehman Hall'].includes(name)
 const style={'Baird Hall':'tan','Slee Hall':'plain','University Bookstore':'plain',"O'Brian Hall":'gray','Natural Sciences Complex':'limestone','Murchie Field House':'pale','Talbert Hall':'dark','Fronczak Hall':'dark','Alfiero Center':'enamel','Cooke Hall':'rust','Hochstetter Hall':'rust','Jacobs Management Center':'ochre','Park Hall':'sandstone'}[name]||(annex?'plain':governor?'gray':!name?'house':'brick')
 const levels=floors||({'Baird Hall':4,'Slee Hall':3,'Natural Sciences Complex':5,'South Lake Village Community Building':1,'Flint Village Community Center':1,'Hadley Community Center':1}[name]??(annex||id==='640295171'?1:3))
 const survey={'Cooke Hall':profiles.cooke,'Hochstetter Hall':profiles.hochstetter,
  'Jacobs Management Center':profiles.jacobs,'Computing Center':profiles.computing}[name]
 const h=(survey?.[0]??roofHeights[name]??{'Murchie Field House':14,'University Bookstore':6.52}[name]??levels*(name&&!governor?3.98:3.25)+(levels===1?1:0))
 shell(p,h,style,levels,0,(i,a,b,w)=>{
  if(name==='Alfiero Center'&&i===2)return 'glass'
  if(name==='Baird Hall'&&i===15||name==="O'Brian Hall"&&i===5)return 'plain'
  if(w<2.75)return style==='tan'||style==='pale'?'pale':'plain'
 },holes)
 trim(p,h,governor?0x63584d:0xc1bcac)
 if(name==='Cooke Hall'||name==='Hochstetter Hall'){
  const x=name==='Cooke Hall'?-525:-470
  plantRoom(rect(x,-26.4,13.2,8.6),h,survey[1])
  plantRoom(rect(x,27.5,13.2,10.7),h,survey[2])
 }else if(name==='Fronczak Hall'){
  plantRoom(rect(-523,-140.5,15.9,19.8),h,profiles.fronczak[0])
  plantRoom(rect(-436.3,-140.6,11.4,20.1),h,profiles.fronczak[1])
 }else if(name==="O'Brian Hall"){
  plantRoom(rect(-271.2,-40,9.3,26.2),h,profiles.obrian[0])
  plantRoom(rect(-214,-48,6.8,28.8),h,profiles.obrian[1])
 }
 if(name==='Slee Hall'){
  const g=facade(p,0)
  glazing(g,0,3.73,.11,28.54,7.43,14,4,dark)
  solid(g,0x784635,0,7.98,1.1,39,1,3)
  textSign(g,'Slee Hall',0,8,2.63,4.7,.58)
  for(const s of [-1,1])solid(g,0x80513e,15.54*s,3.75,.79,2.46,7.5,2.31)
 }else if(name==='University Bookstore'){
  const g=facade(p,4)
  glazing(g,1.61,2.63,.02,15.63,5.24,10,3)
  solid(g,0xccc5b7,1.05,5.43,2.78,18,.31,6.06)
  for(const j of [-1,1])solid(g,white,1.05+j*8.42,2.68,5.39,.16,5.36,.16)
  textSign(g,'University',-8.31,4.04,.14,3.98,.85,'#ffffff',null)
  textSign(g,'Bookstore',-8.31,3.12,.14,3.98,.85,'#ffffff',null)
 }else if(name==='Murchie Field House'){
  const g=facade(p,0)
  g.position.y=h-.03;g.translateZ(-33.5)
  pitched(g,130.31,67.31,4.68,0xc6beb2)
  for(const i of [0,2]){
   const wall=facade(p,i)
   for(let j=-9;j<=9;j++)box(wall,0xbaad99,j*7,7,.02,.54,14,.44)
   glazing(wall,0,10,.06,125,2.54,66,1)
  }
 }else if(name==='Alfiero Center'){
  const g=facade(p,2);glazing(g,0,5.82,.06,g.width-.35,11.5,12,7,0xa5b1ac)
 }else{
  if(name==="O'Brian Hall"){
   const g=facade(p,0)
   for(let j=-3;j<=3;j++)solid(g,0xb8a996,j*6.37,3.2,.63,.52,6.4,1.6)
   solid(g,0x7b5c4f,0,6.52,.81,47,.55,2.24)
   for(let j=-2;j<=2;j++)pole(g,0xbeac98,[j*6.37,6.59,1.81],[j*6.37,10.98,0],.19)
  }
  if(['Cooke Hall','Hochstetter Hall','Fronczak Hall','Natural Sciences Complex','Park Hall','Jacobs Management Center'].includes(name)){
   for(let i=0;i<p.length;i++){
    const e=edge(p,i)
    if(e.w<17)continue
    const g=facade(p,i)
    for(let j=1;j<levels;j++)box(g,style==='rust'?0x8b5d4a:0xb49e84,0,j*h/levels,0,e.w,.29,.39)
    for(const s of [-1,1])box(g,0x885849,s*(e.w/2-.25),h/2,.03,.61,h,.44)
   }
  }
 }
}
function link(p,id,name){
 // Governors' short residential connectors start one level above grade.
 if(name){
  shell(p,6.48,'gray',2,3.27)
  trim(p,9.75,0x63584d,3.27,false)
  return
 }
 if(id==='1156804059'){
  shell(p,.4,'plain',1,4)
  for(const [x,z] of p){tube(world,white,x,2,z,.14,4);barrier(x,z,.28,.28,4)}
  return
 }
 const lee=id==='641916472',trimColor=lee?white:0x3c4545
 const base=5.11
 shell(p,4.15,'steel',1,base)
 footprint(p,9.41,base-.13)
 for(let i=0;i<p.length;i++){
  const g=facade(p,i),w=g.width
  box(g,trimColor,0,5.55,0,w+.13,1.01,.44)
  box(g,trimColor,0,9.18,0,w+.11,.34,.46)
  if(w<4)continue
  const n=bays('steel',w)
  for(let j=0;j<=n;j++){
   const x=w*(j/n-.5)
   box(g,lee?0xc7d4d0:0x354b51,x,7.56,0,.128,3.15,.26)
   if(lee)pole(g,white,[x,5.21,.26],[x,6.23,.03],.083)
  }
 }
 const piers={
  '641916472':[[-64.4,-167.9],[-52.52,-180.96]],
  '641916471':[[-84,-88],[-68.6,-75]],
  '641916124':[[-183,-97],[-162,-97],[-196.1,-109.8]],
  '641685320':[[-498.1,-41],[-497.9,-20]],
  '640399734':[[12,-16.2]],'641242677':[[-214.6,-9.7]],
  '641917478':[[-53,-40.26],[-28,-40.95]],
  '1111243842':[[-274.46,-93],[-274.46,-72]]
 }[id]||[]
 for(const [x,z] of piers){
  if(!inside(x,z,p))throw Error('Pier outside skybridge '+id)
  tube(world,trimColor,x,2.61,z,.31,5.22,.25)
  tube(world,0x918d80,x,.52,z,.57,1.04)
  tube(world,trimColor,x,4.8,z,.26,.68,.96)
  barrier(x,z,1.06,1.06,base)
 }
}
// Shop signs are attached to their host walls. The offsets follow the OSM
// business locations. They don't create entrances or additional buildings.
const storefronts={
 '478636033':[
  [0,0,4,'Blue Bull Tavern',0x145184],[13,-1.5,10,'ICHA Cafe',0x266652],
  [11,0,9,'Grab-N-Go Market',0x873528],[9,-4,7.6,'Insomnia Cookies',0x43235c],
  [9,4,7.5,'Buffalo Trim',0x273845],[7,0,8,'Mighty Taco',0xaf3023]],
 '478636034':[[2,13.8,9.7,'Pho 54',0xa63326],[2,4.2,8.9,'China Taste',0x963f2a],
  [2,-6,10.2,"Break’n Eggs",0x225562],[2,-15,7.2,'Forno Napoli',0x28594b]],
 '396886931':[[9,21.5,8,'Tea Leaf Cafe',0x2c593b],[9,12,10,'Anchi A La Carte',0x86452d],[9,-8,12,'Leon Studio One',0x30313b],[12,0,19,'Price Rite',0x9e201a]],
 '478636041':[[5,0,18,'AMC',0xb3202d],[5,-22,15,'Papi Grande’s',0x285b42]],
 '478636052':[[1,0,15,'ANCHOR BAR',0xa92418]],
 '949763828':[[4,-14,8,'Pho Cafe',0x42716c],[4,-5,8,'Elmo’s',0x7d2028],
  [3,24,8,'Bullseye Pizza',0x9f3426],[3,12,9,'Burrito Bay',0x22624b],
  [3,-2,9,'Towne Cleaners',0x276795],[3,-11,7,'Forte Optical',0x263a46]],
 '97047590':[[1,-9,13.4,'NORTHTOWN CENTER',0x184882]],
 '639167198':[[37,0,22,'SWEET HOME HIGH SCHOOL',0x264574]],
 '236504981':[[1,0,17,'Center for Tomorrow',0x174387]]
}
function neighborhood(p,holes,id,kind,levels,measured){
 const slope=survey.slopes[id],tiers=survey.steps[id],units=survey.plant[id]
 const rink=id==='97047590'
 const home=['house','residential','detached','apartments'].includes(kind)||kind==='yes'&&slope
 const shop=['restaurant','retail'].includes(kind)
 const utility=['shed','garage','garages','warehouse','industrial','service'].includes(kind)
 const signs=storefronts[id],hotel=kind==='hotel'
 const office=kind==='office'||kind==='commercial'&&levels>1
 // The 2019 returns here precede the current apartment buildings.
 const newer=id.startsWith('10954811')
 const roof=rink?7.55:newer?15:slope?.[0]??tiers?.[0]??survey.flat[id]??measured
 const floors=tiers?1:levels||(shop||utility||signs?1:roof?Math.max(1,Math.round(roof/3.35)):hotel?4:2)
 const h=roof||(kind==='school'?6.6:utility?3.5:shop?5.4:floors*3.5)
 const {x,z,w,d,a,area}=axis(p)
 if(kind==='roof'){
  const base=Math.max(h-.55,3.6)
  shell(p,.55,'enamel',1,base)
  const g=group(world,x,0,z);g.rotation.y=a
  for(const s of [-1,1])for(const t of [-1,1]){
   solid(g,0x969a98,s*w*.32,base/2,t*d*.25,.4,base,.4)
  }
  return
 }
 const variation=Number(id)%3
 const smallHome=home&&area<380
 const style=utility?'metal':smallHome?['clapboard','sage','bluegray'][variation]:
  home?['russet','buff','house'][variation]:hotel?'sandstone':
  office?'ribbon':shop?'plaza':kind==='school'?'brick':rink?'metal':['gray','ochre','concrete'][variation]
 const roofRise=Math.min(h*.27,d*.23,3.4)
 const gable=!slope&&!tiers&&home&&d<19&&w<48&&!holes.length&&Math.abs(T.ShapeUtils.area(p.map(([x,y])=>({x,y}))))>area*.92
 const eave=gable?h-roofRise*.65:h
 if(signs&&floors>1){
  shell(p,4.6,'plain')
  shell(p,h-4.6,'warm',floors-1,4.6,(i,a,b,w)=>w<1.6?'pale':w<10?'sandstone':undefined)
 }else{
  shell(p,eave,style,floors,0,(i,a,b,w)=>w<2.5?'pale':signs?.some(row=>row[0]===i)?'plain':undefined,holes,!!slope)
 }
 if(slope)pitchedRoof(p,holes,slope,variation)
 else if(gable){
  const g=group(world,x,eave-.03,z);g.rotation.y=a
  pitched(g,w+.2,d+.12,roofRise,0xc59f7b)
  footprint(p,eave+roofRise,eave)
 }else if(rink)rinkRoof(p)
 if(tiers){
  let base=h,previous=h
  for(const [top,wing,courts] of tiers[1]){
   if(top>previous){base=previous;previous=top}
   const height=top-base
   const material=height<2.4?'metal':hotel?'buff':office?'ribbon':kind==='school'?'plain':home?'russet':'pale'
   shell(wing,height+.025,material,Math.max(1,Math.round(height/3.45)),base-.025,
    (i,a,b,w)=>w<2?'pale':undefined,courts)
   trim(wing,top,0xe9e3d6,base,false)
  }
 }
 if(units)roofPlant(units,h,a)
 // Raised fascias, cornices and floor bands make the actual setbacks
 // readable at walking height as well as from above.
 for(let i=0;i<p.length;i++){
  const {w:width}=edge(p,i)
  if(width<.38)continue
  const face=facade(p,i),pitch=slope||gable
  box(face,pitch?0xf3ecdc:0xd4d2c7,0,eave-.05,0,width+.1,.23,pitch?.52:.34)
  if(width<2.5)continue
  box(face,0x80766b,0,.19,0,width+.04,.38,.135)
  if(pitch){
   box(face,0x554b45,0,eave-.21,.045,width,.11,.3)
   if(width>5)box(face,0xe4decc,width/2-.09,eave/2,.06,.135,eave,.135)
  }else if(!utility){
   box(face,0x554e47,0,eave-.3,.07,width,.16,.21)
   if(office||hotel||floors>2)for(let j=1;j<floors;j++){
    const y=signs?4.6+(j-1)*(h-4.6)/(floors-1):j*h/floors
    box(face,0xe7dfcf,0,y,.06,width,.18,.25)
   }
   if(office||shop||signs&&floors>1){
    const n=Math.max(1,Math.round(width/7.1))
    const base=signs?Math.min(4.62,h):0
    if(h-base>.5)for(let j=0;j<=n;j++){
     box(face,0xd6c8ad,width*(j/n-.5),(h+base)/2,.085,.3,h-base,.28)
    }
   }
  }
 }
 if(!signs)return
 // Set the base behind the shop windows back visually with a dark band,
 // then add individual coloured awnings and raised fascia panels.
 for(const i of new Set(signs.map(row=>row[0]))){
  const g=facade(p,i),w=g.width
  const tall=id==='478636041'||id==='97047590'
  const top=Math.min(tall?4.5:3.12,h-.98)
  for(let j=0,n=Math.ceil(w/8);j<n;j++){
   const x=(j+.5-n/2)*w/n
   glazing(g,x,(top+.8)/2,.05,w/n-.36,top-.8,Math.ceil(w/n/1.7),1)
   box(g,0xb8b6ab,x,.46,.08,w/n-.32,.66,.19)
  }
  box(g,0x29383f,0,top+.02,.48,w,.16,1.14)
  if(floors>1)box(g,0xe5d4bd,0,4.55,.16,w,.27,.45)
  for(const [wall,offset,width,label,color] of signs){
   if(wall!==i)continue
   const height=tall?1.86:Math.min(1.04,h-top-.18)
   box(g,color,offset,top+.11+height/2,.2,width,height,.47)
   const cinema=label==='AMC'
   if(cinema){
    box(g,0xc6b09c,offset,4.62,.37,width+2,9.25,.8)
    box(g,0x453e3c,offset,5.12,.84,width*.87,8,.35)
    glazing(g,offset,2.16,1.08,width*.84,2.7,9,1)
    box(g,0x30343b,offset,4.22,2.3,width+1,.55,4.8)
    box(g,0xc12622,offset,4.5,4.6,width+1,.26,.24)
    for(const s of [-1,1]){
     box(g,0xb39178,offset+s*9.15,4.78,1.25,1.72,9.56,1.5)
     box(g,0x654437,offset+s*9.15,9.48,1.25,1.98,.29,1.8)
     solid(g,0x8e6751,offset+s*5.6,2,4.25,.62,4,.75)
    }
    const marquee=canvasMat(512,192,c=>{
     c.fillStyle='#b42125';c.fillRect(0,0,512,192)
     c.fillStyle='#fff';c.textAlign='center';c.font='bold 153px sans-serif';c.fillText(label,256,150,466)
    })
    panel(g,marquee,offset,6.63,1.05,9,3.4)
   }else{
    textSign(g,label,offset,top+.11+height/2,.45,Math.min(width-.25,label.length*(tall?1.34:.82)),height,'#fff',null)
   }
   box(g,color,offset,top-.08,1,width,.25,.18)
  }
 }
}

export function campus(){
 stadium();recreation()
 for(const [name,levels,bridge,p,id,holes=[],kind,height] of structures){
  if(kind){neighborhood(p,holes,id,kind,levels,height);continue}
  if(name.endsWith('Grandstand'))continue
  if(id==='1094208970'){
   // The unnamed core between Cooke and Hochstetter rises above both wings.
   const [roof,,,top]=profiles.cooke
   shell(p,roof,'rust',6)
   plantRoom(p,roof,top)
   continue
  }
  if(name==='Baird Point Columns'){baird(p);continue}
  if(bridge){link(p,id,name);continue}
  if(name==='Baldy Hall'||name==='Lockwood Memorial Library'){arcades(name,p,levels);continue}
  if(name==='Capen Hall'){
   capen(p)
   continue
  }
  exteriorDoors(name,p)
  if(name==='Student Union')union(p)
  else if(name==='Center for the Arts')arts(p)
  else if(name==='Davis Hall')davis(p)
  else if(name==='UB Commons')commons(p)
  else if(name==='Broadview Arena')arena(p)
  else if(name==='Clemens Hall')clemens(p)
  else if(name==='Knox Lecture Hall')knox(p)
  else if(name==='Academic Center')academicCenter(p,id)
  else if(name==='Greiner Hall')greiner(p)
  else if(['Furnas Hall','Bonner Hall','Bell Hall','Jarvis Hall','Ketter Hall'].includes(name))engineering(name,p,levels)
  else if(name.endsWith(' Quadrangle'))housing(p,id,holes)
  else if(!name&&id.startsWith('640295')&&id!=='640295171')village(p)
  else offices(name,p,levels,id,holes)
 }
 streets()
}
