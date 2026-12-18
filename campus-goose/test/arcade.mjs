import {holdFrames,ready} from './frames.mjs'
// Play and spectate in the normal 3D scene using two separate browser sessions.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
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
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,170))})
 await p.addInitScript(holdFrames)
 await p.addInitScript(()=>{
  const Socket=window.WebSocket
  window.WebSocket=class extends Socket{
   constructor(...args){
    super(...args)
    this.addEventListener('message',({data})=>{
     const e=JSON.parse(data)
     if(e.action==='state')window.round=e
     if(e.action==='finish')window.round=null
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
async function tap(p,id){
 const r=await p.locator('#'+id).boundingBox()
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
}
try{
 const a=await join('Maple'),b=await join('Clover',true)
 await step(a);await step(b)
 await shot(a,'campus')
 await a.keyboard.press('g')
 await shot(a,'games')
 await click(a,'exitArcade')
 await visit(a,0)
 await shot(a,'field')
 await click(a,'practice')
 await live(a,0);await step(a)
 assert.equal(await a.locator('dialog[open]').count(),0)
 assert.ok((await a.textContent('#goalHint #arcadeObjective')).trim())
 await shot(a,'ball')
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
 await a.keyboard.down('w');await step(a);await a.keyboard.up('w')
 await wait(b,()=>window.round?.state.ball.z===0)
 await a.keyboard.press('Space')
 await wait(b,()=>window.round?.state.scores[0]===1)
 await step(b)
 assert.equal(await b.textContent('#score0'),'1')
 console.log('Real movement and honk scored. A nearby guest watched the solo goal and received the score.')
 await click(a,'stopPlay')
 await wait(b,()=>!window.round)
 await visit(b,1);await shot(b,'lake-visit')
 await tap(b,'duel')
 await wait(b,()=>!document.getElementById('fieldWaiting').hidden)
 await visit(a,1);await click(a,'duel')
 await live(a,1);await live(b,1)
 await step(a);await step(b)
 assert.equal(await a.textContent('#player0'),'Clover')
 await shot(a,'swim');await shot(b,'swim-mobile')
 for(let i=0;i<4;i++)await tap(b,'beep')
 assert.equal(await b.evaluate(()=>visualViewport.scale),1)
 await click(b,'stopPlay')
 await wait(a,()=>!window.round)
 console.log('Both racers started in the lake and left cleanly.')
 await visit(a,2);await click(a,'practice')
 await live(a,2);await step(a)
 await shot(a,'flock')
 await a.keyboard.down('w');await a.keyboard.down('Shift')
 await step(a)
 await a.keyboard.up('w');await a.keyboard.up('Shift')
 await a.keyboard.press('Space')
 await wait(a,()=>window.round.state.birds.some(b=>b.owner===0))
 await visit(b,2);await live(b,2);await step(b)
 await shot(b,'roundup')
 await a.keyboard.down('s');await step(a);await a.keyboard.up('s')
 await wait(b,()=>window.round.state.scores[0]>0)
 await step(a)
 await shot(a,'nest')
 assert.deepEqual(errors,[])
 console.log('Goslings followed a honk, reached the nest and scored in front of the observer.')
}finally{await browser.close();await server.close()}
