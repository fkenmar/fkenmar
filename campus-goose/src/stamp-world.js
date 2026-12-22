import {T,scene,group,panel,canvasMat,clamp,TAU,sin,cos} from './kit'

const ink='#172e49'
function texture(size,paint){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 paint(canvas.getContext('2d'))
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}
function postage(c){
 // Cut six semicircular perforations into each side of the gilded paper.
 c.translate(128,128)
 c.beginPath();c.moveTo(-96,-108)
 for(let i=0;i<4;i++){
  for(let j=-80;j<=80;j+=32)c.arc(j,-108,8,Math.PI,0,true)
  c.arcTo(108,-108,108,-96,12)
  c.rotate(Math.PI/2)
 }
 c.closePath()
 const gold=c.createLinearGradient(0,-108,0,108)
 gold.addColorStop(0,'#fff69a');gold.addColorStop(.46,'#ffdb47');gold.addColorStop(1,'#f6a423')
 c.fillStyle=gold;c.strokeStyle=ink;c.lineWidth=9;c.fill();c.stroke()
 c.lineWidth=5;c.strokeStyle='#fff4b3'
 c.beginPath();c.roundRect(-85,-85,170,170,16);c.stroke()
 c.beginPath();c.arc(0,0,76,0,TAU)
 c.fillStyle='#fff5c0';c.fill();c.strokeStyle=ink;c.lineWidth=6;c.stroke()
 c.clip()
 const shape=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
 shape('M-65 83Q-61 50 -33 44L20 44Q51 53 56 83Z','#f6e1c5')
 shape('M-39 43Q-20 20 -32 -15C-50 -68 29 -76 34 -23L68 -6Q74 7 27 4Q5 15 17 44Z',ink)
 shape('M-21 -16Q-2 -21 9 -6Q17 2 29 4Q-12 32 -21 -16Z','#fffef2')
 shape('M32 -24Q52 -20 68 -6L28 -8Z','#65728b')
 shape('M-49 33Q-62 39 -53 63L-21 49Z',ink)
 c.beginPath();c.roundRect(-39,29,61,24,10)
 c.fillStyle='#1d77ee';c.fill();c.stroke()
 c.fillStyle='white';c.fillRect(-13,32,6,18)
 for(const [x,y,r,color] of [[12,-30,11,'white'],[14,-30,8,'#172638'],[16,-33,3,'white']]){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
}
function glint(c){
 const star=new Path2D('M32 2Q35 28 60 32Q35 36 32 62Q29 36 4 32Q29 28 32 2Z')
 c.lineWidth=4;c.strokeStyle='#ffb528';c.stroke(star);c.fillStyle='white';c.fill(star)
}
function halo(c){
 const light=c.createRadialGradient(128,128,0,128,128,128)
 for(const [r,color] of [[0,'#fff44a00'],[.61,'#ffe64328'],[.76,'#ffbe1990'],[.78,'#fff5b0'],[.81,'#ffcd33'],[1,'#ffc40000']]){
  light.addColorStop(r,color)
 }
 c.fillStyle=light;c.fillRect(0,0,256,256)
}

// One reusable set of effects for the closest stamp. Fixed projected sizes
// keep the badge small even when the chase camera passes through a stop.
export function stampWorld(pos){
 const root=group(scene)
 const star=texture(64,glint)
 function sprite(map){
  const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,sizeAttenuation:false}))
  root.add(s)
  return s
 }
 const badge=sprite(texture(256,postage)),shine=sprite(star)
 shine.renderOrder=1
 const ring=panel(root,canvasMat(256,256,halo),0,.073,0,1,1)
 ring.rotation.x=-Math.PI/2
 const points=new T.BufferGeometry(),count=18
 const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 points.setAttribute('position',xyz)
 const sparks=new T.Points(points,new T.PointsMaterial({map:star,color:0xffe064,transparent:true,depthWrite:false}))
 sparks.frustumCulled=false;sparks.visible=root.visible=false
 scene.add(sparks)
 let start=-Infinity
 return (spot,t,claimed=false)=>{
  if(claimed&&spot){
   start=t
   sparks.position.set(spot.x,1.55,spot.z)
  }
  const age=t-start
  sparks.visible=age<.88
  if(sparks.visible){
   for(let i=0;i<count;i++){
    const a=i*2.4,r=.46+age*(.81+(i%5)*.42)
    xyz.setXYZ(i,r*sin(a),age*(1.8+i%6)-6*age*age,r*cos(a))
   }
   xyz.needsUpdate=true
   sparks.material.size=.31*(1-age/.88)
   sparks.material.opacity=clamp((.88-age)*2,0,1)
  }
  root.visible=!!spot&&!claimed
  if(!root.visible)return
  root.position.set(spot.x,0,spot.z)
  const d=pos?Math.hypot(spot.x-pos.x,spot.z-pos.z):0
  const close=clamp(1-d/3,0,1)
  // Ease to the side of the goose on arrival, clear of its hat and nametag.
  const shift=1.22*close*close*(3-2*close)
  const size=.114/(1+d*.042)
  badge.position.y=2.66-.69*close+.072*sin(t*2.7)
  badge.center.x=.5-shift
  badge.material.rotation=.11+.044*sin(t*1.95)
  badge.scale.setScalar(size)
  ring.scale.setScalar(3.45+.16*sin(t*3))
  const pulse=Math.max(0,cos(t*3.4))**5
  shine.visible=pulse>.04
  if(shine.visible){
   shine.position.copy(badge.position)
   shine.material.opacity=pulse
   shine.scale.setScalar(size*.36)
   shine.center.set(.5-(shift+.33)/.36,.5-.4/.36)
  }
 }
}
