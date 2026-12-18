import {clamp} from './kit'
import {blocked} from './land'
import {maxAltitude} from './rules'

export function flightControls(ui,canFly,trafficBlocked){
 const panel=document.createElement('div')
 panel.id='flight'
 panel.hidden=true
 panel.innerHTML=`<div id="flyPad" hidden>
  <button type="button" id="flyUp" aria-label="Fly higher" title="Climb (E)">↑</button>
  <span id="flyAlt"></span>
  <button type="button" id="flyDown" aria-label="Fly lower" title="Descend (C)">↓</button>
 </div>
 <button type="button" id="flyButton" aria-pressed="false" class="dark" title="Fly or land (F)">
 <svg viewBox="0 0 28 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M14 18C6 18 4 11 2 5c6 0 10 3 12 8 2-5 6-8 12-8-2 6-4 13-12 13ZM14 13v8"/></svg><span>Fly</span>
 </button>`
 document.body.append(panel)
 const button=panel.querySelector('#flyButton'),pad=panel.querySelector('#flyPad'),alt=panel.querySelector('#flyAlt')
 let height=0,on=false,velocity=0,lift=false
 const held=new Set()
 const available=()=>canFly()&&!ui.paused&&!document.body.matches('.dressing,.socialOpen,.onField')&&document.getElementById('fieldStart').hidden
 function paint(){
  button.setAttribute('aria-pressed',String(on))
  button.querySelector('span').textContent=on?'Land':'Fly'
  pad.hidden=!on
 }
 function reset(y=0){
  height=y;velocity=0;lift=false;on=y>0;held.clear();paint()
 }
 function toggle(){
  if(!available())return
  held.clear()
  on=!on;lift=on&&height<3.4
  paint()
 }
 button.onclick=toggle
 for(const [id,direction] of [['flyUp','up'],['flyDown','down']]){
  const b=document.getElementById(id)
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(direction);lift=false}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>held.delete(direction)
  b.oncontextmenu=e=>e.preventDefault()
 }
 window.addEventListener('keydown',e=>{
  if(!available()||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable],dialog'))return
  if(e.code==='KeyF'&&!e.repeat){toggle();e.preventDefault()}
  if(on&&['KeyE','KeyC'].includes(e.code)){held.add(e.code);lift=false;e.preventDefault()}
 })
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',()=>held.clear())
 function update(dt,pos){
  panel.hidden=!available()
  if(panel.hidden)held.clear()
  if(!canFly()){
   if(on||height)reset()
   return 0
  }
  if(!on&&!height)return 0
  const up=held.has('up')||held.has('KeyE'),down=held.has('down')||held.has('KeyC')
  if(height>=3.4)lift=false
  const target=on?(Number(up||lift)-Number(down))*6.8:-Math.min(8,2+height*2)
  velocity+=(target-velocity)*(1-Math.exp(-dt*8))
  const next=clamp(height+velocity*dt,0,maxAltitude)
  const vehicle=next<height&&trafficBlocked(pos.x,pos.z,next,.64)
  if(vehicle||(next!==height&&blocked(pos.x,pos.z,next,.64))){
   velocity=0
   if(!on){on=true;paint();ui.toast(vehicle?'Fly clear of traffic to land':'Fly clear of the roof to land')}
  }else height=next
  if(height===0&&velocity<=0&&!lift)reset()
  else if(height===maxAltitude)velocity=Math.min(0,velocity)
  const label=Math.round(height)+' m'
  if(alt.textContent!==label)alt.textContent=label
  return height
 }
 return {reset,update,get height(){return height},get on(){return on},get climb(){return velocity}}
}
