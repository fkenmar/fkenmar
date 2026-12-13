// Two guest geese use the browser client and real sockets on loopback.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{polling:65})
const click=(p,id)=>p.locator('#'+id).evaluate(b=>b.click())
const step=p=>p.evaluate(()=>window.step(window.ts=(window.ts??performance.now())+90))
const shot=(p,name)=>p.screenshot({path:'/tmp/guest-arcade-'+name+'.jpg',quality:94})
const mode=(p,mode)=>wait(p,m=>document.getElementById('arcade').dataset.mode===m,mode)
async function join(name,mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1240,height:780},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,160))})
 await p.addInitScript(()=>{window.requestAnimationFrame=f=>window.step=f})
 await p.goto(url)
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('#nickname').fill(name)
 await click(p,'join')
 await wait(p,()=>!document.getElementById('multiplayer').hidden)
 await step(p)
 return p
}
async function tap(p,selector){
 const r=await p.locator(selector).boundingBox()
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
}
try{
 const a=await join('Maple'),b=await join('Clover',true)
 await step(a);await step(b)
 await shot(a,'campus');await shot(b,'mobile')
 for(const [width,height] of [[320,640],[568,320],[640,360],[667,375],[812,375],[390,844]]){
  await b.setViewportSize({width,height})
  const overlaps=await b.evaluate(()=>{
   const buttons=['brand','gamesButton','feathers','playersButton','talk','mapButton','pauseButton','radar']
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
 assert.equal(await a.locator('#accountButton,#voiceButton,#flightDialog').count(),0)
 await a.keyboard.press('g')
 await mode(a,'directory')
 await shot(a,'directory')
 await click(a,'venue0');await click(a,'duel')
 await mode(a,'waiting')
 await wait(b,()=>document.getElementById('gamesButton').classList.contains('available'))
 await tap(b,'#gamesButton')
 await mode(b,'directory')
 await tap(b,'#venue0')
 await mode(b,'lobby')
 assert.equal(await b.textContent('#duel'),'Join opponent')
 await tap(b,'#duel')
 for(const p of [a,b]){
  await mode(p,'round')
  await wait(p,()=>document.getElementById('countIn').hidden)
 }
 assert.equal(await a.textContent('#opponent'),'Clover')
 await a.evaluate(()=>document.querySelector('#gameBoard .bagel').click())
 await wait(b,()=>Number(document.getElementById('otherScore').textContent)>0)
 await shot(a,'bagels')
 await shot(b,'bagels-mobile')
 await b.evaluate(()=>{
  window.taps=0
  document.getElementById('gameBoard').addEventListener('click',()=>window.taps++)
 })
 for(let i=0;i<4;i++)await tap(b,'#gameBoard button:first-child')
 assert.equal(await b.evaluate(()=>window.taps),4)
 assert.equal(await b.evaluate(()=>visualViewport.scale),1)
 console.log('Matched two guests. Four quick taps registered at 1× zoom.')
 for(const p of [a,b]){
  await p.waitForFunction(()=>document.getElementById('arcade').dataset.mode==='result',null,{timeout:34000,polling:130})
 }
 const scores=p=>p.locator('.finalScores strong').allTextContents()
 assert.deepEqual(await scores(a),(await scores(b)).reverse())
 await shot(a,'results')
 await click(a,'backCampus')
 await click(b,'allGames')
 for(const game of [1,2]){
  if(game===2)await click(b,'gamesButton')
  await click(b,'venue'+game);await click(b,'practice')
  await wait(b,()=>document.getElementById('countIn').hidden)
  if(game===1){
   await tap(b,'#gameBoard button:first-child')
   assert.equal(await b.locator('#gameBoard button:first-child').getAttribute('class'),'current')
   await shot(b,'dash')
   await b.setViewportSize({width:667,height:375})
   await shot(b,'landscape')
   await b.setViewportSize({width:390,height:844})
  }else{
   await tap(b,'#gameBoard button:first-child')
   assert.equal(await b.locator('#gameBoard .face').count(),1)
   await shot(b,'pairs')
  }
  await click(b,'exitArcade')
 }
 await click(a,'gamesButton');await click(a,'venue2');await click(a,'duel')
 await click(b,'gamesButton');await click(b,'venue2');await click(b,'duel')
 await mode(a,'round');await mode(b,'round')
 await click(b,'exitArcade')
 await mode(a,'ended')
 assert.match(await a.textContent('#reasonText'),/opponent left/)
 assert.deepEqual(errors,[])
 console.log('Final scores agreed. LaSalle Dash, Capen Pairs and match cancellation passed.')
}finally{
 await browser.close();await server.close()
}
