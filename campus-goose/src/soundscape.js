import {currentAudio,output} from './audio'
import {data,bounds,inside} from './land'
import {dividers} from './streetscape.json'

const {cos,sin,hypot,min,max,random}=Math
const reach=(distance,range)=>max(0,1-distance/range)**2
const roads=[...data.lines,...dividers]
const banks=data.lake.map(rings=>rings[0])
let pavement
function hardSurface({x,z}){
 pavement??=[...data.paving,...data.roads,...data.lots].map(rings=>({...bounds(rings[0]),rings}))
 return pavement.some(tile=>Math.abs(x-tile.x)<=tile.w/2&&Math.abs(z-tile.z)<=tile.d/2&&
  inside(x,z,tile.rings[0])&&!tile.rings.some((ring,i)=>i&&inside(x,z,ring)))
}

// Project onto mapped shorelines and road markings. Reuse these positions
// between moves so rotating the camera only changes the stereo balance.
function nearest(lines,p,range,closed=false){
 let best=range*range,point
 for(const line of lines){
  let [a,b]=closed?line.at(-1):line[0]
  for(let i=closed?0:1;i<line.length;i++){
   const [x,z]=line[i]
   if(min(x,a)<p.x+range&&max(x,a)>p.x-range&&min(z,b)<p.z+range&&max(z,b)>p.z-range){
    const u=x-a,v=z-b
    const k=max(0,min(1,((p.x-a)*u+(p.z-b)*v)/(u*u+v*v||1)))
    const dx=a+k*u-p.x,dz=b+k*v-p.z,d=dx*dx+dz*dz
    if(d<best){best=d;point={x:p.x+dx,z:p.z+dz}}
   }
   a=x;b=z
  }
 }
 return point
}

function build(ctx,traffic){
 const master=ctx.createGain()
 const loops=[]
 master.gain.value=0
 master.connect(output().effects)
 // A single reusable noise buffer supplies the wind, tire hiss, water and
 // distant stands. Different playback rates keep their rhythms independent.
 const noise=ctx.createBuffer(1,64000,16000)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*random()-1
 function channel(source){
  const level=ctx.createGain(),pan=ctx.createStereoPanner?.()
  level.gain.value=0
  source.connect(level)
  if(pan)level.connect(pan).connect(master)
  else level.connect(master)
  return {gain:level.gain,pan:pan?.pan}
 }
 function texture(freq,width,rate){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  src.loop=true;src.buffer=noise;src.playbackRate.value=rate
  filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=width
  src.connect(filter)
  const sound=channel(filter)
  src.start(0,random()*noise.duration);loops.push(src)
  return {...sound,freq:filter.frequency}
 }
 const breeze=texture(280,.6,.72),leaves=texture(2600,.8,.95)
 const surf=texture(850,.74,1.07),road=texture(230,.85,.58)
 const stands=texture(530,1.4,.8),tires=texture(950,.7,1.13)
 const engine=ctx.createOscillator(),motor=channel(engine)
 engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,.8,.28,.43,.12,.17,.06])))
 engine.start();loops.push(engine)

 // A soft phrase from a nearby tree, separated by long, irregular silences.
 function birdsong(p,pan,time){
  let tree,best=45**2
  for(const trees of [data.trees,data.stands]){
   for(const t of trees){
    const d=(t[0]-p.x)**2+(t[1]-p.z)**2
    if(d<best){tree=t;best=d}
   }
  }
  if(!tree)return
  const side=pan({x:tree[0],z:tree[1]}),base=1450+random()*580
  const volume=.0045*reach(hypot(Math.sqrt(best),p.y-7),52)
  for(const [delay,n,duration] of [[0,1,.12],[.17,1.22,.089],[.33,.91,.18]]){
   const o=ctx.createOscillator(),{gain,pan}=channel(o),start=time+delay
   pan?.setValueAtTime(side,start)
   o.frequency.setValueAtTime(base*n,start)
   o.frequency.exponentialRampToValueAtTime(base*n*1.19,start+.03)
   o.frequency.exponentialRampToValueAtTime(base*n*.75,start+duration)
   gain.setValueAtTime(0,start)
   gain.linearRampToValueAtTime(volume,start+.02)
   gain.linearRampToValueAtTime(0,start+duration)
   o.start(start);o.stop(start+duration)
  }
 }
 function paddle(time,water,speed,hard){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=noise
  // A short hollow tap on pavement becomes a softer rustle on grass.
  filter.type='bandpass'
  filter.frequency.value=(water>.2?1450:hard?530:1050)*(random()*.4+.8)
  filter.Q.value=hard?1.3:.72
  const end=time+(hard?.069:.12)+.06*water
  g.gain.setValueAtTime(0,time)
  g.gain.linearRampToValueAtTime((hard?.031:.015+.014*water)*min(1,speed),time+.007)
  g.gain.exponentialRampToValueAtTime(.0001,end)
  src.connect(filter).connect(g).connect(master)
  src.start(time,random()*3);src.stop(end)
 }
 let lastX=Infinity,lastZ=Infinity,waterEdge,roadEdge,hard,next=0,step=0
 let call=ctx.currentTime+4+random()*7
 const fans={x:610,z:103}
 const speaking=document.getElementsByClassName('speaking')
 function stop(){
  const now=ctx.currentTime
  master.gain.setTargetAtTime(0,now,.012)
  engine.onended=()=>master.disconnect()
  for(const source of loops)source.stop(now+.08)
 }
 function frame(p,yaw,walk,water){
  const t=ctx.currentTime
  if(t<next)return
  next=t+.08
  // Fade only this layer under conversation. Never touch voice capture,
  // the effects mix or audio-session mode.
  master.gain.setTargetAtTime(speaking.length ? .26 : 1,t,speaking.length ? .05 : .25)
  if((p.x-lastX)**2+(p.z-lastZ)**2>2.5**2){
   waterEdge=nearest(banks,p,29,true)
   roadEdge=nearest(roads,p,95)
   hard=hardSurface(p)
   lastX=p.x;lastZ=p.z
  }
  const right=cos(yaw),across=-sin(yaw)
  const pan=q=>q ? .8*((q.x-p.x)*right+(q.z-p.z)*across)/max(5,hypot(q.x-p.x,q.z-p.z)) : 0
  const distance=q=>q?hypot(q.x-p.x,q.z-p.z,p.y):Infinity
  function mix(ch,gain,side,smoothing=.21){
   ch.gain.setTargetAtTime(gain,t,smoothing)
   ch.pan?.setTargetAtTime(side,t,.085)
  }
  const air=min(1,max(0,p.y/19))
  const gust=.69+.17*sin(t*.82)+.14*sin(t*.39+1)
  const lap=(.5+.5*sin(t*2.3+.8*sin(t*.65)))**2
  const cheer=(.5+.5*cos(t*.48+.45*sin(t*.71)))**5
  breeze.freq.setTargetAtTime(170+gust*130+air*225,t,.25)
  mix(breeze,(.014+air*(.014+walk*.009))*gust,.34*sin(t*.27))
  mix(leaves,.006*gust**2*(1-air*.72),-.42*sin(t*.34+1))
  mix(road,.022*reach(distance(roadEdge),95),pan(roadEdge)*.68)
  mix(stands,(.011+.033*cheer)*reach(max(0,distance(fans)-52),135),pan(fans)*.56)
  surf.freq.setTargetAtTime(460+lap*920,t,.12)
  mix(surf,(.009+.025*lap)*max(water*.55,reach(distance(waterEdge),29)),pan(waterEdge),.11)
  // Only the nearest passing vehicle gets a motor and rolling tires.
  // Positive radial velocity lowers the heard pitch as it moves away.
  let closest,d=24
  for(const car of traffic){
   const delta=distance(car)
   if(delta<d){closest=car;d=delta}
  }
  if(closest){
   const {speed,bus,x,z,dx,dz}=closest
   const radial=speed*((x-p.x)*dx+(z-p.z)*dz)/max(2,d)
   const pitch=(bus?46+speed*3:62+speed*4.2)*343/(343+radial)
   engine.frequency.setTargetAtTime(pitch,t,.12)
  }
  const volume=reach(d,24),side=pan(closest)
  mix(motor,volume*(closest?.bus ? .025 : .012),side,.095)
  mix(tires,volume*.058*min(1,(closest?.speed||0)/11),side,.095)
  if(t>call){
   if(!speaking.length)birdsong(p,pan,t)
   call=t+10+random()*16
  }
  if(t>step&&p.y<.08&&walk>.18){
   paddle(t,water,walk,hard&&water<.2)
   step=t+Math.PI/(16*max(.74,walk))*(1+water)
  }
 }
 return {stop,frame}
}

export function createSoundscape(traffic){
 let context,mix
 function pause(){
  mix?.stop()
  context=mix=null
 }
 // Standalone play has no voice session to suspend on backgrounding.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 return (pos,yaw,walk,water,active)=>{
  const audio=currentAudio()
  if(!active||document.hidden||audio?.state!=='running')return pause()
  if(context!==audio){
   context=audio
   mix=build(context,traffic)
  }
  mix.frame(pos,yaw,walk,water)
 }
}
