// Geometry in local map metres (+X east, +Z south). The positive side of a
// facade's local Z axis always points out from the building.
import * as T from 'three'

export function edge(p,i){
 const a=p[i],b=p[(i+1)%p.length]
 const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz)
 return {a,b,w,x:a[0]+dx/2,z:a[1]+dz/2,angle:Math.atan2(dz,-dx)}
}
export function cap(p,holes=[],down=false){
 const loop=r=>r.map(([x,z])=>new T.Vector2(x,-z))
 const outline=new T.Shape(loop(p))
 outline.holes=holes.map(r=>new T.Path(loop(r)))
 const geo=new T.ShapeGeometry(outline).rotateX(-Math.PI/2)
 if(down){
  // Mirroring the normals alone leaves triangles facing up after batching.
  const ix=geo.index.array
  for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
  geo.attributes.normal.array.forEach((n,i,a)=>{a[i]=-n})
 }
 return geo
}
export function sides(p,holes,h,base,levels,choose,span){
 const faces=new Map()
 for(const [j,ring] of [p,...holes].entries()){
  const clockwise=T.ShapeUtils.isClockWise(ring.map(([x,z])=>new T.Vector2(x,z)))
  const reverse=clockwise!==(j>0)
  for(let i=0;i<ring.length;i++){
   const e=edge(ring,i)
   if(!e.w)continue
   const [a,b]=reverse?[e.b,e.a]:[e.a,e.b]
   const type=choose(i,a,b,e.w,j)
   if(!faces.has(type))faces.set(type,{points:[],uv:[],idx:[]})
   const f=faces.get(type),n=f.points.length/3,w=span(type,e.w)
   f.points.push(a[0],base,a[1],a[0],base+h,a[1],b[0],base+h,b[1],b[0],base,b[1])
   f.uv.push(0,0,0,levels,w,levels,w,0)
   f.idx.push(n,n+1,n+2,n,n+2,n+3)
  }
 }
 return faces
}
// Snap an entrance node to a simplified footprint. At a corner prefer the
// longer eligible wall and leave room for the jambs on both sides.
export function entryPoint(p,x,z,width){
 let best
 for(let i=0;i<p.length;i++){
  const e=edge(p,i)
  if(e.w<2.36)continue
  const w=Math.min(width,e.w-.76)
  const room=(e.w-w-.76)/2
  const u=Math.cos(e.angle),v=Math.sin(e.angle)
  const offset=Math.max(-room,Math.min(room,(x-e.x)*u-(z-e.z)*v))
  const distance=Math.hypot(e.x+offset*u-x,e.z-offset*v-z)
  const cost=distance+.44*(width-w)
  if(!best||cost<best.cost)best={i,offset,w,distance,cost}
 }
 return best
}
