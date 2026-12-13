import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/room.js'
import {classic} from '../src/rules.js'
import {advance,deal,freshBoard,lanes,play,ringTime,roundMs,tray,venues} from '../shared/arcade.js'

function join(room,i){
 const events=[]
 const socket={send:event=>events.push(structuredClone(event))}
 const p=room.join(socket,{token:String(i).padStart(32,'0'),name:'Goose '+i,look:classic},0)
 const tell=(type,fields={},now=0)=>room.receive(p,{type,...fields},now)
 const game=(action,fields={},now)=>tell('arcade',{action,...fields},now)
 return {events,p,tell,game}
}
test('bagels score once, peppers deduct points and stale turns expire',()=>{
 const s=freshBoard(),[a,b,c]=tray(4,0)
 for(const i of [-1,9,.5,null,'3'])play(0,4,s,1,i,0)
 play(0,4,s,-1,a,0)
 assert.equal(s.score,0)
 for(const i of [a,a,b])play(0,4,s,30,i,0)
 assert.equal(s.score,10)
 play(0,4,s,40,c,0)
 assert.equal(s.score,5)
 play(0,4,s,1200,tray(4,1)[0],0)
 play(0,4,s,roundMs,a,20)
 assert.equal(s.score,5)
})
test('lake awards each timed wave just once, through the last ring',()=>{
 const s=freshBoard()
 let i=0
 while(ringTime(i)<roundMs){
  play(1,7,s,ringTime(i)-100,lanes(7,i)[0],i)
  advance(1,7,s,ringTime(i))
  advance(1,7,s,ringTime(i))
  assert.equal(s.score,++i*10)
 }
 advance(1,7,s,50000)
 assert.equal(s.turn,i)
})
test('memory locks a mismatch briefly, then awards a deck bonus and redeals',()=>{
 const s=freshBoard(),cards=deal(22,0)
 const flip=(i,t)=>play(2,22,s,t,i,0)
 flip(0,0);flip(0,10);assert.equal(s.second,-1)
 flip(cards.findIndex(v=>v!==cards[0]),20);flip(cards.lastIndexOf(cards[0]),40)
 assert.equal(s.score,0)
 for(let i=0;i<6;i++){
  flip(cards.indexOf(i),700+i*300);flip(cards.lastIndexOf(i),710+i*300)
 }
 assert.equal(s.score,75)
 advance(2,22,s,2600)
 assert.equal(s.found,0);assert.equal(s.turn,1)
})
for(const [game,v] of venues.entries())test(v.name+' pairs two players and resolves an authoritative result',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2)
 for(const user of [a,b]){
  user.tell('travel',{index:v.spot})
  user.game('queue',{game})
 }
 const m=a.p.match
 assert.equal(m,b.p.match);assert(m);assert.equal(room.matches.waiting.size,0)
 assert.equal(a.events.find(e=>e.action==='start').seed,b.events.find(e=>e.action==='start').seed)
 const cell=game===0?tray(m.seed,0)[0]:game===1?lanes(m.seed,0)[0]:0
 const data={match:m.id,cell,turn:0,score:9999}
 a.game('input',data,m.start-1)
 a.game('input',{...data,match:0},m.start)
 assert.deepEqual(m.boards[1],freshBoard())
 a.game('input',data,m.start+10)
 if(game===2)a.game('input',{...data,cell:deal(m.seed,0).lastIndexOf(deal(m.seed,0)[0])},m.start+20)
 room.flush(m.start+1800)
 assert.equal(a.events.findLast(e=>e.action==='score').board.score,game===0?5:10)
 room.flush(m.start+roundMs)
 assert.equal(a.events.at(-1).action,'result')
 assert.equal(a.events.at(-1).other,b.events.at(-1).board.score)
 assert.equal(a.p.match,null);assert.equal(room.matches.active.size,0)
})
test('queues require the right venue, respect blocks, expire and clean up on exit',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2),c=join(room,3)
 for(const game of [-1,1,2,99,'0']){
  a.game('queue',{game});assert.equal(a.events.at(-1).action,'ended')
 }
 a.tell('block',{id:b.p.id,on:true})
 for(const player of [a,b,c])player.game('queue',{game:0},6000)
 assert.equal(a.p.match,c.p.match);assert(a.p.match)
 assert.equal(b.p.match,undefined)
 assert.deepEqual(room.matches.openings(a.p),[])
 room.leave(c.p,6200)
 assert.equal(a.events.at(-1).type,'left')
 assert(a.events.some(e=>e.action==='ended'&&e.reason.includes('opponent left')))
 room.flush(96000)
 assert.equal(room.matches.waiting.size,0)
 assert.equal(b.events.at(-1).action,'ended')
})
