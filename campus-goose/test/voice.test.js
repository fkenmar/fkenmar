import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Room} from '../server/room.js'
import {classic,voiceSamples,radius} from '../src/rules.js'

function join(room,i){
 const events=[],heard=[]
 const socket={send:event=>events.push(structuredClone(event)),audio:(id,gain)=>heard.push({id,gain})}
 const p=room.join(socket,{token:String(i).padStart(32,'0'),name:'Goose '+i,look:classic},0)
 const tell=(type,fields={},now=0)=>room.receive(p,{type,...fields},now)
 const voice=mode=>tell('voice',{mode})
 return {events,heard,p,tell,voice}
}
const frame=Buffer.alloc(voiceSamples)
test('voice requires a live sender and a subscribed listener and attenuates to zero at the edge',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2)
 const speak=()=>room.audio(a.p,frame,5)
 a.voice('mic');speak();a.voice('listen');b.voice('listen');speak()
 assert.equal(b.heard.length,0)
 a.voice('mic');speak()
 assert.equal(b.heard.at(-1).gain,1)
 Object.assign(b.p,{x:a.p.x+11,z:a.p.z})
 speak();assert.equal(b.heard.at(-1).gain,.5)
 b.p.x=a.p.x+radius;speak();b.p.x+=1;speak()
 b.tell('mute',{id:a.p.id,on:true});speak()
 b.tell('mute',{id:a.p.id,on:false});b.voice('off');speak()
 b.voice('mic');a.tell('block',{id:b.p.id,on:true});speak()
 assert.equal(b.heard.length,2)
 assert.equal(a.heard.length,0)
})
test('audio is bounded, ignored after leaving, and disabled on rejoin',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2)
 a.voice('mic');b.voice('listen')
 room.audio(a.p,Buffer.alloc(20),0)
 for(let i=0;i<40;i++)room.audio(a.p,frame,i)
 assert.equal(b.heard.length,30)
 room.leave(a.p,2000)
 room.audio(a.p,frame,2500)
 const rejoin=join(room,1)
 assert.equal(rejoin.p.voice,'off')
 room.audio(rejoin.p,frame,3000)
 assert.equal(b.heard.length,30)
})
test('the nearest four active speakers take priority in a busy crowd',()=>{
 const room=new Room(),listener=join(room,1)
 listener.voice('listen')
 const group=Array.from({length:6},(_,i)=>join(room,i+2))
 group.forEach(({p,voice},i)=>{
  Object.assign(p,{x:listener.p.x+i+1,z:listener.p.z})
  voice('mic');room.audio(p,frame,10)
 })
 assert.deepEqual(listener.heard.map(h=>h.id),group.slice(0,4).map(g=>g.p.id))
 room.audio(group[5].p,frame,400)
 assert.equal(listener.heard.at(-1).id,group[5].p.id)
})

test('altitude affects proximity for voice, honks and text',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2)
 a.voice('mic');b.voice('listen')
 const call=(y,time)=>{
  a.tell('move',{x:a.p.x,z:a.p.z,heading:0,walk:0,y},time)
  a.tell('chat',{text:'Hello'},time)
  a.tell('honk',{},time)
  room.audio(a.p,frame,time)
 }
 call(22,100)
 assert.equal(b.heard.length,0)
 assert.ok(!b.events.some(e=>['chat','honk'].includes(e.type)))
 call(10,300)
 assert.equal(b.heard.length,1)
 assert.ok(b.heard[0].gain<.6)
 assert.ok(b.events.some(e=>e.type==='chat')&&b.events.some(e=>e.type==='honk'))
})
