import {icon} from './icons'

// Show the last five 40 ms levels. Only the live mic button or the
// listener's local UI needs them, so there's no extra network message.
function bars(parent){
 const meter=document.createElement('i')
 meter.className='voiceBars'
 meter.setAttribute('aria-hidden','true')
 meter.innerHTML='<i></i>'.repeat(5)
 parent.append(meter)
 return meter
}
function badge(parent){
 parent.insertAdjacentHTML('afterbegin',icon('mic'))
 return bars(parent)
}

export function speechMeter(label,button){
 const name=label.querySelector('span')
 const tag=badge(name)
 const local=button&&bars(button)
 let chip,away,expiry
 const history=[0,0,0,0,0]
 function reset(){
  clearTimeout(expiry)
  history.fill(0)
  label.classList.remove('speaking')
  button?.classList.remove('speaking')
  local?.removeAttribute('style')
  chip?.remove()
 }
 function position(){
  if(button||!label.classList.contains('speaking'))return
  if(!label.hidden&&label.style.visibility!=='hidden'){
   chip?.remove()
   return
  }
  if(!chip){
   chip=document.createElement('span')
   chip.className='voiceChip'
   chip.textContent=name.textContent
   away=badge(chip)
  }
  if(!chip.isConnected){
   document.getElementById('voiceSpeakers').append(chip)
   away.style.cssText=tag.style.cssText
  }
 }
 function sample(peak){
  // Ignore silence in the short tail after speech. Log scaling makes
  // quieter voices readable without saturating at normal speech levels.
  if(peak<.005)return
  const level=Math.min(1,.18+.82*Math.log(peak/.005)/Math.log(64))
  history.shift();history.push(level)
  const scales=history.map((v,i)=>'--s'+i+':'+v.toFixed(2)).join(';')
  tag.style.cssText=scales
  label.classList.add('speaking')
  if(local){
   local.style.cssText=scales
   button.classList.add('speaking')
  }else{
   if(away?.isConnected)away.style.cssText=scales
   position()
  }
  clearTimeout(expiry)
  expiry=setTimeout(reset,300)
 }
 function dispose(){
  reset()
  tag.remove()
  name.querySelector('svg')?.remove()
  local?.remove()
 }
 return {sample,position,dispose}
}
