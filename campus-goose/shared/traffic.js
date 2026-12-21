import {lanes} from './lanes.js'

// Surveyed traffic signal nodes on the main routes. Each group of lights
// shares one mast and street blade to keep the approaches readable.
export const signalHeads=[
 [-1118,0,'Rensch Rd',0],[-1118,-476,'Chestnut Ridge Rd',0],
 [-1139,-1367,'Skinnersville Rd',0],[-1133,-927,'Sweet Home Rd',0],
 [-589,975,'Flint Rd',1.57],[-1565,1029,'Sweet Home Rd',1.57],
 [-1435,1031,'Corporate Pkwy',1.57],[310,960,'Maplemere Rd',1.57],
 [294,322,'Amherst Manor Dr',-.11],[927,-888,'North Forest Rd',-.55],
 [1360,-721,'Stahl Rd',1.85],[496,-1194,'Audubon Pkwy',.84],
 [-3059,49,'Green Acres Rd',0],[-3047,277,'Romney Rd',0],
 [-2417,295,'Romney Rd',0],[-2414,696,'Meyer Rd',0],
 [-2418,1013,'N Bailey Ave',1.57],[-2620,1013,'Alberta Dr',1.57],
 [-3053,1010,'Maple Rd',1.57],[-3042,-156,'Ridge Lea Rd',0]
]
// One cycle drives both the signal lenses and stop lines. Cross traffic
// gets its own half-cycle with a short all-red clearance interval.
export function signal(time,id,cross=false){
 const phase=(time+id*7+(cross?18:0))%36
 return phase<14?-1:phase<17?0:1
}
const {min,max,hypot,round,sqrt}=Math
function point(track,s,out){
 const u=(s+track.length)%track.length,i=Math.floor(u)
 const a=track.points[i],b=track.points[(i+1)%track.length]
 out.x=a.x+(b.x-a.x)*(u-i)
 out.z=a.z+(b.z-a.z)*(u-i)
 return out
}
function makeTrack({label,path,halt,platforms}){
 const distances=[0],points=[]
 for(let i=0;i<path.length;i++){
  const [x,z]=path[i],[a,b]=path[(i+1)%path.length]
  distances.push(distances[i]+hypot(a-x,b-z))
 }
 // One sample per metre. This also makes network positions independent
 // of the source ways' node density.
 const length=round(distances.at(-1))
 for(let s=0,i=0;s<length;s++){
  const u=s*distances.at(-1)/length
  while(distances[i+1]<=u)i++
  const [x,z,v]=path[i],[a,b]=path[(i+1)%path.length]
  const t=(u-distances[i])/(distances[i+1]-distances[i])
  points.push({x:x+(a-x)*t,z:z+(b-z)*t,limit:v})
 }
 const at=s=>points[(s+length)%length]
 for(let s=0;s<length;s++){
  const p=at(s),a=at(s-3),b=at(s+3)
  const bend=hypot(a.x+b.x-2*p.x,a.z+b.z-2*p.z)
  p.limit=min(p.limit,max(3.3,sqrt(20/max(.01,bend))))
 }
 // Propagate braking distances backwards from slow bends.
 for(let s=length+60;s>=0;s--)at(s).limit=min(at(s).limit,sqrt(at(s+1).limit**2+4))
 function nearest(x,z){
  let best=Infinity,s
  for(let i=0;i<length;i++){
   const d=(points[i].x-x)**2+(points[i].z-z)**2
   if(d<best){best=d;s=i}
  }
  return {s,d:sqrt(best)}
 }
 const stations=[],halts=[],lights=[]
 for(const [x,z,name] of platforms){
  const {s}=nearest(x,z)
  // Several platforms can refer to the same boarding area.
  if(!stations.some(p=>p.name===name&&min(Math.abs(s-p.s),length-Math.abs(s-p.s))<100))
   stations.push({s,name,wait:5})
 }
 for(const [x,z] of halt)halts.push({s:nearest(x,z).s,wait:1.1})
 signalHeads.forEach(([x,z,,angle],id)=>{
  const {s,d}=nearest(x,z)
  if(d>11)return
  const a=at(s-15),b=at(s-8)
  const cross=Math.abs((b.x-a.x)*Math.sin(angle)+(b.z-a.z)*Math.cos(angle))<4
  lights.push({id,s:(s+length-10)%length,cross})
 })
 return {label,length,points,stations,halts,lights}
}
export const tracks=lanes.map(makeTrack)
const front={},rear={}
// Fit both axles to the curve so long coaches swing through turns.
export function pose(v){
 const span=v.bus?3.81:1.38
 point(v.track,v.s+span,front)
 point(v.track,v.s-span,rear)
 const x=front.x-rear.x,z=front.z-rear.z,d=hypot(x,z)
 v.x=(front.x+rear.x)*.5;v.z=(front.z+rear.z)*.5
 v.dx=x/d;v.dz=z/d
}
export function occupies(v,x,z,y,pad){
 if(y>v.height+pad)return false
 const u=x-v.x,w=z-v.z
 return Math.abs(u*v.dx+w*v.dz)<v.half+pad&&Math.abs(u*v.dz-w*v.dx)<v.width+pad
}
// The original five loops are all east of Sweet Home. The two loops
// around the Boulevard shops never share a crossing with that fleet.
const firstRetailRoute=5
function fleet(){
 const vehicles=[]
 // Fleet size, bus interval and start position per loop.
 for(const [route,[count,every,offset]] of [[20,5,3],[7,1,100],[37,13,30],[27,10,65],[24,12,45],[18,18,130],[18,18,200]].entries()){
  const track=tracks[route],{length,stations,halts}=track
  for(let i=0;i<count;i++){
   const bus=i%every===0,half=bus?6.08:2.18
   const s=(offset+i*length/count)%length
   const stops=halts.map(p=>({...p,s:(p.s+length-half-1)%length}))
   if(bus)for(const p of stations){
    for(const q of stops)if(Math.abs(q.s-p.s)<10)stops.splice(stops.indexOf(q),1)
    stops.push(p)
   }
   stops.sort((a,b)=>a.s-b.s)
   let next=stops.findIndex(p=>p.s>=s)
   if(next<0)next=0
   const v={id:vehicles.length,route,track,bus,half,width:bus?1.38:1,height:bus?3.5:1.6,
    s,gap:Infinity,speed:min(5,track.points[Math.floor(s)].limit),stops,next,wait:0,brake:false}
   pose(v);vehicles.push(v)
  }
 }
 return vehicles
}
// At a crossing or a merge, give the nearest approaching vehicle the
// junction until its tail clears. Identify both legs of self-crossing loops.
const junctions=[
 [-355,218,7],[288,338,7],[-76,-351,9],[-947,7,10],[-61,-618,11],[-71,-240,10]
].map(([x,z,radius])=>{
 const approaches=[]
 for(const track of tracks){
  let approach
  for(const [s,p] of track.points.entries()){
   const d=(x-p.x)**2+(z-p.z)**2
   if(d>radius**2){approach=null;continue}
   if(!approach){approach={track,s,d};approaches.push(approach)}
   if(d<approach.d)Object.assign(approach,{s,d})
  }
 }
 return {radius,approaches}
})
function yieldAtJunctions(vehicles,dt){
 for(const v of vehicles){
  v.queued=v.gap<1?v.queued+dt:0
  v.gap=Infinity
 }
 for(const {radius,approaches} of junctions){
  let winner,distance,priority=Infinity
  for(const {track,s} of approaches)for(const v of vehicles){
   if(v.track!==track)continue
   const d=(s-v.s+track.length*1.5)%track.length-track.length*.5
   if(d< -radius-v.half||d>60)continue
   const nose=d-v.half
   // Keep the box clear, then give waiting approaches turns in order.
   const rank=nose<radius-.01?nose-100:nose-min(50,v.queued*4)
   if(rank<priority){
    priority=rank
    if(winner)winner.gap=min(winner.gap,max(0,distance-radius))
    distance=nose;winner=v
   }else v.gap=min(v.gap,max(0,nose-radius))
  }
 }
}
function drive(v,vehicles,players,time,dt){
 const {s,track,bus,half,stops}=v,{length,points}=track
 if(v.wait>0){
  v.wait=max(0,v.wait-dt)
  return
 }
 const stop=stops[v.next]
 const ahead=u=>(u-s+length)%length
 const stopping=stop?ahead(stop.s):Infinity
 let gap=min(v.gap,stopping)
 let target=points[Math.floor(s)].limit*(bus?.86:1)
 for(const light of track.lights){
  const d=ahead(light.s)-half
  if(d<-.1||d>55)continue
  const aspect=signal(time,light.id,light.cross)
  if(aspect===1||(aspect===0&&d>=v.speed*v.speed/6))gap=min(gap,max(0,d))
 }
 for(const q of vehicles){
  if(q===v||Math.abs(v.x-q.x)>64||Math.abs(v.z-q.z)>64)continue
  let d=ahead(q.s)
  if(q.track!==track||d>65){
   // Project the leader onto our lane where two loops share a road.
   const u=q.x-v.x,w=q.z-v.z
   d=u*v.dx+w*v.dz
   if(d<1||d>56||v.dx*q.dx+v.dz*q.dz<.5)continue
   const p=points[round(s+d)%length]
   if((p.x-q.x)**2+(p.z-q.z)**2>7.84)continue
  }
  gap=min(gap,max(0,d-half-q.half-2))
 }
 for(const p of players){
  if(p.y>v.height+.62||Math.abs(p.x-v.x)>60||Math.abs(p.z-v.z)>60)continue
  const d=(p.x-v.x)*v.dx+(p.z-v.z)*v.dz
  if(d<0)continue
  const lane=points[round(s+d)%length]
  if(hypot(lane.x-p.x,lane.z-p.z)<v.width+1.1)gap=min(gap,max(0,d-half-1.6))
 }
 target=min(target,sqrt(4.4*gap))
 const speed=v.speed>target?max(target,v.speed-4.8*dt):min(target,v.speed+dt*(bus?1.46:2.15))
 const step=min(speed*dt,gap)
 v.brake=speed<v.speed-.01||speed<.1
 v.speed=step/dt
 v.s=(s+step)%length
 if(stop&&gap===stopping&&step>=gap){
  v.s=stop.s;v.wait=stop.wait;v.speed=0;v.brake=true
  v.next=(v.next+1)%stops.length
 }
 pose(v)
}
export function simulation(){
 const vehicles=fleet(),campus=[],retail=[]
 let time=0
 function advance(seconds,players){
  // Avoid testing a leader over 800 m away on every substep. Reuse
  // both lists and leave vehicle indices stable for multiplayer.
  campus.length=retail.length=0
  for(const v of vehicles)(v.route<firstRetailRoute?campus:retail).push(v)
  const n=Math.ceil(seconds*15),dt=seconds/n
  for(let i=0;i<n;i++){
   time+=dt
   yieldAtJunctions(campus,dt)
   for(const v of campus)drive(v,campus,players,time,dt)
   for(const v of retail)drive(v,retail,players,time,dt)
  }
 }
 // Compact nearby snapshots. Distances are centimetres. A negative
 // speed encodes illuminated brake lamps, including when stationary.
 function snapshot(p){
  const data=[round(time*100)]
  for(const v of vehicles)if((v.x-p.x)**2+(v.z-p.z)**2<445**2){
   // Tabs from the previous map do not have the extra vehicle models.
   if(p.oldGames&&v.route>=firstRetailRoute)continue
   const speed=round(v.speed*100)
   data.push(v.id,round(v.s*100),v.brake?-speed-1:speed)
  }
  return data
 }
 return {advance,vehicles,snapshot,get time(){return time}}
}
