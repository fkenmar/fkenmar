// Allow real browser paints through the startup screen, then let tests
// advance each game frame without racing the software WebGL renderer.
export function holdFrames(){
 const frame=window.requestAnimationFrame.bind(window)
 let started=false
 window.requestAnimationFrame=fn=>{
  if(!started&&document.getElementById('campusLoading')?.open)return frame(fn)
  started=true
  window.step=fn
 }
}
export async function ready(page){
 await page.waitForFunction(()=>typeof window.step==='function'&&!document.getElementById('campusLoading')?.open,null,{polling:60,timeout:45000})
}
