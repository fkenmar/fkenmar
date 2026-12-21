import {T} from './kit'

export const baySeed=(x,z,i)=>Math.abs(Math.floor(Math.sin(x+z*7.9+i*39.86)*61921))

// A single low-resolution ambient occlusion map anchors distant objects even
// outside the moving shadow camera. ShapeGeometry coordinates are east, north.
export function groundLight(structures,trees,stands,lots){
 const canvas=document.createElement('canvas')
 canvas.width=2816;canvas.height=2048
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.translate(1740,949);ctx.scale(.5,.5)
 ctx.lineJoin='round';ctx.lineCap='round'
 const edges=new Path2D()
 for(const [, ,bridge,p,,holes=[]] of structures){
  if(bridge)continue
  for(const ring of [p,...holes]){
   edges.moveTo(...ring[0])
   for(let j=1;j<ring.length;j++)edges.lineTo(...ring[j])
   edges.closePath()
  }
 }
 for(const [width,color] of [[17,'#0000000e'],[9,'#00000019'],[4,'#00000043']]){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(edges)
 }
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=32
 const c=stamp.getContext('2d'),gradient=c.createRadialGradient(16,16,0,16,16,16)
 gradient.addColorStop(0,'#0000008c');gradient.addColorStop(.46,'#0000003a');gradient.addColorStop(1,'#00000000')
 c.fillStyle=gradient;c.fillRect(0,0,32,32)
 for(const list of [trees,stands])for(const [x,z] of list)ctx.drawImage(stamp,x-7,z-6,12,11)
 for(const [x,z,a,n] of lots){
  ctx.save();ctx.translate(x,z);ctx.rotate(-a)
  for(let j=0;j<n;j++){
   const k=baySeed(x,z,j)
   if(k%100<31)ctx.drawImage(stamp,j*2.85-2,-3.3,4,6.6)
  }
  ctx.restore()
 }
 const ao=new T.CanvasTexture(canvas)
 ao.repeat.set(.5/canvas.width,.5/canvas.height)
 ao.offset.set(1740/canvas.width,1-949/canvas.height)
 return ao
}
