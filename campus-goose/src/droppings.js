import {T,world,ball,batch,clamp,cos,group,mesh,shadow,sin} from './kit'
import {blocked,shore} from './land'
import {droppingLifetimeMs} from './rules'

// All piles reuse one low-poly model and one contact shadow.
function model(){
 const pile=new T.Group()
 // Offset each coiled layer and curl the tip to one side.
 ball(pile,0x63331e,0,.052,0,.225,.073,.19,2)
 ball(pile,0x814120,-.013,.137,.005,.175,.068,.154,2).rotation.z=.105
 ball(pile,0x9a5028,.012,.212,-.012,.119,.059,.113,2).rotation.z=-.15
 ball(pile,0x9d5426,-.016,.267,0,.077,.051,.063,1)
 ball(pile,0xffe5a4,-.043,.305,0,.055,.024,.04,1).rotation.z=-.52
 batch(pile)
 return pile
}

const gravity=9.81,up=new T.Vector3(0,1,0)
// A curved path, evaluated in seconds so the same drop can be reconstructed
// partway through a fall. Carry the goose's forward speed with air drag.
function trajectory({x,z,heading,y=0,walk=0}){
 const air=y>.25,launch=air?120:170
 const vx=sin(heading),vz=cos(heading)
 const speed=air?clamp(walk,0,1.5)*(walk>1?10.1:8.8):0
 const tail=air?.68:.58,edge=shore(x,z)
 const start=y+clamp(edge*.3,-.245,.025)+(air?.54:edge<0?.17:.435)
 let back=1.01
 while(back>.38&&blocked(x+vx*back,z+vz*back,y,.22))back-=.15
 const point=t=>{
  const d=air?tail+.36*(1-Math.exp(-4*t))-speed*(launch*.001+(1-Math.exp(-.57*t))/.57)
   :Math.min(tail,back)+Math.max(0,back-tail)*Math.min(1,t/.19)
  return new T.Vector3(x+d*vx,start-.5*gravity*t*t,z+d*vz)
 }
 let duration=Math.sqrt(2*Math.max(0,start-.029)/gravity)
 const end=point(duration)
 let wet=shore(end.x,end.z)<0
 if(wet)duration=Math.sqrt(2*(start+.232)/gravity)
 const landing=point(duration),normal=up.clone()
 landing.y=wet?-.232:.029
 if(air){
  // Cast short chords through only the baked local meshes. A real roof,
  // awning or wall can intercept a drop before it reaches the street.
  const region=new T.Box3().setFromPoints([point(0),landing]).expandByScalar(.6)
  const nearby=world.children.filter(o=>{
   if(!o.isMesh||o.material.transparent)return false
   // Reuse the renderer's spatial bounds. Avoid scanning the vertices
   // of the entire map on the first airborne release.
   if(o.geometry.boundingSphere&&!region.intersectsSphere(o.geometry.boundingSphere))return false
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   return region.intersectsBox(o.geometry.boundingBox)
  })
  const ray=new T.Raycaster(),n=Math.max(1,Math.ceil(duration/.14))
  let last=point(0)
  for(let i=1;i<=n;i++){
   const next=point(i*duration/n),delta=next.clone().sub(last)
   ray.far=delta.length();ray.set(last,delta.normalize())
   const hit=ray.intersectObjects(nearby,false)[0]
   if(hit&&hit.point.y>.04){
    duration*=(i-1+hit.distance/ray.far)/n
    normal.copy(hit.face.normal).normalize()
    landing.copy(hit.point).addScaledVector(normal,.012)
    wet=false
    break
   }
   last=next
  }
 }
 const power=air?clamp(Math.sqrt(Math.max(0,start-landing.y)/24),.12,1):0
 return {point,landing,normal,wet,power,launch,duration,impact:launch+duration*1000}
}

export function createDroppings(scene){
 const base=model(),live=new Set()
 const ring=new T.RingGeometry(.93,1,32)
 const foam=new T.MeshBasicMaterial({color:0xe6ffff,side:T.DoubleSide})
 const blob=new T.IcosahedronGeometry(1),tint=new T.MeshLambertMaterial()
 // Walkways draw over asphalt with a depth offset. Keep the thin stain
 // above those layers without lifting it visibly off the ground.
 const stainPaint=new T.MeshLambertMaterial({color:0x71361e,polygonOffset:true,polygonOffsetFactor:-3.2})
 const matrix=new T.Matrix4()
 // Long rounded lobes at the edge of the impact, between the detached bits.
 const splat=new T.ShapeGeometry(new T.Shape(Array.from({length:112},(_,i)=>{
  const a=i*Math.PI/56,r=.202+.04*sin(3*a)+.156*Math.pow((1+cos(8*a+sin(3*a)))*.5,4)
  return new T.Vector2(r*cos(a),r*sin(a))
 }))).rotateX(-Math.PI/2)
 function discard(item){
  item.spray?.dispose()
  item.root.removeFromParent();live.delete(item)
 }
 function add(event,now=performance.now(),sound){
  const {id,age=0}=event
  const path=trajectory(event)
  const {landing,normal,wet,power,impact}=path
  const life=wet?impact+925+power*480:droppingLifetimeMs
  if(age>=life)return
  const root=group(scene,landing.x,landing.y,landing.z),pile=base.clone()
  root.visible=false;root.add(pile)
  const stain=group(root)
  stain.quaternion.setFromUnitVectors(up,normal)
  const effect=wet?mesh(stain,ring,foam):shadow(stain,0,0,1,.86,.012)
  if(wet)effect.rotation.x=-Math.PI/2
  const mark=power&&!wet?mesh(stain,splat,stainPaint,0,.008):null
  const item={id,root,pile,stain,effect,mark,path,born:now-age,life,sound}
  live.add(item)
  return item
 }
 function burst(item,t){
  const {stain,path:{power,wet}}=item
  // Seed radii and angles by index, so observers see the same spray.
  if(!item.spray){
   const count=Math.round(6+power*10)
   const spray=item.spray=new T.InstancedMesh(blob,tint,count)
   spray.frustumCulled=false
   stain.add(spray)
   item.bits=Array.from({length:count},(_,i)=>{
    const a=i*2.4,r=(.42+power*1.86)*(.56+.44*((i*7)%13)/12)
    const size=.043+power*(i%3===0?.067:.029)
    spray.setColorAt(i,new T.Color(wet?0xb7edff:i%4?0x804124:0xb37540))
    return {i,r,x:cos(a),z:sin(a),size,span:.18+power*(.15+.06*(i%5))}
   })
  }
  for(const {i,r,x,z,size,span} of item.bits){
   const f=Math.min(1,t/span)
   const flat=f===1,w=flat?size*1.45:size
   matrix.makeScale(w,flat?size*.22:size,w)
   matrix.setPosition(x*r*f,wet&&flat?-.25:.011+.5*gravity*span*span*f*(1-f),z*r*f)
   item.spray.setMatrixAt(i,matrix)
  }
  item.spray.instanceMatrix.needsUpdate=true
 }
 function frame(pos,now=performance.now()){
  for(const item of live){
   const {root,pile,stain,effect,path,born,life}=item
   const {point,landing,normal,power,wet,impact,launch}=path
   const ms=now-born,after=ms-impact
   if(ms>=life){discard(item);continue}
   if(after>=0&&item.sound){
    if(after<550)item.sound(landing,wet,power)
    item.sound=null
   }
   root.visible=ms>=launch&&landing.distanceToSquared(pos)<60**2
   if(!root.visible)continue
   const t=(ms-launch)*.001
   stain.visible=after>=0
   if(after<0){
    pile.position.copy(point(t)).sub(landing)
    pile.scale.setScalar(Math.min(1,t*24))
    pile.scale.y*=1+power*.44
    continue
   }
   const size=clamp((life-ms)/(wet?660:1300),0,1)
   const squash=sin(Math.PI*clamp(after/165,0,1))*.31
   const spread=1+power*2.85+squash
   if(item.mark)item.mark.scale.setScalar(spread*Math.min(1,after/120))
   pile.position.set(0,0,0)
   pile.quaternion.setFromUnitVectors(up,normal)
   pile.scale.set(spread*size,size*(1-squash)/(1+power*7),spread*size)
   stain.scale.setScalar(size)
   if(wet){
    pile.visible=false
    effect.scale.setScalar((.14+after*.0013)*(1+power*1.8))
   }else effect.scale.set(spread,.86*spread,1)
   if(power&&!item.settled){
    burst(item,after*.001)
    item.settled=after>=700
   }
  }
 }
 function clear(id){
  for(const item of live)if(id===undefined||item.id===id)discard(item)
 }
 return {add,frame,clear}
}
