import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/room.js'
import {classic,capacity} from '../src/rules.js'
import {advance,freshGame,honkAt,hoops,landing,nest,readyMs,roundMs,venues} from '../shared/arcade.js'

function join(room,i){
 const events=[]
 const socket={send:event=>events.push(structuredClone(event))}
 const p=room.join(socket,{token:String(i).padStart(32,'0'),name:'Goose '+i,look:classic},0)
 const tell=(type,fields={},now=0)=>room.receive(p,{type,...fields},now)
 const game=(action,fields={},now)=>tell('arcade',{action,...fields},now)
 return {events,p,tell,game}
}
const point=(game,{x,z})=>({x:venues[game].x+x,z:venues[game].z+z,walk:1,heading:0})
const last=(guest,action)=>guest.events.findLast(e=>e.action===action)
function enter(guest,game,action){
 guest.game('visit',{game})
 if(action)guest.game(action,{game})
}
test('both players can shoot after the countdown and the ball resets between goals',()=>{
 for(const seat of [0,1]){
  const s=freshGame(0,2)
  const roster=[landing(0,0),landing(0,1)]
  roster[seat]=point(0,{x:0,z:seat?-2:2})
  roster[1-seat].x+=6
  honkAt(s,seat,roster[seat])
  assert.equal(s.event,0)
  advance(s,roster,0)
  honkAt(s,seat,landing(0,seat))
  assert.equal(s.event,0)
  honkAt(s,seat,roster[seat])
  assert.equal(s.kind,'kick')
  advance(s,roster,100)
  assert.ok(s.ball.h>0)
  for(let t=200;t<=1400;t+=100)advance(s,roster,t)
  assert.equal(s.kind,'goal')
  assert.equal(s.scores[seat],1)
  assert.equal(s.scores[1-seat],0)
  advance(s,roster,s.resetAt)
  assert.equal(s.kind,'reset')
  assert.equal(s.ball.z,0)
 }
})
test('dribbling moves the ball and a shot wide of the goal rebounds',()=>{
 const s=freshGame(0,1)
 advance(s,[point(0,{x:0,z:1})],100)
 assert.ok(s.ball.z<0)
 Object.assign(s.ball,{x:5,z:-12.9,vz:-9})
 advance(s,[landing(0,0)],200)
 assert.ok(s.ball.vz>0)
 assert.deepEqual(s.scores,[0])
 advance(s,[landing(0,0)],roundMs)
 assert.ok(s.done)
})
test('each goose swims through the course in order and the first finisher wins',()=>{
 const s=freshGame(1,2)
 let t=0
 for(const hoop of hoops)advance(s,[point(1,hoops.at(-1)),point(1,hoop)],t+=1500)
 assert.deepEqual(s.scores,[0,7])
 assert.ok(s.done)
})
test('goslings must follow their goose back to the nest and cannot be claimed twice',()=>{
 const s=freshGame(2,2),call=point(2,{x:0,z:-2}),home=point(2,nest)
 advance(s,[call,call],0)
 honkAt(s,1,call);honkAt(s,0,call)
 assert.ok(s.birds.some(b=>b.owner===1))
 assert.ok(!s.birds.some(b=>b.owner===0))
 advance(s,[home,call],300)
 assert.deepEqual(s.scores,[0,0])
 for(let t=400;t<2200;t+=100)advance(s,[home,home],t)
 const count=s.birds.filter(b=>b.home).length
 assert.ok(count>0)
 assert.deepEqual(s.scores,[0,count])
})
test('a late visitor sees a solo game, can cheer and cannot move the ball or award points',()=>{
 const room=new Room(),a=join(room,1)
 enter(a,0,'solo')
 const b=join(room,2)
 assert.equal(b.events[0].games[0],'live')
 enter(b,0)
 room.flush(readyMs)
 assert.equal(last(b,'state').seat,-1)
 assert.equal(last(b,'state').roster[0].id,a.p.id)
 b.game('solo',{game:0},readyMs)
 assert.ok(last(b,'ended'))
 b.game('input',{game:0,score:99},readyMs)
 b.tell('honk',{},readyMs)
 room.flush(readyMs+120)
 assert.equal(last(b,'state').state.event,0)
 assert.deepEqual(last(b,'state').state.scores,[0])
 b.game('leave',{},readyMs+120)
 a.tell('move',point(0,{x:0,z:2}),readyMs+150)
 a.tell('honk',{},readyMs+155)
 for(let t=200;t<=1600;t+=100)room.flush(readyMs+t)
 assert.equal(last(b,'state').state.scores[0],1)
 assert.deepEqual(last(a,'state').state,last(b,'state').state)
 room.flush(readyMs+3300)
 assert.equal(last(a,'arrive').seat,0)
 assert.equal(a.p.z,landing(0,0).z)
 room.flush(readyMs+roundMs)
 assert.deepEqual(last(b,'finish').scores,[1])
 assert.equal(last(b,'fields').games[0],'free')
 assert.equal(room.matches.active.size,0)
})
test('two racers, one spectator and an independent round on another field',()=>{
 const room=new Room(),[a,b,c,d]=[1,2,3,4].map(i=>join(room,i))
 enter(a,1,'queue')
 assert.equal(last(b,'fields').games[1],'open')
 enter(b,1,'queue')
 enter(c,1)
 enter(d,2,'solo')
 assert.equal(room.matches.active.size,2)
 room.flush(readyMs)
 assert.deepEqual([a,b,c,d].map(g=>last(g,'state').seat),[0,1,-1,0])
 assert.equal(last(c,'state').roster.length,2)
 for(let j=1;j<=3;j++){
  b.tell('move',point(1,{x:1,z:1-2*j}),readyMs+300*j)
  room.flush(readyMs+300*j)
 }
 assert.deepEqual(last(c,'state').state.scores,[0,1])
 assert.equal(last(d,'state').game,2)
 room.leave(a.p,readyMs+1000)
 assert.ok(last(c,'finish'))
 assert.equal(b.p.match,null)
 assert.equal(room.matches.active.size,1)
 d.tell('travel',{index:0},readyMs+1100)
 assert.equal(room.matches.active.size,0)
})
test('block settings hide the match and cancel play between blocked competitors',()=>{
 const room=new Room(),[a,b,c]=[1,2,3].map(i=>join(room,i))
 c.tell('block',{id:a.p.id,on:true})
 enter(a,0,'queue')
 enter(c,0,'queue')
 assert.ok(last(c,'ended'))
 enter(b,0,'queue')
 room.flush(readyMs)
 assert.equal(last(c,'fields').games[0],'busy')
 assert.equal(last(c,'state'),undefined)
 b.tell('block',{id:a.p.id,on:true},readyMs+100)
 assert.equal(room.matches.active.size,0)
 assert.equal(last(c,'finish'),undefined)
})
test('playing requires a visit and fields reopen after walking away or waiting too long',()=>{
 const room=new Room(),a=join(room,1)
 a.game('solo',{game:2})
 assert.ok(last(a,'ended'))
 enter(a,2,'queue')
 room.flush(90000)
 assert.equal(room.matches.waiting.size,0)
 a.game('solo',{game:2},90001)
 assert.ok(a.p.match)
 for(let j=1;j<=13;j++){
  const t=93000+300*j
  a.tell('move',point(2,{x:-2*j,z:4}),t)
  room.flush(t)
 }
 assert.equal(last(a,'finish').reason,'Left the playing area')
})
test('a full room can line the sidelines, cheer and see the same goal',()=>{
 const room=new Room()
 const [a,b,...crowd]=Array.from({length:capacity},(_,i)=>join(room,i+1))
 enter(a,0,'queue')
 enter(b,0,'queue')
 for(const guest of crowd)enter(guest,0)
 room.flush(readyMs)
 for(const {p} of crowd){
  assert.ok(crowd.every(g=>p===g.p||Math.hypot(g.p.x-p.x,g.p.z-p.z)>=1.3))
 }
 for(const guest of crowd)guest.tell('honk',{},readyMs)
 assert.equal(a.p.match.state.event,0)
 // The defender moves out of the path of the shot.
 b.tell('move',point(0,{x:2,z:-4}),readyMs+50)
 a.tell('move',point(0,{x:0,z:2}),readyMs+50)
 a.tell('honk',{},readyMs+100)
 for(let t=100;t<=1400;t+=100)room.flush(readyMs+t)
 for(const guest of crowd){
  const event=last(guest,'state')
  assert.equal(event.seat,-1)
  assert.deepEqual(event.state.scores,[1,0])
 }
})
