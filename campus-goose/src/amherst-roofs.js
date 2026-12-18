import {T,world,mesh,box,tube,group,canvasMat} from './kit'
import {footprint} from './land'

// Shingle courses follow the eaves on each individual face. Keep the
// textures tileable and shared across buildings for spatial batching.
const shingles=['#57565a','#65554b','#485461'].map((base,i)=>{
 const mat=canvasMat(512,512,c=>{
  c.fillStyle=base;c.fillRect(0,0,512,512)
  for(let j=0;j<20;j++){
   const y=j*25.6
   for(let k=-1;k<8;k++){
    const x=k*64+(j%2)*32
    c.fillStyle='rgba(255,245,223,'+(.06+.054*Math.cos(j*131+k*17+i))+')'
    c.fillRect(x,y,63,24.4)
   }
   c.fillStyle='#211d2344';c.fillRect(0,y,512,2)
   c.fillStyle='#fff5db18';c.fillRect(0,y+23,512,1)
  }
 },true)
 mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping
 mat.transparent=false;mat.depthWrite=true
 return mat
})

export function pitchedRoof(p,holes,profile,variation){
 const [eave,peak,ridges,faces]=profile
 const points=[p,...holes].flat().map(([x,z])=>[x,z,eave])
 for(const [x,z,t] of ridges)points.push([x,z,eave+t*(peak-eave)])
 const verts=[],uv=[],idx=[]
 for(const face of faces){
  const loop=face.map(i=>points[i])
  const [[x0,z0],[x1,z1]]=loop
  const length=Math.hypot(x1-x0,z1-z0)
  const u=(x1-x0)/length,v=(z1-z0)/length
  const poly=loop.map(([x,z])=>[x,z])
  const offset=verts.length/3
  const outline=loop.map(([x,z,y])=>{
   verts.push(x,y,z)
   const a=(x-x0)*u+(z-z0)*v,b=(z-z0)*u-(x-x0)*v
   uv.push(a/4.4,Math.hypot(b,y-eave)/3.6)
   return new T.Vector2(x,-z)
  })
  for(const tri of T.ShapeUtils.triangulateShape(outline,[])){
   for(const i of tri)idx.push(offset+i)
  }
  const [x,z,h]=loop.reduce((a,b)=>a[2]>b[2]?a:b)
  const pitch=(h-eave)/Math.max(.001,(z-z0)*u-(x-x0)*v)
  // A vertical line hits the sloping plane, not the ridge height of the
  // entire building. Include clearance on the uphill side of the goose.
  footprint(poly,h,eave,[],(a,b,r)=>eave+pitch*((b-z0)*u-(a-x0)*v+r))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 mesh(world,g,shingles[variation])
}

export function roofPlant(units,base,angle){
 for(const [x,z,h,w] of units){
  const g=group(world,x,base,z)
  g.rotation.y=angle
  const depth=w*.64
  box(g,0x42464a,0,.12,0,w+.16,.24,depth+.16)
  box(g,0x9da29f,0,h/2,0,w,h,depth)
  box(g,0xe2e1d8,0,h,0,w+.07,.082,depth+.07)
  for(const s of [-1,1]){
   tube(g,0x404953,s*w*.23,h+.069,0,w*.186,.065,w*.186,10)
   tube(g,0x939a97,s*w*.23,h+.11,0,w*.063,.042,w*.063,8)
   for(let j=0;j<3;j++)box(g,0x4b525a,0,h*(.37+j*.18),s*depth*.502,w*.78,h*.073,.03)
  }
  const c=Math.cos(angle),d=Math.sin(angle)
  footprint([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
   [x+(c*w*i+d*depth*j)*.5,z+(-d*w*i+c*depth*j)*.5]),base+h+.13,base)
 }
}

// Northtown's main ice halls share one shallow ridge. The LiDAR cross
// section rises from 7.55 m to 9.22 m over a half span of 42 m.
export function rinkRoof(p){
 const [[x0,z0],[x1,z1],[x2,z2]]=p
 const w=Math.hypot(x2-x1,z2-z1),u=(x2-x1)/w,v=(z2-z1)/w
 const length=Math.hypot(x1-x0,z1-z0)
 const g=group(world,x1,7.55,z1)
 g.rotation.y=Math.atan2(-v,u)
 const rise=1.67,slope=Math.atan2(rise,w/2)
 const tr=(x,z)=>[x1+x*u-z*v,z1+x*v+z*u]
 for(const s of [-1,1]){
  const x=w/2+w*s/4
  const panel=box(g,0x8c9ba2,x,rise/2,length/2,Math.hypot(w/2,rise)+.32,.14,length+.56)
  panel.rotation.z=-s*slope
  for(let z=0;z<length;z+=3.1){
   box(g,0xb8c1c3,x,rise/2+.093,z,w/2,.082,.12).rotation.z=-s*slope
  }
  const outer=s===1?w:0
  footprint([tr(outer,0),tr(w/2,0),tr(w/2,length),tr(outer,length)],9.38,7.55,[],
   (x,z,r)=>9.35-(Math.abs((x-x1)*u+(z-z1)*v-w/2)-r)*rise*2/w)
 }
 const end=new T.Shape([new T.Vector2(0,0),new T.Vector2(w,0),new T.Vector2(w/2,rise)])
 const wall=new T.ExtrudeGeometry(end,{depth:length,bevelEnabled:false})
 mesh(g,wall,0xc6c8bf)
 for(let i=0;i<=12;i++){
  const x=i*w/12
  box(g,0x466481,x,-3.77,-.18,.34,7.55,.41)
 }
 box(g,0x315174,w/2,-.32,-.16,w,.58,.43)
 box(g,0xcedce0,w/2,-.84,-.16,w,.23,.46)
}
