// Run against the local build only. No synthetic guests or play counts in production.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import WebSocket from 'ws'
import {capacity,classic,voiceSamples,speakerIdBytes} from '../src/rules.js'

const server=await preview({preview:{port:0,open:false}})
const origin='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const sockets=[]
async function guest(i){
 const socket=new WebSocket(origin.replace('http:','ws:')+'/api/flock',{origin,handshakeTimeout:5000})
 sockets.push(socket)
 const seen=new Set()
 let moves=0,packets=0
 socket.on('message',(raw,binary)=>{
  if(binary){
   assert.equal(raw.length,speakerIdBytes+1+voiceSamples)
   packets++
   return
  }
  const event=JSON.parse(raw)
  if(event.type==='tick')for(const p of event.changes){
   seen.add(p.id);moves++
  }
 })
 await once(socket,'open')
 socket.send(JSON.stringify({type:'join',name:'Goose '+i,token:crypto.randomUUID().replaceAll('-',''),
  look:{...classic,hat:i%4,scarf:i%6,feathers:Math.floor(i/4)%6,shades:i%7===0}}))
 const first=JSON.parse((await once(socket,'message'))[0])
 assert.equal(first.type,'welcome')
 return {socket,seen,self:first.self,get moves(){return moves},get packets(){return packets}}
}
try{
 const p=await browser.newPage({viewport:{width:1280,height:780}})
 const errors=[],seen=new Set()
 p.on('pageerror',e=>errors.push(e))
 p.on('websocket',s=>s.on('framereceived',({payload})=>{
  if(typeof payload!=='string')return
  const msg=JSON.parse(payload)
  if(msg.type==='tick')for(const q of msg.changes)seen.add(q.id)
 }))
 // Step the renderer independently of the network on software-rendered CI.
 await p.addInitScript(()=>{window.requestAnimationFrame=f=>window.step=f})
 await p.goto(origin)
 const wait=(f,arg)=>p.waitForFunction(f,arg,{polling:80,timeout:25000})
 const click=id=>p.locator('#'+id).evaluate(b=>b.click())
 const step=()=>p.evaluate(()=>window.step(window.now=(window.now??performance.now())+130))
 await wait(()=>!!window.step)
 await p.locator('#nickname').fill('Maple')
 await click('join')
 await wait(()=>document.querySelector('#population').textContent==='1')
 await click('skipVoice')
 const guests=await Promise.all(Array.from({length:capacity-1},(_,i)=>guest(i+1)))
 await wait(n=>Number(document.querySelector('#population').textContent)===n,capacity)
 await step()
 await p.screenshot({path:'/tmp/goose-crowd.jpg',quality:90})
 await click('playersButton')
 assert.equal(await p.locator('#people .person').count(),capacity-1)
 assert.equal(await p.textContent('#socialTitle'),'On campus · '+capacity+'/'+capacity)
 await click('exitSocial')
 // Keep the room busy for several seconds. Each moving guest must see
 // the other guests, and every update is sent over an actual socket.
 for(let frame=0;frame<90;frame++){
  const dz=.15*Math.sin(frame*.5)
  for(const {self,socket} of guests)socket.send(JSON.stringify({type:'move',x:self.x,z:self.z+dz,walk:.5,heading:1.57}))
  await delay(66)
 }
 await delay(200)
 assert.equal(seen.size,capacity-1)
 for(const g of guests){
  assert.equal(g.socket.readyState,WebSocket.OPEN)
  assert(g.seen.size>=capacity-2)
  assert(g.moves>60*(capacity-2))
 }
 console.log('Crowd passed:',capacity,'players,',seen.size,'moving guests. Minimum updates received per guest:',Math.min(...guests.map(g=>g.moves)))
 // Render a fresh message for each viewport. A software screenshot can
 // take longer than the bubble's lifetime.
 const checkLabels=async text=>{
  guests[0].socket.send(JSON.stringify({type:'chat',text}))
  await wait(text=>document.querySelector('#log').textContent.includes(text),text)
  await step()
  const {overlap,chat}=await p.evaluate(text=>{
   const visible=[...document.querySelectorAll('.playerLabel')].filter(n=>!n.hidden&&getComputedStyle(n).visibility==='visible')
   const rects=visible.map(n=>n.getBoundingClientRect())
   const overlap=rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top))
   return {overlap,chat:visible.some(n=>n.innerText.includes(text))}
  },text)
  assert(!overlap,'Names overlap')
  assert(chat,'Speech bubble hidden behind a name')
 }
 await checkLabels('Go Bulls!')
 await p.screenshot({path:'/tmp/goose-crowd-chat.jpg',quality:91})
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
 await checkLabels('Hello UB!')
 await p.screenshot({path:'/tmp/goose-crowd-mobile.jpg',quality:90})
 await click('mapButton')
 await wait(()=>document.getElementById('mapPopulation').textContent==='49 other geese')
 const marker=await p.evaluate(()=>{
  const map=document.getElementById('map'),r=map.getBoundingClientRect()
  const data=map.getContext('2d').getImageData(0,0,map.width,map.height).data
  for(let i=0;i<data.length;i+=4)if(data[i]===187&&data[i+1]===23&&data[i+2]===83)
   return [r.x+i/4%map.width*r.width/map.width,r.y+Math.floor(i/4/map.width)*r.height/map.height]
 })
 assert(marker,'Missing crowd marker')
 await p.mouse.click(...marker)
 const names=()=>document.getElementById('mapReadout').textContent.split(' · ').length
 assert.equal(await p.evaluate(names),49)
 await p.screenshot({path:'/tmp/guest-arcade-crowd.jpg',quality:92})
 guests.at(-1).socket.send(JSON.stringify({type:'travel',index:9}))
 await wait(()=>document.getElementById('mapReadout').textContent.split(' · ').length===48)
 await click('close')
 console.log('Crowd marker lists the whole group and updates as players travel.')
 // In the same full room, use synthetic voice frames for all 49 socket
 // clients. One is now far away and the browser never opted in.
 for(const g of guests)g.socket.send(JSON.stringify({type:'voice',mode:'mic'}))
 const sample=Buffer.alloc(voiceSamples,137)
 for(let n=0;n<45;n++){
  for(const g of guests)g.socket.send(sample)
  await delay(40)
 }
 await delay(200)
 assert.equal(guests.at(-1).packets,0)
 for(const g of guests.slice(0,-1)){
  assert.equal(g.socket.readyState,WebSocket.OPEN)
  assert(g.packets>=80&&g.packets<300,'Unexpected voice volume '+g.packets)
 }
 console.log('Simultaneous synthetic audio stayed local in a full room.')
 // Now opt the phone into listening. All four audible geese should be
 // identifiable once each, even when the crowd obscures some name tags.
 await click('voiceButton');await click('listen')
 await wait(()=>document.getElementById('voiceButton').dataset.mode==='listen')
 const speech=Buffer.alloc(voiceSamples,190)
 const feed=setInterval(()=>{for(const g of guests)g.socket.send(speech)},40)
 try{
  await wait(()=>document.querySelectorAll('.playerLabel.speaking').length>=4)
  await delay(550)
  // Let layout settle as hidden labels move into the voice controls.
  for(let i=0;i<5;i++)await step()
  const speakers=await p.evaluate(()=>{
   const shown=n=>n.offsetWidth&&getComputedStyle(n).visibility==='visible'
   const badges=[...document.querySelectorAll('.playerLabel.speaking span,.voiceChip')].filter(shown)
   const rects=[...badges,document.getElementById('voiceHint'),document.getElementById('voiceButton')].filter(shown).map(n=>n.getBoundingClientRect())
   const overlap=rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top))
   return {names:badges.map(n=>n.textContent),overlap}
  })
  await p.screenshot({path:'/tmp/goose-crowd-voice.jpg',quality:91})
  assert.equal(speakers.names.length,4)
  assert.equal(new Set(speakers.names).size,4)
  assert(!speakers.overlap,'Voice indicators overlap')
 }finally{clearInterval(feed)}
 await wait(()=>!document.querySelector('.speaking,.voiceChip'))
 console.log('The phone identified four simultaneous speakers and cleared them on silence.')
 assert.deepEqual(errors,[])
}finally{
 for(const socket of sockets)socket.terminate()
 await browser.close()
 await server.close()
}
