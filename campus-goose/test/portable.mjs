import {holdFrames,ready} from './frames.mjs'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1390,height:820}})
 const errors=[],requests=[]
 p.on('pageerror',e=>{errors.push(e);console.error(String(e).slice(0,160))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.on('websocket',ws=>requests.push(ws.url()))
 p.setDefaultTimeout(14000)
 await p.addInitScript(holdFrames)
 await p.setContent(readFileSync('Campus-Goose-Playtest.html','utf8'))
 const frame=async name=>{
  // The frame carries an entire copy of the game in srcdoc. Select it by
  // frame name so the browser doesn't need to serialize the multi-MB node.
  const game=p.frame({name})??await p.waitForEvent('framenavigated',f=>f.name()===name)
  await ready(game)
  assert(await p.evaluate(n=>{
   const f=document.getElementsByName(n)[0]
   return f?.checkVisibility()&&f.clientWidth>0&&f.clientHeight>0
  },name))
  await game.evaluate(()=>document.fonts.ready)
  return game
 }
 const step=f=>f.evaluate(()=>{window.dispatchEvent(new Event('resize'));window.step(window.now=(window.now??0)+160)})
 const click=(f,id)=>f.locator('#'+id).evaluate(b=>b.click())
 const count=(f,n)=>f.waitForFunction(n=>Number(document.querySelector('#population').textContent)===n,n,{polling:50})
 const join=async(f,name)=>{
  assert.equal(await f.locator('#voiceNote').isVisible(),false)
  await f.locator('#nickname').fill(name)
  await click(f,'join')
  await f.waitForFunction(()=>!document.getElementById('multiplayer').hidden,null,{polling:50})
  assert.equal(await f.locator('#voiceButton').isVisible(),false)
  await step(f)
 }
 const one=await frame('player1')
 await one.locator('#nickname').fill('Pip')
 await one.locator('[data-part=hat][data-choice="1"]').evaluate(b=>b.click())
 await step(one)
 await p.screenshot({path:'/tmp/portable-studio.jpg'})
 await join(one,'Pip')
 await click(p,'toggle')
 const two=await frame('player2')
 await two.locator('[data-part=hat][data-choice="2"]').evaluate(b=>b.click())
 await two.locator('[data-part=scarf][data-choice="1"]').evaluate(b=>b.click())
 await join(two,'Maple')
 await count(one,2);await count(two,2)
 console.log('Both geese joined the offline room.')
 await click(two,'talk')
 await two.locator('#message').fill('Lake LaSalle?')
 await p.keyboard.press('Enter')
 await one.waitForFunction(()=>document.getElementById('log').innerText.includes('Lake LaSalle?'),null,{polling:50})
 await click(one,'poopKey')
 await one.waitForFunction(()=>!document.querySelector('#plop').hidden,null,{polling:50})
 await p.waitForTimeout(700)
 await step(one);await step(two)
 await p.screenshot({path:'/tmp/portable-two.jpg',quality:94})
 await click(p,'toggle')
 await count(one,1)
 await step(one)
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log('Passed customization, joining, chat, poop, remove player, zero server requests.')
}finally{await browser.close()}
