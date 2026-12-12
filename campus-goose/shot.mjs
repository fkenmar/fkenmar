import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
for(const phone of [true,false]){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1360,height:800},isMobile:phone,hasTouch:phone,offline:true})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e)})
 await p.setContent(readFileSync('Campus-Goose.html','utf8'))
 await p.waitForFunction(()=>document.getElementById('mini').getContext('2d').getImageData(180,180,1,1).data[3]===255)
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:phone?'/tmp/mobile.jpg':'/tmp/test.jpg',quality:94})
 console.log('initial view',phone)
 if(phone){
  await p.tap('#beep')
  await p.tap('#mapButton')
 }else await p.keyboard.press('m')
 assert(await p.locator('#mapPage').isVisible())
 assert.equal(errors.length,0)
 await p.close()
}
}finally{await browser.close()}
