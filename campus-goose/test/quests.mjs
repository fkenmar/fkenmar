import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {holdFrames,ready} from './frames.mjs'

// Play Sound check from spawn using normal controls on its rotation day.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:820,height:506}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.evaluate(holdFrames)
 await p.evaluate(()=>{Date.now=()=>Date.parse('2026-12-18T15:00:00Z')})
 await p.setContent(readFileSync('Campus-Goose.html','utf8'))
 await ready(p)
 const click=selector=>p.locator(selector).evaluate(b=>b.click())
 const step=n=>p.evaluate(n=>{while(n--)window.step(window.ts=(window.ts??performance.now())+200)},n)
 const run=async n=>{
  await p.keyboard.down('Shift');await p.keyboard.down('w')
  await step(n)
  await p.keyboard.up('w');await p.keyboard.up('Shift')
 }
 assert.equal(await p.locator('#objective').count(),1)
 const objective=()=>p.textContent('#objective')
 await step(1);await click('#jobDock');await click('#jobsTab');await click('[data-mission="10"]');await click('[data-task="start"]')
 await step(1);console.log(await objective())
 await p.keyboard.press('Space');await run(8);console.log(await objective())
 await p.keyboard.press('Space');await step(1)
 assert.match(await objective(),/3\/3/)
 await p.mouse.move(640,250);await p.mouse.down();await p.mouse.move(348,250);await p.mouse.up()
 await p.keyboard.press('f');await step(5)
 await run(25);console.log(await objective())
 await p.keyboard.press('f');await step(6)
 console.log(await objective())
 await p.keyboard.press('Space');await step(1)
 assert.equal(await p.textContent('#balance'),'40')
 await click('#jobDock');await click('#jobsTab')
 assert.match(await p.textContent('[data-mission="10"]'),/Done/)
 await click('#shopTab');await click('[data-gear="4"]');await click('#purchase')
 assert.equal(await p.textContent('#balance'),'0')
 assert.equal(await p.textContent('#purchase'),'Take off')
 await p.screenshot({path:'/tmp/goose-purchase.jpg',quality:93})
 await click('#purchase');assert.equal(await p.textContent('#purchase'),'Equip')
 await click('#purchase');await click('#jobClose');await step(1)
 await p.screenshot({path:'/tmp/goose-equipped.jpg',quality:93})
 assert.deepEqual(errors,[])
 console.log('Played a three-stage quest, bought a top hat and re-equipped it for free.')
}finally{await browser.close()}
