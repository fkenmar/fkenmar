import {book,jobAction,canWear,cargo} from './jobs.js'
import {simulation} from './traffic.js'
import {voiceSamples,poopCooldownMs,droppingLifetimeMs,appearance,capacity,chatLimit,cleanText,playerName,radius,reasons,maxAltitude,spatialDistance} from '../src/rules.js'
import {Matches} from './matches.js'
import {limits,stops,arrival} from '../src/spots.js'

const closeBy=(a,b)=>spatialDistance(a,b)<=radius
const state=p=>({id:p.id,x:p.x,z:p.z,heading:p.heading,walk:p.walk,y:p.y})
function describe(p,viewer,now){
 // Replay at the original age, including a drop still in flight.
 const piles=viewer.muted.has(p.id)?[]:p.piles.filter(d=>now-d.time<droppingLifetimeMs)
  .map(({time,...d})=>({...d,age:now-time}))
 return {...state(p),name:p.name,look:p.look,cargo:cargo(p.wallet?.active),piles,...(p.founder?{founder:true}:{})}
}
const waitForPoop=(p,now)=>Math.max(0,(p.rates.poop?.[0]??-Infinity)+poopCooldownMs-now)
const related=(a,b)=>!a.blocks.has(b.id)&&!b.blocks.has(a.id)
function limited(p,key,count,period,now){
 const times=(p.rates[key]??=[]).filter(t=>now-t<period)
 p.rates[key]=times
 if(times.length>=count)return true
 times.push(now)
 return false
}
function place(p,index,now,slot=0){
 Object.assign(p,arrival(index,slot),{y:0,walk:0,lastMove:now,credit:2})
}
export class CampusRoom {
 players=new Map()
 dirty=new Set()
 sessions=new Map()
 matches=new Matches(this.players,related,this.dirty,(p,id,now)=>this.quest(p,'game',id,now))
 constructor(report,identify){this.report=report;this.identify=identify}
 land(p,index,now){
  const others=[...this.players.values()].filter(q=>q!==p)
  for(let slot=0;slot<capacity;slot++){
   place(p,index,now,slot)
   if(!others.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.2))break
  }
 }
 // A space makes these suffixes distinct from every registerable username.
 guestName(requested){
  const base=requested.slice(0,12).replace(/[\uD800-\uDBFF]$/,'').trim()||'Guest'
  const names=new Set([...this.players.values()].map(p=>p.name.toLowerCase()))
  for(let n=2;n<=capacity+2;n++){
   const name=base+' '+n
   if(!names.has(name.toLowerCase()))return name
  }
 }
 // A per-tab key is private. Other clients see only an opaque room ID.
 join(socket,msg,now=Date.now()){
  const {token}=msg
  // A signed-in account always plays under its username, whatever the client sent.
  let name=playerName(socket.username||msg.name)
  const look=appearance(msg.look)
  if(!name||!look||typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))return 'Check your name and outfit.'
  const id=this.identify(token)
  const sameAccount=q=>socket.username&&q.socket.username&&(
   socket.accountId&&q.socket.accountId?socket.accountId===q.socket.accountId:
    q.socket.username.toLowerCase()===socket.username.toLowerCase())
  const active=this.players.get(id)
  if(active&&!sameAccount(active))return 'duplicateTab'
  const replaced=[],rename=[]
  for(const q of this.players.values()){
   if(sameAccount(q)){replaced.push(q);continue}
   if(q.name.toLowerCase()!==name.toLowerCase())continue
   if(!socket.username){
    if(!msg.flexible)return 'That name is taken. Try another.'
    name=this.guestName(name)
    break
   }
   if(q.socket.username)return 'Could not confirm this account. Please sign in again.'
   rename.push(q)
  }
  if(this.players.size-replaced.length>=capacity)return 'Campus is full. Try again in a moment.'
  // A guest can predate a new claim. Preserve their position, voice and match.
  for(const guest of rename){
   guest.name=this.guestName(guest.name)
   for(const viewer of this.players.values())if(related(guest,viewer)){
    viewer.socket.send({type:'renamed',id:guest.id,name:guest.name})
   }
  }
  for(const q of replaced){
   q.socket.send({type:'rejected',text:'You joined from another tab or device.'})
   this.leave(q,now);q.socket.close?.()
  }
  const session=this.sessions.get(id)
  const saved=session?.until>now?session:null
  const p={socket,id,name,look,founder:socket.founder===true,voice:'off',piles:[],rates:saved?.rates??{},blocks:saved?.blocks??new Map(),muted:saved?.muted??new Set(),inbox:[]}
  if(saved&&msg.resume){
   Object.assign(p,saved.last,{walk:0,lastMove:now,credit:2})
  }else this.land(p,0,now)
  // Open tabs from the traffic and quests releases don't understand the
  // new match state. They can still explore, chat and finish their quests.
  p.oldGames=(msg.jobs===1||msg.traffic===1)&&msg.traditions!==1
  p.jobs=msg.jobs===1
  const sameOwner=saved&&saved.accountId===socket.accountId
  const previous=sameOwner?saved.wallet:null
  const data=socket.wallet?socket.wallet.data:previous
  p.wallet=book(now,data??{})
  if(socket.wallet?.storage==='guest'&&data?.day!==p.wallet.day)p.wallet=book(now)
  if(previous?.day===p.wallet.day&&msg.resume&&previous.done.length===p.wallet.done.length)p.wallet.active=previous.active
  if(!canWear(p.wallet,p.look.hat))p.look.hat=0
  if(p.jobs&&p.wallet.hat)p.look.hat=p.wallet.hat
  this.sessions.delete(id)
  const visible=[]
  for(const q of this.players.values())if(related(p,q)){
   q.socket.send({type:'here',peer:describe(p,q,now)})
   visible.push(describe(q,p,now))
  }
  p.traffic=msg.traffic===1
  if(p.traffic&&!this.traffic){
   this.traffic=simulation()
   this.lastTraffic=this.lastTrafficPacket=now
  }
  this.players.set(id,p)
  socket.send({type:'welcome',capacity,jobs:p.jobs?this.status(p,now):undefined,traffic:p.traffic?this.traffic.snapshot(p):undefined,games:this.matches.openings(p),self:describe(p,p,now),cooldown:waitForPoop(p,now),peers:visible,blocks:[...p.blocks],muted:[...p.muted]})
  return p
 }
 leave(p,now=Date.now()){
  if(this.players.get(p.id)!==p)return
  this.matches.leave(p)
  this.players.delete(p.id);this.dirty.delete(p)
  for(const q of this.players.values())if(related(p,q))q.socket.send({type:'left',id:p.id})
  this.sessions.set(p.id,{accountId:p.socket.accountId,wallet:p.wallet,last:state(p),until:now+600000,rates:p.rates,blocks:p.blocks,muted:p.muted})
  for(const [id,s] of this.sessions)if(s.until<now||this.sessions.size>500)this.sessions.delete(id)
 }
 status(p,now){
  return {type:'jobs',wallet:p.wallet,hat:p.look.hat,now,storage:p.socket.wallet?.storage??'session'}
 }
 outfit(p,look){
  p.look=look
  for(const q of this.players.values())if(p!==q&&related(p,q))q.socket.send({type:'outfit',id:p.id,look})
 }
 broadcastCargo(p,load){
  for(const q of this.players.values())if(p!==q&&related(p,q))q.socket.send({type:'cargo',id:p.id,load})
 }
 quest(p,action,id,now){
  if(!p.jobs||p.saving||p.match)return
  if(p.socket.wallet?.storage==='offline'){
   if(action!=='move')p.socket.send({...this.status(p,now),notice:'Wallet unavailable. Rejoin or try solo.'})
   return
  }
  const draft={...p.wallet}
  const result=jobAction(draft,action,id,p,now)
  if(draft.day!==p.wallet.day&&p.socket.wallet?.storage==='guest'){
   p.socket.wallet.storage='offline'
   p.wallet=book(now);p.look.hat=0
   this.outfit(p,p.look)
   return p.socket.send({...this.status(p,now),notice:'New day! Rejoin campus to start your guest wallet.'})
  }
  if(!result){
   if(['buy','equip','start','sync'].includes(action))p.socket.send(this.status(p,now))
   return
  }
  const commit=()=>{
   const before=cargo(p.wallet.active)
   Object.assign(p.wallet,draft)
   if(this.players.get(p.id)!==p)return
   if(result.wear)this.outfit(p,{...p.look,hat:draft.hat})
   const load=cargo(draft.active)
   if(before!==load)this.broadcastCargo(p,load)
   if(['start','complete','buy'].includes(result.event))p.socket.track?.(result.event,result.id)
   p.socket.send({...this.status(p,now),notice:result.notice,event:result.event,gain:result.gain})
  }
  if(!result.save||!p.socket.wallet?.save)return commit()
  p.saving=true
  p.socket.wallet.save(draft).then(commit).catch(()=>{
   if(this.players.get(p.id)!==p)return
   p.wallet.active=null
   p.socket.wallet.storage='offline'
   this.broadcastCargo(p,'')
   p.socket.send({...this.status(p,now),notice:'Could not save. Rejoin to refresh your wallet.'})
  }).finally(()=>{p.saving=false})
 }
 flush(now=Date.now()){
  this.matches.tick(now)
  for(const p of this.players.values())if(p.jobs&&(!p.checked||now-p.checked>=300)){
   p.checked=now
   if(p.wallet.active||!p.dayCheck||now-p.dayCheck>=15000){
    p.dayCheck=now
    this.quest(p,'move',null,now)
   }
  }
  // The room owns one simulation, even when geese aren't moving. Clients
  // that support traffic receive nearby vehicles at most four times a second.
  if(this.traffic){
   const players=[...this.players.values()]
   if(!players.some(p=>p.traffic))this.traffic=null
   else{
    this.traffic.advance(Math.max(0,Math.min(.4,(now-this.lastTraffic)/1000)),players)
    this.lastTraffic=now
    if(now-this.lastTrafficPacket>=250){
     this.lastTrafficPacket=now
     for(const p of players)if(p.traffic)p.socket.send({type:'traffic',state:this.traffic.snapshot(p)})
    }
   }
  }
  // A hidden tab may stop rendering midway through a stride.
  for(const p of this.players.values())if(p.walk&&now-p.lastMove>650){
   p.walk=0;this.dirty.add(p)
  }
  if(!this.dirty.size)return
  for(const q of this.players.values()){
   const changes=[]
   for(const p of this.dirty)if(q!==p&&related(p,q))changes.push(state(p))
   if(changes.length)q.socket.send({type:'tick',changes})
  }
  this.dirty.clear()
 }
 // The client subscribes on join and enables the mic separately. Retain timing only, never audio.
 audio(p,frame,now=Date.now()){
  if(this.players.get(p.id)!==p||p.voice!=='mic'||frame.length!==voiceSamples||limited(p,'voice',30,1000,now))return
  p.spokeAt=now
  for(const q of this.players.values()){
   if(p===q||q.voice==='off'||q.muted.has(p.id)||!related(p,q))continue
   const distance=spatialDistance(p,q)
   if(distance>=radius)continue
   // Bound listener bandwidth to the four closest active voices.
   let closer=0
   for(const r of this.players.values()){
    if(r===q||r===p||r.voice!=='mic'||!(now-r.spokeAt<200)||q.muted.has(r.id)||!related(q,r))continue
    const d=spatialDistance(r,q)
    if((d<distance||d===distance&&r.id<p.id)&&++closer>=4)break
   }
   if(closer<4)q.socket.audio?.(p.id,Math.min(1,(radius-distance)/(radius-2)),frame)
  }
 }
 receive(p,msg,now=Date.now()){
  if(this.players.get(p.id)!==p)return
  const say=text=>p.socket.send({type:'notice',text})
  const correct=()=>p.socket.send({type:'correct',state:state(p)})
  if(limited(p,'all',75,1000,now))return
  if(msg.type==='jobs'){
   if(limited(p,'jobs',6,3000,now)||!['start','cancel','buy','equip','sync'].includes(msg.action))return
   return this.quest(p,msg.action,msg.id,now)
  }
  if(msg.type==='arcade'){
   if(['visit','solo','queue'].includes(msg.action))this.quest(p,'travel',null,now)
   if(msg.action!=='leave'&&limited(p,'queue',10,5000,now))return p.socket.send({type:'arcade',action:'ended',reason:'Wait a few seconds before joining again.'})
   return this.matches.receive(p,msg,now)
  }
  if(p.match||this.matches.waiting.has(p)){
   if(msg.type==='travel')this.matches.leave(p)
   else if(msg.type==='move'&&p.match&&now<p.match.start)return correct()
  }
  switch(msg.type){
   case 'outfit':{
    const look=appearance(msg.look)
    if(!look||limited(p,'outfit',4,3000,now))return
    if(!canWear(p.wallet,look.hat))return
    this.outfit(p,look)
    if(look.hat<4&&p.wallet.hat&&!p.saving){
     p.wallet.hat=0
     if(p.socket.wallet?.save){
      p.saving=true
      p.socket.wallet.save(p.wallet).catch(()=>say('Outfit changed for this session only.')).finally(()=>{p.saving=false})
     }
    }
    return
   }
   case 'voice':
    if(['off','listen','mic'].includes(msg.mode)){
     p.voice=msg.mode
     if(p.voice!=='mic')delete p.spokeAt
    }
    return
   case 'move':{
    const {x,z,walk,heading}=msg
    if(![x,z,walk,heading].every(Number.isFinite)||walk<0||walk>1.5||Math.abs(heading)>Math.PI+.01)return
    // Bound motion to sprint speed, with a small credit for network jitter.
    // Only a known travel stop can make a large jump.
    // All geese can fly while exploring. Matches always use ground speed.
    const y=!p.match&&Number.isFinite(msg.y)?Math.min(maxAltitude,Math.max(0,msg.y)):0
    const fast=!p.match&&(p.y>.25||y>.25)
    const credit=Math.min(fast?5:3,p.credit+Math.max(0,now-p.lastMove)*(fast?.0165:.0086))
    const d=Math.hypot(x-p.x,z-p.z)
    if(x<limits[0]||x>limits[2]||z<limits[1]||z>limits[3]||d>credit)return correct()
    Object.assign(p,{x,z,y,walk,heading,credit:credit-d,lastMove:now})
    this.dirty.add(p)
    if(p.wallet.active)this.quest(p,'move',null,now)
    return
   }
   case 'travel':{
    if(Number.isInteger(msg.index)&&stops[msg.index]&&!limited(p,'travel',4,2000,now)){
     this.quest(p,'travel',null,now)
     this.land(p,msg.index,now)
     this.dirty.add(p)
    }
    return p.socket.send({type:'landed',state:state(p)})
   }
   case 'poop':{
    if(limited(p,'poop',1,poopCooldownMs,now)){
     return p.socket.send({type:'cooldown',remaining:waitForPoop(p,now)})
    }
    // The room chooses the origin and direction using the accepted player state.
    this.quest(p,'poop',null,now)
    const drop={id:p.id,x:p.x,z:p.z,heading:p.heading}
    if(p.y>0)Object.assign(drop,{y:p.y,walk:p.walk})
    p.piles=p.piles.filter(d=>now-d.time<droppingLifetimeMs)
    p.piles.push({...drop,time:now})
    for(const q of this.players.values()){
     if(related(p,q)&&!q.muted.has(p.id))q.socket.send({type:'poop',...drop})
    }
    return
   }
   case 'honk':
   case 'chat':{
    const chat=msg.type==='chat',text=cleanText(msg.text)
    if(chat&&(!text||text.length>chatLimit))return say('Use 1–140 characters.')
    if(limited(p,msg.type,chat?4:3,chat?5000:1800,now)){
     if(chat)say('Slow down a little. Try again soon.')
     return
    }
    if(!chat){this.matches.honk(p,now);this.quest(p,'honk',null,now)}
    for(const q of this.players.values()){
     if(!related(p,q)||q.muted.has(p.id)||!closeBy(p,q))continue
     if(!chat){if(q!==p)q.socket.send({type:'honk',id:p.id});continue}
     if(q!==p){
      q.inbox=q.inbox.filter(m=>now-m.time<90000).slice(-29)
      q.inbox.push({id:p.id,text,time:now})
     }
     q.socket.send({type:'chat',id:p.id,text})
    }
    return
   }
  }
  const q=this.players.get(msg.id)
  if(q===p||limited(p,'social',12,3000,now))return
  if(msg.type==='block'&&typeof msg.on==='boolean'){
   if(!msg.on&&!p.blocks.delete(msg.id))return
   if(msg.on&&q&&related(p,q)){
    if(p.match?.players.includes(q))this.matches.leave(p)
    p.blocks.set(q.id,q.name)
    p.socket.send({type:'left',id:q.id});q.socket.send({type:'left',id:p.id})
   }
   if(!msg.on&&q&&related(p,q)){
    p.socket.send({type:'here',peer:describe(q,p,now)});q.socket.send({type:'here',peer:describe(p,q,now)})
   }
   if(this.matches.waiting.size||this.matches.active.size)this.matches.announce()
   return p.socket.send({type:'blocks',blocks:[...p.blocks]})
  }
  if(!q||!related(p,q))return
  if(msg.type==='mute'&&typeof msg.on==='boolean'){
   if(msg.on)p.muted.add(q.id)
   else p.muted.delete(q.id)
   return p.socket.send({type:'muted',muted:[...p.muted]})
  }
  if(msg.type==='report'&&reasons.includes(msg.reason)){
   if(limited(p,'report',3,60000,now))return say('Please wait before reporting again.')
   const messages=p.inbox.filter(m=>m.id===q.id&&now-m.time<90000).slice(-5)
   try{
    this.report({date:new Date(now).toISOString(),from:p.id,id:q.id,name:q.name,reason:msg.reason,messages})
    say('Report saved for review.')
   }catch{say('Report could not be saved. Try again.')}
  }
 }
}
