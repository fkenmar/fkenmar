import {T,scene,details,box,tube,mesh,batch,cos,sin,whitePaint} from './kit'
import {stops,footprint,blocked} from './land'
import {baySeed} from './ground-light'
import {bays} from './streetscape.json'

export const paint=[0xe4e6e2,0x9b342b,0x526576,0xbec5c9,0x313841,0x234277,0xf0e6cf]
const tire=0x252e37,windshield=0x304553,chrome=0xc0c8ca
const badge=new T.PlaneGeometry()

// Eight corners per section let the shoulders, sloping glass and roof share
// the same seams. The narrow corner faces become painted windshield pillars.
function section(y,w,back,front,cut){
 return [[-w+cut,y,front],[w-cut,y,front],[w,y,front-cut],[w,y,back+cut],
         [w-cut,y,back],[-w+cut,y,back],[-w,y,back+cut],[-w,y,front-cut]]
}
export function car(color,tall,moving=false){
 const g=new T.Group(),faces=new Map()
 function quad(c,a,b,d,e){
  if(!faces.has(c))faces.set(c,[])
  faces.get(c).push(...a,...b,...e,...b,...d,...e)
 }
 function band(lower,upper,c,corner=c){
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   quad(i%2?corner:c,lower[i],lower[j],upper[j],upper[i])
  }
 }
 const sill=section(.29,.84,-2.04,2.03,.18)
 const bumper=section(.47,.94,-2.14,2.14,.14)
 const belt=section(.88,.94,-2.14,2.14,.08)
 const hood=section(1.01,.89,-2.03,1.96,.11)
 const windowBase=section(1.01,.881,tall?-1.98:-1.64,1.15,.094)
 const windowTop=section(1.49,.744,tall?-1.77:-1.02,.45,.096)
 const roof=section(1.58,.674,tall?-1.69:-.94,.36,.095)
 band(sill,bumper,tire)
 band(bumper,belt,color)
 band(belt,hood,color)
 band(hood,windowBase,color)
 band(windowBase,windowTop,windshield,color)
 band(windowTop,roof,color)
 for(let i=1;i<7;i+=2){
  quad(color,roof[0],roof[i],roof[i+1],roof[i+2])
  quad(tire,sill[0],sill[i+2],sill[i+1],sill[i])
 }
 // The B pillars follow the inward slope of the glass on each side.
 for(const s of [-1,1]){
  for(const z of tall?[-1.03,-.14]:[-.14]){
   const x=s*.889,u=s*.752,w=s*.056
   quad(tire,[x,1.01,z+w],[x,1.01,z-w],[u,1.49,z-w],[u,1.49,z+w])
  }
 }
 for(const [c,points] of faces){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.computeVertexNormals()
  mesh(g,geometry,c)
 }
 function trim(s,c,x,y,z,w,h){
  mesh(g,badge,c,x,y,s*z,w,h,1).rotation.y=s<0?Math.PI:0
 }
 trim(1,tire,0,.706,2.148,.79,.30)
 trim(1,chrome,0,.82,2.154,.76,.031)
 trim(-1,tire,0,.66,2.148,.53,.247)
 trim(-1,chrome,0,.813,2.15,.78,.041)
 for(const s of [-1,1]){
  trim(s,tire,0,.494,2.15,1.59,.08)
  trim(s,0xffdfa0,0,.64,2.161,.39,.15)
  trim(s,0x42485b,0,.686,2.164,.335,.023)
  trim(1,0xffefc8,s*.62,.77,2.15,.45,.174)
  trim(-1,0xbd2d27,s*.62,.77,2.15,.47,.19)
  trim(-1,0xffd1a3,s*.48,.75,2.158,.13,.064)
  box(g,color,s*.936,1.11,.82,.27,.115,.21)
  box(g,0x353c46,s*.94,.48,0,.028,.081,2.11)
  for(const z of [-.86,.26])box(g,chrome,s*.936,.896,z,.045,.05,.174)
  if(!moving)for(const j of [-1,1]){
   tube(g,tire,s*.91,.36,j*1.38,.35,.18,.35,8).rotation.z=Math.PI/2
   tube(g,0xa1a4ab,s*1.01,.36,j*1.38,.18,.022,.18,8).rotation.z=Math.PI/2
  }
 }
 batch(g)
 return g.children[0]
}

// Share geometry across the parked cars and cull whole sections of each lot.
export function parking(){
 const stripe=new T.PlaneGeometry(.103,4.75).rotateX(-Math.PI/2)
 const models=paint.map((c,i)=>car(c,i%3===2))
 models.push(new T.Mesh(stripe,whitePaint))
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
