import {T,ball,batch,clamp,cos,group,mesh,shadow,sin} from './kit'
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

export function createDroppings(scene){
 const base=model(),live=new Set()
 const ring=new T.RingGeometry(.93,1,28)
 const foam=new T.MeshBasicMaterial({color:0xe6ffff,side:T.DoubleSide})
 function discard(item){
  item.root.removeFromParent();live.delete(item)
 }
 function add({id,x,z,heading,age},now=performance.now()){
  // Move the landing spot forward if the tail overlaps a building.
  let back=1.01
  while(back>.38&&blocked(x+sin(heading)*back,z+cos(heading)*back,0,.22))back-=.15
  x+=sin(heading)*back;z+=cos(heading)*back
  const wet=shore(x,z)<0,life=wet?1350:droppingLifetimeMs
  const elapsed=age===undefined?0:Math.max(650,age)
  if(elapsed>=life)return
  const root=group(scene,x,wet?-.232:.029,z)
  root.visible=false
  root.rotation.y=heading
  const pile=base.clone()
  root.add(pile)
  const effect=wet?mesh(root,ring,foam):shadow(root,0,0,1,.86,.012)
  if(wet)effect.rotation.x=-Math.PI/2
  live.add({id,root,pile,effect,wet,back,born:now-elapsed,life})
 }
 function frame(pos,now=performance.now()){
  for(const item of live){
   const {root,pile,effect,wet,back,born,life}=item
   const ms=now-born
   if(ms>=life){discard(item);continue}
   root.visible=ms>=170&&root.position.distanceToSquared(pos)<45**2
   if(!root.visible)continue
   const fall=clamp((ms-170)/290,0,1)
   const after=Math.max(0,ms-460)
   const squash=sin(Math.PI*clamp(after/165,0,1))*.31
   const size=clamp((life-ms)/(wet?720:1300),0,1)*Math.min(1,fall*3)
   pile.position.set(0,(wet?.14:.43)*(1-fall*fall)-(wet?after*.00044:0),(Math.min(.58,back)-back)*(1-fall))
   pile.scale.set(size*(1+squash),size*(1-squash),size*(1+squash))
   if(wet){
    effect.visible=after>0
    effect.scale.setScalar(.14+after*.00088)
   }else effect.scale.set(size,.86*size,1)
  }
 }
 function clear(id){
  for(const item of live)if(id===undefined||item.id===id)discard(item)
 }
 return {add,frame,clear}
}
