import {venues,atVenue,advance,play,freshBoard,readyMs,roundMs} from './arcade.js'

const send=(p,event)=>p.socket.send({type:'arcade',...event})
export class Matches {
 constructor(players,related){
  this.players=players;this.related=related
  this.waiting=new Map()
  this.active=new Set()
  this.next=0
 }
 // Announce available games without exposing blocked players or account IDs.
 openings(viewer){
  const games=new Set()
  for(const [p,seat] of this.waiting)if(viewer!==p&&this.related(p,viewer))games.add(seat.game)
  return [...games]
 }
 announce(){
  for(const p of this.players.values())send(p,{action:'openings',games:this.openings(p)})
 }
 leave(p){
  if(this.waiting.delete(p))this.announce()
  const match=p.match
  if(!match)return
  this.active.delete(match)
  for(const q of match.players){
   q.match=null
   if(p!==q)send(q,{action:'ended',reason:'Your opponent left the game.'})
  }
 }
 receive(p,msg,now){
  if(msg.action==='leave'){this.leave(p);return}
  if(msg.action==='input'){
   const m=p.match
   if(!m||m.id!==msg.match)return
   const idx=m.players.indexOf(p)
   play(m.game,m.seed,m.boards[idx],now-m.start,msg.cell,msg.turn)
   m.changed=true
   return
  }
  if(msg.action!=='queue'||p.match||this.waiting.has(p))return
  const game=msg.game
  if(!Number.isInteger(game)||game<0||game>=venues.length||!atVenue(p,game)){
   send(p,{action:'ended',reason:'Travel to the game first.'});return
  }
  for(const [other,seat] of this.waiting){
   if(seat.game!==game||!this.related(p,other)||!atVenue(other,game))continue
   this.waiting.delete(other)
   const m={players:[p,other],boards:[freshBoard(),freshBoard()],game,id:++this.next,
    start:now+readyMs,seed:Math.floor(Math.random()*0xffffffff),sent:now}
   p.match=other.match=m;this.active.add(m)
   for(const q of m.players)send(q,{action:'start',game,match:m.id,seed:m.seed,opponent:(q===other?p:other).name,delay:readyMs})
   this.announce()
   return
  }
  this.waiting.set(p,{game,until:now+90000})
  send(p,{action:'waiting',game})
  this.announce()
 }
 tick(now){
  for(const [p,seat] of this.waiting)if(now>=seat.until){
   this.leave(p);send(p,{action:'ended',reason:'No match yet. You can try again or play solo.'})
  }
  for(const m of this.active){
   const elapsed=now-m.start,end=elapsed>=roundMs
   if(!end&&!m.changed&&now-m.sent<180)continue
   for(const board of m.boards)advance(m.game,m.seed,board,elapsed)
   m.players.forEach((p,i)=>{
    send(p,{action:end?'result':'score',match:m.id,elapsed,board:m.boards[i],other:m.boards[1-i].score})
    if(end)p.match=null
   })
   if(end)this.active.delete(m)
   m.sent=now;m.changed=false
  }
 }
}
