import {T,scene,world,details,box,tube,batch,cos,sin} from './kit'
import {data,stops,footprint,blocked} from './land'
import {baySeed} from './ground-light'
import {bays} from './streetscape.json'

export const paint=[0xe4e6e2,0x9b342b,0x526576,0xbec5c9,0x313841,0x234277,0xf0e6cf]
const tire=0x252e37,windshield=0x384e60
export function car(color,tall,moving=false){
 const g=new T.Group()
 box(g,tire,0,.35,0,1.78,.32,4.02)
 box(g,color,0,.72,0,1.88,.62,4.28)
 box(g,windshield,0,1.22,tall?-.42:-.1,1.69,.54,tall?3.12:2.43)
 box(g,color,0,1.52,tall?-.42:-.1,1.72,.12,tall?3.18:2.48)
 box(g,tire,0,.57,2.15,.86,.19,.03)
 for(const s of [-1,1]){
  box(g,color,s*.84,1.27,-.14,.065,.51,.11)
  box(g,0xffefc8,s*.62,.77,2.15,.47,.19,.04)
  box(g,0xa8342a,s*.62,.77,-2.15,.47,.19,.04)
  if(moving){
   box(g,color,s*.936,1.11,.82,.27,.115,.21)
   box(g,0x8698a4,s*.847,1.39,tall?-.42:-.1,.023,.063,tall?3.06:2.38)
   box(g,0x353c46,s*.94,.49,0,.042,.08,2.15)
   for(const z of [-.86,.26])box(g,0xb3b8bb,s*.95,.92,z,.04,.059,.2)
   box(g,0xe6c270,0,.6,s*2.18,.42,.16,.028)
   box(g,tire,0,.46,s*2.14,1.8,.099,.094)
  }else for(const j of [-1,1]){
   tube(g,tire,s*.91,.36,j*1.38,.35,.18,.35,8).rotation.z=Math.PI/2
   tube(g,0xa1a4ab,s*1.01,.36,j*1.38,.18,.022,.18,8).rotation.z=Math.PI/2
  }
 }
 batch(g)
 return g.children[0]
}

// Share geometry across the parked cars and cull whole sections of each lot.
export function parking(){
 const cinema=[]
 for(const z of [758,766.9]){
  for(let i=0;i<=15;i++){
   box(world,0xe5e3cf,-1571.5+3*i,.027,z,.1,.012,4.96)
  }
  cinema.push([-1570,z,0],[-1540,z,0])
 }
 const paintLine=new T.MeshLambertMaterial({color:0xf2eddb})
 const stripe=new T.PlaneGeometry(.103,4.75).rotateX(-Math.PI/2)
 const models=paint.map((c,i)=>car(c,i%3===2))
 models.push(new T.Mesh(stripe,paintLine))
 const cells=new Map(),transform=new T.Object3D()
 function put(index,x,y,z,a){
  const size=index===paint.length?130:290
  const key=[index,Math.floor(x/size),Math.floor(z/size)].join('/')
  if(!cells.has(key))cells.set(key,{model:models[index],matrices:[]})
  transform.position.set(x,y,z);transform.rotation.y=a;transform.updateMatrix()
  cells.get(key).matrices.push(transform.matrix.clone())
 }
 function park(x,z,a,index){
  if(stops.some(([,u,v])=>Math.hypot(u-x,v-z)<15)||blocked(x,z,0,1.15))return
  const corners=[[-.94,-2.14],[.94,-2.14],[.94,2.14],[-.94,2.14]].map(([u,v])=>
   [x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)])
  if(corners.some(([u,v])=>blocked(u,v,0,.17)))return
  footprint(corners,1.59)
  put(index%paint.length,x,0,z,a)
 }
 for(const [i,[x,z,a]] of [...data.parking,...cinema].entries()){
  if(blocked(x,z,0,2.5))continue
  park(x,z,a,i)
  for(const s of [-1,1])put(paint.length,x+s*1.46*cos(a),.029,z-s*1.46*sin(a),a)
 }
 for(const [x,z,a,n] of bays){
  for(let i=0;i<=n;i++){
   const b=(i-.5)*2.85
   put(paint.length,x+b*cos(a),.027,z-b*sin(a),a)
   const k=baySeed(x,z,i)
   if(i<n&&k%100<31)park(x+i*2.85*cos(a),z-i*2.85*sin(a),a+(k%2?Math.PI:0),k)
  }
 }
 for(const {model,matrices} of cells.values()){
  const m=new T.InstancedMesh(model.geometry,model.material,matrices.length)
  matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix))
  m.receiveShadow=true;m.castShadow=model.geometry!==stripe
  m.computeBoundingSphere();details.push(m);scene.add(m)
 }
}
