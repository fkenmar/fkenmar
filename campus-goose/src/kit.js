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
 const inv=root.matrixWorld.clone().invert(),v=new T.Vector3(),norm=new T.Matrix3(),m=new T.Matrix4(),chunks=new Map()
 // Count first. Pre-sized buffers avoid keeping a second copy of the whole
 // city as boxed Javascript numbers while constructing the scene.
 const gather=g=>{
  let keep=0
  for(const o of g.children){
   if(o.children.length)gather(o)
   if(!o.isMesh||o.material.transparent||!o.material.isMeshLambertMaterial){
    if(stat&&o.isGroup&&!o.children.length)o.parent=null
    else g.children[keep++]=o
    continue
   }
   m.multiplyMatrices(inv,o.matrixWorld)
   const geo=o.geometry
   if(!geo.boundingSphere)geo.computeBoundingSphere()
   v.copy(geo.boundingSphere.center).applyMatrix4(m)
   const texture=o.material.map||o.material.polygonOffset?o.material:null
   const small=stat&&!texture&&v.y<.63&&Math.max(o.scale.x,o.scale.y,o.scale.z)<=1.01
   const size=texture?120:48
   const key=stat?[Math.floor(v.x/size),Math.floor(v.z/size),small,texture?.id].join('|'):0
   if(!chunks.has(key))chunks.set(key,{small,texture,objects:[],vertices:0,indices:0})
   const chunk=chunks.get(key)
   chunk.objects.push(o)
   chunk.vertices+=geo.attributes.position.count
   chunk.indices+=geo.index?.count??geo.attributes.position.count
   o.parent=null
  }
  g.children.length=keep
 }
 gather(root)
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 for(const {objects,vertices,indices,small,texture} of chunks.values()){
  const geo=new T.BufferGeometry(),p=new Float32Array(vertices*3)
  const n=new Float32Array(p.length),c=new Float32Array(vertices*(texture?2:3))
  const i=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
  let offset=0,k=0
  for(const source of objects){
   const {position,normal,uv}=source.geometry.attributes,col=source.material.color
   m.multiplyMatrices(inv,source.matrixWorld)
   norm.getNormalMatrix(m)
   for(let j=0;j<position.count;j++){
    const index=offset+j
    v.fromBufferAttribute(position,j).applyMatrix4(m).toArray(p,index*3)
    v.fromBufferAttribute(normal,j).applyNormalMatrix(norm).toArray(n,index*3)
    if(texture){c[2*index]=uv.getX(j);c[2*index+1]=uv.getY(j)}
    else col.toArray(c,3*index)
   }
   if(source.geometry.index){for(const j of source.geometry.index.array)i[k++]=offset+j}
   else for(let j=0;j<position.count;j++)i[k++]=offset+j
   offset+=position.count
  }
  objects.length=0
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('normal',new T.BufferAttribute(n,3))
  geo.setAttribute(texture?'uv':'color',new T.BufferAttribute(c,texture?2:3))
  geo.setIndex(new T.BufferAttribute(i,1))
  const o=mesh(root,geo,texture||mat);o.castShadow=stat&&!small&&!texture?.polygonOffset
  if(small){geo.computeBoundingSphere();details.push(o)}
 }
}
