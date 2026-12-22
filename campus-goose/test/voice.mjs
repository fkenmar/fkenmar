import {holdFrames,ready} from './frames.mjs'
// Exercise the actual client, room and microphone pipeline without physical devices.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {voiceSamples,voiceRate,speakerIdBytes} from '../src/rules.js'
const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--autoplay-policy=document-user-activation-required','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const errors=[]
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{polling:65})
const click=(p,id)=>p.locator('#'+id).evaluate(b=>b.click())
const step=p=>p.evaluate(()=>window.step(window.ts=(window.ts??performance.now())+90))
const shot=(p,name)=>p.screenshot({path:'/tmp/voice-'+name+'.jpg',quality:94})
async function join(name,mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1240,height:780},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,160))})
 p.audio=0
 p.on('websocket',ws=>ws.on('framereceived',e=>{
  if(typeof e.payload!=='string'&&e.payload.byteLength===voiceSamples+speakerIdBytes+1)p.audio++
 }))
 await p.addInitScript(holdFrames)
 await p.addInitScript(({voiceSamples,voiceRate})=>{
  Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
  const connect=AudioNode.prototype.connect
  window.outputs=[]
  AudioNode.prototype.connect=function(target,...params){
   if(this instanceof GainNode&&target===this.context.destination)window.outputs.push(this)
   return connect.call(this,target,...params)
  }
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  window.captures=[]
  window.requests=0
  const Socket=window.WebSocket
  window.WebSocket=class extends Socket{
   constructor(...args){super(...args);window.connection=this}
  }
  navigator.mediaDevices.getUserMedia=async options=>{
   window.requests++
   if(window.hold)await new Promise(resolve=>window.finishRequest=resolve)
   if(window.deny)throw new DOMException('test','NotAllowedError')
   const stream=await get(options)
   window.captures.push(stream)
   return stream
  }
  // Count received voice packets, excluding looping ambience and footsteps.
  const start=AudioBufferSourceNode.prototype.start
  window.speech=0
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.length===voiceSamples&&this.buffer.sampleRate===voiceRate&&
    this.buffer.getChannelData(0).some(x=>Math.abs(x)>.001))window.speech++
   start.apply(this,args)
  }
 },{voiceSamples,voiceRate})
 await p.goto(url)
 await ready(p)
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('#nickname').fill(name)
 assert.ok(await p.locator('#voiceNote').isVisible())
 await step(p)
 await shot(p,mobile?'auto-studio-mobile':'auto-studio')
 if(mobile)await tap(p,'#join')
 else await p.keyboard.press('Enter')
 await wait(p,()=>!document.getElementById('multiplayer').hidden)
 await step(p)
 assert.equal(await p.locator('dialog[open]').count(),0)
 assert.equal(await p.evaluate(()=>window.requests),0)
 assert.equal(await p.textContent('#voiceButton'),'Mic off')
 assert.equal(await p.getAttribute('#voiceButton','data-mode'),'listen')
 assert.equal(await p.evaluate(()=>navigator.audioSession.type),'playback')
 assert.deepEqual(await p.evaluate(()=>outputs.map(g=>g.gain.value)),[1.75,1,0])
 return p
}
async function tap(p,selector){
 const r=await p.locator(selector).boundingBox()
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
}
async function mic(p){
 await click(p,'voiceButton')
 await wait(p,()=>document.getElementById('voiceButton').dataset.mode==='mic')
 assert.equal(await p.textContent('#voiceButton'),'Mic on')
}
try{
 const a=await join('Maple'),b=await join('Clover',true)
 await step(a);await step(b)
 await shot(a,'auto-campus');await shot(b,'auto-mobile')
 // Neither listener has interacted with the page since joining.
 await tap(b,'#voiceButton')
 await wait(b,()=>document.getElementById('voiceButton').dataset.mode==='mic')
 await wait(a,()=>window.speech>0)
 assert.equal(await a.evaluate(()=>window.requests),0)
 assert.equal(await b.evaluate(()=>window.requests),1)
 assert.equal(b.audio,0)
 assert.equal(await b.evaluate(()=>navigator.audioSession.type),'play-and-record')
 await tap(b,'#voiceButton')
 await wait(b,()=>!captures[0].active)
 assert.equal(await b.textContent('#voiceButton'),'Mic off')
 assert.equal(await b.evaluate(()=>navigator.audioSession.type),'playback')
 assert.deepEqual(await b.evaluate(()=>outputs.map(g=>g.gain.value)),[1.75,1,0])
 await mic(a)
 await wait(b,()=>window.speech>0)
 assert.equal(await b.evaluate(()=>window.requests),1)
 await click(a,'voiceButton')
 console.log('No voice prompt or automatic capture. Both sides hear with their own mic off.')
 for(const [width,height] of [[320,640],[350,680],[351,660],[376,730],[441,850],[360,740],[412,915],[500,810],[568,320],[667,375],[812,375],[390,844]]){
  await b.setViewportSize({width,height})
  const overlaps=await b.evaluate(()=>{
   const buttons=['brand','gooseHudBackpack','gamesButton','jobDock','playersButton','talk','voiceButton','mapButton','pauseButton','radar']
   const found=[]
   for(const [i,id] of buttons.entries()){
    if(getComputedStyle(document.getElementById(id)).visibility==='hidden')continue
    const r=document.getElementById(id).getBoundingClientRect()
    if(r.x<0||r.right>innerWidth)found.push(id+' clipped')
    for(const other of buttons.slice(0,i)){
     if(getComputedStyle(document.getElementById(other)).visibility==='hidden')continue
     const s=document.getElementById(other).getBoundingClientRect()
     if(r.x<s.right&&r.y<s.bottom&&r.right>s.x&&r.bottom>s.y)found.push([id,other])
    }
   }
   return found
  })
  if(overlaps.length){console.log(width,overlaps);await shot(b,'collision'+width)}
  assert.deepEqual(overlaps,[])
 }
 await click(a,'mapButton')
 await shot(a,'map')
 const marker=await a.evaluate(()=>{
  const c=document.getElementById('map'),rect=c.getBoundingClientRect()
  const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  for(let i=0;i<bytes.length;i+=4)if(bytes[i]===248&&bytes[i+1]===33&&bytes[i+2]===117)
   return [rect.x+(i/4%c.width)*rect.width/c.width,rect.y+Math.floor(i/4/c.width)*rect.height/c.height]
 })
 assert(marker)
 await a.mouse.click(...marker)
 assert.match(await a.textContent('#mapReadout'),/Clover/)
 await click(a,'close')
 console.log('Phone HUD and selectable map markers passed')
 // An outstanding request must never turn the microphone on after cancellation.
 await a.evaluate(()=>window.hold=true)
 await click(a,'voiceButton')
 await wait(a,()=>!!window.finishRequest)
 await click(a,'voiceButton')
 await a.evaluate(()=>{window.hold=false;window.finishRequest()})
 await wait(a,()=>captures.length===2&&!captures.at(-1).active)
 assert.equal(await a.textContent('#voiceButton'),'Mic off')
 await mic(b)
 await wait(a,()=>document.querySelector('.playerLabel.speaking'))
 await b.keyboard.press('v')
 await wait(b,()=>!captures.at(-1).active)
 await b.waitForTimeout(200)
 const sent=a.audio
 await a.waitForTimeout(350)
 assert.equal(a.audio,sent)
 await mic(b)
 await wait(a,()=>document.querySelector('.playerLabel.speaking'))
 await click(b,'gamesButton')
 await wait(b,()=>!captures.at(-1).active)
 await click(b,'exitArcade')
 await a.evaluate(()=>window.deny=true)
 await click(a,'voiceButton')
 await wait(a,()=>document.getElementById('toast').textContent.includes('denied'))
 assert.equal(await a.getAttribute('#voiceButton','data-mode'),'listen')
 assert.equal(await a.textContent('#voiceButton'),'Mic off')
 await shot(a,'auto-denied')
 await wait(a,()=>!document.querySelector('.playerLabel.speaking'))
 const count=a.audio,before=await a.evaluate(()=>speech)
 await mic(b)
 await wait(a,n=>speech>n&&document.querySelector('.playerLabel.speaking'),before)
 assert.ok(a.audio>count)
 // Game sound controls also silence nearby audio without requesting a mic.
 await click(a,'pauseButton');await click(a,'sound')
 await a.waitForTimeout(250)
 const stopped=await a.evaluate(()=>speech)
 await a.waitForTimeout(450)
 assert.equal(await a.evaluate(()=>speech),stopped)
 await click(a,'sound');await click(a,'resume')
 await wait(a,n=>speech>n,stopped)
 console.log('Cancelled and denied requests, game menus, mute and game sound passed.')
 await tap(b,'#voiceButton')
 await wait(b,()=>!captures.at(-1).active&&document.getElementById('voiceButton').dataset.mode==='listen')
 // Dropping the connection releases the mic and rejoins as a listener.
 await mic(b)
 const requests=await b.evaluate(()=>window.requests)
 await b.evaluate(()=>window.connection.close())
 await wait(b,()=>!captures.at(-1).active)
 await wait(b,()=>document.getElementById('voiceButton').dataset.mode==='listen')
 assert.equal(await b.evaluate(()=>window.requests),requests)
 await mic(b)
 await b.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true})
  document.dispatchEvent(new Event('visibilitychange'))
 })
 await wait(b,()=>!captures.at(-1).active&&document.getElementById('voiceButton').dataset.mode==='off')
 await b.evaluate(()=>{
  delete document.hidden
  document.dispatchEvent(new Event('visibilitychange'))
 })
 await wait(b,()=>document.getElementById('voiceButton').dataset.mode==='listen')
 assert.equal(await b.evaluate(()=>window.requests),requests+1)
 await click(b,'resume')
 await mic(b)
 await click(b,'mapButton')
 await wait(b,()=>!captures.at(-1).active)
 await b.locator('#travel [data-stop="9"]').evaluate(el=>el.click())
 await step(b)
 await mic(b)
 await a.waitForTimeout(250)
 const distant=a.audio
 await a.waitForTimeout(650)
 assert.equal(a.audio,distant)
 await b.reload()
 await ready(b)
 await b.locator('#nickname').fill('Sprout')
 await tap(b,'#join')
 await wait(b,()=>document.getElementById('voiceButton').dataset.mode==='listen')
 assert.equal(await b.evaluate(()=>window.requests),0)
 await step(b)
 // Generate a known microphone signal for a deterministic volume comparison.
 await b.evaluate(()=>{
  navigator.mediaDevices.getUserMedia=async()=>{
   const ctx=window.testAudio=new AudioContext()
   await ctx.resume()
   const destination=ctx.createMediaStreamDestination()
   const wave=ctx.createOscillator(),gain=window.testGain=ctx.createGain()
   wave.frequency.value=330
   gain.gain.value=0
   wave.connect(gain).connect(destination)
   wave.start()
   return destination.stream
  }
 })
 const level=value=>b.evaluate(v=>window.testGain.gain.value=v,value)
 await mic(b)
 await step(a);await step(b)
 await b.waitForTimeout(450)
 assert.equal(await b.locator('#voiceButton.speaking').count(),0)
 assert.equal(await b.locator('#voiceButton .voiceBars i').count(),5)
 await level(.012)
 await wait(b,()=>document.querySelector('#voiceButton.speaking'))
 await wait(a,()=>document.querySelector('.playerLabel.speaking:not(.own)'))
 await step(a);await step(b)
 const peak=()=>b.evaluate(()=>Number(document.querySelector('#voiceButton .voiceBars').style.getPropertyValue('--s4')))
 const soft=await peak()
 assert(soft>0&&soft<.5)
 await level(.25)
 await wait(b,()=>Number(document.querySelector('#voiceButton .voiceBars').style.getPropertyValue('--s4'))>.8)
 assert.ok(await b.locator('.playerLabel.own.speaking span svg').isVisible())
 assert.ok(await a.locator('.playerLabel.speaking:not(.own) .voiceBars').isVisible())
 assert.equal(await a.locator('#voiceButton .voiceBars').count(),0)
 assert.equal(await a.locator('.voiceChip').count(),0)
 await step(b);await step(a)
 await shot(b,'meter-phone');await shot(a,'meter-near')
 await level(0)
 for(const p of [a,b])await wait(p,()=>!document.querySelector('.speaking,.voiceChip'))
 assert.equal(await peak(),0)
 // Walk away from the listener's camera, staying inside the 20 m voice radius.
 await b.keyboard.down('Shift');await b.keyboard.down('s')
 for(let i=0;i<8;i++){await step(b);await b.waitForTimeout(105)}
 await b.keyboard.up('s');await b.keyboard.up('Shift')
 await b.waitForTimeout(200)
 await step(a);await step(a)
 assert.equal(await a.locator('.playerLabel:not(.own)').isVisible(),false)
 await level(.2)
 await wait(a,()=>document.querySelector('.voiceChip')?.textContent==='Sprout')
 assert.ok(await a.locator('.voiceChip .voiceBars').isVisible())
 await shot(a,'meter-away')
 await tap(b,'#voiceButton')
 assert.equal(await b.locator('#voiceButton .voiceBars,.playerLabel.speaking').count(),0)
 await wait(a,()=>!document.querySelector('.voiceChip,.playerLabel.speaking'))
 await b.evaluate(()=>window.testAudio.close())
 console.log('Signal levels, speaker nameplates, off-screen speaker, silence and instant mute passed.')
 assert.deepEqual(errors,[])
 console.log('One-tap mobile mute, menu mute and out-of-range silence passed.')
}finally{await browser.close();await server.close()}
