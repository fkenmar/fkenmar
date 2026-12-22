import {venues,atVenue,landing,advance,honkAt,freshGame,readyMs,roundMs,distanceTo} from './arcade.js'
import {capacity} from '../src/rules.js'

const send=(p,event)=>p.socket.send({type:'arcade',...event})
const ended=(p,reason)=>send(p,{action:'ended',reason})
export class Matches {
 constructor(players,related,dirty,scored){
  this.scored=scored
  this.players=players;this.related=related;this.dirty=dirty
  this.waiting=new Map();this.active=new Map();this.next=0
 }
 visible(p,m){return !p.oldGames&&m.players.every(q=>this.related(p,q))}
 openings(p){
  if(p.oldGames)return []
  return venues.map((_,i)=>{
   const m=this.active.get(i)
   if(m)return this.visible(p,m)?'live':'busy'
   for(const [q,w] of this.waiting)if(w.game===i&&p!==q)return this.related(p,q)?'open':'busy'
   return 'free'
  })
 }
 announce(){
  for(const p of this.players.values())send(p,{action:'fields',games:this.openings(p)})
 }
 place(p,game,seat,now){
  let spot=landing(game,seat)
  if(seat<0){
   const others=[...this.players.values()].filter(q=>q!==p)
   for(let slot=1;slot<capacity&&others.some(q=>distanceTo(q,spot)<1.3);slot++)spot=landing(game,seat,slot)
  }
  Object.assign(p,spot,{y:0,lastMove:now,credit:2})
  this.dirty.add(p)
  send(p,{action:'arrive',game,seat,x:p.x,z:p.z,heading:p.heading})
 }
 finish(m,reason){
  this.active.delete(m.game)
  for(const q of m.players)q.match=null
  for(const p of this.players.values())if(this.visible(p,m)){
   send(p,{action:'finish',game:m.game,id:m.id,reason,scores:m.state.scores})
  }
  this.announce()
 }
 leave(p){
  if(this.waiting.delete(p)){ended(p,'Search closed');this.announce()}
  if(p.match)this.finish(p.match,'Round closed')
 }
 honk(p,now){
  const m=p.match
  // A honk can arrive after the buzzer and before the next room tick.
  if(!m||now<m.start||now>=m.start+roundMs)return
  honkAt(m.state,m.players.indexOf(p),p)
 }
 receive(p,msg,now){
  if(p.oldGames)return ended(p,'Reload Campus Goose to play the new games.')
  if(msg.action==='leave'){this.leave(p);return}
  const game=msg.game
  if(!Number.isInteger(game)||game<0||game>=venues.length||p.match||this.waiting.has(p))return
  if(msg.action==='visit'){this.place(p,game,-1,now);return}
  if(!['solo','queue'].includes(msg.action))return
  if(!atVenue(p,game))return ended(p,'Visit the field first.')
  if(this.active.has(game))return ended(p,'A round is already running here.')
  const seat=[...this.waiting].find(([,w])=>w.game===game)?.[0]
  if(seat&&(!this.related(p,seat)||msg.action==='solo'))return ended(p,'This spot is taken.')
  if(!seat&&msg.action==='queue'){
   this.waiting.set(p,{game,until:now+90000})
   send(p,{action:'waiting',game})
   this.announce();return
  }
  if(seat)this.waiting.delete(seat)
  const players=seat?[seat,p]:[p]
  const m={players,game,id:++this.next,state:freshGame(game,players.length),start:now+readyMs,sent:0}
  this.active.set(game,m)
  players.forEach((q,i)=>{q.socket.track?.('game',game+3);q.match=m;this.place(q,game,i,now)})
  this.announce();this.publish(m,now)
 }
 publish(m,now){
  const {game,id,players,state}=m
  const roster=players.map(({id,name})=>({id,name}))
  for(const q of this.players.values()){
   if(distanceTo(q,venues[game])>95||!this.visible(q,m))continue
   send(q,{action:'state',game,id,roster,seat:players.indexOf(q),state})
  }
  m.sent=now
 }
 tick(now){
  for(const [p,w] of this.waiting)if(now>=w.until||!atVenue(p,w.game))this.leave(p)
  for(const m of this.active.values()){
   if(m.players.some(p=>!atVenue(p,m.game))){this.finish(m,'Left the playing area');continue}
   const before=m.state.event
   advance(m.state,m.players,now-m.start)
   if(m.state.done||now-m.sent>=95||before!==m.state.event)this.publish(m,now)
   if(m.state.done){
    this.finish(m)
    // A natural finish with a recorded point counts, including a timed
    // round. Leaving early, watching and idling never award progress.
    m.players.forEach((p,i)=>{if(m.state.scores[i]>0)this.scored?.(p,m.game,now)})
   }
  }
 }
}
