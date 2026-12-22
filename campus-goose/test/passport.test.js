import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate} from 'node:timers/promises'
import {book,canWear,jobAction,jobs} from '../shared/jobs.js'
import {dayXP,extraCoins,extraStep,featuredStop,gameXP,levelAt,questXP,rewards,spotlightXP,stampXP,weeklyCoins} from '../shared/passport.js'
import {roundMs} from '../shared/arcade.js'
import {Room} from '../server/room.js'
import {openWallet} from '../server/progress.js'
import {classic} from '../src/rules.js'
import {arrival,stops} from '../src/spots.js'

const now=Date.parse('2026-12-18T16:00:00Z'),day=86400000
const at=i=>({...arrival(i),y:0})
const join=(room,n,wallet)=>room.join({wallet,send(){}},
 {token:String(n).repeat(32),name:'Birch'+n,jobs:1,traditions:1,look:classic},now)

test('a grounded honk earns one stamp, a featured bonus and one daily bonus',()=>{
 const q=book(now),i=featuredStop(q.day),spot=at(i)
 assert.equal(new Set(stops.map((_,n)=>featuredStop(q.day,n))).size,stops.length)
 for(const p of [{...spot,y:2},{...spot,x:spot.x+10.1}])jobAction(q,'honk',null,p,now)
 assert.equal(q.passport.xp,0)
 for(let n=0;n<2;n++)jobAction(q,'honk',null,spot,now)
 const xp=stampXP+spotlightXP+dayXP
 assert.equal(q.passport.xp,xp)
 assert.deepEqual(q.passport.stamps,[i])
 const later=now+stops.length*day,revisit=book(later,q)
 jobAction(revisit,'honk',null,spot,later)
 assert.equal(revisit.passport.xp,xp+spotlightXP+dayXP)
 assert.equal(revisit.passport.days,2)
 assert.deepEqual(revisit.passport.stamps,[i])
})

test('a quest awards XP at completion, without collecting stamps for its honks',()=>{
 const q=book(now)
 jobAction(q,'start',10,{},now)
 for(const step of jobs[10].steps){
  assert.equal(q.passport.xp,0)
  jobAction(q,'honk',null,{...step,y:0},now)
 }
 assert.deepEqual(q.passport.stamps,[])
 assert.equal(q.passport.xp,questXP+dayXP)
 assert.equal(q.coins,jobs[10].reward)
 assert.equal(jobAction(q,'start',10,{},now),undefined)
})

test('Buffalo midnight refreshes games, skipped days keep progress and seven active days pay once',()=>{
 const midnight=Date.parse('2026-03-09T04:00:00Z') // after the spring clock change
 let q=book(midnight-day)
 for(const offset of [-1,0,1,4,5,6,9]){
  const t=midnight+offset*day
  q=book(t,q)
  jobAction(q,'game',0,{},t)
  q=book(t,q)
  jobAction(q,'game',0,{},t)
  assert.deepEqual(q.passport.games,[0])
 }
 assert.equal(q.passport.days,7)
 assert.equal(q.passport.xp,7*(gameXP+dayXP))
 assert.equal(q.coins,weeklyCoins)
})

test('passport hats are free only after their threshold and post-crown levels reward coins',()=>{
 for(const {id,xp} of rewards){
  const q=book(now,{coins:2000,owned:[4],passport:{xp:xp-1}})
  assert.equal(canWear(q,id),false)
  assert.equal(jobAction(q,'buy',id,{},now),undefined)
  assert.equal(jobAction(q,'equip',id,{},now),undefined)
  jobAction(q,'game',2,{},now)
  assert.equal(jobAction(q,'equip',id,{},now).wear,true)
  assert.equal(book(now+day,q).hat,id)
  assert.equal(q.coins,2000)
  assert.ok(canWear(q,4))
 }
 const q=book(now,{passport:{xp:rewards.at(-1).xp+extraStep-1}})
 const before=levelAt(q.passport.xp).level
 jobAction(q,'game',1,{},now)
 assert.equal(levelAt(q.passport.xp).level,before+1)
 assert.equal(q.coins,extraCoins)
})

test('only a scored, finished round pays its player, once per venue per day',()=>{
 const room=new Room(),p=join(room,1),watcher=join(room,2),game=3
 room.receive(p,{type:'jobs',action:'game',id:game},now)
 room.receive(watcher,{type:'arcade',action:'visit',game},now)
 for(const [i,mode] of ['idle','quit','score','replay'].entries()){
  const t=now+i*(roundMs+5000)
  for(const action of ['visit','solo'])room.receive(p,{type:'arcade',action,game},t)
  const {start,state}=p.match
  room.flush(start)
  if(mode!=='idle')room.receive(p,{type:'honk'},start)
  room.flush(start+1500)
  assert.equal(state.scores[0],mode==='idle'?0:1)
  if(mode==='quit')room.receive(p,{type:'arcade',action:'leave'},start+1600)
  room.flush(start+roundMs)
  assert.equal(p.wallet.passport.xp,i<2?0:gameXP+dayXP)
  assert.equal(watcher.wallet.passport.xp,0)
 }
})

test('account stamp saves round-trip and stale writes leave the last committed passport intact',async()=>{
 let row
 const wallet=await openWallet(crypto.randomUUID(),null,async(op,params)=>{
  if(op==='read'||row)return []
  row=params.data
  return [row]
 })
 const room=new Room(),p=join(room,1,wallet)
 room.receive(p,{type:'honk'},now)
 assert.equal(p.wallet.passport.xp,0)
 await setImmediate()
 const restored=book(now,structuredClone(row))
 assert.deepEqual(restored.passport.stamps,[0])
 assert.deepEqual(restored.passport,p.wallet.passport)
 room.receive(p,{type:'travel',index:1},now+3000)
 room.receive(p,{type:'honk'},now+3100)
 await setImmediate()
 assert.equal(wallet.storage,'offline')
 assert.deepEqual(p.wallet.passport,restored.passport)
})

test('a duel grants XP for each actual scorer only',()=>{
 const room=new Room(),a=join(room,1),b=join(room,2)
 for(const p of [a,b]){
  for(const action of ['visit','queue'])room.receive(p,{type:'arcade',action,game:3},now)
 }
 const {start}=a.match
 room.flush(start)
 room.receive(b,{type:'honk'},start)
 room.flush(start+1500)
 room.flush(start+roundMs)
 assert.equal(a.wallet.passport.xp,0)
 assert.equal(b.wallet.passport.xp,gameXP+dayXP)
})

test('account stamps survive midnight while yesterday’s guest wallet expires',()=>{
 const earlier=now-day,data=book(earlier)
 jobAction(data,'honk',null,at(0),earlier)
 const room=new Room()
 const guest=join(room,1,{storage:'guest',data})
 const account=join(room,2,{storage:'account',data})
 assert.deepEqual(guest.wallet.passport,book(now).passport)
 assert.deepEqual(account.wallet.passport.stamps,[0])
 assert.equal(account.wallet.passport.today,false)
 assert.equal(account.wallet.passport.xp,data.passport.xp)
})
