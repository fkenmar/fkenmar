import {createAtmosphere} from './atmosphere'
import {showResidential} from './residential'
import {createSoundscape} from './soundscape'
import {districtDetails} from './district'
import {createJobs} from './jobs'
import {createTraffic} from './traffic'
import './style.css'
import './studio.css'
import './community.css'
import {loading} from './loading'
import {guardTaps} from './touch'
import {createArcade} from './arcade'
import {courts} from './courts'
import {createStudio} from './studio'
import {flightControls} from './flight'
import {createFlock} from './flock'
import {T,scene,world,group,details,mesh,ball,tube,box,pole,batch,rand,sin,cos,TAU,clamp,hypot,abs} from './kit'
import {terrain,time,blocked,checkpoints,shore,limits,stops} from './land'
import {campus} from './buildings'
import {garden} from './garden'
import {goose} from './goose'
import {createDroppings} from './droppings'
import {setupUI} from './ui'
import {measureVisits,createPlayCounter,createMetrics} from './analytics'

guardTaps()
measureVisits()
const metrics=createMetrics(window)
document.getElementById('usage').hidden=!metrics.visit
const countStart=createPlayCounter(window)

const $=id=>document.getElementById(id)
// Let the browser paint the cover before synchronous scene construction.
await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
const canvas=$('world')
let renderer
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
}catch(error){
 loading.failed('This browser couldn’t start 3D graphics. Check that WebGL 2 is enabled.')
 throw error
}
renderer.shadowMap.enabled=true

renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const camera=new T.PerspectiveCamera(52,1,.16,1220)
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
const software=ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap
let lowRes=false,refresh=true,resizePending=true
// Changing a canvas dimension clears its drawing buffer immediately. Keep
// the old pixels until the frame that will draw at the new dimensions.
function scheduleResize(){resizePending=refresh=true}
function resize(){
 resizePending=false
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?64:56
 camera.updateProjectionMatrix()
 const ratio=Math.min(devicePixelRatio,1.7,(lowRes?680:1900)/Math.max(innerWidth,innerHeight))
 renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
}
window.addEventListener('resize',scheduleResize)
window.addEventListener('pageshow',scheduleResize)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleResize()})
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 loading.lost()
 ui.release()
})
canvas.addEventListener('webglcontextrestored',()=>{
 renderer.shadowMap.needsUpdate=true
 scheduleResize()
 loading.restored()
})
const animateSky=createAtmosphere(scene)
await loading.stage('Drawing Lake LaSalle and the roads…',12)
terrain()
await loading.stage('Building campus and the neighborhoods…',25)
campus()
await loading.stage('Filling in the Boulevard…',54)
districtDetails()
const falling=garden()
await loading.stage('Preparing the 3D view…',65)
batch(world,true)
await loading.stage('Starting traffic and games…',87)
const traffic=createTraffic()
const ambience=createSoundscape(traffic.near)
let player=goose(scene,true)
const pos=new T.Vector3()
// A flattened silhouette follows the goose while static scenery shares a cached shadow map.
const cast=group(scene)
const shade=new T.MeshBasicMaterial({color:0x523341,transparent:true,opacity:.28,depthWrite:false})
const silhouette=new T.Shape()
silhouette.moveTo(-.17,-.26)
silhouette.bezierCurveTo(-.64,.51,.45,1.11,.53,.49)
silhouette.lineTo(.91,.93)
silhouette.bezierCurveTo(1.09,1.24,1.61,1.05,1.37,.80)
silhouette.lineTo(1.17,.7)
silhouette.lineTo(.54,.06)
silhouette.bezierCurveTo(.44,-.37,-.04,-.54,-.17,-.26)
mesh(cast,new T.ShapeGeometry(silhouette),shade).rotation.x=-Math.PI/2
const wakes=[]
for(let i=0;i<3;i++){
 const m=new T.MeshBasicMaterial({color:0xd8ffff,transparent:true,depthWrite:false})
 const ring=mesh(scene,new T.RingGeometry(.975,1,38),m)
 ring.rotation.x=-Math.PI/2
 wakes.push(ring)
}
const flock=[[-24,-151],[-22,-154],[-48,-143],[-67,-175],[127,-188],[123,-192],[137,-201],[141,-198],[145,-202],[306,-311],[310,-325],[259,-310],[263,-319],[164,-42],[143,-37],[-164,-86],[-310,-80],[-362,-35],[-192,-183],[-216,-173],[8,-234],[62,-116],[24,-126],[96,-71],[31,-108],[57,-182],[-192,-340],[45,-754],[222,-11],[191,-273],[183,-281]].map(([x,z],i)=>{
 const g=goose(scene);g.root.scale.setScalar(rand(.55,.84))
 return {...g,x,z,a:rand(0,TAU),r:i<3?.52:rand(.53,2),response:0}
})
for(const [x,z] of [...checkpoints,...stops.map(s=>s.slice(1))])if(blocked(x,z))console.error('Obstructed point',x,z)
// The wardrobe uses the campus backdrop without other players on its podium.
const residents=group(scene)
const droppings=createDroppings(residents)
const stations=courts()
let studio,network,games,quests
let style={feathers:0,scarf:0,beak:0,hat:0,shades:false}
const ui=setupUI({reset,honk,poop,goal:()=>quests?.goal(),locked:()=>$('jobBoard').open||studio?.active||network?.typing||$('arcade').open||$('gooseAccountDialog').open,
 passport:()=>quests?.mapProgress(),onSound:()=>network?.soundChanged(),openChat:()=>network?.openChat(),markers:()=>network?.markers()??[]})
const flight=flightControls(ui,()=>!games?.playing&&!games?.watching&&!games?.frozen,traffic.blocked)
let yaw=0,pitch=.182,heading=.74,walk=0,call=0,t=0,water=0,dist=4.65
function reset(index=0){
 flight.reset()
 games?.travel()
 quests?.act('travel')
 network?.travel(index)
 const [,x,z,a,view]=stops[index]
 pos.set(x,0,z);yaw=a;pitch=view;heading=a+.74;walk=0;water=0;dist=4.65
 for(const w of wakes)w.position.y=0
}
reset()
const browserGame=window.localPlaytest||['http:','https:'].includes(location.protocol)
function showDetails(){
 showResidential(pos)
 // Cull by the nearest point of the batch, so low parts of bicycles and
 // benches stay attached as the camera crosses between chunks.
 for(const o of details){
  const b=o.boundingSphere||o.geometry.boundingSphere
  const range=o.isInstancedMesh?(lowRes?190:365):(lowRes?29:54)
  o.visible=b.center.distanceToSquared(pos)<(range+b.radius)**2
 }
}
function outfit(message='',editing=false){
 if(!editing){
  games?.close()
  metrics.leave()
  network.leave()
  quests.leave()
  reset()
 }
 stations.hide()
 falling(0,pos)
 showDetails()
 ui.dismiss()
 player.root.visible=cast.visible=false
 for(const g of flock)g.root.visible=false
 for(const w of wakes)w.visible=false
 studio.show(message,editing);refresh=true
}
quests=createJobs({ui,pos,honk,carry:kind=>player.carry(kind),network:()=>network,look:()=>style,reset,metrics,wear(hat){
 style={...style,hat};studio?.wear(hat)
 player.dispose();player=goose(scene,style,true)
}})
if(!browserGame){$('gooseHudBackpack').hidden=true;quests.enterSolo()}
if(browserGame){
 // Keep the account and pause panels independently maintainable in the portfolio.
 if(!window.localPlaytest){
  const load=file=>new Promise(resolve=>{
   const script=document.createElement('script')
   script.type='module';script.src=(location.pathname==='/campus-goose'?'/campus-goose/':'./')+file+'.js?v=goose-33'
   script.onload=script.onerror=resolve
   document.body.append(script)
  })
  window.accountReady=load('account')
  load('ui')
 }else{
  for(const id of ['gooseHudBackpack','gooseSignIn','unionMeetup'])$(id).hidden=true
 }
 studio=createStudio({scene,camera,choose:(profile,solo)=>{
  loading.join()
  network.join(profile,solo)
 },finish(look){
  if(!network.changeLook(look))return false
  quests.changedStyle(look)
  style=look;player.dispose();player=goose(scene,look,true)
  ui.toast('Outfit saved')
  return true
 }})
 network=createFlock({quests,traffic,scene:residents,camera,pos,ui,droppings,drop,
  arcadeMessage:event=>games?.message(event),
  enter(profile,start){
   loading.joined()
   flight.reset(start.y)
   studio.close()
   countStart()
   style=profile.look
   player.dispose();player=goose(scene,style,true)
   if(!network.multiplayer){quests.enterSolo();metrics.solo()}
   else metrics.online()
   yaw=stops[0][3];pitch=.081;dist=4.65;walk=water=call=0
   pos.set(start.x,0,start.z);heading=start.heading
   ui.release();refresh=true
  },
  reject(message){
   loading.joined()
   if(studio.active&&!studio.editing)studio.fail(message)
   else outfit(message)
  },
  correct(s){flight.reset(s.y);pos.set(s.x,s.y||0,s.z);heading=s.heading;walk=0;refresh=true}
 })
 $('editGoose').hidden=false
 $('editGoose').onclick=()=>outfit()
 $('outfitButton').onclick=()=>outfit('',true)
 outfit()
}
games=createArcade({ui,metrics,network,pos,stations,quests,place(p,seat,game){
 quests.act('travel')
 flight.reset()
 pos.set(p.x,0,p.z);heading=yaw=p.heading
 pitch=seat<0?.3:game===3?-.03:game===0?.17:game===4?.255:game===2?.305:.44;walk=water=0;dist=seat<0?6:7.8
 ui.release();refresh=true
}})
function drop(event,peer){
 const bird=peer||player
 bird.squat()
 if(event.y>.25){
  droppings.add(event,performance.now(),(point,wet,power)=>{
   ui.plop(point.distanceTo(pos),!peer,wet?'SPLASH!':'SPLAT!',power)
  })
 }else{
  ui.plop(hypot(event.x-pos.x,event.z-pos.z),!peer)
  droppings.add(event)
 }
}
function poop(){
 if(network?.multiplayer)return network.poop()
 quests.act('poop')
 drop({x:pos.x,z:pos.z,heading,y:flight.height,walk})
 return true
}
function honk(){
 if(call>.23)return
 call=.64;ui.speak()
 if(!games.playing&&!games.watching)quests.act('honk')
 network?.honk();games.honk()
 for(const g of flock)if(pos.distanceTo(g.root.position)<13)g.response=rand(.9,1.32)
}
function move(dx,dz){
 const xx=pos.x+dx,zz=pos.z+dz
 if(xx<limits[0]||xx>limits[2]||zz<limits[1]||zz>limits[3]||blocked(xx,zz,flight.height))return
 // Allow a goose caught by a late network update to walk clear.
 if(traffic.blocked(xx,zz,flight.height)&&!traffic.blocked(pos.x,pos.z,flight.height))return
 pos.x=xx;pos.z=zz
}
function update(dt){
 t+=dt;time.value=t
 traffic.frame(dt,pos)
 const altitude=flight.update(dt,pos)
 const input=ui.control(flight.on)
 if(games.frozen)input.x=input.z=input.turn=input.lookX=input.lookY=0
 const moving=!!(input.x||input.z||input.lookX||input.lookY||input.turn)
 if(software&&moving!==lowRes){lowRes=moving;resize()}
 yaw+=input.lookX+input.turn*dt*1.99;pitch=clamp(pitch+input.lookY,-.228,1.13)
 const speed=altitude>.25?(input.sprint?14.5:8.8):(input.sprint?8.4:4.32)
 const forward=input.z,side=input.x
 const dx=side*cos(yaw)-forward*sin(yaw),dz=-side*sin(yaw)-forward*cos(yaw)
 const len=hypot(dx,dz)
 if(len>.01){
  const dest=Math.atan2(-dx,-dz)
  heading+=Math.atan2(sin(dest-heading),cos(dest-heading))*(1-Math.exp(-dt*16))
  const step=speed*dt*(1-.34*water)/Math.max(1,len)
  for(let i=0;i<3;i++){move(dx*step/3,0);move(0,dz*step/3)}
 }
 walk+=(Math.min(1,len)*(input.sprint?1.43:1)-walk)*(1-Math.exp(-dt*15))
 const edge=shore(pos.x,pos.z)
 water=altitude>.02?0:clamp(-edge*1.41,0,1)
 pos.y=clamp(edge*.3,-.245,.025)+altitude
 call=Math.max(0,call-dt)
 player.root.position.copy(pos);player.root.rotation.y=heading;player.pose(t,walk,water,Math.min(1,call*4),dt,altitude,flight.climb)
 cast.visible=edge>.66&&altitude<.6;cast.position.set(pos.x,.046,pos.z);cast.scale.x=-1;shade.side=T.DoubleSide
 wakes.forEach((w,i)=>{
  w.visible=water>.45
  const k=(t*.82+i/3)%1
  if(k<.08||w.position.y===0||w.position.distanceToSquared(pos)>6)w.position.set(pos.x,-.233,pos.z)
  w.scale.setScalar(.33+k*1.1)
  w.material.opacity=(1-k)*.72
 })
 for(let i=0;i<flock.length;i++){
  const g=flock[i],p=g.root.position,a=t*.35+g.a
  p.set(g.x+g.r*cos(a),0,g.z+g.r*sin(a))
  g.root.visible=p.distanceToSquared(pos)<820
  if(!g.root.visible)continue
  const edge=shore(p.x,p.z)
  p.y=clamp(edge*.3,-.245,.025)
  if(g.response>0){
   g.response-=dt
   if(g.response<.38&&g.response+dt>=.38)ui.answer(p.distanceTo(pos))
   g.root.rotation.y=Math.atan2(p.x-pos.x,p.z-pos.z)
  }else g.root.rotation.y=Math.PI-a
  if(p.distanceToSquared(pos)<1200)g.pose(t+i,.36,clamp(-edge*1.41,0,1),g.response<.38?clamp(g.response*6,0,1):0,dt)
 }
 falling(t,pos)
 showDetails()
 const lead=games.playing?2:0
 const focus=new T.Vector3(pos.x-sin(yaw)*lead,pos.y+1.29-water*.32,pos.z-cos(yaw)*lead)
 const skyView=clamp(altitude/4,0,1)
 const angle=clamp(pitch+skyView*.32,-.228,1.29)
 const dir=new T.Vector3(sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle))
 let safe=games.playing?8.6:4.65+skyView*2.1
 for(let d=.12;d<safe;d+=.16){
  const x=focus.x+dir.x*d,z=focus.z+dir.z*d,y=focus.y+dir.y*d
  if(blocked(x,z,y,.29)||traffic.blocked(x,z,y,.29)){safe=d-.17;break}
 }
 dist=safe<dist?safe:Math.min(safe,dist+dt*7)
 camera.position.copy(focus).addScaledVector(dir,Math.max(.035,dist))
 camera.lookAt(focus)
 games.cameraView(camera,dt)
 player.root.visible=dist>.81
 camera.updateMatrixWorld()
 network?.frame(t,dt,heading,walk,altitude)
 games.frame(t,dt,walk,yaw,camera)
 droppings.frame(pos)
 quests.frame(t,games.playing||games.watching||games.frozen,dt)
 ui.frame(pos,yaw,t)
}
let last=performance.now()
function loop(now){
 const dt=clamp((now-last)*.001,0,.2);last=now
 if(browserGame&&ui.paused)$('outfitButton').hidden=games.playing||games.watching||games.frozen
 ambience(pos,yaw,walk,water,ui.sound&&!ui.paused&&!studio?.active&&!gl.isContextLost())
 if(gl.isContextLost()||!innerWidth||!innerHeight){
  requestAnimationFrame(loop)
  return
 }
 if(!ui.paused||refresh){
  if(resizePending)resize()
  residents.visible=traffic.root.visible=!studio?.active
  if(studio?.active){
   quests.frame(t,true,dt)
   falling(now*.001,pos)
   studio.frame(now*.001,dt)
  }else if(!ui.paused)update(dt)
  refresh=false
  animateSky(camera,pos,renderer,now*.001)
  try{
   renderer.render(scene,camera)
  }catch(error){
   if(!gl.isContextLost()){
    loading.failed('Campus couldn’t be drawn. Reload the game to try again.')
    throw error
   }
  }
  if(!gl.isContextLost()&&renderer.info.render.calls>0)loading.rendered()
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
