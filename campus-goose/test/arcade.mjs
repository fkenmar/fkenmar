import {holdFrames,ready} from './frames.mjs'
// Play and spectate in the normal 3D scene using two separate browser sessions.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {venues} from '../shared/arcade.js'
const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{polling:70})
const click=(p,id)=>p.locator('#'+id).evaluate(b=>b.click())
const step=p=>p.evaluate(()=>window.step(window.ts=(window.ts??performance.now())+205))
const shot=(p,name)=>p.screenshot({path:'/tmp/park-'+name+'.jpg',quality:94})
async function join(name,mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:762},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(30000)
 p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,170))})
 await p.addInitScript(holdFrames)
 await p.addInitScript(()=>{
  const Socket=window.WebSocket
  window.WebSocket=class extends Socket{
   constructor(...args){
    super(...args)
    window.roundLog=[]
    this.addEventListener('message',({data})=>{
     if(typeof data!=='string')return
     const e=JSON.parse(data)
     if(e.action==='state'){
      window.round=e
      if(window.roundLog.at(-1)?.id!==e.id||window.roundLog.at(-1)?.state.event!==e.state.event)window.roundLog.push(e)
     }
     if(e.action==='finish'&&window.round?.id===e.id)window.round=null
     if(e.action==='arrive')window.place=e
    })
   }
  }
 })
 await p.goto(url)
 await ready(p)
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('#nickname').fill(name)
 await click(p,'join')
 await wait(p,()=>!document.getElementById('multiplayer').hidden)
 assert.equal(await p.textContent('#voiceButton'),'Mic off')
 await step(p)
 return p
}
async function visit(p,i){
 await click(p,'gamesButton')
 await click(p,'venue'+i)
 await wait(p,i=>window.place?.game===i&&window.place.seat===-1,i)
 await step(p)
}
const live=(p,i)=>wait(p,i=>window.round?.game===i&&window.round.state.elapsed>0,i)
// Leave the room enough wall time for the distance covered by each
// simulated frame. Inputs still travel over the normal multiplayer socket.
async function sprint(p,key,steps){
 await p.keyboard.down('Shift')
 await p.keyboard.down(key)
 for(let i=0;i<steps;i++){
  await p.waitForTimeout(210)
  await step(p)
 }
 await p.keyboard.up(key)
 await p.keyboard.up('Shift')
}
async function endRound(player,viewer){
 await click(player,'stopPlay')
 await wait(player,()=>!window.round)
 await wait(viewer,()=>!window.round)
 await step(player);await step(viewer)
}
async function tap(p,id){
 const r=await p.locator('#'+id).boundingBox()
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
}
try{
 const a=await join('Maple'),b=await join('Clover',true)
 await step(a);await step(b)
 await shot(a,'campus')
 await a.keyboard.press('g')
 assert.deepEqual(await a.locator('.gameList strong').allTextContents(),venues.map(v=>v.name))
 await shot(a,'games')
 await click(a,'exitArcade')
 await visit(a,0)
 await shot(a,'field')
 await click(a,'practice')
 await live(a,0);await step(a)
 assert.equal(await a.locator('dialog[open]').count(),0)
 assert.match(await a.textContent('#arcadeObjective'),/Honk to serve/)
 await shot(a,'oozefest')
 // The live map pin is a shortcut to the existing round, even on a phone.
 await tap(b,'mapButton')
 await wait(b,()=>document.getElementById('map').dataset.live==='0')
 const pin=await b.evaluate(()=>{
  const map=document.getElementById('map'),r=map.getBoundingClientRect()
  const data=map.getContext('2d').getImageData(0,0,map.width,map.height).data
  for(let i=0;i<data.length;i+=4)if(data[i]===198&&data[i+1]===34&&data[i+2]===68)
   return [r.x+i/4%map.width*r.width/map.width,r.y+Math.floor(i/4/map.width)*r.height/map.height]
 })
 assert.ok(pin,'Missing live game marker')
 await b.touchscreen.tap(...pin)
 await wait(b,()=>window.place?.game===0)
 await live(b,0);await step(b)
 assert.equal(await b.getAttribute('#fieldScore','data-mode'),'watching')
 await shot(b,'watch')
 await click(b,'stopPlay')
 await step(b)
 assert.equal(await b.getAttribute('#fieldScore','data-mode'),'nearby')
 await shot(b,'nearby')
 await tap(b,'watchHere');await step(b)
 assert.equal(await b.getAttribute('#fieldScore','data-mode'),'watching')
 await a.keyboard.press('Space')
 await wait(b,()=>window.roundLog.some(e=>e.game===0&&e.state.kind==='serve'&&e.state.phase==='flight'))
 await step(b)
 await wait(b,()=>window.round?.state.kind==='miss')
 assert.equal(await b.evaluate(()=>window.round.state.hits),2)
 console.log('Oozefest served, crossed the net, and returned in front of a mobile spectator.')
 await endRound(a,b)

 await visit(b,1);await shot(b,'lake-visit')
 await tap(b,'duel')
 await wait(b,()=>!document.getElementById('fieldWaiting').hidden)
 await visit(a,1);await click(a,'duel')
 await live(a,1);await live(b,1)
 await step(a);await step(b)
 assert.equal(await a.textContent('#player0'),'Clover')
 await shot(a,'regatta');await shot(b,'regatta-mobile')
 // The two racers prove that taking a pennant updates both scoreboards.
 await sprint(a,'w',4)
 await a.keyboard.press('Space')
 await wait(b,()=>window.round?.state.scores[1]===1)
 await step(b)
 assert.equal(await b.textContent('#score1'),'1')
 for(let i=0;i<4;i++)await tap(b,'beep')
 assert.equal(await b.evaluate(()=>visualViewport.scale),1)
 await endRound(b,a)
 console.log('Both boats raced in Lake LaSalle, one took a pennant, and rapid touch honks preserved the zoom level.')

 await visit(a,2);await click(a,'practice')
 await live(a,2);await step(a)
 assert.match(await a.textContent('#arcadeObjective'),/Hot/)
 await visit(b,2);await live(b,2);await step(b)
 await shot(a,'wing-fest')
 await sprint(a,'w',5)
 await a.keyboard.press('Space')
 await wait(b,()=>window.round?.state.cargo[0]===true)
 await step(b);await shot(b,'wings')
 await sprint(a,'s',5)
 await wait(b,()=>window.round?.state.scores[0]===1)
 await step(b)
 assert.equal(await b.textContent('#score0'),'1')
 await endRound(a,b)
 console.log('A goose picked up Hot wings and returned them to the counter. The sideline guest saw the delivery.')

 await visit(b,3);await tap(b,'practice')
 await live(b,3);await step(b)
 assert.equal(await b.getAttribute('#gameMeter','data-kind'),'kick')
 assert.ok(await b.isVisible('#gameMeter'))
 await visit(a,3);await live(a,3);await step(a)
 await shot(b,'kickoff-mobile')
 // Time the mobile honk in the page, avoiding a round trip to the test
 // driver during the short interval when the marker is between the posts.
 await wait(b,()=>{
  const s=window.round?.state
  if(!s||s.game!==3||Math.abs(s.aim[0])>1.5)return false
  document.getElementById('beep').click()
  return true
 })
 await wait(a,()=>window.roundLog.some(e=>e.game===3&&e.state.kind==='kick'&&e.state.flying[0]))
 await wait(a,()=>window.round?.state.scores[0]===1)
 await step(a)
 assert.equal(await a.textContent('#score0'),'1')
 await shot(a,'kickoff-watch')
 await endRound(b,a)
 console.log('The Bills kick went through the posts and scored for the mobile kicker and the spectator.')

 await visit(a,4);await click(a,'practice')
 await live(a,4);await step(a)
 await sprint(a,'w',2)
 assert.equal(await a.getAttribute('#gameMeter','data-kind'),'beat')
 assert.equal(await a.locator('.drumGauge .lit').count(),1)
 await visit(b,4);await live(b,4);await step(b)
 await shot(a,'homecoming')
 // Seat zero is aligned with the gold pad. Wait for the next gold cue,
 // even if software rendering ran past the first measure.
 await wait(a,()=>{
  const s=window.round?.state
  return s?.game===4&&s.pad===1&&s.beat>.72&&s.beat<.89
 })
 await a.keyboard.press('Space')
 await wait(b,()=>window.round?.state.scores[0]===1)
 await step(b)
 assert.equal(await b.textContent('#score0'),'1')
 await shot(b,'homecoming-watch')
 await endRound(a,b)
 assert.deepEqual(errors,[])
 console.log('A correctly timed Homecoming Beat honk scored on the lit gold pad. All five games closed cleanly.')
}finally{await browser.close();await server.close()}
