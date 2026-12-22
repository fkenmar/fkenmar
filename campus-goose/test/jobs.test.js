import test from 'node:test'
import assert from 'node:assert/strict'
import {book,campusDay,catalog,jobs,jobAction,offers,target,cargo} from '../shared/jobs.js'
import {classic,appearance} from '../src/rules.js'
import {Room} from '../server/room.js'
const start=Date.parse('2026-12-18T16:00:00Z')
const action=(q,a,id,p={},now=start)=>jobAction(q,a,id,p,now)
function finish(q,now){
 const job=jobs[q.active.id],coins=q.coins
 let result
 for(const goal of job.steps){
  assert.deepEqual(target(q),goal)
  const p={...goal,y:goal.action==='fly'?7:0}
  action(q,'move',null,{...p,x:goal.x+20},now)
  assert.deepEqual(target(q),goal)
  result=action(q,['fly','land'].includes(goal.action)?'move':goal.action,null,p,now)
 }
 assert.equal(q.active,null)
 assert.equal(q.coins,coins+job.reward)
 assert.equal(result.event,'complete')
 assert.equal(action(q,'start',job.id,{},now),undefined)
}
test('15 multi-stage jobs rotate, pay once and stop after three each Buffalo day',()=>{
 const seen=new Set()
 for(let d=0;d<35;d++){
  const now=start+d*86400000,q=book(now),list=offers(q.day)
  assert.equal(list.length,5)
  assert.equal(list[0].reward>=40,true)
  for(const job of list){
   seen.add(job.id)
   const single=book(now)
   action(single,'start',job.id,{},now)
   finish(single,now)
   action(q,'start',job.id,{},now)
   if(q.active)finish(q,now)
  }
  assert.equal(q.done.length,3)
  const balance=q.coins
  action(q,'sync',null,{},now+86400000)
  assert.equal(q.done.length,0)
  assert.equal(q.coins,balance)
 }
 assert.equal(seen.size,15)
 assert.equal(campusDay(Date.parse('2026-12-19T04:59:59Z')),'2026-12-18')
 assert.equal(campusDay(Date.parse('2026-07-19T04:00:00Z')),'2026-07-19')
})
test('land, fly, honk and poop are distinct, travel and failed chases do not pay',()=>{
 const q=book(start)
 action(q,'start',2)
 action(q,'move',null,{...target(q),y:0});assert.equal(q.active.index,0)
 action(q,'honk',null,{...target(q),y:0});assert.equal(cargo(q.active),'parcel')
 action(q,'move',null,{...target(q),y:2});assert.equal(q.active.index,1)
 action(q,'travel');assert.equal(q.active,null)
 action(q,'start',13)
 action(q,'move',null,{...target(q),y:0})
 action(q,'honk',null,{...target(q),y:0});assert.equal(q.active.index,1)
 action(q,'cancel')
 action(q,'start',14)
 action(q,'honk',null,{...target(q),y:0})
 assert.match(action(q,'move',null,{x:0,z:0},start+17000).notice,/Caught/)
 action(q,'start',14)
 action(q,'honk',null,{...target(q),y:0})
 assert.match(action(q,'move',null,{},start+130000).notice,/Time/)
 assert.equal(q.coins,0);assert.equal(q.done.length,0)
})
test('all 12 shop pieces cost coins once and leave free wardrobe choices intact',()=>{
 for(const {id,price} of catalog){
  const q=book(start)
  assert.ok(appearance({...classic,hat:id}))
  assert.equal(action(q,'equip',id),undefined)
  assert.equal(action(q,'buy',id),undefined)
  q.coins=price
  assert.equal(action(q,'buy',id).wear,true)
  assert.equal(action(q,'buy',id),undefined)
  assert.equal(q.coins,0)
  action(q,'equip',0);assert.equal(q.hat,0)
  action(q,'equip',id);assert.equal(q.hat,id)
  assert.equal(book(start+86400000,q).hat,id)
 }
 assert.equal(appearance({...classic,hat:21}),null)
})
test('room controls progress and paid outfits, including restores and watchers',()=>{
 const room=new Room(),events=[],other=[]
 const join=(n,list,options={})=>room.join({send:m=>list.push(m)},{token:String(n).repeat(32),name:'Bee'+n,jobs:1,look:{...classic,hat:9},...options},start)
 const p=join(1,events);join(2,other)
 assert.equal(p.look.hat,0)
 room.receive(p,{type:'outfit',look:{...classic,hat:12}},start)
 room.receive(p,{type:'jobs',action:'complete',id:10,coins:900},start)
 assert.equal(p.wallet.coins,0);assert.equal(p.look.hat,0)
 room.receive(p,{type:'jobs',action:'start',id:10},start)
 for(const [i,step] of jobs[10].steps.entries()){
  // Use a server fixture to hit the landmarks, not message coordinates.
  Object.assign(p,{x:step.x,z:step.z})
  room.receive(p,{type:'honk'},start+i*3000)
 }
 assert.equal(p.wallet.coins,40)
 room.receive(p,{type:'jobs',action:'buy',id:4},start+9000)
 assert.equal(p.wallet.coins,0);assert.equal(p.look.hat,4)
 assert.ok(other.some(m=>m.type==='outfit'&&m.look.hat===4))
 assert.ok(!JSON.stringify([other[0].peers,...other.slice(1)]).includes('wallet'))
 room.leave(p,start+9100)
 const again=join(1,events,{resume:true})
 assert.deepEqual(again.wallet.done,[10]);assert.deepEqual(again.wallet.owned,[4])
})
