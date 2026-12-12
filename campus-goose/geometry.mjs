import {build} from 'vite'
import {chromium} from 'playwright-core'
const [bundle]=await build({logLevel:'error',build:{write:false,minify:false,lib:{entry:'tools/geometry.js',name:'GeometryChecks',formats:['iife']}}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.error(e))
 await page.addScriptTag({content:bundle.output[0].code})
 console.log(await page.evaluate(()=>window.validate()))
}finally{await browser.close()}
