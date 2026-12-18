import {holdFrames,ready} from './frames.mjs'
// Exercise the actual exported page, account UI and WebSocket room. The test
// session exists only inside this loopback server. No provider credentials.
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {attach} from '../server/socket.js'
import {summarize} from '../server/summary.js'
import assert from 'node:assert/strict'
const files=new Map(['account.js','ui.js','index.html','stats.html'].map(name=>[name,readFileSync('release/public/campus-goose/'+name)]))
const logged=req=>req.headers.cookie==='fixture=owner'
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(url.pathname==='/api/goose-stats'){
  res.setHeader('Content-Type','application/json')
  if(!logged(req)){res.writeHead(403);res.end();return}
  res.end(JSON.stringify(summarize([],Date.now())))
  return
 }
 if(url.pathname==='/api/goose-account'){
  const action=url.searchParams.get('action')
  if(action==='login')res.setHeader('Set-Cookie','fixture=owner; Path=/api; HttpOnly')
  if(action==='signout')res.setHeader('Set-Cookie','fixture=; Path=/api; Max-Age=0')
  res.setHeader('Content-Type','application/json')
  const session={enabled:true,providers:['email'],signedIn:logged(req),...(logged(req)?{username:'Ken',email:'goose@example.invalid',role:'founder',items:['starter-pin']}:{})}
  setTimeout(()=>res.end(JSON.stringify(session)),action==='session'?120:1)
  return
 }
 const file=url.pathname.split('/').pop()||'index.html'
 if(!files.has(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'text/html')
 res.end(files.get(file))
})
let verifications=0
const {room}=attach(server,{verify:req=>{
 if(!logged(req)||++verifications===1)return false // One stale upgrade, then refresh.
 return {founder:true,username:'Ken',accountId:'fixture-owner'}
},claimed:()=>false})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
const wait=(p,fn)=>p.waitForFunction(fn,undefined,{polling:80,timeout:15000})
const step=(p,n=1)=>p.evaluate(n=>{while(n--)window.step(window.ts=(window.ts??performance.now())+85)},n)
const shot=(p,name)=>p.screenshot({path:'/tmp/ub-'+name+'.jpg',quality:93})
const click=(p,id)=>p.locator('#'+id).evaluate(b=>b.click())
async function page(mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1160,height:740},isMobile:mobile,hasTouch:mobile})
 p.on('pageerror',e=>{console.error(e.message.slice(0,170));errors.push(e.message)})
 await p.addInitScript(holdFrames)
 await p.goto(origin+'/campus-goose/')
 await ready(p)
 await p.evaluate(()=>document.fonts.ready)
 await wait(p,()=>!!window.step&&!!window.gooseIdentity)
 await p.evaluate(()=>window.gooseIdentity())
 await step(p)
 return p
}
async function join(p,name){
 if(name)await p.locator('#nickname').fill(name)
 await click(p,'join')
 await wait(p,()=>!document.getElementById('multiplayer').hidden||!!document.getElementById('joinError').textContent)
 assert.equal(await p.textContent('#joinError'),'')
 await step(p)
}
async function login(p,id){
 await click(p,id)
 if(id==='gooseSignIn'){
  await shot(p,'sign-in')
  await click(p,'gooseUseCode')
  assert.equal(await p.textContent('#gooseAccountTitle'),'Create account')
  await click(p,'gooseUsePassword')
  await click(p,'gooseForgotPassword')
  assert.equal(await p.textContent('#gooseAccountTitle'),'Reset password')
  await click(p,'gooseUsePassword')
 }
 await p.locator('#gooseLoginEmail').fill('goose@example.invalid')
 await p.locator('#gooseLoginPassword').fill('local-test')
 await p.locator('#gooseLoginForm button').evaluate(el=>el.click())
 await wait(p,()=>!document.getElementById('gooseAccountDialog').open&&document.getElementById('nickname').readOnly)
}
try{
 const a=await page(true)
 await a.locator('#nickname').fill('Maple')
 for(const [width,height] of [[320,568],[568,320],[390,844]]){
  await a.setViewportSize({width,height});await a.waitForTimeout(150);await step(a)
  await shot(a,'wardrobe-'+width)
 }
 await a.locator('[data-tab=gear]').evaluate(el=>el.click())
 await a.locator('[data-part=hat][data-choice="1"]').evaluate(el=>el.click())
 await step(a);await shot(a,'gear')
 const b=await page(false)
 await shot(b,'desktop')
 await join(b,'Ken')
 const report='#gooseAccountDialog a[href="/campus-goose/stats.html"]'
 assert.equal(await b.locator(report).evaluate(el=>el.hidden),true)
 await login(a,'gooseSignIn')
 await click(a,'gooseSignIn')
 assert.ok(await a.locator(report).isVisible())
 const [dashboard]=await Promise.all([a.waitForEvent('popup'),a.locator(report).evaluate(el=>el.click())])
 await dashboard.waitForSelector('.kpis')
 assert.equal(await dashboard.locator('#chart div').count(),30)
 await dashboard.close()
 await click(a,'gooseClose')
 console.log('Founder activity link and 30-day report passed.')
 await join(a)
 assert.equal(verifications,2)
 assert.equal(await a.textContent('.playerLabel.own span'),'Ken')
 await wait(b,()=>document.querySelector('.playerLabel.own span').textContent==='Ken 2')
 assert.ok(await a.locator('#flyButton').isVisible())
 assert.ok(await b.locator('#flyButton').isVisible())
 const guest=[...room.players.values()].find(q=>!q.founder)
 await b.keyboard.press('f')
 await b.keyboard.down('e')
 for(let i=0;i<10;i++){await step(b);await b.waitForTimeout(70)}
 await b.keyboard.up('e')
 assert.ok(guest.y>4)
 await b.keyboard.down('c')
 for(let i=0;i<4;i++){await step(b);await b.waitForTimeout(70)}
 await b.keyboard.up('c')
 assert.ok(guest.y>0&&guest.y<5)
 await b.keyboard.press('f')
 for(let i=0;i<16;i++){await step(b);await b.waitForTimeout(70)}
 assert.equal(guest.y,0)
 console.log('Guest flight, climb, descent and landing passed.')
 console.log('Verified owner joined with a colliding guest. Guest stayed in the room.')
 await step(a);await shot(a,'ground')
 await click(a,'flyButton')
 for(let i=0;i<10;i++){await step(a);await a.waitForTimeout(70)}
 assert.ok([...room.players.values()].find(q=>q.founder).y>2)
 await step(b,2);await shot(b,'observer')
 await shot(a,'flying');await step(a,2);await shot(a,'flying-up')
 await click(a,'flyButton')
 for(let i=0;i<13;i++){await step(a);await a.waitForTimeout(70)}
 assert.equal([...room.players.values()].find(q=>q.founder).y,0)
 console.log('Normal goose, takeoff, shared altitude, landing passed.')
 const founder=[...room.players.values()].find(q=>q.founder)
 const place=[founder.x,founder.z]
 await click(a,'pauseButton');await step(a);await shot(a,'pause')
 await click(a,'outfitButton');await step(a);await shot(a,'wardrobe')
 assert.equal(await a.textContent('#solo'),'Cancel')
 await a.locator('[data-tab=scarf]').evaluate(el=>el.click())
 await a.locator('[data-part=scarf][data-choice="1"]').evaluate(el=>el.click())
 await click(a,'join');await step(a)
 await wait(b,()=>document.querySelector('.playerLabel.dev span').style.getPropertyValue('--scarf')==='#f24452')
 assert.equal(room.players.get(founder.id),founder)
 assert.deepEqual([founder.x,founder.z],place)
 assert.equal(founder.look.scarf,1)
 await click(a,'pauseButton');await step(a);await click(a,'outfitButton')
 await a.locator('[data-part=scarf][data-choice="4"]').evaluate(el=>el.click())
 await click(a,'solo');await step(a)
 assert.equal(founder.look.scarf,1)
 assert.equal(await a.locator('.playerLabel.own span').evaluate(el=>el.style.getPropertyValue('--scarf')),'#f24452')
 console.log('Saved and cancelled outfit changes in place, remote look updated.')
 await login(b,'gooseHudBackpack')
 await wait(b,()=>document.querySelector('.playerLabel.own.dev span')?.textContent==='Ken')
 await wait(a,()=>!document.getElementById('studio').hidden)
 assert.equal(room.players.size,1)
 await click(b,'gooseHudBackpack')
 await click(b,'gooseSignOut');await click(b,'gooseSignOut')
 await wait(b,()=>!document.getElementById('studio').hidden&&!document.getElementById('nickname').readOnly)
 assert.notEqual(await b.inputValue('#nickname'),'Ken')
 assert.deepEqual(errors,[])
 console.log('Mid-game sign-in, second device takeover, sign-out and guest name restored.')
}finally{
 await browser.close()
 server.close()
}
