import {T,scene,group,mesh,ball,pole,sin,cos,TAU,canvasMat,shadow} from './kit'
import {shore,feathers} from './land'
const profile=new T.Shape()
profile.moveTo(-.04,-.39)
profile.quadraticCurveTo(-.31,-.22,-.17,.15)
profile.lineTo(-.111,.09);profile.lineTo(-.135,.231)
profile.quadraticCurveTo(-.054,.425,.04,.53)
profile.quadraticCurveTo(.211,.334,.21,.07)
profile.lineTo(.125,-.04);profile.lineTo(.207,-.007)
profile.quadraticCurveTo(.199,-.14,.15,-.219)
profile.lineTo(.08,-.244);profile.lineTo(.134,-.256)
profile.lineTo(0,-.398);profile.closePath()
const geo=new T.ExtrudeGeometry(profile,{depth:.052,bevelSegments:1,bevelSize:.012,bevelThickness:.012})
const lit=new T.MeshBasicMaterial({color:0xffd425}),rim=new T.MeshBasicMaterial({color:0xff9000})
const gleam=canvasMat(128,128,c=>{
 const grad=c.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#ffed27bf');grad.addColorStop(.47,'#ffd72757');grad.addColorStop(1,'#ffd22700')
 c.fillStyle=grad;c.fillRect(0,0,128,128)
})
const star=canvasMat(64,64,c=>{
 c.fillStyle='#ffffdb';c.beginPath();c.moveTo(32,0)
 c.quadraticCurveTo(35,29,60,32);c.quadraticCurveTo(35,35,32,64)
 c.quadraticCurveTo(29,35,4,32);c.quadraticCurveTo(29,29,32,0);c.fill()
})
function sprite(g,m,r){
 const o=new T.Sprite(new T.SpriteMaterial({map:m.map,transparent:true,depthWrite:false}))
 o.scale.set(r,r,1);g.add(o);return o
}
export function pickups(got,collect){
 const items=feathers.map(([x,z],i)=>{
  const root=group(scene,x,shore(x,z)<-.6?-.24:0,z)
  root.visible=!got.has(i)
  const g=group(root),f=group(g);f.rotation.z=-.53
  mesh(f,geo,[lit,rim],0,0,-.026)
  const white=new T.MeshBasicMaterial({color:0xfffebe})
  for(let s of [-1,1])pole(f,white,[-.026,-.535,s*.047],[.014,.38,s*.047],.021,.005)
  sprite(g,gleam,1.87);shadow(root,0,0,1.23,.92,.048)
  const stars=Array.from({length:5},()=>sprite(g,star,.15))
  return {root,g,stars}
 })
 return (pos,t)=>{
  items.forEach(({root,g,stars},i)=>{
   if(!root.visible||root.position.distanceToSquared(pos)>1900)return
   g.position.y=1.04+.122*sin(i+t*2.41);g.rotation.y=Math.atan2(pos.x-root.position.x,pos.z-root.position.z)+.57*sin(t*1.9)
   stars.forEach((s,j)=>{
    const a=TAU*j/5+t
    s.position.set(cos(a)*.525,sin(a)*.64,.14)
    s.scale.setScalar(.085+.082*sin(4*t+12.24*j+j))
   })
   if(root.position.distanceToSquared(pos)<1.56){
    got.add(i);root.visible=false;collect()
   }
  })
 }
}
