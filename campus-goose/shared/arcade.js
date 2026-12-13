// Positions are in campus meters. Props use coordinates relative to the venue.
export const venues=[
 {name:'Gooseball',place:'Special Events Field',x:7,z:-132,color:'#79cc83',
  goal:'Run into the ball to dribble. Honk nearby to shoot at the opposite goal. First to 3 wins.'},
 {name:'LaSalle Splash',place:'Lake LaSalle',x:137,z:-204,color:'#56d6e3',
  goal:'Swim through the seven numbered hoops in order. Follow the gold hoop. Hold Shift or push the stick to the edge to sprint.'},
 {name:'Gosling Roundup',place:'Baird Point',x:292,z:-286,color:'#ffca54',
  goal:'Honk near yellow goslings to have them follow you. Walk back to the straw nest to bring them home.'}
]
export const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const local=(p,i)=>({x:p.x-venues[i].x,z:p.z-venues[i].z})
export const atVenue=(p,i)=>Number.isInteger(i)&&!!venues[i]&&distanceTo(p,venues[i])<=(i===1?66:25)
export const readyMs=2400,roundMs=60000
export const pitch={width:18,length:26,goal:6.6}
export const hoops=[0,3,-1,-4,1,4,0].map((x,i)=>({x,z:-5-7*i}))
export const nest={x:0,z:5}
export const hatchlings=[[-2,-2],[2,-2],[-8,1],[8,1],[-6,-7],[6,-7],[0,-9]]
export const target=(game,count)=>[3,hoops.length,count===1?hatchlings.length:4][game]
// Seat visitors in two staggered rows on each side of the action.
const sideline=[0,-1,1,-2,2,-3,3,-4,-5,-6,-7,-8,-9]
export function landing(game,seat=-1,slot=0){
 const v=venues[game]
 if(seat<0){
  const along=Math.floor(slot/2),row=Math.floor(along/sideline.length)
  const x=(slot%2?-1:1)*([12,10,12][game]+row*2)
  const z=3+1.6*sideline[along%sideline.length]+.8*row
  return {x:v.x+x,z:v.z+z,heading:Math.atan2(x,z+(game===1?10:0)),walk:0}
 }
 const [x,z,yaw]=[[0,seat?-4:4,seat?Math.PI:0],[seat?1:-1,1,0],[seat?1.1:-1.1,4,0]][game]
 return {x:v.x+x,z:v.z+z,heading:yaw,walk:0}
}
function football(x=0){return {x,z:0,vx:0,vz:0,h:0,vy:0}}
export function freshGame(game,count){
 const s={game,scores:Array(count).fill(0),elapsed:-readyMs,lastHonk:Array(count).fill(-2000),event:0}
 if(game===0)s.ball=football()
 if(game===2)s.birds=hatchlings.map(([x,z])=>({x,z,owner:-1,home:false}))
 return s
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function signal(s,kind,who){
 s.event++;s.kind=kind;s.who=who;s.at=s.elapsed
}
export function honkAt(s,seat,p){
 if(s.elapsed<0||s.elapsed>=roundMs||s.done||s.resetAt||s.elapsed-s.lastHonk[seat]<820)return
 const here=local(p,s.game)
 if(s.game===0){
  const b=s.ball,d=distanceTo(here,b)
  if(d>3.4)return
  // Bias a close-range shot toward the attacking goal, keeping lateral aim.
  const sign=seat?1:-1
  const aim=clamp((b.x-here.x)*1.4,-4.8,4.8)
  const x=aim-b.x,z=sign*13-b.z,k=18/Math.max(.25,Math.hypot(x,z))
  b.vx=x*k;b.vz=z*k;b.vy=3.8
  signal(s,'kick',seat)
 }else if(s.game===2){
  let n=0
  for(const b of s.birds)if(b.owner<0&&distanceTo(b,here)<=5.6){b.owner=seat;n++}
  if(!n)return
  signal(s,'follow',seat)
 }else return
 s.lastHonk[seat]=s.elapsed
}

function roll(s,players,dt){
 const b=s.ball,w=pitch.width/2-.49,l=pitch.length/2
 for(const [i,p] of players.entries()){
  const d=distanceTo(p,b)
  if(d>=1.18||b.h>1.08||s.elapsed-s.lastHonk[i]<240)continue
  const nx=d>.001?(b.x-p.x)/d:0,nz=d>.001?(b.z-p.z)/d:i?1:-1
  const push=Math.max(0,Math.min(8.8,p.walk*5.4+.8)-(nx*b.vx+nz*b.vz))
  b.vx+=nx*push;b.vz+=nz*push;b.x+=nx*(1.18-d);b.z+=nz*(1.18-d)
 }
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=11*dt;b.h+=b.vy*dt
 if(b.h<0){b.h=0;b.vy=b.vy<-.8?-b.vy*.38:0}
 const drag=Math.exp(-dt*(b.h>0?.36:1.05))
 b.vx*=drag;b.vz*=drag
 if(Math.abs(b.x)>w){b.x=clamp(b.x,-w,w);b.vx*=-.74}
 if(Math.abs(b.z)<l)return
 if(Math.abs(b.x)<=pitch.goal/2-.22){
  const scorer=b.z<0?0:1
  b.z=Math.sign(b.z)*(l+.47);b.h=0
  if(s.scores[scorer]!=null)s.scores[scorer]++
  signal(s,scorer<s.scores.length?'goal':'miss',scorer)
  s.resetAt=s.elapsed+1650
 }else{b.z=clamp(b.z,-l,l);b.vz*=-.73}
}
function herd(s,players,dt){
 const tail=players.slice()
 for(const [i,b] of s.birds.entries()){
  const a=i*Math.PI*2/s.birds.length
  let dest,speed
  if(b.home){
   dest={x:nest.x+1.35*Math.cos(a),z:nest.z+1.35*Math.sin(a)};speed=8
  }else if(b.owner<0){
   dest={x:hatchlings[i][0]+.84*Math.sin(a+s.elapsed*.00085),z:hatchlings[i][1]+.72*Math.cos(2*a+s.elapsed*.00071)}
   speed=1.05
  }else{
   dest=tail[b.owner];tail[b.owner]=b;speed=9.5
  }
  const d=distanceTo(dest,b),gap=b.owner>=0&&!b.home?1.14:0
  if(d>gap){
   const k=Math.min(d-gap,speed*dt)/d
   b.x+=(dest.x-b.x)*k;b.z+=(dest.z-b.z)*k
  }
  if(!b.home&&b.owner>=0&&distanceTo(players[b.owner],nest)<2.7&&distanceTo(b,nest)<3.9){
   b.home=true;s.scores[b.owner]++;signal(s,'home',b.owner)
  }
 }
}
// Both offline and hosted play run the same simulation. The room supplies
// accepted positions, player count and time. No scores arrive from clients.
export function advance(s,roster,elapsed){
 if(s.done||elapsed<s.elapsed)return
 const old=s.elapsed
 s.elapsed=Math.min(elapsed,roundMs)
 if(elapsed<0)return
 const players=roster.map(p=>({...local(p,s.game),walk:p.walk||0}))
 const seconds=Math.min(.3,(s.elapsed-Math.max(0,old))/1000)
 if(s.game===0){
  if(s.resetAt&&s.elapsed>=s.resetAt){
   s.ball=football([0,-2.4,2.4][s.scores[0]%3]);s.resetAt=0
   signal(s,'reset',0)
  }else for(let t=0;t<seconds&&!s.resetAt;t+=1/60)roll(s,players,Math.min(seconds-t,1/60))
 }else if(s.game===1){
  for(const [i,p] of players.entries()){
   const gate=hoops[s.scores[i]]
   if(gate&&Math.abs(p.x-gate.x)<=2.65&&Math.abs(p.z-gate.z)<=1.4){
    s.scores[i]++;signal(s,'gate',i)
   }
  }
 }else herd(s,players,seconds)
 s.done=s.elapsed>=roundMs||s.scores.some(n=>n>=target(s.game,roster.length))
}
