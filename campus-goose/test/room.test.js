import {monitor} from '../server/progress.js'
import {campusCount,stops,onCampus,limits} from '../src/spots.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {WebSocket} from 'ws'
import {Room} from '../server/room.js'
import {attach} from '../server/socket.js'
import {capacity,classic,radius} from '../src/rules.js'

const hello=i=>({type:'join',token:i.toString(16).padStart(32,'0'),name:'Duck '+i,look:classic})
const move=p=>({type:'move',x:p.x,z:p.z,heading:1.8,walk:.25})
function join(room,i,time=0,extra={}){
 const events=[]
 const player=room.join({send:msg=>events.push(msg)},{...hello(i),...extra},time)
 return {events,player,of:type=>events.filter(e=>e.type===type)}
}
test('normalize names, constrain outfits, keep guest keys private',()=>{
 const room=new Room()
 const a=join(room,1,0,{name:'  Maple  '})
 assert.equal(a.player.name,'Maple')
 for(const name of ['','  ','<script>','01234567890123456','maPle']){
  assert.equal(typeof join(room,2,0,{name}).player,'string')
 }
 assert.equal(typeof join(room,2,0,{look:{...classic,scarf:100}}).player,'string')
 const b=join(room,2)
 assert.equal(room.players.size,2)
 assert(!JSON.stringify(a.events).includes(hello(2).token))
 assert(!JSON.stringify(b.events).includes(hello(1).token))
})

test('a chat and honk reach exactly the 20 m boundary, never beyond it',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2),c=join(room,3)
 Object.assign(b.player,{x:a.player.x+radius,z:a.player.z})
 Object.assign(c.player,{x:b.player.x+.001,z:b.player.z})
 room.receive(a.player,{type:'chat',text:'  Hello!\n everyone. ',id:c.player.id},100)
 room.receive(a.player,{type:'honk'},200)
 assert.deepEqual(b.of('chat'),[{type:'chat',text:'Hello! everyone.',id:a.player.id}])
 assert.equal(b.of('honk').length,1)
 assert.equal(c.of('honk').length+c.of('chat').length,0)
})
test('bad moves, duplicate updates, unsupported travel and chat spam',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 const x=a.player.x
 for(const invalid of [NaN,Infinity,x+18])room.receive(a.player,{...move(a.player),x:invalid},10)
 room.receive(a.player,{type:'travel',index:100},10)
 assert.equal(a.player.x,x)
 for(let i=1;i<=2;i++)room.receive(a.player,{...move(a.player),x:x+.4*i},80*i)
 room.flush();room.flush()
 assert.equal(b.of('tick').length,1)
 assert.equal(b.of('tick')[0].changes[0].x,x+.8)
 for(const text of ['','x'.repeat(141),null,{}])room.receive(a.player,{type:'chat',text},1000)
 for(let i=0;i<6;i++)room.receive(a.player,{type:'chat',text:'honk'},1000+i)
 assert.equal(b.of('chat').length,4)
 room.receive(a.player,{type:'chat',text:'hello'},7000)
 assert.equal(b.of('chat').length,5)
})

test('muting is one way, blocking survives reconnect in both directions',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 const chat={type:'chat',text:'hello'}
 room.receive(b.player,{type:'mute',on:true,id:a.player.id},10)
 room.receive(a.player,chat,15)
 room.receive(b.player,chat,25)
 assert.equal(a.of('chat').length,2);assert.equal(b.of('chat').length,1)
 room.receive(b.player,{type:'block',on:true,id:a.player.id},30)
 assert.equal(a.of('left').length,1)
 room.leave(b.player,90)
 const c=join(room,2,120,{resume:true})
 assert.deepEqual(c.of('welcome')[0].peers,[])
 assert.equal(a.of('here').length,1)
 room.receive(c.player,chat,150)
 room.receive(c.player,move(c.player),180)
 room.flush()
 assert.equal(a.of('chat').length,2)
 assert.equal(a.of('tick').length,0)
 room.receive(c.player,{type:'block',on:false,id:a.player.id},200)
 assert.equal(a.of('here').length,2)
})
test('only reported messages from the selected sender and last 90 seconds are saved',()=>{
 const reports=[],room=new Room(report=>reports.push(report))
 const a=join(room,1),b=join(room,2),c=join(room,3)
 const send=(p,text,t)=>room.receive(p,{type:'chat',text},t)
 send(a.player,'expired',10)
 send(c.player,'unrelated',90000)
 send(a.player,'recent',99000)
 assert.equal(reports.length,0)
 room.receive(b.player,{type:'report',reason:'Spam',id:a.player.id,messages:['fake']},100000)
 assert.equal(reports.length,1)
 assert.deepEqual(reports[0].messages.map(m=>m.text),['recent'])
})

test('full room over real WebSockets, shared traffic, motion fan-out and player limit',{timeout:15000},async()=>{
 const server=createServer()
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const activity=[]
 const {room,stop}=attach(server,{monitor:visit=>monitor(visit,row=>activity.push(row))})
 const origin='http://127.0.0.1:'+server.address().port
 async function connect(i){
  const socket=new WebSocket(origin.replace('http:','ws:')+'/api/flock',{origin})
  const events=[]
  socket.on('message',data=>events.push(JSON.parse(data)))
  await once(socket,'open')
  const visit={device:crypto.randomUUID(),id:crypto.randomUUID(),screen:'desktop',channel:'direct'}
  socket.send(JSON.stringify({...hello(i),traffic:1,visit}))
  await once(socket,'message')
  return {socket,events}
 }
 try{
  const users=await Promise.all(Array.from({length:capacity},(_,i)=>connect(i)))
  assert.equal(room.players.size,50)
  assert(users.every(u=>u.events[0].type==='welcome'&&u.events[0].capacity===50))
  assert.equal(new Set(users.map(p=>JSON.stringify([p.events[0].self.x,p.events[0].self.z]))).size,capacity)
  const overflow=await connect(capacity)
  assert.equal(overflow.events[0].type,'rejected')
  assert.match(overflow.events[0].text,/campus is full/i)
  const joined=activity.filter(row=>row.event==='campus'&&!row.ended)
  assert.equal(joined.length,capacity,'Only accepted joins should count')
  assert.equal(new Set(joined.map(row=>row.visitor)).size,capacity)
  for(const {socket,events} of users){
   const p=events[0].self
   socket.send(JSON.stringify({...move(p),z:p.z-.2}))
  }
  for(const {socket,events} of users){
   const seen=new Set()
   while(seen.size<capacity-1){
    for(const event of events)if(event.type==='tick')for(const m of event.changes)seen.add(m.id)
    if(seen.size<capacity-1)await once(socket,'message')
   }
   assert(!seen.has(events[0].self.id))
  }
  // All 50 players are near Student Union. Compare the same bus on
  // a shared tick after everyone has joined, regardless of join order.
  const since=Math.max(...users.map(u=>u.events[0].traffic[0]))
  const snapshots=await Promise.all(users.map(async({socket,events})=>{
   const latest=()=>events.find(e=>e.type==='traffic'&&e.state[0]>since)
   while(!latest())await once(socket,'message')
   return latest().state.slice(0,4)
  }))
  assert.equal(snapshots[0][1],0)
  assert.ok(snapshots[0][2]>users[0].events[0].traffic[2])
  for(const state of snapshots)assert.deepEqual(state,snapshots[0])
 }finally{stop();server.close()}
})

test('group travel gives each goose a clear spot and idle peers stop walking',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 for(const p of [a,b])room.receive(p.player,{type:'travel',index:5},500)
 assert.equal(a.of('landed').length,1)
 assert.equal(b.of('landed').length,1)
 assert(Math.hypot(a.player.x-b.player.x,a.player.z-b.player.z)>1.2)
 room.receive(a.player,move(a.player),600)
 room.flush(700)
 assert.equal(b.of('tick')[0].changes[0].walk,.25)
 room.flush(1400)
 assert.equal(b.of('tick')[1].changes[0].walk,0)
})

test('droppings use accepted coordinates, respect mute/block and expire for new arrivals',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2),c=join(room,3),d=join(room,4)
 const id=a.player.id
 room.receive(c.player,{type:'mute',id,on:true},10)
 room.receive(d.player,{type:'block',id,on:true},10)
 const action={type:'poop',id:'made-up',x:900,z:53,heading:7}
 room.receive(a.player,action,100)
 room.receive(a.player,action,110)
 const {x,z,heading}=a.player
 assert.deepEqual(b.of('poop'),[{type:'poop',id,x,z,heading}])
 assert.deepEqual(a.of('poop'),b.of('poop'))
 assert.equal(c.of('poop').length+d.of('poop').length,0)
 assert.equal(a.of('cooldown')[0].remaining,3990)
 const history=time=>join(room,time,time).of('welcome')[0].peers.find(q=>q.id===id).piles
 assert.deepEqual(history(600),[{id,x,z,heading,age:500}])
 room.receive(a.player,action,4100)
 assert.equal(b.of('poop').length,2)
 assert.equal(history(30100).length,1)
 assert.equal(history(34100).length,0)
 room.leave(a.player,34200)
 const newA=join(room,1,34300,{resume:true})
 assert.equal(newA.of('welcome')[0].cooldown,0)
})

test('flight drops take altitude and speed from accepted movement and replay midair',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 const owner=a.player
 room.receive(owner,{...move(owner),y:17,walk:1},100)
 room.receive(owner,{type:'poop',y:27,walk:0},120)
 const [drop]=b.of('poop')
 assert.equal(drop.y,17)
 assert.equal(drop.walk,1)
 assert.deepEqual(a.of('poop'),[drop])
 const late=join(room,3,820).of('welcome')[0].peers.find(q=>q.id===owner.id)
 const {type,...origin}=drop
 assert.deepEqual(late.piles,[{...origin,age:700}])
 room.receive(owner,{type:'travel',index:2},930)
 room.receive(owner,{type:'poop',y:27},4300)
 assert.equal(b.of('poop')[1].y,undefined)
})

test('friends travel to Amherst, walk together and stay within the larger map',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 for(let index=campusCount;index<stops.length;index++){
  const now=index*3000
  for(const p of [a,b])room.receive(p.player,{type:'travel',index},now)
  const [,x,z]=stops[index]
  assert(!onCampus(a.player.x,a.player.z))
  assert.equal(a.player.x,x)
  assert.equal(a.player.z,z)
  room.receive(a.player,{...move(a.player),x:x+1},now+200)
  room.flush(now+260)
  assert.equal(b.of('tick').at(-1).changes.find(p=>p.id===a.player.id).x,x+1)
  room.receive(a.player,{type:'chat',text:'Nearby'},now+300)
  assert.equal(b.of('chat').length,index-campusCount+1)
 }
 Object.assign(a.player,{x:limits[0]})
 room.receive(a.player,{...move(a.player),x:limits[0]-.1},90000)
 assert.equal(a.player.x,limits[0])
})

test('guest altitude reaches peers, survives reconnect and resets on travel',()=>{
 const room=new Room()
 const a=join(room,1),b=join(room,2)
 room.receive(a.player,{...move(a.player),y:8},200)
 room.flush(250)
 assert.equal(b.of('tick')[0].changes[0].y,8)
 const c=join(room,3,300)
 assert.equal(c.of('welcome')[0].peers.find(p=>p.id===a.player.id).y,8)
 room.leave(a.player,400)
 const resumed=join(room,1,500,{resume:true})
 assert.equal(resumed.of('welcome')[0].self.y,8)
 assert.equal(resumed.of('welcome')[0].self.founder,undefined)
 room.receive(resumed.player,{type:'travel',index:campusCount},600)
 assert.equal(resumed.of('landed')[0].state.y,0)
 room.flush(700)
 assert.equal(b.of('tick').at(-1).changes[0].y,0)
})

test('nearby players share moving traffic, including on idle ticks and late joins',()=>{
 const room=new Room()
 const a=join(room,1,0,{traffic:1}),old=join(room,2)
 const initial=a.of('welcome')[0].traffic
 assert.ok(initial.length>4&&initial.length<1+room.traffic.vehicles.length*3)
 room.flush(160)
 assert.equal(a.of('traffic').length,0)
 room.flush(300)
 const b=join(room,3,300,{traffic:1})
 const state=a.of('traffic')[0].state
 assert.deepEqual(state,b.of('welcome')[0].traffic)
 assert.notEqual(initial[2],state[2])
 room.flush(600)
 assert.deepEqual(a.of('traffic')[1],b.of('traffic')[0])
 assert.equal(old.of('traffic').length,0)
 room.leave(a.player,650);room.leave(b.player,650)
 room.flush(700)
 assert.equal(room.traffic,null)
})
