// Exercise the actual client, room and microphone pipeline without physical devices.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {voiceSamples,speakerIdBytes} from '../src/rules.js'
const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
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
 await p.addInitScript(()=>{
  window.requestAnimationFrame=f=>window.step=f
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  window.captures=[]
  navigator.mediaDevices.getUserMedia=async options=>{
   if(window.deny)throw new DOMException('test','NotAllowedError')
   const stream=await get(options)
   window.captures.push(stream)
   return stream
  }
  // Count non-silent samples reaching a scheduled audio source.
  const start=AudioBufferSourceNode.prototype.start
  window.speech=0
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.getChannelData(0).some(x=>Math.abs(x)>.001))window.speech++
   start.apply(this,args)
  }
 })
 await p.goto(url)
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('#nickname').fill(name)
 await click(p,'join')
 await wait(p,()=>!document.getElementById('multiplayer').hidden)
 await step(p)
 assert.equal(await p.locator('#voiceDialog').isVisible(),true)
 assert.equal(await p.evaluate(()=>captures.length),0)
 assert.equal(await p.getAttribute('#voiceButton','data-mode'),'off')
 return p
}
async function tap(p,selector){
 const r=await p.locator(selector).boundingBox()
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
}
async function voice(p,action,status){
 await click(p,'voiceButton');await click(p,action)
 await wait(p,m=>document.getElementById('voiceButton').dataset.mode===m,status)
}
try{
 const a=await join('Maple'),b=await join('Clover',true)
 await step(a);await step(b)
 await shot(a,'prompt');await shot(b,'prompt-mobile')
 for(const [width,height] of [[320,568],[568,320],[667,375],[390,844]]){
  await b.setViewportSize({width,height})
  const fits=await b.evaluate(()=>{
   const box=document.getElementById('voiceDialog').getBoundingClientRect()
   const controls=['listen','useMic','skipVoice','exitVoice']
   return controls.every(id=>{
    const r=document.getElementById(id).getBoundingClientRect()
    return r.top>=box.top&&r.right<=box.right&&r.bottom<=box.bottom&&r.left>=box.left
   })
  })
  if(width===568)await shot(b,'prompt-landscape')
  assert.ok(fits,'Voice choice clipped at '+width+'x'+height)
 }
 await a.keyboard.press('g')
 assert.equal(await a.locator('#arcade').isVisible(),false)
 await click(a,'listen')
 await wait(a,()=>document.getElementById('voiceButton').dataset.mode==='listen')
 assert.equal(await a.evaluate(()=>captures.length),0)
 await tap(b,'#useMic')
 await wait(b,()=>document.getElementById('voiceButton').dataset.mode==='mic')
 await wait(a,()=>window.speech>0)
 assert.ok(a.audio>0)
 await tap(b,'#voiceButton')
 await wait(b,()=>!captures[0].active)
 await voice(a,'leaveVoice','off')
 await voice(b,'leaveVoice','off')
 console.log('Pre-play voice prompt and both opt-in choices passed.')
 await shot(a,'campus');await shot(b,'mobile')
 for(const [width,height] of [[320,640],[360,740],[412,915],[500,810],[568,320],[667,375],[812,375],[390,844]]){
  await b.setViewportSize({width,height})
  const overlaps=await b.evaluate(()=>{
   const buttons=['brand','gamesButton','feathers','playersButton','talk','voiceButton','mapButton','pauseButton','radar']
   const found=[]
   for(const [i,id] of buttons.entries()){
    const r=document.getElementById(id).getBoundingClientRect()
    if(r.x<0||r.right>innerWidth)found.push(id+' clipped')
    for(const other of buttons.slice(0,i)){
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
 assert.equal(await a.evaluate(()=>captures.length),0)
 await click(a,'voiceButton');await shot(a,'voice')
 await click(a,'listen')
 await wait(a,()=>document.getElementById('voiceButton').dataset.mode==='listen')
 assert.equal(await a.evaluate(()=>captures.length),0)
 await voice(b,'useMic','mic')
 await wait(a,()=>window.speech>0)
 assert(a.audio>0)
 assert.equal(b.audio,0)
 await b.keyboard.press('v')
 await wait(b,()=>!captures.at(-1).active)
 await b.waitForTimeout(200)
 const sent=a.audio
 await a.waitForTimeout(350)
 assert.equal(a.audio,sent)
 await voice(b,'useMic','mic')
 await wait(a,()=>document.querySelector('.playerLabel.speaking'))
 await click(b,'gamesButton')
 await wait(b,()=>!captures.at(-1).active)
 await click(b,'exitArcade')
 await voice(b,'leaveVoice','off')
 await voice(a,'leaveVoice','off')
 await a.evaluate(()=>window.deny=true)
 await click(a,'voiceButton');await click(a,'useMic')
 await wait(a,()=>document.getElementById('voiceStatus').textContent.includes('denied'))
 await click(a,'skipVoice')
 assert.equal(await a.getAttribute('#voiceButton','data-mode'),'off')
 assert.ok(await a.locator('#voiceHint').isVisible())
 await shot(a,'hint')
 console.log('Opt-in voice, decoded synthetic audio, mute, game privacy and permission denial passed')
 await a.locator('#voiceHint').evaluate(el=>el.click())
 await wait(a,()=>document.getElementById('voiceDialog').open)
 await click(a,'listen')
 await voice(b,'useMic','mic')
 const count=a.audio
 await wait(a,()=>document.querySelector('.playerLabel.speaking'))
 await tap(b,'#voiceButton')
 await wait(b,()=>!captures.at(-1).active&&document.getElementById('voiceButton').dataset.mode==='listen')
 assert.ok(a.audio>count)
 await voice(b,'useMic','mic')
 await click(b,'mapButton')
 await wait(b,()=>!captures.at(-1).active)
 await b.locator('#travel button').nth(9).evaluate(el=>el.click())
 await step(b)
 await voice(b,'useMic','mic')
 await a.waitForTimeout(250)
 const distant=a.audio
 await a.waitForTimeout(650)
 assert.equal(a.audio,distant)
 await b.reload()
 await b.locator('#nickname').fill('Sprout')
 await click(b,'join')
 await wait(b,()=>document.getElementById('voiceDialog').open)
 await tap(b,'#skipVoice')
 assert.equal(await b.evaluate(()=>captures.length),0)
 assert.equal(await b.getAttribute('#voiceButton','data-mode'),'off')
 assert.ok(await b.locator('#voiceHint').isVisible())
 await step(b);await shot(b,'hint-mobile')
 await tap(b,'#voiceHint')
 await wait(b,()=>document.getElementById('voiceDialog').open)
 await b.keyboard.press('Escape')
 assert.equal(await b.evaluate(()=>captures.length),0)
 assert.equal(await b.locator('#voiceDialog').isVisible(),false)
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
 await voice(b,'useMic','mic')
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
 await wait(b,()=>document.getElementById('voiceHint').hidden)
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
