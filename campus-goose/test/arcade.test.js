import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/room.js'
import {classic,capacity} from '../src/rules.js'
import {advance,freshGame,honkAt,buoys,landing,counter,readyMs,roundMs,venues,sauces,tees,drums,beatLength,target,postWidth} from '../shared/arcade.js'

function join(room,i,extra={}){
 const events=[]
 const socket={send:event=>events.push(structuredClone(event))}
 const p=room.join(socket,{token:String(i).padStart(32,'0'),name:'Goose '+i,look:classic,traditions:1,...extra},0)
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
test('Oozefest serves after countdown, crosses the net and awards a missed return to the other side',()=>{
 const s=freshGame(0,2),players=[landing(0,0),landing(0,1)]
 honkAt(s,0,players[0])
 assert.equal(s.event,0)
 advance(s,players,0)
 honkAt(s,1,players[1])
 assert.equal(s.event,0)
 honkAt(s,0,players[0])
 assert.equal(s.kind,'serve')
 assert.equal(s.receiver,1)
 advance(s,players,1000)
 assert.ok(s.ball.h>2.7)
 honkAt(s,1,players[1])
 assert.equal(s.kind,'serve')
 advance(s,players,1700)
 honkAt(s,1,point(0,s.landing))
 assert.equal(s.kind,'return')
 assert.equal(s.receiver,0)
 advance(s,players,3800)
 assert.equal(s.kind,'point')
 assert.deepEqual(s.scores,[0,1])
 advance(s,players,s.resumeAt)
 assert.equal(s.receiver,1)
 assert.equal(s.phase,'serve')
})
test('the solo Oozefest returner can be beaten by running to every landing spot',()=>{
 const s=freshGame(0,1),a=landing(0,0)
 advance(s,[a],0)
 honkAt(s,0,a)
 for(let i=0;i<5;i++){
  advance(s,[a],s.launched+1850)
  assert.equal(s.receiver,0)
  const hit=point(0,s.landing)
  advance(s,[hit],s.launched+1800)
  honkAt(s,0,hit)
  assert.equal(s.scores[0],i+1)
 }
 assert.ok(s.done)
})
test('regatta pennants require a honk and the correct buoy, in order',()=>{
 const s=freshGame(1,2),a=point(1,buoys.at(-1))
 let t=0
 for(const buoy of buoys){
  const b=point(1,buoy)
  advance(s,[a,b],t+=1500)
  honkAt(s,0,a)
  honkAt(s,1,b)
  honkAt(s,1,b)
 }
 assert.deepEqual(s.scores,[0,7])
 assert.ok(s.done)
})
test('a wing order requires the right flavor and a return to the counter',()=>{
 const s=freshGame(2,1)
 let t=0
 for(let i=0;i<4;i++){
  const right=point(2,sauces[s.orders[0]])
  const wrong=point(2,sauces[(s.orders[0]+1)%3])
  advance(s,[wrong],t+=1000)
  honkAt(s,0,wrong)
  assert.equal(s.cargo[0],false)
  advance(s,[right],t+=1200)
  honkAt(s,0,right)
  assert.equal(s.cargo[0],true)
  assert.equal(s.scores[0],i)
  advance(s,[point(2,counter)],t+=4000)
  assert.equal(s.cargo[0],false)
  assert.equal(s.scores[0],i+1)
 }
 assert.ok(s.done)
})
test('each Bills kick uses its own tee and locks aim in flight, with no points before the uprights',()=>{
 const s=freshGame(3,2),players=tees.map(p=>point(3,p))
 advance(s,players,0)
 honkAt(s,0,players[1])
 assert.equal(s.shots[0],null)
 honkAt(s,0,players[0])
 advance(s,players,700)
 assert.ok(s.balls[0].h>3.4&&s.balls[0].z>-20)
 assert.equal(s.scores[0],0)
 assert(Math.abs(s.aim[1])>postWidth)
 honkAt(s,1,players[1])
 advance(s,players,1220)
 assert.equal(s.balls[0].z,-20)
 assert.ok(s.balls[0].h>3.4)
 assert.deepEqual(s.scores,[1,0])
 advance(s,players,1940)
 assert.deepEqual(s.scores,[1,0])
 assert.equal(s.kind,'miss')
 assert.equal(s.flying[0],false)
})
test('Homecoming Beat ignores early honks and wrong pads and permits one note per bar',()=>{
 const s=freshGame(4,2)
 for(let i=0;i<7;i++){
  advance(s,[],beatLength*i)
  const right=point(4,drums[s.pad]),wrong=point(4,drums[(s.pad+1)%4])
  honkAt(s,0,right)
  assert.equal(s.scores[0],i)
  advance(s,[right,wrong],beatLength*i+2400)
  honkAt(s,1,wrong)
  honkAt(s,0,right)
  advance(s,[right,wrong],beatLength*i+3100)
  honkAt(s,0,right)
  assert.deepEqual(s.scores,[i+1,0])
 }
 assert.ok(s.done)
})
test('all traditions close on timeout and cannot score after the clock runs out',()=>{
 for(const game of venues.keys()){
  const s=freshGame(game,1),p=landing(game,0)
  advance(s,[p],roundMs)
  honkAt(s,0,p)
  assert.ok(s.done)
  assert.deepEqual(s.scores,[0])
  assert.ok(target(game,1)>0)
 }
})
test('a late visitor sees a solo match, can cheer and cannot affect the score',()=>{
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
 a.tell('honk',{},readyMs+155)
 for(let t=200;t<=1500;t+=100)room.flush(readyMs+t)
 assert.equal(last(b,'state').state.phase,'flight')
 assert.ok(last(b,'state').state.ball.h>1)
 assert.deepEqual(last(a,'state').state,last(b,'state').state)
 room.flush(readyMs+roundMs)
 assert.deepEqual(last(b,'finish').scores,[0])
 assert.equal(last(b,'fields').games[0],'free')
 assert.equal(room.matches.active.size,0)
})
test('two racers, one spectator and an independent round at the wing festival',()=>{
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
 b.tell('honk',{},readyMs+935)
 room.flush(readyMs+1000)
 assert.deepEqual(last(c,'state').state.scores,[0,1])
 assert.equal(last(d,'state').game,2)
 room.leave(a.p,readyMs+1010)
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
test('a full room can line the sidelines, cheer and see the same point',()=>{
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
 a.tell('honk',{},readyMs+100)
 for(let t=100;t<=2300;t+=100)room.flush(readyMs+t)
 for(const guest of crowd){
  const event=last(guest,'state')
  assert.equal(event.seat,-1)
  assert.deepEqual(event.state.scores,[1,0])
 }
})
test('older tabs can explore but never receive an incompatible game schema',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2,{traditions:undefined,jobs:1,traffic:1})
 enter(a,0,'solo')
 enter(b,0)
 room.flush(readyMs)
 assert.match(last(b,'ended').reason,/Reload/)
 assert.equal(last(b,'state'),undefined)
 assert.equal(b.events.find(e=>e.type==='welcome').games.length,0)
})
test('metrics keep tradition IDs separate from the prior games',()=>{
 for(const game of venues.keys()){
  const room=new Room(),a=join(room,1),calls=[]
  a.p.socket.track=(...args)=>calls.push(args)
  enter(a,game,'solo')
  assert.deepEqual(calls,[['game',game+3]])
 }
})

test('all five duels score from their assigned seats with normal movement and publish the same point to bystanders',()=>{
 for(const [game,v] of venues.entries()){
  const room=new Room(),player=join(room,1),rival=join(room,2),fan=join(room,3)
  enter(player,game,'queue');enter(rival,game,'queue');enter(fan,game)
  const {p}=player
  let now=readyMs
  function tick(){
   room.flush(now)
   now+=210
  }
  // Use a 200 ms sprint step, including the normal swimming slowdown,
  // rather than assigning the final destination to the player object.
  function sprint(steps,dir=-1){
   for(let step=0;step<steps;step++){
    tick()
    const dz=dir*1.68*(game===1?.66:1)
    player.tell('move',{x:p.x,z:p.z+dz,walk:1,heading:0},now)
   }
  }
  tick()
  if(game===1)sprint(4)
  if(game===2)sprint(5)
  if(game===4){
   sprint(2)
   while(now<readyMs+2500)tick()
  }
  player.tell('honk',{},now)
  if(game===2)sprint(5,1)
  while(now<readyMs+5400)tick()
  for(const [guest,seat] of [[player,0],[rival,1],[fan,-1]]){
   const snapshot=last(guest,'state')
   assert.equal(snapshot.seat,seat,v.name)
   assert.deepEqual(snapshot.state.scores,[1,0],v.name)
   assert.equal(guest.events.some(e=>e.type==='correct'),false,v.name)
  }
  player.game('leave',{},now)
  assert.equal(last(fan,'fields').games[game],'free',v.name)
  assert.deepEqual(last(fan,'finish').scores,[1,0],v.name)
 }
})

test('the final regatta honk must arrive before the buzzer even between room ticks',()=>{
 const end=readyMs+roundMs
 for(const [time,points] of [[end-1,1],[end,0],[end+1,0]]){
  const room=new Room(),a=join(room,1)
  enter(a,1,'solo')
  for(let j=1;j<=3;j++){
   a.tell('move',point(1,{x:-1,z:1-2*j}),readyMs+300*j)
  }
  room.flush(end-45)
  a.tell('honk',{},time)
  room.flush(end+22)
  assert.deepEqual(last(a,'finish').scores,[points])
 }
})
