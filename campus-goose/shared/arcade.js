// World positions are campus meters. Game objects are relative to the venue.
// The room and offline game share these rules. Only accepted positions, honks
// and the match clock affect the result.
export const venues=[
 {name:'Oozefest',place:'Special Events Field',x:7,z:-132,color:'#f6bb6c',
  intro:'Mud volleyball',goal:'Honk to serve. Run to the landing circle and honk as the ball drops. Return five shots solo or win three points against a rival.'},
 {name:'Cardboard Regatta',place:'Lake LaSalle',x:137,z:-204,color:'#67dbe3',
  intro:'Cardboard boat race',goal:'Steer your cardboard boat to the glowing buoy. Honk beside it to claim the pennant. Race to collect all seven in order.'},
 {name:'Wing Fest',place:'Baird Point',x:292,z:-286,color:'#ff9468',
  intro:'Buffalo wing orders',goal:'Find the requested sauce and honk beside its stand. Bring the wings back to the serving counter. Deliver four orders.'},
 {name:'Bills Kickoff',place:'Broadview Stadium',x:609.72,z:57,color:'#81b9ff',
  intro:'Field goal challenge',goal:'Go Bills! Stand by your football and honk when the marker is between the posts. Make three field goals as the kicking rhythm speeds up.'},
 {name:'Homecoming Beat',place:'Kunz Stadium',x:-607,z:320,color:'#ada3fd',
  intro:'Marching band challenge',goal:'Step onto the lit drum pad. Honk on the fourth beat when the meter turns green. Hit seven notes to finish the halftime show.'}
]
export const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const local=(p,i)=>({x:p.x-venues[i].x,z:p.z-venues[i].z})
export const atVenue=(p,i)=>Number.isInteger(i)&&!!venues[i]&&distanceTo(p,venues[i])<=(i===1?66:25)
export const readyMs=2400,roundMs=60000
export const buoys=[0,3,-1,-4,1,4,0].map((x,i)=>({x,z:-5-7*i}))
export const sauces=[
 {x:-7,z:-5,name:'Mild',color:0xffcb49},
 {x:0,z:-5,name:'Hot',color:0xff8525},
 {x:7,z:-5,name:'Inferno',color:0xdf2543}
]
export const counter={x:0,z:5}
export const tees=[{x:-2.5,z:0},{x:2.5,z:0}]
export const drums=[
 {x:-6,z:0,name:'Blue',color:0x277beb},
 {x:-2,z:0,name:'Gold',color:0xffce3b},
 {x:2,z:0,name:'Red',color:0xf03254},
 {x:6,z:0,name:'Green',color:0x19bc88}
]
export const target=(game,count)=>[count===1?5:3,buoys.length,4,3,7][game]
export const postWidth=2.84
export const kickRange=7
export const beatLength=3200
export const hitWindow=.7
export const padRadius=1.85
export const pickupRadius=2.45
export const buoyRadius=3.4
export const volleyRadius=2.7
// Reserve the same separation for a full crowd as for a pair of visitors.
const sideline=[0,-1,1,-2,2,-3,3,-4,-5,-6,-7,-8,-9]
export function landing(game,seat=-1,slot=0){
 const v=venues[game]
 if(seat<0){
  const along=Math.floor(slot/2),row=Math.floor(along/sideline.length)
  const x=(slot%2?-1:1)*([12,10,12,12,12][game]+row*2)
  const z=3+1.6*sideline[along%sideline.length]+.8*row
  return {x:v.x+x,z:v.z+z,heading:Math.atan2(x,z+([0,10,0,6,0][game])),walk:0}
 }
 const [x,z,yaw]=[[0,seat?-6:6,seat?Math.PI:0],[seat?1:-1,1,0],[seat?1.1:-1.1,4,0],[tees[seat].x,1.65,0],[seat?1:-1,3,0]][game]
 return {x:v.x+x,z:v.z+z,heading:yaw,walk:0}
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
function signal(s,kind,who){
 s.event++;s.kind=kind;s.who=who;s.at=s.elapsed
}
function serve(s,seat){
 s.receiver=seat
 s.landing={x:0,z:seat?-5:5}
 s.ball={...s.landing,h:.43}
 s.phase='serve'
}
const orders=[1,0,2,1]
const cadence=[1,2,0,1,3,2,3,1,0,2,1,3,2,1,0,1,2,0,2]
const football=seat=>({...tees[seat],h:.45})
export function freshGame(game,count){
 const s={game,scores:Array(count).fill(0),elapsed:-readyMs,lastHonk:Array(count).fill(-2000),event:0}
 if(game===0){
  serve(s,0);s.hits=0
 }else if(game===2){
  s.orders=s.scores.map(()=>orders[0]);s.cargo=s.scores.map(()=>false)
 }else if(game===3){
  s.balls=s.scores.map((_,i)=>football(i));s.flying=s.scores.map(()=>false)
  s.aim=s.scores.map(()=>0);s.shots=s.scores.map(()=>null)
 }else if(game===4){
  s.pad=cadence[0];s.beat=0;s.bar=0;s.played=s.scores.map(()=>-1)
 }
 return s
}

// A lifted shot follows a parabola across the net. How far the goose is
// left or right of contact changes the placement on the opponent's side.
function volley(s,seat,p){
 const b=s.ball,side=seat?1:-1
 const aim=clamp((b.x-p.x)*1.4+Math.sin(s.hits*2.15)*3.3,-4.5,4.5)
 s.receiver=1-seat
 s.landing={x:aim,z:side*(4.4+1.9*Math.sin(s.hits*1.42)**2)}
 s.takeoff={x:b.x,z:b.z,h:Math.max(1.25,b.h)}
 s.launched=s.elapsed;s.phase='flight';s.hits++
}
export function canVolley(s){
 return s.phase==='serve'||s.phase==='flight'&&s.elapsed-s.launched>=1260
}
function volleyball(s){
 if(s.phase==='point'){
  if(s.elapsed>=s.resumeAt)serve(s,s.nextServe)
  return
 }
 if(s.phase!=='flight')return
 const f=clamp((s.elapsed-s.launched)/2000,0,1)
 const from=s.takeoff,to=s.landing
 s.ball.x=from.x+(to.x-from.x)*f
 s.ball.z=from.z+(to.z-from.z)*f
 s.ball.h=from.h+(.43-from.h)*f+19.62*f*(1-f)
 if(s.receiver===1&&s.scores.length===1&&f>=.91){
  volley(s,1,s.ball)
  return
 }
 if(f<1)return
 const winner=1-s.receiver
 s.phase='point';s.resumeAt=s.elapsed+1100
 if(s.scores.length===1){
  s.nextServe=0;signal(s,'miss',0)
 }else{
  s.scores[winner]++;s.nextServe=winner;signal(s,'point',winner)
 }
}

// The two tees face Broadview Stadium's actual northern crossbar. Lock
// the kick's lateral aim at honk time and score only at the plane of the posts.
function kicking(s){
 for(const i of s.scores.keys()){
  const shot=s.shots[i],b=s.balls[i]
  if(!shot){
   const speed=.00225+s.scores[i]*.00047
   s.aim[i]=kickRange*Math.sin(s.elapsed*speed)*(i?-1:1)
   continue
  }
  const f=Math.min(1.35,(s.elapsed-shot.start)/1220)
  b.x=tees[i].x+(shot.aim-tees[i].x)*f
  b.z=-20*f
  b.h=.45+5.3*f+7.3*f*(1-f)
  if(!shot.crossed&&f>=1){
   shot.crossed=true
   if(Math.abs(shot.aim)<postWidth){
    s.scores[i]++;signal(s,'score',i)
   }else signal(s,'miss',i)
  }
  if(s.elapsed-shot.start>=1830){
   s.shots[i]=null;s.flying[i]=false;s.balls[i]=football(i)
  }
 }
}
function band(s){
 s.bar=Math.floor(s.elapsed/beatLength)
 s.pad=cadence[s.bar%cadence.length]
 s.beat=s.elapsed%beatLength/beatLength
}
function reachedTarget(s){
 return s.scores.some(n=>n>=target(s.game,s.scores.length))
}
export function honkAt(s,seat,p){
 if(s.elapsed<0||s.elapsed>=roundMs||s.done||s.elapsed-s.lastHonk[seat]<590)return
 const here=local(p,s.game)
 if(s.game===0){
  if(s.receiver!==seat||!canVolley(s)||distanceTo(here,s.landing)>volleyRadius)return
  const serving=s.phase==='serve'
  volley(s,seat,here)
  if(!serving&&s.scores.length===1)s.scores[seat]++
  signal(s,serving?'serve':'return',seat)
 }else if(s.game===1){
  const buoy=buoys[s.scores[seat]]
  if(!buoy||distanceTo(here,buoy)>buoyRadius)return
  s.scores[seat]++;signal(s,'score',seat)
 }else if(s.game===2){
  if(s.cargo[seat])return
  const stand=sauces.findIndex(a=>distanceTo(here,a)<=pickupRadius)
  if(stand<0)return
  if(stand===s.orders[seat]){
   s.cargo[seat]=true;signal(s,'pickup',seat)
  }else signal(s,'wrong',seat)
 }else if(s.game===3){
  if(s.shots[seat]||distanceTo(here,tees[seat])>pickupRadius)return
  s.shots[seat]={aim:s.aim[seat],start:s.elapsed}
  s.flying[seat]=true
  signal(s,'kick',seat)
 }else if(s.game===4){
  if(s.played[seat]===s.bar||distanceTo(here,drums[s.pad])>padRadius)return
  if(s.beat<hitWindow)signal(s,'early',seat)
  else{
   s.played[seat]=s.bar;s.scores[seat]++
   signal(s,'score',seat)
  }
 }
 s.lastHonk[seat]=s.elapsed
 // Stop a second honk winning a race before the room's next publish.
 if(reachedTarget(s))s.done=true
}
export function advance(s,roster,elapsed){
 if(s.done||elapsed<s.elapsed)return
 s.elapsed=Math.min(elapsed,roundMs)
 if(elapsed<0)return
 if(s.game===0)volleyball(s)
 if(s.game===2)for(const [i,p] of roster.entries()){
  if(!s.cargo[i]||distanceTo(local(p,2),counter)>pickupRadius)continue
  s.cargo[i]=false;s.scores[i]++
  s.orders[i]=orders[s.scores[i]%orders.length]
  signal(s,'score',i)
 }
 if(s.game===3)kicking(s)
 if(s.game===4)band(s)
 s.done=s.elapsed>=roundMs||reachedTarget(s)
}
