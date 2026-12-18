import test from 'node:test'
import assert from 'node:assert/strict'
import {activity,monitor,validVisit,openWallet} from '../server/progress.js'
import {summarize} from '../server/summary.js'
import {createMetrics,sourceOf} from '../src/analytics.js'
import {Room} from '../server/room.js'
import {classic} from '../src/rules.js'
import {book} from '../shared/jobs.js'

const fresh=()=>({device:crypto.randomUUID(),id:crypto.randomUUID(),screen:'touch',channel:'ub'})
const now=Date.parse('2026-05-12T16:12:30Z'),day=86400000
const ago=(visit,event,start,end,ended=true)=>({
 ...activity(visit,event,ended,now-end),first_seen:new Date(now-start).toISOString()
})

test('only coarse channels, screen categories and pseudonyms enter analytics',async()=>{
 const v=fresh()
 assert(!validVisit({...v,channel:'https://www.buffalo.edu/?secret'}))
 assert.equal(sourceOf('https://www.buffalo.edu/welcome?secret=1'),'ub')
 assert.equal(sourceOf('https://notkenmar.dev'),'other')
 const events=[],m=monitor({...v,email:'test@example.edu',name:'Red',text:'private'},e=>events.push(e))
 m.track('start',2);m.track('start',2)
 await m.close()
 assert.deepEqual(events.map(e=>e.event),['campus','start-2','campus'])
 assert.equal(events[2].ended,true)
 const data=JSON.stringify(events)
 for(const s of [v.device,v.id,'test@example.edu','private','Red'])assert(!data.includes(s))
})
test('first launch, reconnect, guest return, retention cohorts, live counts and bounces',()=>{
 const a=fresh(),b=fresh(),c=fresh(),again={...a,id:crypto.randomUUID()},later={...a,id:crypto.randomUUID()}
 const rows=[
  ago(a,'view',7*day+8000,7*day+8000),ago(a,'campus',7*day,7*day-29000),
  ago(again,'view',6*day+4000,6*day+4000),ago(again,'solo',6*day,6*day-60000),
  ago(b,'view',500000,500000),ago(c,'view',5000,5000),
  ago(later,'view',189000,189000),ago(later,'campus',180000,4000,false),
  ago(later,'start-1',80000,80000),ago(later,'complete-1',50000,50000),ago(later,'buy-4',4000,4000)
 ]
 const d=summarize(rows,now)
 assert.deepEqual([d.players,d.returning,d.campus,d.solo,d.sessions,d.visits,d.bounce,d.conversion],[1,1,2,1,3,4,25,75])
 assert.equal(d.live,1);assert.equal(d.liveCampus,1);assert.equal(d.earlyExit,50)
 assert.equal(d.d1.rate,100);assert.equal(d.d7.rate,100)
 assert.equal(d.quests[1].completed,1);assert.equal(d.gear[0].count,1)
 assert.equal(summarize(rows,now+66000).live,0)
 assert.equal(summarize([],now).bounce,null)
 assert(!JSON.stringify(d).includes(rows[0].visitor))
})
test('a single room owns purchases, stale updates fail, unpaid gear cannot be injected',async()=>{
 const saved=[]
 const client=await openWallet(crypto.randomUUID(),null,async(path,opts)=>{
  if(!opts)return [{revision:1,data:{...book(now),coins:50}}]
  assert(path.includes('revision=eq.1'))
  saved.push(opts.body);return [opts.body]
 })
 const room=new Room(),sent=[]
 const p=room.join({wallet:client,send:m=>sent.push(m)},{name:'Oak',token:'0'.repeat(32),jobs:1,look:{...classic,hat:10}},now)
 assert.equal(p.look.hat,0)
 for(const id of [4,5])room.receive(p,{type:'jobs',action:'buy',id},now)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(saved.length,1);assert.equal(saved[0].data.coins,10)
 assert.equal(saved[0].data.active,undefined)
 assert.equal(sent.at(-1).hat,4)
 const stale=await openWallet(crypto.randomUUID(),null,async(path,opts)=>opts?[]:[{revision:1}])
 await assert.rejects(()=>stale.save(book(now)),/Wallet changed/)
})
test('disabled on previews and opted-out browsers',()=>{
 for(const page of [{location:{origin:'https://preview'}},{navigator:{globalPrivacyControl:true}},{localPlaytest:true}]){
  const m=createMetrics(page)
  assert.equal(m.visit,undefined)
  m.solo();m.feature('shop');m.leave()
 }
})
