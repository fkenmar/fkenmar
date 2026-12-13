// Some mobile WebKit versions still apply smart zoom after rapid taps.
// Cancel only the second default gesture. Keep buttons responsive on both
// taps and leave text selection, real pinch gestures and scrolling alone.
export function guardTaps(){
 let start,previous
 document.addEventListener('touchstart',e=>{
  start=e.touches.length===1?e.touches[0]:null
  if(!start)previous=null
 },{passive:true,capture:true})
 document.addEventListener('touchend',e=>{
  const touch=e.changedTouches[0],from=start
  start=null
  if(!from||e.touches.length||!touch||Math.hypot(from.clientX-touch.clientX,from.clientY-touch.clientY)>10||
   e.target.closest('input,textarea,select,[contenteditable],label,a')){
   previous=null;return
  }
  const {clientX:x,clientY:y}=touch,now=performance.now(),last=previous
  previous={x,y,now}
  if(!last||now-last.now>360||Math.hypot(x-last.x,y-last.y)>34||!e.cancelable)return
  e.preventDefault()
  const button=e.target.closest('button')
  if(button&&!button.disabled&&button.contains(document.elementFromPoint(x,y)))button.click()
 },{capture:true,passive:false})
 document.addEventListener('dblclick',e=>{
  if(!e.target.closest('input,textarea,select,[contenteditable]'))e.preventDefault()
 },{capture:true})
}
