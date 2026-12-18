import {T,scene,group,box,pole,tube,batch} from './kit'
import {blocked} from './land'

// Local visual warning for the room's pursuit timer. The orbit narrows
// while the goose stays put, then widens when it breaks away.
export function patrol(){
 const drone=group(scene),blades=[],ink=0x1d314a
 const light=new T.MeshBasicMaterial({color:0xff4129})
 box(drone,ink,0,0,0,.64,.22,.41)
 box(drone,0xffb224,0,.112,0,.55,.12,.42)
 tube(drone,ink,0,-.158,0,.137,.16)
 tube(drone,light,0,-.259,0,.12,.05)
 for(const x of [-.46,.46])for(const z of [-.34,.34]){
  pole(drone,ink,[0,0,0],[x,.058,z],.05)
  tube(drone,0x7d92a7,x,.061,z,.091,.156)
  tube(drone,light,x,-.03,z,.055,.04)
 }
 batch(drone)
 for(const x of [-.46,.46])for(const z of [-.34,.34])blades.push(box(drone,ink,x,.163,z,.56,.022,.066))
 const scan=new T.Mesh(new T.CylinderGeometry(.98,.096,1,24,1,true),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,color:0xff6337,opacity:.21,side:T.DoubleSide}))
 drone.add(scan)
 drone.visible=false
 let orbit=5
 return (p,t,remaining,dt)=>{
  drone.visible=remaining!=null
  if(!drone.visible){orbit=5;return}
  orbit+=(Math.min(6,.5+remaining*.37)-orbit)*(1-Math.exp(-3*dt))
  const x=p.x+Math.sin(t*1.25)*orbit,z=p.z+Math.cos(t*1.25)*orbit
  const height=p.y+2.65+Math.sin(t*3.1)*.25
  drone.position.set(x,height,z);drone.rotation.y=t*1.25
  drone.visible=!blocked(x,z,height,.68)&&!blocked(x,z,height-1.4,.45)
  scan.scale.y=height-.32-p.y;scan.position.y=-scan.scale.y*.5-.255
  light.color.set(Math.sin(t*9)>0?0xff3726:0xffbd56)
  for(const [i,b] of blades.entries())b.rotation.y=t*(i%2?41:-41)
 }
}
