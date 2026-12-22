import {venues} from './shared/arcade.js'
import {holdFrames,ready} from './test/frames.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const p=await browser.newPage({viewport:{width:720,height:480},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())})
 await p.evaluate(holdFrames)
 await p.setContent(readFileSync('Campus-Goose.html','utf8'))
 await ready(p)
 await p.evaluate(()=>document.fonts.ready)
 const advance=async n=>p.evaluate(n=>{
   window.sim??=performance.now()
   while(n--)window.step(window.sim+=200)
 },n)
 const travel=async i=>{
  await p.keyboard.press('m')
  await p.evaluate(i=>document.querySelector('#travel [data-stop="'+i+'"]').click(),i)
  await advance(1)
 }
 const run=async n=>{
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await advance(n)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
 }
 await advance(1)
 assert.deepEqual(errors,[])
 await run(10)
 assert.equal(await p.locator('#count').count(),0)
 await p.locator('#jobDock').evaluate(b=>b.click())
 await p.locator('#jobsTab').evaluate(b=>b.click())
 assert.equal(await p.locator('[data-mission]').count(),5)
 await p.locator('#jobClose').evaluate(b=>b.click())
 await p.keyboard.press('p')
 assert(await p.isDisabled('#poopKey'))
 assert(await p.isVisible('#plop'))
 await p.keyboard.press('Space')
 await p.keyboard.press('Escape')
 assert(await p.locator('#pausePage').isVisible())
 await p.keyboard.press('Escape')
 await travel(6)
 await run(15)
 await p.screenshot({path:'/tmp/route.jpg'})
 assert.equal(await p.textContent('#location'),'Lake LaSalle')
 assert.deepEqual(errors,[])
 console.log('Passed spawn clearance, running, daily quests, offline poop, pause, map travel and lake route.')
 // Exercise the actual self-contained file, without a lobby or room server.
 const click=id=>p.locator('#'+id).evaluate(button=>button.click())
 for(const [i,venue] of venues.entries()){
  await p.keyboard.press('g')
  await click('venue'+i)
  assert.equal(await p.textContent('#fieldName'),venue.name)
  assert(await p.isHidden('#duel'))
  await click('practice')
  await advance(1)
  assert.equal(await p.textContent('#fieldTitle'),venue.name)
  assert(await p.isVisible('#stopPlay'))
  await click('stopPlay')
  await advance(1)
  assert(await p.isHidden('#fieldScore'))
 }
 assert.deepEqual(errors,[])
 console.log('Every tradition opens and closes in the offline game.')
}finally{await browser.close()}
