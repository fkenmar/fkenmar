import {venues} from '../shared/arcade.js'
import {campusDay,catalog,jobs} from '../shared/jobs.js'
const dayMs=86400000
const rate=(n,total)=>total?Math.round(n*1000/total)/10:null
export function summarize(rows,now=Date.now()){
 const today=campusDay(now),byDay=new Map()
 const offset=day=>Math.round((Date.parse(today)-Date.parse(day))/dayMs)
 for(let d=29;d>=0;d--){
  const day=new Date(Date.parse(today)-d*dayMs).toISOString().slice(0,10)
  byDay.set(day,new Set())
 }
 const visitors=new Map(),visits=new Map(),features=new Map()
 const campus=new Set(),solo=new Set(),live=new Set(),liveCampus=new Set()
 for(const row of rows){
  const {day,event,visitor,visit}=row
  if(!byDay.has(day))continue
  if(!visits.has(visit))visits.set(visit,{...row,first:Infinity,last:0,playing:false,live:false})
  const v=visits.get(visit)
  if(event==='view'){v.view=Date.parse(row.first_seen);continue}
  if(event!=='campus'&&event!=='solo'){
   if(!features.has(event))features.set(event,new Set())
   features.get(event).add(visit)
   continue
  }
  v.playing=true
  if(v.first>Date.parse(row.first_seen))v.day=day
  v.first=Math.min(v.first,Date.parse(row.first_seen))
  v.last=Math.max(v.last,Date.parse(row.seen))
  if(!row.ended&&now-Date.parse(row.seen)<65000){
   v.live=true;live.add(visitor)
   if(event==='campus')liveCampus.add(visitor)
  }
  if(event==='campus')campus.add(visit);else solo.add(visit)
  byDay.get(day).add(visitor)
  if(!visitors.has(visitor))visitors.set(visitor,new Set())
  visitors.get(visitor).add(offset(day))
 }
 const sessions=[...visits.values()],plays=sessions.filter(v=>v.playing)
 const closed=plays.filter(v=>!v.live),length=v=>Math.max(0,(v.last-v.first)/1000)
 const early=closed.filter(v=>length(v)<30).length
 const views=sessions.filter(v=>v.view&&now-v.view>=120000)
 const joined=views.filter(v=>v.playing).length
 const breakdown=key=>[...new Set(views.map(v=>v[key]))].map(name=>{
  const group=views.filter(v=>v[key]===name),starts=group.filter(v=>v.playing).length
  return {name,visits:group.length,starts,rate:rate(starts,group.length)}
 }).sort((a,b)=>b.starts-a.starts)
 const retention=n=>{
  let eligible=0,retained=0
  for(const days of visitors.values()){
   const first=Math.max(...days)
   if(first<n)continue
   eligible++
   if(days.has(first-n))retained++
  }
  return {eligible,retained,rate:rate(retained,eligible)}
 }
 // For each activity, cohort by first use in the window. This is
 // descriptive engagement, not attribution of the later return.
 const nextDay=event=>{
  const first=new Map()
  for(const key of features.get(event)??[]){
   const v=visits.get(key)
   if(v?.playing)first.set(v.visitor,Math.max(first.get(v.visitor)??0,offset(v.day)))
  }
  let n=0,retained=0
  for(const [person,daysAgo] of first){
   if(daysAgo<1)continue
   n++
   if(visitors.get(person)?.has(daysAgo-1))retained++
  }
  return rate(retained,n)
 }
 const count=event=>[...(features.get(event)??[])].filter(k=>visits.get(k)?.playing).length
 return {asOf:new Date(now).toISOString(),today,live:live.size,liveCampus:liveCampus.size,
  daily:[...byDay].map(([day,ids])=>({day,count:ids.size})),players:visitors.size,
  returning:[...visitors.values()].filter(days=>days.size>1).length,
  visits:views.length,joined,conversion:rate(joined,views.length),bounce:rate(views.length-joined,views.length),
  sessions:plays.length,campus:campus.size,solo:solo.size,earlyExit:rate(early,closed.length),
  average:closed.length?Math.round(closed.reduce((n,v)=>n+length(v),0)/closed.length):null,
  d1:retention(1),d7:retention(7),channels:breakdown('channel'),devices:breakdown('screen'),
  quests:jobs.map(j=>({name:j.title,starts:count('start-'+j.id),completed:count('complete-'+j.id),rate:nextDay('start-'+j.id)})),
  // Slots 0–2 belong to the retired games. Never attribute them to a new venue.
  games:venues.map(({name},i)=>({name,count:count('game-'+(i+3)),rate:nextDay('game-'+(i+3))})),
  shop:count('shop'),gear:catalog.map(g=>({name:g.name,count:count('buy-'+g.id)}))}
}
