// Stored in the same wallet as quest coins. All dates are Buffalo calendar
// dates supplied by book(), never elapsed 24-hour intervals or client dates.
import {stops} from '../src/spots.js'
import {venues} from './arcade.js'

export const rewards=[
 ['Varsity visor',50,'#2676e7'],['Wing chef',180,'#f17243'],
 ['Blizzard beanie',450,'#f04450'],['Bison horns',900,'#bb824f'],
 ['Aurora crown',1800,'#9062e7']
].map(([name,xp,color],i)=>({id:i+16,name,xp,color}))
export const rewardFor=id=>rewards.find(item=>item.id===id)
export const stampXP=15,spotlightXP=30,questXP=30,gameXP=30,dayXP=20
export const weeklyCoins=50,extraCoins=50,extraStep=300
const top=rewards.at(-1).xp
export function levelAt(xp){
 const i=rewards.findIndex(r=>r.xp>xp)
 if(i>=0)return {level:i+1,start:rewards[i-1]?.xp??0,end:rewards[i].xp,reward:rewards[i]}
 const extra=Math.floor((xp-top)/extraStep),start=top+extra*extraStep
 return {level:rewards.length+1+extra,start,end:start+extraStep}
}
const count=x=>Number.isSafeInteger(x)&&x>=0?x:0
const ids=(list,size)=>Array.isArray(list)?[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<size))]:[]
export function passport(data={},sameDay=false){
 return {xp:count(data?.xp),days:count(data?.days),stamps:ids(data?.stamps,stops.length),
  today:sameDay&&data?.today===true,featured:sameDay&&data?.featured===true,
  games:sameDay?ids(data?.games,venues.length):[]}
}
// Visit every destination before repeating. Seven and 27 are coprime.
export function featuredStop(day,offset=0){
 const n=Date.parse(day+'T12:00Z')/86400000
 return ((Math.floor(n)+offset)*7%stops.length+stops.length)%stops.length
}
export const stampValue=(q,i)=>(q.passport.stamps.includes(i)?0:stampXP)+
 (!q.passport.featured&&i===featuredStop(q.day)?spotlightXP:0)
export function nearbyStamp(q,p,range=10){
 let index=-1
 for(const [i,[,x,z]] of stops.entries()){
  const d=Math.hypot(x-p.x,z-p.z)
  if(d<=range&&stampValue(q,i)){index=i;range=d}
 }
 return index
}
// Called only for accepted gameplay events. Replace nested objects and arrays
// so the pending server write can be discarded without granting a reward.
export function advancePassport(q,type,id){
 const old=q.passport,next={...old}
 let xp
 if(type==='complete')xp=questXP
 else if(type==='stamp'){
  if(!Number.isInteger(id)||!stops[id]||!stampValue(q,id))return
  xp=stampValue(q,id)
  if(id===featuredStop(q.day))next.featured=true
  if(!old.stamps.includes(id))next.stamps=[...old.stamps,id]
 }else if(type==='game'){
  if(!Number.isInteger(id)||!venues[id]||old.games.includes(id))return
  next.games=[...old.games,id];xp=gameXP
 }else return
 let coins=0
 if(!old.today){
  next.today=true;next.days++;xp+=dayXP
  if(next.days%7===0)coins+=weeklyCoins
 }
 next.xp+=xp
 const from=levelAt(old.xp),to=levelAt(next.xp)
 const leveled=to.level>from.level
 if(leveled&&!from.reward)coins+=extraCoins
 q.passport=next
 q.coins+=coins
 return {xp,coins,first:!old.today,level:leveled?to.level:null,unlock:leveled?from.reward?.id:null,
  stamp:type==='stamp'?id:undefined}
}
