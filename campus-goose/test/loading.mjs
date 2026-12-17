import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))})
const wait=fn=>p.waitForFunction(fn,undefined,{polling:50,timeout:30000})
const step=()=>p.evaluate(()=>{const frame=window.step;window.step=null;frame(performance.now())})
const shot=name=>p.screenshot({path:'/tmp/ub-'+name+'.jpg',quality:95})
const covered=()=>p.evaluate(()=>document.getElementById('campusLoading').matches(':modal'))
const size=()=>p.evaluate(()=>[world.width,world.height])
const resize=async(width,height)=>{
 await p.evaluate(()=>{window.resized=false;addEventListener('resize',()=>window.resized=true,{once:true})})
 await p.setViewportSize({width,height})
 await wait(()=>window.resized)
}
try{
 // Hold scene construction and render callbacks independently of networking.
 await p.addInitScript(()=>{window.requestAnimationFrame=fn=>window.step=fn})
 await p.goto(url)
 await wait(()=>!!window.step)
 await p.evaluate(()=>document.fonts.ready)
 assert.ok(await covered())
 await p.keyboard.press('Escape')
 assert.ok(await covered())
 await shot('loading')
 await resize(1240,750);await shot('loading-wide')
 await resize(568,320);await shot('loading-short')
 await resize(390,844)
 await step()
 await wait(()=>!!window.step&&!document.getElementById('studio').hidden)
 assert.ok(await covered())
 await step()
 assert.ok(!await covered())
 console.log('Startup covered until the wardrobe was drawn.')
 await p.locator('#nickname').fill('Clover')
 await p.locator('#join').evaluate(b=>b.click())
 await wait(()=>!document.getElementById('multiplayer').hidden)
 assert.ok(await covered())
 await shot('joining')
 await step()
 assert.ok(!await covered())
 assert.deepEqual(await size(),[390,844])
 await resize(320,640)
 // With no animation frame yet, resizing the buffer would erase the campus.
 assert.deepEqual(await size(),[390,844])
 await shot('during-resize')
 await step()
 assert.deepEqual(await size(),[320,640])
 await shot('after-resize')
 assert.ok(await p.evaluate(()=>gamesButton.getBoundingClientRect().right<talk.getBoundingClientRect().left))
 console.log('First online frame and 320px phone resize passed.')
 await p.evaluate(()=>{
  const gl=world.getContext('webgl2')
  window.lose=gl.getExtension('WEBGL_lose_context')
  window.lose.loseContext()
 })
 await wait(()=>document.getElementById('loadingStatus').textContent.includes('Restoring'))
 await step()
 assert.ok(await covered())
 await p.evaluate(()=>window.lose.restoreContext())
 await wait(()=>!world.getContext('webgl2').isContextLost())
 assert.ok(await covered())
 await step()
 assert.ok(!await covered())
 await shot('restored')
 await p.locator('#pauseButton').evaluate(b=>b.click())
 await p.locator('#editGoose').evaluate(b=>b.click())
 await step()
 await p.evaluate(()=>{
  const Native=window.WebSocket
  window.WebSocket=class extends Native{
   constructor(...args){
    super(...args)
    this.addEventListener('open',()=>this.close())
   }
  }
 })
 await p.locator('#join').evaluate(b=>b.click())
 await wait(()=>!!document.getElementById('joinError').textContent)
 await step()
 assert.ok(!await covered())
 assert.ok(await p.locator('#join').isEnabled())
 await p.locator('#solo').evaluate(b=>b.click())
 assert.ok(await covered())
 await step()
 assert.ok(!await covered())
 assert.deepEqual(errors,[])
 console.log('WebGL loss, restoration, failed join and solo fallback passed.')
 // A device without WebGL must get an actionable error, not a spinning cover.
 const blocked=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 await blocked.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type==='webgl2'?null:get.call(this,type,...args)
  }
 })
 await blocked.goto(url)
 await blocked.locator('#reloadCampus').waitFor({state:'visible',timeout:8000})
 assert.match(await blocked.textContent('#loadingStatus'),/WebGL 2/)
 await blocked.screenshot({path:'/tmp/ub-no-webgl.jpg',quality:94})
 console.log('Unavailable WebGL reported with a reload action.')
}finally{
 await browser.close()
 await server.close()
}
