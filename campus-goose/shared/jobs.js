// Locations are in the same metre grid as the campus and the room.
import {stops} from '../src/spots.js'
import {passport,advancePassport,nearbyStamp,rewardFor} from './passport.js'
export const dailyLimit=3
const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
export const campusDay=now=>clock.format(now)
export const catalog=[
 ['Top hat',40,'#374468'],['Sun hat',45,'#ffba45'],['Headphones',55,'#1abfa6'],
 ['Hard hat',60,'#ff9300'],['Chef hat',65,'#d1e7ff'],['Cowboy',70,'#c66736'],
 ['Propeller',80,'#ef4751'],['Grad cap',90,'#1f4eaa'],['Wizard',105,'#8259e9'],
 ['Flower crown',115,'#ec6a97'],['Bunny ears',125,'#ffb2bb'],['Halo',150,'#ffd448']
].map(([name,price,color],i)=>({id:i+4,name,price,color}))
export const gear=id=>catalog.find(item=>item.id===id)
// The original 21 travel points have fixed quest IDs, followed by quest-only locations.
const spots=stops.slice(0,21).map(([name,x,z])=>({name,x,z}))
spots.push({name:'Union plaza',x:-44,z:-154.65},{name:'the field',x:61,z:-131},
 {name:'the lake',x:191,z:-273},{name:'the library',x:-172,z:-83},
 {name:'the bike racks',x:-187,z:-352},{name:'the lakeshore',x:111,z:-174},
 {name:'the art walk',x:156,z:-45},{name:'the lawn',x:-29,z:-82})
const step=([spot,action,text])=>({...spots[spot],action,text})
// Each day has one local job, one delivery, one aerial route, one prank and a timed escape.
export const jobs=[
 ['Lunch rush','Delivery','The Union kitchen lost a bagel. Get it back before lunch.',45,0,
  [21,'honk','Honk to claim the bagel'],[28,'land','Drop it at the lawn'],[0,'honk','Honk for your tip']],
 ['Quiet hours','Prank','The library wants silence. Your flock has other plans.',50,0,
  [3,'land','Meet the lookout'],[24,'honk','Break the silence'],[5,'land','Hide at Capen']],
 ['Air mail','Flight','Carry a secret message across Lake LaSalle.',70,0,
  [6,'honk','Signal the courier'],[23,'fly','Fly over the lake'],[1,'land','Deliver the message']],
 ['The getaway','Escape','Crash the tailgate and lose the campus patrol.',80,85,
  [10,'poop','Leave a calling card'],[2,'land','Duck through the arts district'],[6,'honk','Call the escape crew']],
 ['The long con','Heist','Snatch the answer key and plant a decoy.',95,120,
  [8,'honk','Distract the guard'],[4,'land','Grab the key'],[3,'poop','Plant the decoy'],[0,'land','Get back to the Union']],
 ['Turf war','Prank','Claim the field for the North Campus flock.',45,0,
  [0,'honk','Rally the flock'],[22,'poop','Mark the turf'],[26,'honk','Declare victory']],
 ['Print run','Delivery','A professor needs exam papers before class.',55,0,
  [5,'land','Pick up the papers'],[24,'land','Collect the stamp'],[4,'honk','Wake the professor']],
 ['Eyes in the sky','Flight','Scout the route to the stadium from above.',75,0,
  [2,'honk','Check in with the scout'],[10,'fly','Survey the arena'],[11,'fly','Circle the stadium'],[11,'land','Touch down']],
 ['Mud on the Mall','Prank','Finish a messy dare and make a clean exit.',70,80,
  [7,'honk','Accept the dare'],[0,'poop','Mess up the welcome mat'],[26,'land','Reach the water']],
 ['The midnight run','Escape','Move a stolen mascot to the safe house.',95,145,
  [11,'land','Grab the mascot'],[1,'honk','Get the passcode'],[7,'fly','Clear the checkpoint'],[8,'land','Stash the mascot']],
 ['Sound check','Prank','Help the marching band tune up.',40,0,
  [0,'honk','Give the opening note'],[21,'honk','Echo across the plaza'],[28,'honk','Play the finale']],
 ['Lost and found','Delivery','Return a lost ID to a stranded student.',55,0,
  [2,'land','Pick up the ID'],[27,'honk','Ask the artists'],[7,'land','Find the owner']],
 ['Northbound','Flight','Beat the shuttle to Ellicott.',85,115,
  [8,'honk','Start the race'],[9,'fly','Cross the complex'],[9,'land','Land at Ellicott']],
 ['Tunnel trouble','Prank','Leave evidence at the wrong building.',65,0,
  [4,'land','Meet the informant'],[25,'poop','Frame the bike thief'],[7,'honk','Sound the all-clear']],
 ['The clean sweep','Heist','Swipe the trophy and cross campus unnoticed.',100,125,
  [10,'honk','Distract the announcer'],[2,'land','Grab the trophy'],[22,'fly','Fly above the field'],[5,'land','Hide the trophy']]
].map(([title,kind,story,reward,seconds,...route],id)=>({id,title,kind,story,reward,seconds,steps:route.map(step)}))
export function offers(day){
 const n=Math.floor(Date.parse(day+'T12:00Z')/86400000)
 return jobs.filter(j=>Math.floor(j.id/5)===(n+Math.floor(n/(3+j.id%5)))%3)
 .sort((a,b)=>a.id%5-b.id%5)
}
export function book(now,old={}){
 const day=campusDay(now)
 const q={day,coins:old.coins??0,owned:old.owned??[],hat:old.hat??0,done:old.day===day?old.done??[]:[],active:null,
  passport:passport(old.passport,old.day===day)}
 if(!canWear(q,q.hat))q.hat=0
 return q
}
export const target=q=>q.active&&jobs[q.active.id].steps[q.active.index]
export const canWear=(q,id)=>id<4||(rewardFor(id)?q?.passport?.xp>=rewardFor(id).xp:q?.owned.includes(id))
export const hunted=j=>j.kind==='Heist'||j.kind==='Escape'
export function cargo(a){
 if(!a?.index)return ''
 const j=jobs[a.id]
 if(j.kind==='Delivery'||a.id===2)return 'parcel'
 if(j.kind==='Heist'&&a.index>1)return 'case'
 if(a.id===9)return 'case'
 return ''
}
export function jobAction(q,action,id,p,now){
 if(q.day!==campusDay(now)){
  Object.assign(q,book(now,q))
  if(action!=='game'&&action!=='honk')return {notice:'New daily quests are ready'}
 }
 if(action==='game'){
  const gain=advancePassport(q,'game',id)
  if(gain)return {save:true,event:'game',id,gain,notice:'Round complete'}
  return
 }
 const a=q.active
 if(a?.deadline&&now>=a.deadline){
  q.active=null
  return {notice:'Time’s up! Retry for free.'}
 }
 if(a?.pursuit&&now>=a.pursuit.until){
  q.active=null
  return {notice:'Caught by campus patrol! Retry for free.'}
 }
 if(action==='cancel'){q.active=null;return {notice:'Quest dropped'}}
 if(action==='start'){
  const job=jobs[id]
  if(a||!Number.isInteger(id)||!job||!offers(q.day).includes(job)||q.done.includes(id)||q.done.length>=dailyLimit)return
  q.active={id,index:0,deadline:0}
  return {notice:job.title,event:'start',id}
 }
 if(action==='buy'||action==='equip'){
  const item=gear(id)??(action==='equip'?rewardFor(id):undefined)
  if(id!==0&&!item)return
  if(action==='buy'){
   if(!item||q.owned.includes(id)||q.coins<item.price)return
   q.coins-=item.price;q.owned=[...q.owned,id]
  }else if(!canWear(q,id))return
  q.hat=id
  return {save:true,wear:true,notice:item?item.name+' equipped':'Headwear removed',event:action,id}
 }
 if(!a){
  if(action==='honk'&&p.y<=.55){
   const index=nearbyStamp(q,p)
   if(index>=0)return {save:true,event:'stamp',id:index,gain:advancePassport(q,'stamp',index),notice:stops[index][0]}
  }
  return
 }
 if(action==='travel'){
  if(!a.index)return
  q.active=null
  return {notice:'Fast travel ended the quest. Retry for free.'}
 }
 const goal=target(q),job=jobs[a.id]
 if(a.pursuit&&action==='move'&&Math.hypot(p.x-a.pursuit.x,p.z-a.pursuit.z)>=12){
  q.active={...a,pursuit:{x:p.x,z:p.z,until:now+16000}}
  if(Math.hypot(p.x-goal.x,p.z-goal.z)>6)return {}
 }
 if(Math.hypot(p.x-goal.x,p.z-goal.z)>6)return
 if(goal.action==='fly'?p.y<4:p.y>.55)return q.active!==a?{}:undefined
 if(!['fly','land'].includes(goal.action)&&goal.action!==action)return q.active!==a?{}:undefined
 if(!['move','honk','poop'].includes(action))return
 if(a.index+1<job.steps.length){
  q.active={id:a.id,index:a.index+1,deadline:a.deadline||(job.seconds?now+job.seconds*1000:0)}
  if(hunted(job)){
   q.active.pursuit={x:p.x,z:p.z,until:now+16000}
   if(!a.index)return {notice:'Campus patrol spotted you! Keep moving.'}
  }
  return {notice:'Checkpoint '+(a.index+1)+' of '+job.steps.length}
 }
 q.done=[...q.done,a.id];q.coins+=job.reward;q.active=null
 return {save:true,notice:'Quest complete! +'+job.reward+' coins',event:'complete',id:a.id,gain:advancePassport(q,'complete',a.id)}
}
