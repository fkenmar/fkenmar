import {holdFrames,ready} from './frames.mjs'
// Two isolated browser contexts, real sockets, deterministic rendering on CPU-only CI.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'

const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
async function client(mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1080,height:690},isMobile:mobile,hasTouch:mobile})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 p.events=[]
 p.on('websocket',ws=>ws.on('framereceived',e=>p.events.push(JSON.parse(e.payload))))
 await p.context().addInitScript(holdFrames)
 await p.context().addInitScript(()=>{
  const Native=window.WebSocket
  window.WebSocket=class extends Native{
   constructor(...args){super(...args);window.connection=this}
  }
 })
 await p.goto(url)
 await ready(p)
 await p.evaluate(()=>document.fonts.ready)
 return p
}
async function step(p,n=1){
 await p.evaluate(n=>{
  while(n--)window.step(window.ts=(window.ts??performance.now())+90)
 },n)
}
async function wait(p,fn,arg){
 await p.waitForFunction(fn,arg,{polling:65})
}
const click=(p,selector)=>p.locator(selector).evaluate(b=>b.click())
const fill=(p,selector,text)=>p.locator(selector).fill(text)
async function join(p,name){
 await fill(p,'#nickname',name)
 await click(p,'#join')
 await wait(p,()=>!document.getElementById('multiplayer').hidden||document.getElementById('joinError').textContent)
 assert.equal(await p.textContent('#joinError'),'')
 assert.equal(await p.textContent('#voiceButton'),'Mic off')
 await step(p)
}
async function say(p,text){
 if(p.mobile)await click(p,'#talk')
 else await p.keyboard.press('Enter')
 await wait(p,()=>document.activeElement.id==='message')
 await fill(p,'#message',text)
 await p.keyboard.press('Enter')
 await wait(p,text=>document.getElementById('log').lastElementChild?.textContent.endsWith(text),text)
}
async function count(p,n){await wait(p,n=>+document.getElementById('population').textContent===n,n)}
async function photo(p,name){await p.screenshot({path:'/tmp/lab-'+name+'.jpg',quality:92})}
try{
 const a=await client()
 await fill(a,'#nickname','Maple')
 await click(a,'[data-part="beak"][data-choice="1"]')
 await click(a,'[data-part="hat"][data-choice="1"]')
 await step(a)
 await photo(a,'studio')
 await join(a,'Maple')
 console.log('Desktop joined')
 const b=await client(true)
 b.mobile=true
 await click(b,'[data-part="feathers"][data-choice="4"]')
 await click(b,'[data-part="scarf"][data-choice="1"]')
 await click(b,'[data-part="hat"][data-choice="2"]')
 await click(b,'[data-part="shades"]')
 await fill(b,'#nickname','Pip')
 await step(b)
 await photo(b,'mobile')
 await join(b,'Pip')
 await count(a,2);await count(b,2)
 assert.equal(a.events.find(e=>e.type==='here').peer.look.hat,2)
 assert.equal(b.events.find(e=>e.type==='welcome').peers[0].look.beak,1)
 await say(b,'Meet me at the lake?')
 await wait(a,()=>document.getElementById('log').childElementCount===1)
 await say(a,'Race you there!')
 await step(a);await step(b)
 assert.equal(await a.locator('.playerLabel:not([hidden])').count(),2)
 await photo(a,'flock');await photo(b,'phone')
 await click(b,'#talk')
 await photo(b,'phone-chat')
 await click(b,'#exitSocial')
 console.log('Names, appearance, speech bubbles and mobile chat passed')
 // Typing a P in chat must not trigger a game action. The two clients then
 // use keyboard and touch respectively and should see the same two events.
 await a.keyboard.press('Enter')
 await a.keyboard.press('p')
 assert.equal(await a.inputValue('#message'),'p')
 await a.keyboard.press('Escape')
 assert(!await a.isDisabled('#poopKey'))
 await a.keyboard.press('p')
 await a.keyboard.press('p')
 assert(await a.isDisabled('#poopKey'))
 await b.locator('#poopTouch').tap()
 await a.waitForTimeout(600)
 for(const p of [a,b]){
  const events=p.events.filter(e=>e.type==='poop')
  assert.equal(events.length,2)
  assert.equal(new Set(events.map(e=>e.id)).size,2)
  await step(p)
 }
 await photo(a,'droppings');await photo(b,'touch-poop')
 console.log('Keyboard, chat isolation, mobile tap, cooldown and two-player dropping sync passed')
 await a.keyboard.press('Space')
 await a.keyboard.down('w')
 await step(a,3)
 await a.keyboard.up('w')
 await b.waitForTimeout(180)
 assert(b.events.some(e=>e.type==='honk'))
 assert(b.events.some(e=>e.type==='tick'&&e.changes[0].walk>.1))
 await wait(a,()=>!document.querySelector('#poopKey').disabled)
 await click(a,'#flyButton')
 for(let i=0;i<5;i++){
  await a.waitForTimeout(80)
  await step(a)
 }
 await a.keyboard.press('p')
 await a.waitForTimeout(300)
 const airborne=p=>p.events.filter(e=>e.type==='poop'&&e.y>1)
 assert.equal(airborne(a).length,1)
 assert.deepEqual(airborne(b),airborne(a))
 await step(a);await step(b)
 console.log('Flying goose and mobile observer received the same airborne drop')
 await click(a,'#mapButton')
 await a.locator('#travel button').nth(9).evaluate(el=>el.click())
 await step(a)
 await say(a,'Ellicott only')
 await b.waitForTimeout(200)
 assert(!b.events.some(e=>e.text==='Ellicott only'))
 assert(b.events.some(e=>e.type==='tick'&&e.changes[0].z < -900))
 await click(a,'#mapButton')
 await click(a,'#travel button:first-child')
 await step(a)
 console.log('Movement, honk, travel, server chat boundary passed')
 await click(b,'#playersButton')
 await click(b,'.person button:first-of-type')
 await wait(b,()=>document.querySelector('.person button').textContent==='Unmute')
 await say(a,'Can you see this?')
 await b.waitForTimeout(175)
 assert(!b.events.some(e=>e.text==='Can you see this?'))
 await click(b,'.person button:first-of-type')
 await click(b,'.person button:nth-of-type(2)')
 await count(a,1);await count(b,1)
 await wait(b,()=>!!document.querySelector('.blocked'))
 await click(b,'.blocked button')
 await count(a,2);await count(b,2)
 await click(b,'#exitSocial')
 // A sees the new peer as soon as the server admits B. B's welcome can
 // still be in transit on its own socket at that point.
 const welcome=b.waitForEvent('websocket').then(ws=>ws.waitForEvent('framereceived',{
  predicate:e=>JSON.parse(e.payload).type==='welcome',
  timeout:12000
 }))
 await b.evaluate(()=>window.connection.close())
 await count(a,1);await count(a,2)
 await welcome
 await count(b,2)
 assert.equal(b.events.filter(e=>e.type==='welcome').length,2)
 assert.equal(await b.getAttribute('#voiceButton','data-mode'),'listen')
 // A new window with a same-origin opener inherits its tab key.
 const popup=a.waitForEvent('popup')
 await a.evaluate(()=>{window.open(location.href,'_blank')})
 const other=await popup
 await other.waitForLoadState()
 await ready(other)
 const key=p=>p.evaluate(()=>sessionStorage.getItem('campus-goose.tab'))
 assert.equal(await key(other),await key(a))
 await join(other,'Isla')
 await count(a,3)
 assert.notEqual(await key(other),await key(a))
 await other.close()
 await count(b,2)
 console.log('Two tabs with inherited storage joined as different geese')
 await a.close()
 await count(b,1)
 await b.reload()
 await ready(b)
 await wait(b,()=>document.getElementById('nickname').value==='Pip')
 assert.equal(await b.locator('[data-part="shades"]').getAttribute('aria-pressed'),'true')
 await click(b,'#solo')
 await step(b)
 assert.equal(await b.locator('#quick').isVisible(),false)
 assert.equal(await b.locator('#voiceButton').isVisible(),false)
 assert.equal(await b.locator('#studio').isVisible(),false)
 await click(b,'#pauseButton');await click(b,'#editGoose')
 assert(await b.locator('#studio').isVisible())
 assert.deepEqual(errors,[])
 console.log('Mute, block, unblock, reconnect, leave, saved outfit, solo and wardrobe return passed')
}finally{
 await browser.close()
 await server.close()
}
