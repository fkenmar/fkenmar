import {T,world,mesh,pole,canvasMat} from './kit'
import {footprint} from './land'
import profiles from './roof-profiles.json'

// ShapeGeometry uses (east, -south) metres for UVs, even on inset courtyards.
// Keep seams aligned across a whole roof without stretching to its bounds.
export const membrane=canvasMat(512,512,(ctx,w,h)=>{
 ctx.fillStyle='#979692';ctx.fillRect(0,0,w,h)
 for(let i=0;i<8;i++){
  ctx.fillStyle='rgba(85,78,70,'+(.06+.045*Math.sin(i*4))+')'
  ctx.fillRect(i*64,0,64,h)
  ctx.fillStyle='#5b606485';ctx.fillRect(i*64,0,2,h)
  ctx.fillRect(i*64,((i*3)%7)*68,64,1)
  ctx.fillStyle='#e4e1d658';ctx.fillRect(i*64+2,0,1,h)
 }
 for(let i=0;i<6400;i++){
  ctx.fillStyle=i%2?'#463f3515':'#eee8d41f'
  ctx.fillRect((Math.sin(i*978.3)+1)*256,(Math.cos(i*335.8)+1)*256,2,2)
 }
},true)
membrane.transparent=false;membrane.depthWrite=true
membrane.map.wrapS=membrane.map.wrapT=T.RepeatWrapping
membrane.map.repeat.set(1/13,1/13)

// The Union ridge bends from the north wing round to the east wing.
// Sweep the measured cross section along the actual facets of Lee Road.
export function unionRoof(p){
 const [flat,shoulder,peak,eave]=profiles.union
 const runs=[[-128,-168.37],...p.slice(1,13),[-63.28,-95.53]]
 const rows=runs.map(([x,z],i)=>{
  const a=i<=2?0:i>=runs.length-3?Math.PI/2:Math.atan2(x+94.5,-z-137.1)
  const point=(inset,y)=>[x-inset*Math.sin(a),y,z+inset*Math.cos(a)]
  return [point(0,flat),point(0,eave),point(8.7,peak),
          point(17,shoulder),point(22,shoulder),point(22,flat)]
 })
 function face(points,color){
  const piece=new T.BufferGeometry()
  piece.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  piece.setIndex([0,1,2,0,2,3]);piece.computeVertexNormals()
  mesh(world,piece,color)
 }
 const finishes=[0xe9e4d9,0x477780,0x517c81,0x898987,0x995742]
 for(let j=1;j<rows.length;j++){
  const l=rows[j-1],r=rows[j]
  for(let k=0;k<5;k++){
   face([l[k],l[k+1],r[k+1],r[k]],finishes[k])
   if(k!==1&&k!==2&&k!==3)continue
   // Subdivide the sloping flight boundary to within half a metre of the skin.
   const count=k===3?1:12
   for(let n=0;n<count;n++){
    const slice=t=>[l,r].map(row=>row[k].map((x,i)=>x+(row[k+1][i]-x)*t))
    const quad=[...slice(n/count),...slice((n+1)/count).reverse()]
    footprint(quad.map(([x,,z])=>[x,z]),Math.max(...quad.map(v=>v[1])),flat)
   }
  }
  const count=Math.ceil(Math.hypot(l[1][0]-r[1][0],l[1][2]-r[1][2])/1.65)
  for(let i=0;i<count;i++){
   const at=k=>l[k].map((v,d)=>v+(r[k][d]-v)*i/count)
   for(const k of [1,2])pole(world,0x81a09f,at(k),at(k+1),.055,.055,5)
  }
  for(const k of [1,2,3])pole(world,0x375964,l[k],r[k],.115)
 }
 for(const [row,reverse] of [[rows[0],true],[rows.at(-1),false]]){
  for(const ids of [[0,1,2,3],[0,3,4,5]]){
   face((reverse?ids.reverse():ids).map(i=>row[i]),0x955d46)
  }
 }
}
