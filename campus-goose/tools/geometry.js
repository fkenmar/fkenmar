import {tracks,simulation,pose} from '../shared/traffic.js'
import {createTraffic} from '../src/traffic'
// Browser-side regression checks against the same data, Three.js meshes and
// collision code used by the game. No test hooks in the shipped game.
import {T,scene,world,batch} from '../src/kit'
import {data,structures,places,terrain,shore,inside,edgeDist,limits,walls,blocked,stops,checkpoints} from '../src/land'
import {cap,sides,edge} from '../src/structure'
import {campus} from '../src/buildings'
import {districtDetails} from '../src/district'
import {venues,atVenue,landing,buoys,sauces,counter,tees,drums} from '../shared/arcade'
import {arrival} from '../src/spots'
import {capacity,droppingLifetimeMs} from '../src/rules'
import {createDroppings} from '../src/droppings'
import {garden} from '../src/garden'
import profiles from '../src/roof-profiles.json'
import survey from '../src/amherst-roofs.json'
import district from '../src/district-roofs.json'
Object.assign(survey.slopes,district.slopes)
import {bays,lanes,track} from '../src/streetscape.json'

function check(ok,msg){if(!ok)throw new Error(msg)}
function area(p){
 return Math.abs(p.reduce((a,[x,z],i)=>{
  const [u,v]=p[(i+1)%p.length]
  return a+x*v-z*u
 },0)/2)
}
function checkShell(label,p,holes=[]){
 const target=area(p)-holes.reduce((a,r)=>a+area(r),0)
 check(target>0,'Empty polygon '+label)
 for(const down of [false,true]){
  const g=cap(p,holes,down),v=g.attributes.position
  const vec=i=>new T.Vector3().fromBufferAttribute(v,g.index.getX(i))
  let total=0
  for(let i=0;i<g.index.count;i+=3){
   const a=vec(i),b=vec(i+1),c=vec(i+2)
   const size=b.sub(a).cross(c.sub(a)).y*(down?-1:1)/2
   check(size>=-1e-6,'Inverted roof triangle '+label)
   total+=size
  }
  check(Math.abs(total-target)<Math.max(.003,target*.0001),'Cap area mismatch '+label)
  g.dispose()
 }
 const {points,idx}=sides(p,holes,6,5,1,()=>1,()=>1).get(1)
 check(idx.length===[p,...holes].reduce((n,r)=>n+r.length*6,0),'Missing wall '+label)
 for(let i=0;i<points.length;i+=12){
  const a=new T.Vector3().fromArray(points,i)
  const b=new T.Vector3().fromArray(points,i+3)
  const c=new T.Vector3().fromArray(points,i+6)
  const n=b.sub(a).cross(c.clone().sub(a)).normalize()
  const mid=a.lerp(c,.5).addScaledVector(n,.001)
  check(!inside(mid.x,mid.z,p)||holes.some(h=>inside(mid.x,mid.z,h)),'Inverted wall '+label)
 }
}
// A seemingly valid skeleton can contain a crossed valley after rounding.
// Check the same projected triangulation used by the renderer on every face.
function checkPitched(id,p,holes){
 const [,,ridges,faces]=survey.slopes[id]
 const points=[p,...holes].flat().concat(ridges)
 let sum=0
 for(const face of faces){
  const loop=face.map(i=>new T.Vector2(points[i][0],-points[i][1]))
  let surface=0
  for(const tri of T.ShapeUtils.triangulateShape(loop,[])){
   const size=T.ShapeUtils.area(tri.map(i=>loop[i]))
   check(size>0,'Invalid roof triangle '+id)
   surface+=size
  }
  check(Math.abs(surface-Math.abs(T.ShapeUtils.area(loop)))<.001,'Overlapping slope '+id)
  sum+=surface
 }
 check(Math.abs(sum-area(p)+holes.reduce((n,h)=>n+area(h),0))<.01,'Incomplete roof '+id)
}
// Use an occupancy grid with the goose radius included. A flood from the
// Union must reach all destinations and all quest checkpoints.
function reachability(){
 const [x0,z0,x1,z1]=limits,k=2,w=(x1-x0)*k,d=(z1-z0)*k
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=d
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.scale(k,k);ctx.translate(-x0,-z0)
 ctx.lineJoin='round';ctx.lineWidth=1.24
 for(const b of walls){
  if(b.base>.62)continue
  ctx.beginPath()
  if(b.p)for(const loop of [b.p,...b.holes]){
   ctx.moveTo(...loop[0]);for(const pt of loop.slice(1))ctx.lineTo(...pt)
   ctx.closePath()
  }else ctx.rect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  ctx.fill('evenodd');ctx.stroke()
 }
 const pixels=ctx.getImageData(0,0,w,d).data
 const indexOfPoint=(x,z)=>Math.floor((z-z0)*k)*w+Math.floor((x-x0)*k)
 const q=new Int32Array(w*d)
 let first=0,last=0
 function add(i){
  if(i>=0&&i<w*d&&!pixels[4*i+3]){
   pixels[4*i+3]=255;pixels[4*i]=1;q[last++]=i
  }
 }
 add(indexOfPoint(stops[0][1],stops[0][2]))
 while(first<last){
  const i=q[first++]
  if(i%w)add(i-1)
  if(i%w<w-1)add(i+1)
  add(i-w);add(i+w)
 }
 const badSlots=[]
 for(const [index,stop] of stops.entries())for(let i=0;i<capacity;i++){
  const {x,z}=arrival(index,i)
  const inLane=tracks.some(t=>t.points.some(p=>(p.x-x)**2+(p.z-z)**2<3.2**2))
  if(inLane||blocked(x,z)||pixels[4*indexOfPoint(x,z)]!==1)badSlots.push([stop[0],i])
 }
 check(!badSlots.length,'Inaccessible spawn slots '+JSON.stringify(badSlots))
 for(const [game,v] of venues.entries()){
  check(!blocked(v.x,v.z,0,1.45),'Obstructed arcade sign '+v.name)
  for(const seat of [-1,0,1]){
   const p=landing(game,seat)
   check(atVenue(p,game)&&!blocked(p.x,p.z),'Invalid arrival '+v.name)
  }
  const checkSite=(x,z)=>{
   const a=v.x+x,b=v.z+z
   check((shore(a,b)<0)===(game===1)&&!blocked(a,b),'Obstructed field '+v.name+' '+a+','+b)
  }
  for(let slot=0;slot<capacity;slot++){
   const p=landing(game,-1,slot)
   check(atVenue(p,game)&&!blocked(p.x,p.z)&&(shore(p.x,p.z)<0)===(game===1),'Invalid sideline '+v.name+' '+slot)
  }
  if(game===0)for(let x=-9;x<=9;x++)for(let z=-14;z<=14;z++)checkSite(x,z)
  if(game===1)for(const gate of buoys)for(let dx=-3;dx<=3;dx++)checkSite(gate.x+dx,gate.z)
  if(game===2)for(const {x,z} of sauces)for(let n=0;n<=10;n++)checkSite(x+(counter.x-x)*n/10,z+(counter.z-z)*n/10)
  if(game===3)for(const {x,z} of tees)checkSite(x,z)
  if(game===4)for(const {x,z} of drums)checkSite(x,z)
 }
 for(const [x,z] of [...stops.map(s=>s.slice(1)),...checkpoints,...venues.map(v=>[v.x,v.z])]){
  check(!blocked(x,z)&&pixels[indexOfPoint(x,z)*4]===1,'Unreachable '+[x,z])
 }
}
function checkExteriors(){
 const complex=structures.find(([n])=>n==='Capen Hall')[3]
 checkShell('Capen–Norton',complex)
 check(!structures.some(([n])=>n==='Norton Hall'),'Norton drawn twice')
 check(!places.some(([n])=>n.includes('One World')),'Indoor cafe has a map marker')
 for(const x of [-370,-338,-300]){
  check(inside(x,-110,complex)&&blocked(x,-110),'Gap in Capen–Norton at '+x)
 }
 for(const x of [-334,-332,-328,-323,-321]){
  check(!blocked(x,-80),'Extra building in Founders Plaza at '+x)
 }
 // Check the actual scene before batching, including orientation. A reordered
 // footprint must not silently move an entrance to another side.
 const expected=new Map([
  ['Student Union',[-72.45,-158.74, .72,-.70]],
  ['Center for the Arts',[156.51,-58.785, 0,1]],
  ['Broadview Arena',[240.86,-1.43,-1,0]]
 ])
 world.traverse(g=>{
  const name=g.userData.exteriorDoor
  if(!name)return
  check(expected.has(name),'Unverified or duplicate doorway at '+name)
  const [x,z,nx,nz]=expected.get(name)
  const pos=g.getWorldPosition(new T.Vector3()),n=g.getWorldDirection(new T.Vector3())
  check(Math.hypot(pos.x-x,pos.z-z)<.1&&n.x*nx+n.z*nz>.99,'Doorway moved at '+name)
  expected.delete(name)
 })
 check(!expected.size,'Missing photographed doors at '+[...expected.keys()])
}
function checkDroppings(){
 const group=new T.Group(),drops=createDroppings(group)
 const pos=new T.Vector3(-28,0,-159),origin={x:pos.x,z:pos.z,heading:0,id:'goose'}
 drops.add(origin,0)
 const [root]=group.children
 drops.frame(pos,600)
 check(root.visible&&root.position.z>pos.z&&root.position.y>0,'Drop should land behind goose')
 drops.frame(pos,droppingLifetimeMs)
 check(!group.children.length,'Expired drop still present')
 drops.add({...origin,age:10000},0)
 drops.clear('goose')
 check(!group.children.length,'Muted goose left a drop')
 pos.set(242,0,-436)
 drops.add({...origin,x:pos.x,z:pos.z},0)
 drops.frame(pos,650)
 check(group.children[0]?.position.y<0,'Lake drop should splash at the water surface')
 drops.frame(pos,1400)
 check(!group.children.length,'Lake drop still floating')
 pos.set(origin.x,19,origin.z)
 let sound=0
 const high=drops.add({...origin,y:19},0,()=>sound++)
 const low=drops.add({...origin,y:4},0)
 const replay=drops.add({...origin,y:19,age:440},440)
 drops.frame(pos,560)
 check(high.pile.position.y>17&&high.pile.position.y<19.5&&!high.stain.visible,'Incorrect airborne origin')
 check(replay.pile.position.equals(high.pile.position),'Replayed airborne drop teleported')
 check(!sound,'Sound before contact')
 drops.frame(pos,1400)
 check(low.stain.visible&&!high.stain.visible&&high.pile.position.y>8,'Fall time ignores height')
 drops.frame(pos,2300)
 check(high.stain.visible&&high.pile.scale.x>low.pile.scale.x&&high.pile.scale.y<low.pile.scale.y,'Height-independent splat')
 check(high.bits.length>low.bits.length&&sound===1,'Burst or contact sound missing')
 drops.frame(pos,2900)
 const m=new T.Matrix4()
 check(sound===1&&high.bits.every(({i})=>{
  high.spray.getMatrixAt(i,m)
  return m.elements[13]<.02
 }),'Impact never settled')
 drops.clear()
 const lake=drops.add({...origin,x:242,z:-436,y:28},0)
 pos.set(242,28,-436);drops.frame(pos,1600)
 check(lake.pile.visible&&!lake.stain.visible&&lake.root.parent,'Lake drop disappeared in midair')
 drops.frame(pos,2700)
 check(lake.path.wet&&lake.stain.visible&&!lake.pile.visible,'High lake drop failed to splash')
 const moving=drops.add({...origin,y:15,walk:1},0)
 check(moving.root.position.z<origin.z-5,'Lost horizontal momentum')
 const roof=drops.add({...origin,x:-1179.79,z:1220.85,y:26},0)
 check(Math.abs(roof.root.position.y-19.97)<.12,'Fell through the office roof')
 drops.clear()
}
function checkTraffic(){
 const sim=simulation(),traffic=createTraffic()
 for(const track of tracks){
  const bus=sim.vehicles.find(v=>v.bus&&v.track===track)
  for(let s=0;s<track.length;s++){
   bus.s=s;pose(bus)
   for(const offset of [-5.4,0,5.4]){
    const x=bus.x+offset*bus.dx,z=bus.z+offset*bus.dz
    if(blocked(x,z,1.36,1.38)||blocked(x,z,3.5,.35)){
     const w=walls.find(w=>blocked(x,z,1.36,1.38,[w])||blocked(x,z,3.5,.35,[w]))
     throw Error('Obstruction on '+track.label+' at '+[x,z]+' near '+[w.x,w.z,w.h])
    }
   }
  }
 }
 const pos={x:-93,z:-184,y:0}
 traffic.frame(.1,pos)
 const coach=traffic.root.children[0],start=coach.position.clone()
 check(coach.visible&&traffic.blocked(start.x,start.z,1)&&!traffic.blocked(start.x,start.z,4.6),'Coach collision height')
 traffic.frame(1,pos)
 check(start.distanceTo(coach.position)>4&&!traffic.blocked(start.x-4,start.z,1),'Coach did not advance')
 const wheel=coach.getObjectByName('axles').children[0],angle=wheel.rotation.x
 traffic.receive([50,0,1200,-1])
 traffic.frame(.1,pos)
 check(coach.getObjectByName('brakes').visible&&wheel.rotation.x===angle,'Brake lights or wheel spin at stop')
 traffic.receive([80,0,1200,320])
 traffic.frame(.2,pos)
 check(!coach.getObjectByName('brakes').visible&&wheel.rotation.x>angle,'Wheels after restart')
 traffic.receive([110]);traffic.frame(.1,pos)
 check(!coach.visible,'Stale vehicle after player travel')
 traffic.reset()
 traffic.root.removeFromParent()
}
function checkDetails(){
 // Check rendered tops and flight boundaries independently after batching.
 const ray=new T.Raycaster()
 const samples=[
  [-115,-124,profiles.union[0]],[-115,-159.67,profiles.union[2]],
  [-370,-103,profiles.capen[3]],[-390,-108,profiles.capen[2]],
  [-177,-170,profiles.bell[0]],[-171,-251,profiles.jarvis[0]],
  [-525,0,profiles.cooke[0]],[-497.5,0,profiles.cooke[3]],[-470,28,profiles.hochstetter[2]],
  [190,-137,profiles.arts[1]],[217,-140,profiles.arts[2]],
  [305,15,profiles.arena[0]],[304,-80,profiles.arena[2]],
  [-666.64,1238.26,28.31],[-1179.79,1221.53,19.97],[-983.85,-1045.7,8.54],
  [199,560,9.22],[-334.557,394.055,8.76],[-325.522,380.754,7.42],
  // Best Buy, Target, Trader Joe's and Wegmans. Stay clear of the roof plant.
  [-2495,213,7.67],[-2702,202,6.78],[-2995,234,6.38],[-2560,1167,8.04]
 ]
 for(const [x,z,h] of samples){
  ray.set(new T.Vector3(x,70,z),new T.Vector3(0,-1,0))
  const actual=ray.intersectObject(world,true)[0]?.point.y
  check(Math.abs(actual-h)<.17,'Roof at '+[x,z]+' expected '+h+' got '+actual)
  check(blocked(x,z,h-.1,.03)&&!blocked(x,z,h+.62,.03),'Wrong flight clearance at '+[x,z])
 }
 check(!blocked(-101.85,-191.91,2),'Static bus still blocking Student Union')
 checkTraffic()
 check(blocked(167.43,-5.52,2)&&!blocked(167.43,-5.52,4.1),'Buffalo mound clearance')
 check(inside(610,93,track[1])&&lanes.length===7,'Running track missing')
 check(!blocked(610,181)&&blocked(610,192)&&!blocked(610,192,8),'South stand curve')
 check(bays.reduce((sum,row)=>sum+row[3],0)>25000,'Parking coverage')
 check(scene.children.some(m=>m.isInstancedMesh&&m.castShadow&&m.count>0&&m.boundingSphere),'Missing parked cars')
}
function verify(){
 terrain();campus();districtDetails();garden();checkExteriors();batch(world,true);scene.updateMatrixWorld(true)
 const ray=new T.Raycaster()
 let bridges=0
 const quads=data.structures.filter(([n])=>n.endsWith(' Quadrangle'))
 check(quads.length===6&&data.towers.length===18,'Incomplete Ellicott')
 for(const [n,,bridge,p,id,holes=[]] of data.structures){
  checkShell(n||id,p,holes)
  if(survey.slopes[id])checkPitched(id,p,holes)
  if(!bridge)continue
  // Cast upwards from the pedestrian level after static geometry batching.
  let x,z
  for(let j=0;j<p.length;j++){
   const e=edge(p,j)
   x=e.x+.7*Math.sin(e.angle+Math.PI);z=e.z+.7*Math.cos(e.angle+Math.PI)
   if(inside(x,z,p)&&edgeDist(x,z,p)>.25&&!blocked(x,z))break
  }
  check(!blocked(x,z),'Blocked passage '+id)
  const h=n?3.27:id==='1156804059'?4:5.11
  check(blocked(x,z,h+.1),'No camera collision '+id)
  ray.set(new T.Vector3(x,1,z),new T.Vector3(0,1,0))
  const hits=ray.intersectObject(world,true)
  check(hits.some(hit=>Math.abs(hit.point.y-h)<.002&&hit.face.normal.y<-.95),'Open underside '+id)
  bridges++
 }
 for(const [id,n,p] of data.towers)checkShell(id+' tier '+n,p)
 const evans=quads.find(([n])=>n==='Evans Quadrangle')
 check(evans[5].length===1&&!blocked(-130,-870),'Evans courtyard filled')
 for(const [x,z] of [[-175,-60],[-98,-66],[-160,-97],[-59,-175]]){
  check(!blocked(x,z),'Obstructed walking route '+[x,z])
 }
 check(shore(692,-1230,true)==='Muir Lake','Missing water at Muir Lake')
 check(shore(692,-1230)<0&&shore(691,-1172)>0,'Muir Lake swim boundary')
 for(const row of data.structures){
  if(!row[6])continue
  const [,,,p,id,holes]=row
  check(!holes?.length||holes.every(r=>inside(r[0][0],r[0][1],p)),'Invalid courtyard '+id)
 }
 checkDetails()
 reachability()
 checkDroppings()
 return 'Verified '+data.structures.length+' mapped outlines, roof surfaces and flight clearance, transit, stadium, parking, droppings on land and water, Capen–Norton, three photographed door locations, '+data.towers.length+' Ellicott tiers, '+bridges+' elevated spans, courtyard, walking routes and all destinations, fields, tradition games, checkpoints and '+(capacity*stops.length)+' arrival slots.'
}
window.validate=verify
