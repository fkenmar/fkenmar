import {T,scene,group,box,tube,shadow,batch,panel} from './kit'
import {stampede} from './streetscape'
import {updateSignals} from './streets'
import {paint,car} from './parking'
import {simulation,pose,occupies} from '../shared/traffic.js'

const destinations=['NORTH CAMPUS','ELLICOTT • LEE','FLINT LOOP','CFA • ARENA','GOVERNORS','BOULEVARD','RIDGE LEA']
const contact=new T.MeshBasicMaterial({color:0x191d24,transparent:true,opacity:.28,depthWrite:false})
const red=new T.MeshBasicMaterial({color:0xff3b22})
function axle(bus){
 const g=new T.Group(),r=bus?.56:.35,x=bus?1.18:.91,w=bus?.34:.18
 for(const s of [-1,1]){
  const rim=s*(x+w/2)
  tube(g,0x252830,s*x,0,0,r,w,r,16).rotation.z=Math.PI/2
  tube(g,0x46525a,rim,0,0,r*.62,.04,r*.62,12).rotation.z=Math.PI/2
  for(let j=0;j<3;j++)box(g,0xc1c6c8,rim+s*.023,0,0,.024,r*1.08,r*.14).rotation.x=j*Math.PI/3
  tube(g,0x8b989d,rim+s*.04,0,0,r*.24,.026).rotation.z=Math.PI/2
 }
 batch(g)
 return g.children[0]
}
function model(v,wheels){
 const {bus,route,id}=v
 const g=bus?stampede(destinations[route]):new T.Group()
 if(bus)batch(g)
 else g.add(car(paint[id%paint.length],id%3===2,true))
 const axles=group(g);axles.name='axles'
 for(const z of (bus?[-3.91,3.71]:[-1.38,1.38])){
  const pair=wheels.clone()
  pair.position.set(0,bus?.58:.36,z)
  axles.add(pair)
 }
 const brakes=group(g);brakes.name='brakes'
 for(const s of [-1,1]){
  if(bus)box(brakes,red,s*1.06,1.18,-6.053,.15,.81,.03)
  else box(brakes,red,s*.62,.77,-2.18,.47,.19,.03)
 }
 shadow(g,0,0,bus?5.8:3.8,bus?18:6.8,.054)
 panel(g,contact,0,.047,0,bus?2.55:1.87,bus?11.96:4.24).rotation.x=-Math.PI/2
 return g
}
export function createTraffic(){
 const root=group(scene),templates=new Map(),wheels=[axle(false),axle(true)]
 let sim=simulation(),online=false,age=0,clock=0
 const near=[],solo=[]
 // Instances share geometry, textures and materials. Only nearby axles
 // and signs need individual animation and draw calls.
 const models=sim.vehicles.map(v=>{
  const key=v.bus?'bus'+v.route:v.id%paint.length+'-'+(v.id%3===2)
  if(!templates.has(key))templates.set(key,model(v,wheels[+v.bus]))
  const g=templates.get(key).clone()
  g.visible=false;root.add(g)
  const axles=g.getObjectByName('axles'),brakes=g.getObjectByName('brakes')
  return {g,axles,brakes,signs:g.children.filter(c=>c.material?.map)}
 })
 function reset(){
  if(online)sim=simulation()
  online=false
 }
 function receive(packet){
  if(!packet)return reset()
  online=true
  clock=packet[0]/100;age=0
  for(const v of sim.vehicles)v.active=false
  for(let i=1;i<packet.length;i+=3){
   const v=sim.vehicles[packet[i]],code=packet[i+2]
   v.brake=code<0;v.speed=(v.brake?-code-1:code)/100
   v.target=packet[i+1]/100
   if(!v.synced)v.s=v.target
   v.active=true
  }
  for(const v of sim.vehicles)v.synced=v.active
 }
 function frame(dt,pos){
  const elapsed=online?Math.min(.48-age,dt):dt
  if(online)age+=elapsed
  else{
   solo[0]=pos
   sim.advance(dt,solo)
  }
  updateSignals(online?clock+age:sim.time)
  near.length=0
  for(const v of sim.vehicles){
   const {g,axles,brakes,signs}=models[v.id]
   if(online){
    if(!v.active){g.visible=false;continue}
    // Predict between room snapshots, blend small corrections across
    // the loop seam and stop extrapolating if the connection stalls.
    const n=v.track.length,goal=v.target+age*v.speed
    const predicted=v.s+elapsed*v.speed
    const error=(goal-predicted+1.5*n)%n-.5*n
    v.s=(predicted+error*(Math.abs(error)>5?1:1-Math.exp(-12*dt))+n)%n
    pose(v)
   }
   const d=(v.x-pos.x)**2+(v.z-pos.z)**2
   g.visible=d<390**2
   if(!g.visible)continue
   if(d<24**2)near.push(v)
   g.position.set(v.x,.014,v.z)
   g.rotation.y=Math.atan2(v.dx,v.dz)
   brakes.visible=v.brake&&d<150**2
   for(const sign of signs)sign.visible=d<165**2
   axles.visible=d<190**2
   if(d<95**2)for(const pair of axles.children)pair.rotation.x+=v.speed*elapsed/(v.bus?.56:.35)
  }
 }
 function blocked(x,z,y,pad=.62){
  for(const v of near)if(occupies(v,x,z,y,pad))return true
  return false
 }
 return {receive,reset,frame,blocked,root,near}
}
