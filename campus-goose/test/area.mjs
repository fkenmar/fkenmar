import {holdFrames,ready} from './frames.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {stops,campusCount} from '../src/spots.js'
import {venues} from '../shared/arcade.js'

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
const search=p.locator('#mapSearch')
const destinations=p.locator('#travel button[data-stop]:visible')
const stop=i=>'#travel button[data-stop="'+i+'"]'
const camera=()=>p.locator('#map').evaluate(c=>({
 zoom:Number(c.dataset.zoom),x:Number(c.dataset.centerX),z:Number(c.dataset.centerZ)
}))
async function checkGamePin(){
 const present=await p.locator('#map').evaluate(c=>{
  const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]===18&&pixels[i+1]===80&&pixels[i+2]===181)return true
  return false
 })
 assert(present,'The overview should include a gamepad even when campus is crowded')
}
const center=async selector=>{
 const rect=await p.locator(selector).boundingBox()
 assert(rect,selector+' missing')
 return {x:rect.x+rect.width/2,y:rect.y+rect.height/2}
}
const tap=async selector=>{
 const {x,y}=await center(selector)
 await p.touchscreen.tap(x,y)
}
const waitZoom=zoom=>p.waitForFunction(previous=>Number(document.getElementById('map').dataset.zoom)!==previous,
 zoom,{polling:50,timeout:4000})
async function checkDestinations(){
 assert(await p.isVisible('#map'))
 const ids=await destinations.evaluateAll(buttons=>buttons.map(b=>Number(b.dataset.stop)))
 assert.deepEqual(ids.sort((a,b)=>a-b),stops.map((_,i)=>i))
}
async function pinch(){
 const {x,y}=await center('#map')
 const session=await p.context().newCDPSession(p)
 try{
  // Chromium generates real pointer events for both fingers, including capture.
  const touch=(type,r)=>session.send('Input.dispatchTouchEvent',{type,
   touchPoints:r?[{x:x-r,y,id:1},{x:x+r,y,id:2}]:[]})
  await touch('touchStart',24)
  for(const r of [36,54,72])await touch('touchMove',r)
  await touch('touchEnd')
 }finally{await session.detach()}
}
try{
 await p.addInitScript(holdFrames)
 await p.goto(url)
 await ready(p)
 await p.locator('#nickname').fill('Juniper')
 await click('#solo')
 await step()
 await click('#mapButton')
 assert.equal(await p.locator('#mapScope,#campusView,#areaView,#map[data-scope]').count(),0)
 await checkDestinations()
 assert.equal(await p.locator('#travel [data-game]:visible').count(),venues.length)
 assert.equal((await camera()).zoom,1)
 await shot('map-wide')
 await checkGamePin()
 await click('#mapZoomIn')
 const close=await camera()
 assert(close.zoom>1)
 await click('#mapZoomOut')
 assert((await camera()).zoom<close.zoom)
 await click('#mapAll')
 const {x,y}=await center('#map')
 await p.mouse.move(x,y)
 await p.mouse.wheel(0,-300)
 await waitZoom(1)
 const before=await camera()
 assert(before.zoom>1)
 await p.mouse.down()
 await p.mouse.move(x-70,y-48,{steps:5})
 await p.mouse.up()
 const after=await camera()
 assert(after.x!==before.x||after.z!==before.z,'Dragging should move the map')
 await checkDestinations()
 await click('#mapLocate')
 const located=await camera()
 const [,spawnX,spawnZ]=stops[0]
 assert(Math.hypot(located.x-spawnX,located.z-spawnZ)<Math.hypot(after.x-spawnX,after.z-spawnZ))
 await shot('map-located')
 // M and Space must reach search without toggling the map or honking.
 await search.focus()
 await p.keyboard.type('mApLe RiDgE')
 assert.equal(await search.inputValue(),'mApLe RiDgE')
 assert.equal(await destinations.count(),1)
 assert.match(await destinations.textContent(),/Maple Ridge/)
 const found=await camera()
 assert.equal(found.x,stops[13][1])
 assert.equal(found.z,stops[13][2])
 await p.keyboard.press('Escape')
 assert.equal((await camera()).zoom,1)
 await checkDestinations()
 await search.fill('ub')
 assert.equal(await destinations.count(),campusCount)
 await search.fill('games')
 assert.equal(await p.locator('#travel [data-game]:visible').count(),venues.length)
 assert.equal(await destinations.count(),0)
 await search.fill('not a real destination')
 assert.equal(await destinations.count(),0)
 assert(await p.isVisible('#mapEmpty'))
 await click('#mapClear')
 assert.equal(await search.inputValue(),'')
 assert(await p.isHidden('#mapEmpty'))
 await checkDestinations()
 for(let i=campusCount;i<stops.length;i++){
  await click(stop(i))
  await step()
  await shot('stop-'+i)
  const place=await p.textContent('#location')
  console.log(i,place)
  assert.equal(place,stops[i][0])
  await click('#mapButton')
  await checkDestinations()
 }
 await p.setViewportSize({width:390,height:844})
 await click('#mapAll')
 await p.waitForTimeout(200)
 await shot('map-phone')
 await checkGamePin()
 await pinch()
 await waitZoom(1)
 assert((await camera()).zoom>1)
 assert.equal(await p.evaluate(()=>visualViewport.scale),1)
 await checkDestinations()
 await tap('#mapAll')
 assert.equal((await camera()).zoom,1)
 await search.fill('University Place')
 assert.equal(await destinations.count(),1)
 await shot('map-search-phone')
 // Search centers the named pin in the map space above the zoom controls.
 // Tapping the actual illustration must travel just like a list selection.
 const pin=await center('#map')
 await p.touchscreen.tap(pin.x,pin.y-47/2)
 await step()
 assert.equal(await p.textContent('#location'),'University Place')
 await shot('university-phone')
 await tap('#flyButton')
 await step();await step()
 assert.equal(await p.textContent('#flyButton span'),'Land')
 assert.ok(parseInt(await p.textContent('#flyAlt'))>0)
 await shot('amherst-flight')
 await tap('#flyButton')
 for(let i=0;i<9;i++)await step()
 assert.equal(await p.textContent('#flyButton span'),'Fly')
 assert.ok(await p.locator('#flyPad').isHidden())
 await tap('#mapButton')
 await checkDestinations()
 await search.fill('student union')
 await tap(stop(0))
 await step()
 assert.equal(await p.textContent('#location'),'Student Union')
 await tap('#radar')
 await search.fill('Bills Kickoff')
 await tap('#travel [data-game="3"]')
 assert(await p.isHidden('#map'))
 assert.equal(await p.textContent('#fieldName'),'Bills Kickoff')
 assert.deepEqual(errors,[])
 console.log('Unified map, zoom, pan, search and mobile round trip passed.')
}finally{
 await browser.close()
 await server.close()
}
