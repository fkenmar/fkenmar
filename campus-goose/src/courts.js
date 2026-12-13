import {T,scene,group,tube,box,ball,canvasMat,batch,mesh,TAU} from './kit'
import {shore} from './land'
import {venues} from '../shared/arcade.js'

// Freestanding game markers, not changes to campus buildings.
export function courts(){
 const markers=venues.map((v,i)=>{
  const root=group(scene,v.x,shore(v.x,v.z)<0?-.22:0,v.z)
  const paint=parseInt(v.color.slice(1),16),base=group(root)
  tube(base,0x162e51,0,.065,0,1.46,.14,1.46,36)
  tube(base,paint,0,.16,0,1.43,.06,1.43,36)
  tube(base,0xfff5c8,0,.202,0,1.22,.025,1.22,36)
  tube(base,paint,0,.221,0,1.09,.018,1.09,36)
  for(let j=0;j<12;j++)ball(base,0xffee85,Math.sin(j*TAU/12)*1.33,.205,Math.cos(j*TAU/12)*1.33,.062)
  batch(base)
  const logo=group(root)
  for(const side of [-1,1]){
   const grip=ball(logo,0x183354,.48*side,0,0,.33,.56,.24,2)
   grip.rotation.z=side*.28
   ball(logo,0xfff9dc,.45*side,.075,.05,.30,.42,.24,2).rotation.z=grip.rotation.z
  }
  box(logo,0xfff9dc,0,.112,.04,.95,.66,.37)
  box(logo,0x19365b,-.39,.12,.30,.34,.10,.055)
  box(logo,0x19365b,-.39,.12,.30,.10,.34,.055)
  ball(logo,0xff5a5a,.5,.21,.31,.092)
  ball(logo,0x0aa6be,.29,.04,.29,.09)
  batch(logo)
  const sign=canvasMat(768,168,c=>{
   c.beginPath();c.roundRect(5,5,758,158,78);c.fillStyle='#132d4e';c.fill()
   c.strokeStyle='#fffdf4';c.lineWidth=9;c.stroke()
   c.beginPath();c.arc(86,84,56,0,TAU);c.fillStyle=v.color;c.fill()
   c.fillStyle='white';c.textAlign='center';c.textBaseline='middle'
   c.font='bold 76px Arial';c.fillText(i+1,86,88)
   c.font='bold 82px Arial';c.fillText(v.name,436,87,530)
  })
  const label=mesh(logo,new T.PlaneGeometry(3.65,.8),sign,0,1.13,0)
  label.material.depthWrite=false
  return {root,logo}
 })
 return {
  hide(){for(const {root} of markers)root.visible=false},
  frame(t,pos,camera){
   for(const {root,logo} of markers){
    root.visible=root.position.distanceToSquared(pos)<170**2
    if(!root.visible)continue
    logo.visible=root.position.distanceToSquared(pos)>2.25
    logo.position.y=1.62+.12*Math.sin(t*2.3)
    logo.quaternion.copy(camera.quaternion)
   }
  }
 }
}
