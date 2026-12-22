import {holdFrames,ready} from './test/frames.mjs'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage({viewport:{width:1120,height:672}})
p.on('pageerror',e=>console.log(e));p.on('console',msg=>console.log(msg.text().slice(0,450)))
await p.evaluate(holdFrames)
await p.setContent(readFileSync('Campus-Goose.html','utf8'))
await ready(p)
await p.evaluate(()=>document.fonts.ready)
for(const i of process.argv.slice(2)){
 if(i!=='0'){
  await p.keyboard.press("m")
  if(i==='1')await p.screenshot({path:'/tmp/overview.jpg',quality:90})
  await p.evaluate(n=>document.querySelector('#travel [data-stop="'+n+'"]').click(),i)
 }
 await p.evaluate(()=>window.step(performance.now()))
 await p.screenshot({path:'/tmp/view'+i+'.jpg',quality:92})
 console.log(i)
}
}finally{await browser.close()}
