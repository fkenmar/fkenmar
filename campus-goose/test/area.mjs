import {holdFrames,ready} from './frames.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {stops,campusCount,limits} from '../src/spots.js'

const server=await preview({preview:{port:0,open:false}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1100,height:740},hasTouch:true,isMobile:true})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))})
p.on('console',m=>{if(m.text().includes('Obstructed point'))errors.push(m.text())})
const click=s=>p.locator(s).evaluate(b=>b.click())
const step=()=>p.evaluate(()=>window.step(window.ts=(window.ts??performance.now())+150))
const shot=name=>p.screenshot({path:'/tmp/ub-'+name+'.jpg',quality:93})
const selected=()=>p.locator('#map').getAttribute('data-scope')
try{
 await p.addInitScript(holdFrames)
 await p.goto(url)
 await ready(p)
 await p.locator('#nickname').fill('Juniper')
 await click('#solo')
 await step()
 await click('#mapButton')
 assert.equal(await selected(),'campus')
 assert.equal(await p.locator('#travel button:visible').count(),campusCount)
 await shot('map-campus')
 await click('#areaView')
 assert.equal(await p.locator('#travel button:visible').count(),stops.length-campusCount)
 await shot('map-wide')
 for(let i=campusCount;i<stops.length;i++){
  await p.locator('#travel button').nth(i).evaluate(b=>b.click())
  await step()
  await shot('stop-'+i)
  const place=await p.textContent('#location')
  console.log(i,place)
  assert.equal(place,stops[i][0])
  await click('#mapButton')
  assert.equal(await selected(),'area')
 }
 await p.setViewportSize({width:390,height:844})
 await shot('map-phone')
 // Tap an actual overview pin on a small screen at the same projected
 // position as University Place. It should take us out of the map.
 const [left,top,right,bottom]=limits
 const [,x,z]=stops[campusCount]
 const r=await p.locator('#map').boundingBox()
 const k=Math.min(1280/(right-left+240),1120/(bottom-top+240))*r.width/1280
 await p.touchscreen.tap(r.x+r.width/2+(x-(left+right)/2)*k,r.y+r.height/2+(z-(top+bottom)/2)*k)
 await step()
 assert.equal(await p.textContent('#location'),'University Place')
 await shot('university-phone')
 const tap=async id=>{
  const rect=await p.locator('#'+id).boundingBox()
  assert(rect,id+' missing on phone')
  await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
 }
 await tap('flyButton')
 await step();await step()
 assert.equal(await p.textContent('#flyButton span'),'Land')
 assert.ok(parseInt(await p.textContent('#flyAlt'))>0)
 await shot('amherst-flight')
 await tap('flyButton')
 for(let i=0;i<9;i++)await step()
 assert.equal(await p.textContent('#flyButton span'),'Fly')
 assert.ok(await p.locator('#flyPad').isHidden())
 await click('#mapButton')
 await click('#campusView')
 await shot('map-campus-phone')
 await click('#travel button:first-child')
 await step()
 assert.equal(await p.textContent('#location'),'Student Union')
 assert.deepEqual(errors,[])
 console.log('Returned from Amherst to campus on mobile.')
}finally{
 await browser.close()
 await server.close()
}
