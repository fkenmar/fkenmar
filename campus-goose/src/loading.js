import './loading.css'

const cover=document.getElementById('campusLoading')
const status=document.getElementById('loadingStatus')
const reload=document.getElementById('reloadCampus')
let timer,joining=false,restoring=false

// A modal blocks taps and focus. Also keep window-level game shortcuts from
// acting on the campus that's underneath it.
window.addEventListener('keydown',event=>{
 if(cover.open)event.stopImmediatePropagation()
},true)

function show(){
 status.textContent=restoring?'Restoring campus…':joining?'Joining campus…':'Loading campus…'
 if(cover.open)return
 reload.hidden=true
 cover.classList.remove('failed')
 cover.showModal()
 timer=setTimeout(()=>{reload.hidden=false},15000)
}

export const loading={
 // Let the loading screen and browser input advance between large GIS passes.
 // The cover remains modal until the first successful WebGL frame.
 stage(text,done){
  if(!restoring&&!joining&&!cover.classList.contains('failed')){
   status.textContent=text
   cover.style.setProperty('--progress',done+'%')
   cover.dispatchEvent(new Event('progress'))
  }
  return new Promise(resolve=>setTimeout(resolve,16))
 },
 join(){
  joining=true
  show()
 },
 joined(){
  joining=false
 },
 lost(){
  restoring=true
  show()
 },
 restored(){
  restoring=false
  show()
 },
 failed(message){
  show()
  cover.classList.add('failed')
  status.textContent=message
  reload.hidden=false
 },
 rendered(){
  if(!cover.open||joining||restoring)return
  clearTimeout(timer)
  cover.style.removeProperty('--progress')
  cover.close()
 }
}
