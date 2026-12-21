// Western retail corridor, including The Boulevard and the Maple Road plazas.
// The database associates shop names with wall runs, never with doorways.
import {T,scene,world,group,box,tube,pole,mesh,panel,batch,canvasMat,cos,sin,TAU} from './kit'
import {barrier,blocked,footprint,stops} from './land'
import {edge} from './structure'
import {sign,curtain,shade} from './storefronts'
import {fronts,cables,towers,stops as stopSigns,hydrants,rails} from './boulevard.json'
import {structures} from './district.json'
import {flat,slopes} from './district-roofs.json'

const metal=0x666e70,ink=0x25373d, limestone=0xe9dcc2
const anchors={
 'Target':0xb31f29,'Best Buy':0x114d9f,'PetSmart':0x1d4592,'Golf Galaxy':0x2a5445,
 'Nordstrom Rack':0x262a32,"Lowe's":0x233e78,'Trader Joe\'s':0x962b27,
 'Tim Hortons':0xb91e35,'Boulevard Mall':0x334e54,'Wegmans':0x78232a,
 'Macy\'s':0x2a3033,'The Home Depot':0xdc5a11,'Tops':0xb4242d,'Walmart Supercenter':0x1a5c98,
 'Aldi':0x214589,'Buffalo Wild Wings':0x3a3831,'JCPenney':0xa22a35
}
const palette=[0x692922,0x394d3d,0x364a5c,0x33323a,0x71354d,0x315564,0x943a25]
const masonry=canvasMat(384,256,(c,w,h)=>{
 c.fillStyle='#a69a83';c.fillRect(0,0,w,h)
 for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
  const n=Math.floor(16*Math.sin(x*41.6+y*23.19))
  c.fillStyle='rgb('+(155+n)+','+(89+n)+','+(65+n)+')'
  c.fillRect(48*x+(y%2)*24,y*16,46,14)
  c.fillStyle='#391b173c';c.fillRect(48*x+(y%2)*24,y*16,46,2)
 }
},true)
masonry.transparent=false;masonry.depthWrite=true
function shop(p,key,h,[i,offset,span,name]){
 const f=edge(p,i),w=span-.05
 const g=group(world,f.x,0,f.z)
 g.rotation.y=f.angle;g.translateX(offset);g.translateZ(.34)
 const anchor=anchors[name],color=anchor??palette[(+key+name.length)%palette.length]
 const stone=(+key%3)?0xd5c4a7:0xc7b69d
 const top=Math.min(3.8,h*.65),height=Math.max(.75,h-top)
 const wide=Math.min(w,anchor?36:25)
 const breadth=Math.min(wide-.5,anchor?22:13.5)
 // Solid service bays and brick courses flank the glazed strip. Local Z
 // points towards the parking apron even for skewed facade segments.
 box(g,stone,0,h/2,-.16,w,h,.48)
 const bays=Math.max(1,Math.round(w/8)),step=w/bays
 for(let j=0;j<bays;j++){
  const x=step*(j+.5)-w/2
  if(Math.abs(x)<wide/2){
   curtain(g,x,step-.58,top,(j+Number(key))%3)
  }else{
   box(g,masonry,x,1.1,.1,step,2.2,.12)
   box(g,limestone,x,2.27,.18,step,.17,.27)
   if(j%2===0){
    box(g,ink,x,h*.79,.25,.58,.27,.44)
    box(g,0xffe5ab,x,h*.79-.137,.25,.48,.055,.36)
   }
  }
  const u=x-step/2+.26
  box(g,masonry,u,h/2,.19,.49,h,.54)
  box(g,limestone,u,.39,.218,.71,.78,.63)
  box(g,limestone,u,h-.45,.22,.72,.22,.68)
 }
 box(g,limestone,0,h-.2,.2,w,.38,.56)
 box(g,ink,0,h-.035,.19,w,.09,.72)
 if(!name)return
 const block=!!anchor&&h>5.3&&w>14
 const signH=Math.min(breadth*.21,block?Math.min(2.5,height*.85):height*.64)
 const rise=block?1.4:0
 const towerWidth=Math.min(w-.3,breadth+1.45)
 if(block){
  const tower=group(g,0,0,.32)
  box(tower,name==='Target'?masonry:stone,0,top+(height+rise)/2,0,towerWidth,height+rise,1.2)
  box(tower,ink,0,h+rise,.05,towerWidth+.3,.23,1.49)
  box(tower,limestone,0,h+rise-.23,.06,towerWidth+.21,.23,1.33)
  for(const s of [-1,1]){
   const x=s*(towerWidth/2-.38)
   box(tower,masonry,x,(h+rise)/2,.06,.82,h+rise,1.29)
   box(tower,stone,x,.6,.08,1.11,1.2,1.47)
  }
  footprint([[-1,0],[1,0],[1,1.13],[-1,1.13]].map(([s,z])=>{
   const v=g.localToWorld(new T.Vector3(s*towerWidth/2,0,z))
   return [v.x,v.z]
  }),h+rise+.12,top)
  box(g,color,0,top+.12,1.57,towerWidth,.34,3.1)
  for(let x=-towerWidth/2+1;x<towerWidth/2;x+=2.5)box(g,0xffefb6,x,top-.06,2.3,.76,.065,.41)
 }else if(top>2.7)shade(g,0,breadth,top,color,name.includes('Coffee')||name.includes('Grill'))
 const label=anchor?name.toUpperCase():name
 const font=/Wegmans|Hortons|Joe|Cafe|Barnes/.test(name)?1:0
 sign(g,0,top+(height+rise)*.54,block?1.06:.51,breadth,signH,label,color,font)
 if(block){
  for(const s of [-1,1])for(let j=0;j<3;j++){
   const x=s*(towerWidth/2-2.6-j*1.7)
   tube(g,0xa4a39b,x,.075,3.21,.24,.15,.24,8)
   tube(g,0xcbc9bb,x,.54,3.21,.112,.98,.112,8)
   tube(g,color,x,.97,3.21,.116,.17,.116,8)
  }
 }
}

export function districtDetails(){
 roadside()
 for(const [,levels,,p,key,,,measured] of structures){
  const h=slopes[key]?.[0]??flat[key]??measured??5.4
  for(const front of fronts[key]??[])shop(p,key,h,front)
 }
}
// A single lattice model is shared by the right-of-way. The crossarm points
// across the span. Wire ends use the *tower's* bearing on both adjoining runs.
function powerLines(){
 const tower=new T.Group(),steel=0x7d8589
 const levels=[[0,2.7],[5,2.02],[10,1.4],[15,.94],[19,.65],[23,.46]]
 for(let i=0;i<4;i++){
  const g=group(tower);g.rotation.y=i*TAU/4
  box(g,0xb9b7ae,2.7,.37,2.7,.87,.74,.87)
  for(let j=1;j<levels.length;j++){
   const [y,r]=levels[j-1],[h,u]=levels[j]
   pole(g,metal,[r,y,r],[u,h,u],.16,.134,4)
   pole(g,steel,[-u,h,u],[u,h,u],.075,.075,4)
   for(const side of [-1,1])pole(g,steel,[side*r,y,r],[-side*u,h,u],.071,.071,4)
  }
 }
 for(const side of [-1,1]){
  for(const z of [-.54,.54]){
   pole(tower,metal,[0,19,z],[side*5.1,19,z],.138,.093,4)
   pole(tower,steel,[side*.52,21.2,z],[side*5.1,19,z],.102,.075,4)
   for(let j=1;j<=4;j++)pole(tower,steel,[side*j,19,z],[side*j,19+(5.1-j)*.47,z],.067,.067,4)
  }
  box(tower,metal,side*4.88,19,0,.31,.2,1.2)
 }
 for(const x of [-4.88,0,4.88]){
  const y=x?19:24.1
  tube(tower,metal,x,y-.55,0,.082,1.1,.082,5)
  for(let j=1;j<=5;j++)tube(tower,0x436462,x,y-.18*j,0,.17,.106,.13,6)
 }
 batch(tower)
 const prototype=tower.children[0],fixed=new Map(),matrix=new T.Matrix4()
 const groups=new Map()
 for(const [x,z] of towers){
  const span=cables.find(run=>run.some(([u,v])=>u===x&&v===z))
  const [[a,b],[u,v]]=span??[[0,0],[0,1]]
  const bearing=Math.atan2(u-a,v-b)
  fixed.set([x,z].join(),bearing)
  const tile=[Math.floor(x/580),Math.floor(z/580)].join()
  if(!groups.has(tile))groups.set(tile,[])
  groups.get(tile).push(matrix.makeRotationY(bearing).setPosition(x,0,z).clone())
 }
 for(const matrices of groups.values()){
  const instances=new T.InstancedMesh(prototype.geometry,prototype.material,matrices.length)
  matrices.forEach((m,i)=>instances.setMatrixAt(i,m))
  instances.castShadow=true;scene.add(instances)
 }
 const points=[]
 for(const [[x,z],[u,v]] of cables){
  const a=Math.atan2(u-x,v-z)
  function anchor(x,z,side){
   const angle=fixed.get([x,z].join())??a
   const d=cos(angle-a)>0?side:-side
   return [x+d*cos(angle),z-d*sin(angle)]
  }
  const sag=Math.min(5,Math.hypot(u-x,v-z)*.023)
  for(const side of [-4.88,0,4.88]){
   const [x1,z1]=anchor(x,z,side),[x2,z2]=anchor(u,v,side),h=side?17.9:23
   function point(t){points.push(x1+(x2-x1)*t,h-4*sag*t*(1-t),z1+(z2-z1)*t)}
   for(let j=0;j<10;j++){point(j/10);point((j+1)/10)}
  }
 }
 const wire=new T.BufferGeometry()
 wire.setAttribute('position',new T.Float32BufferAttribute(points,3))
 scene.add(new T.LineSegments(wire,new T.LineBasicMaterial({color:0x404449,transparent:true,opacity:.61})))
}

function fences(){
 const meshMat=canvasMat(128,128,(c,w,h)=>{
  c.strokeStyle='#6b7374';c.lineWidth=2.2;c.beginPath()
  for(let i=-8;i<=8;i++)for(const s of [-1,1]){
   c.moveTo(16*i,s===1?0:h);c.lineTo(w+16*i,s===1?h:0)
  }
  c.stroke()
 },true)
 meshMat.map.wrapS=meshMat.map.wrapT=T.RepeatWrapping
 meshMat.transparent=false;meshMat.alphaTest=.43;meshMat.depthWrite=true;meshMat.side=T.DoubleSide
 for(const [kind,path] of rails)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i]
  const w=Math.hypot(u-x,v-z)
  if(w<.1)continue
  const g=group(world,(x+u)/2,0,(z+v)/2)
  g.rotation.y=Math.atan2(z-v,u-x)
  const rail=kind==='guard_rail'
  if(rail){
   box(g,0x9aa4a9,0,.65,0,w,.29,.18)
   box(g,0xc0c5c8,0,.794,0,w,.056,.23)
  }else if(kind==='fence'){
   const geo=new T.PlaneGeometry(w,1.63)
   const uv=geo.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*w*1.2,uv.getY(j)*1.96)
   mesh(g,geo,meshMat,0,.88,0)
   box(g,metal,0,1.72,0,w,.062,.062)
  }else{
   box(g,0x978e81,0,.59,0,w,1.18,.34)
   box(g,0xbdb3a2,0,1.19,0,w,.1,.43)
   continue
  }
  const count=Math.ceil(w/(rail?3.81:3.1))
  for(let j=0;j<count;j++){
   const a=w*(j/count-.5),d=rail?.16:.075
   box(g,rail?0x756d61:metal,a,rail?.39:.88,0,d,rail?.78:1.76,d)
   if(rail&&j%4===0)box(g,0xffefb9,a,.85,0,.13,.074,.119)
  }
 }
}

function roadside(){
 powerLines()
 fences()
 const face=canvasMat(192,192,c=>{
  c.beginPath()
  for(let i=0;i<8;i++){
   const a=(i+.5)*TAU/8
   c.lineTo(96+100*cos(a),96+100*sin(a))
  }
  c.closePath()
  c.fillStyle='#b51c17';c.fill();c.lineWidth=6;c.strokeStyle='white';c.stroke()
  c.fillStyle='white';c.textAlign='center';c.font='bold 68px sans-serif';c.fillText('STOP',96,120,159)
 },true)
 face.transparent=false;face.depthWrite=true;face.alphaTest=.55
 const clear=(x,z)=>!blocked(x,z,0,.31)&&!stops.some(([,a,b])=>Math.hypot(x-a,z-b)<13)
 for(const [x,z,angle] of stopSigns){
  if(!clear(x,z))continue
  const g=group(world,x,0,z);g.rotation.y=angle
  box(g,0x8d979c,0,1.26,0,.085,2.52,.072)
  const rim=tube(g,0xbac1c4,0,2.29,.054,.472,.035,.472,8)
  rim.rotation.set(TAU/4,TAU/16,0)
  panel(g,face,0,2.29,.083,.896,.896)
  barrier(x,z,.09,.09,2.75)
 }
 for(const [x,z] of hydrants){
  if(!clear(x,z))continue
  const red=0xb23022,g=group(world,x,0,z)
  tube(g,metal,0,.093,0,.217,.186)
  tube(g,red,0,.49,0,.147,.83)
  for(const y of [.22,.81])tube(g,red,0,y,0,.178,.057)
  tube(g,0xf4bd46,0,.92,0,.168,.152,.064)
  tube(g,metal,0,1.014,0,.051,.055,.051,5)
  tube(g,red,0,.62,0,.087,.489).rotation.z=TAU/4
  for(const s of [-1,1])tube(g,0x30353a,s*.23,.62,0,.099,.055,.099,6).rotation.z=TAU/4
  barrier(x,z,.35,.35,1.03)
 }
}
