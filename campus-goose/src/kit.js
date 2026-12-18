import * as T from 'three'
export { T }
export const scene = new T.Scene(), TAU=Math.PI*2, {cos,sin,abs,hypot}=Math
export const clamp=(x,a,b)=>Math.min(Math.max(x,a),b)
let seed=131
export function rand(a=0,b=1){seed=Math.imul(1664525,seed)+1013904223>>>0;return a+(b-a)*seed/4294967296}
export const pick=a=>a[Math.floor(rand(0,a.length))]
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
export const world=group(scene)
const cube=new T.BoxGeometry(), poly=[0,1,2,3].map(i=>new T.DodecahedronGeometry(1,i)),tubes={}, mats={}
export function material(c){return Array.isArray(c)||c.isMaterial?c:mats[c]??=new T.MeshLambertMaterial({color:c})}
export function mesh(g,geo,c,x=0,y=0,z=0,w=1,h=1,d=1){
 const obj=new T.Mesh(geo,material(c));g.add(obj);obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.receiveShadow=true;return obj
}
export const box=(g,c,x,y,z,w,h,d)=>mesh(g,cube,c,x,y,z,w,h,d)
export const ball=(g,c,x,y,z,w,h=w,d=w,detail=0)=>mesh(g,poly[detail],c,x,y,z,w,h,d)
export function tube(g,c,x,y,z,r,h,top=r,n=10){
 const key=top/r+':'+n
 return mesh(g,tubes[key]??=new T.CylinderGeometry(top/r,1,1,n),c,x,y,z,r,h,r)
}
export function pole(g,c,a,b,r,top=r,n=8){
 const v=new T.Vector3(...a),u=new T.Vector3(...b).sub(v);v.addScaledVector(u,.5)
 const obj=tube(g,c,...v.toArray(),r,u.length(),top,n)
 obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.normalize())
 return obj
}
export function canvasMat(w,h,draw,lit=false){
 const canv=document.createElement('canvas');canv.width=w;canv.height=h
 draw(canv.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({map,transparent:true,depthWrite:false})
}
const plane=new T.PlaneGeometry()
export function panel(g,c,x,y,z,w,h,turn=0){
 const m=mesh(g,plane,c,x,y,z,w,h,1);m.rotation.y=turn;m.receiveShadow=false;return m
}
// The road surface uses a depth offset over grass. Keep painted lines
// in front of it even at grazing angles when flying.
const stripe=new T.PlaneGeometry().rotateX(-Math.PI/2)
export const whitePaint=new T.MeshLambertMaterial({color:0xf1eddc,polygonOffset:true,polygonOffsetFactor:-2.3})
const yellowPaint=new T.MeshLambertMaterial({color:0xedd481,polygonOffset:true,polygonOffsetFactor:-2.3})
export function marking(g,x,y,z,w,d,a=0,yellow=false){
 mesh(g,stripe,yellow?yellowPaint:whitePaint,x,y,z,w,1,d).rotation.y=a
}
const shade=canvasMat(64,64,ctx=>{
 const gr=ctx.createRadialGradient(32,32,0,32,32,32)
 gr.addColorStop(0,'#210f21a0');gr.addColorStop(.48,'#35192867');gr.addColorStop(1,'#36223600')
 ctx.fillStyle=gr;ctx.fillRect(0,0,64,64)
})
export function shadow(g,x,z,w,d,y=.039){
 const o=panel(g,shade,x,y,z,w,d);o.rotation.x=-Math.PI/2;return o
}
// Bake static colored meshes into spatial chunks, keeping texture labels separate.
export const details=[]
export function batch(root,stat=false){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),v=new T.Vector3(),norm=new T.Matrix3(),m=new T.Matrix4(),chunks=new Map(),remove=[]
 root.traverse(o=>{
  if(!o.isMesh||o.material.transparent||!o.material.isMeshLambertMaterial)return
  m.multiplyMatrices(inv,o.matrixWorld);norm.getNormalMatrix(m)
  const geo=o.geometry,{position,normal,uv}=geo.attributes,col=o.material.color
  // Roofs and wall meshes store map coordinates directly in the geometry.
  // Classifying them by object origin groups every roof on campus together.
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  const [x,y,z]=v.copy(geo.boundingSphere.center).applyMatrix4(m).toArray()
  const texture=o.material.map||o.material.polygonOffset?o.material:null
  const small=stat&&!texture&&y<.63&&Math.max(o.scale.x,o.scale.y,o.scale.z)<=1.01
  const size=texture?120:48
  const key=stat?[Math.floor(x/size),Math.floor(z/size),small,texture?.id].join('|'):0
  if(!chunks.has(key))chunks.set(key,{small,texture,p:[],n:[],c:[],i:[]})
  const {p,n,c,i}=chunks.get(key),offset=p.length/3
  for(let j=0;j<position.count;j++){
   v.fromBufferAttribute(position,j).applyMatrix4(m);p.push(v.x,v.y,v.z)
   v.fromBufferAttribute(normal,j).applyNormalMatrix(norm);n.push(v.x,v.y,v.z)
   if(texture)c.push(uv.getX(j),uv.getY(j))
   else c.push(col.r,col.g,col.b)
  }
  if(geo.index){for(const j of geo.index.array)i.push(offset+j)}
  else for(let j=0;j<position.count;j++)i.push(offset+j)
  remove.push(o)
 })
 for(const o of remove)o.removeFromParent()
 // Once baked, most facade/vehicle groups have no children. Avoid traversing
 // thousands of empty transforms each frame. Keep panels with transparent signs.
 if(stat){
  const prune=g=>{
   for(const o of [...g.children])if(o.isGroup){
    prune(o)
    if(!o.children.length)o.removeFromParent()
   }
  }
  prune(root)
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 for(const {p,n,c,i,small,texture} of chunks.values()){
  const geo=new T.BufferGeometry()
  for(const [key,data] of [['position',p],['normal',n]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  geo.setAttribute(texture?'uv':'color',new T.Float32BufferAttribute(c,texture?2:3))
  geo.setIndex(i)
  const o=mesh(root,geo,texture||mat);o.castShadow=stat&&!small&&!texture?.polygonOffset
  if(small){geo.computeBoundingSphere();details.push(o)}
 }
}
