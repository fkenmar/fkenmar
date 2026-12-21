import {onCampus,campusCount} from './spots'
import {atVenue} from '../shared/arcade.js'
import {clamp,hypot} from './kit'
import {places,shore,stops} from './land'
import {poopCooldownMs} from './rules'
import {setupMap} from './map'
import {openAudio,currentAudio,output} from './audio'
const $=id=>document.getElementById(id)
const mobile=matchMedia('(pointer:coarse)').matches
// Shared town boundary along Niagara Falls Blvd, simplified from OSM way 1022053807.
const townLine=[[-3038,-1778],[-3045,-781],[-3052,48],[-3058,278],[-3061,717],[-3074,1312],[-3095,2127]]
function town(x,z){
 if(onCampus(x,z))return 'North Campus'
 if(x<-3038)for(let i=1;i<townLine.length;i++){
  const [a,b]=townLine[i-1],[u,v]=townLine[i]
  if(z<=v)return x<a+(u-a)*(z-b)/(v-b)?'Tonawanda':'Amherst'
 }
 return 'Amherst'
}
let sound=true
function enableAudio(){
 if(sound)openAudio()
}
function tone(freq,end,length,vol,delay=0,horn=false){
 const audio=currentAudio()
 if(!audio||!sound)return
 const now=audio.currentTime+delay,o=audio.createOscillator(),v=audio.createGain()
 o.type=horn?'sawtooth':'sine'
 o.frequency.setValueAtTime(freq,now)
 if(horn)o.frequency.exponentialRampToValueAtTime(freq*1.36,now+.059)
 o.frequency.exponentialRampToValueAtTime(end,now+length)
 v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(vol,now+.032)
 v.gain.setValueAtTime(vol,now+length*.53);v.gain.exponentialRampToValueAtTime(.0001,now+length)
 const filter=audio.createBiquadFilter()
 filter.type='lowpass';filter.frequency.value=horn?1150:2800;filter.Q.value=2.5
 o.connect(filter).connect(v).connect(output().effects);o.start(now);o.stop(now+length)
}
function call(vol=1,note=285){
 tone(note,note*.76,.35,.094*vol,0,true)
 tone(note*1.53,note*1.095,.29,.05*vol,.018,true)
}
export function setupUI({reset,honk,poop,locked,openChat,markers,goal,onSound}){
 const map=setupMap(),keys=new Set(),pressed=new Set()
 let x=0,z=0,lookX=0,lookY=0,drag,stick,page='',pos,yaw=0,notifyTimer,honkTimer,lastMini=-1
 const guides=mobile?[['Move','Use joystick'],['Run','Push to edge'],['Look','Swipe'],['Fly or land','Tap Fly or Land'],['Altitude','Hold ↑ or ↓'],['Call geese','Tap Honk'],['Poop','Tap Poop'],['Campus games','Tap Games']]:[['Move','W A S D'],['Look','Drag or ← →'],['Run','Hold Shift'],['Fly or land','F'],['Climb / descend','E / C'],['Honk','Space'],['Poop','P'],['Quests and shop','J'],['Campus games','G'],['Play nearby','R'],['Campus map','M'],['Pause','Esc']]
 $('guide').innerHTML=guides.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')
 function toast(msg){
  $('toast').textContent=msg;$('toast').classList.add('show')
  clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('toast').classList.remove('show'),2400)
 }
 function release(){
  keys.clear();pressed.clear();x=z=lookX=lookY=0;drag=stick=null;$('stick').firstChild.style.transform=''
 }
 let mapTimer
 function show(which=''){
  clearInterval(mapTimer)
  page=which;release()
  $('veil').hidden=!page
  $('heading').textContent=page==='map'?'Explore':'Paused'
  $('mapScope').hidden=$('mapPage').hidden=page!=='map';$('pausePage').hidden=page!=='pause'
  if(page==='map'){
   $('mapReadout').textContent=''
   const redraw=()=>map('map',pos||{x:-28,z:-158},yaw,goal(),markers())
   const scope=wide=>{
    $('map').dataset.scope=wide?'area':'campus'
    $('campusView').setAttribute('aria-pressed',!wide)
    $('areaView').setAttribute('aria-pressed',wide)
    for(const [i,b] of [...$('travel').children].entries())b.hidden=wide!==(i>=campusCount)
    $('travel').scrollTop=$('panel').scrollTop=0
    redraw()
   }
   $('areaView').onclick=()=>scope(true)
   $('campusView').onclick=()=>scope(false)
   scope(!!pos&&!onCampus(pos.x,pos.z))
   mapTimer=setInterval(redraw,250)
   $('progress').textContent=goal()?'◆ '+goal().name:''
  }
  if(page)$('close').focus()
  else document.activeElement.blur()
 }
 stops.forEach(([name],i)=>{
  const b=document.createElement('button')
  if(i>=campusCount)b.dataset.number=i-campusCount+1
  b.textContent=name;b.onclick=()=>{reset(i);show()};$('travel').appendChild(b)
 })
 $('map').addEventListener('destination',e=>$('travel').children[e.detail].click())
 for(const id of ['mapButton','radar'])$(id).onclick=()=>show('map')
 $('unionMeetup').onclick=()=>{reset(0);show()}
 $('pauseButton').onclick=()=>show('pause')
 $('veil').onclick=e=>{if(e.target===$('veil'))show()}
 $('resume').onclick=$('close').onclick=()=>show()
 $('start').onclick=()=>{reset();show();toast('Back at the Student Union')}
 $('sound').onclick=()=>{sound=!sound;onSound();$('sound').textContent=sound?'Sound on':'Sound off';if(sound){enableAudio();tone(800,980,.11,.08)}}
 $('beep').onclick=()=>{enableAudio();honk()}
 let readyAt=0,cooldownTimer,plopTimer
 function cooldown(ms=poopCooldownMs){
  readyAt=performance.now()+ms
  clearTimeout(cooldownTimer)
  function update(){
   const seconds=Math.max(0,Math.ceil((readyAt-performance.now())/1000))
   $('poopTouch').disabled=$('poopKey').disabled=seconds>0
   $('poopTouch').lastElementChild.textContent=seconds?seconds+'s':'Poop'
   $('poopKey').firstElementChild.textContent=seconds?seconds+'s':'P'
   if(seconds)cooldownTimer=setTimeout(update,Math.max(1,readyAt-performance.now()-1000*(seconds-1)))
  }
  update()
 }
 function tryPoop(){
  if(page||locked()||performance.now()<readyAt)return
  enableAudio()
  if(poop())cooldown()
 }
 $('poopTouch').onclick=$('poopKey').onclick=tryPoop
 window.addEventListener('keydown',e=>{
  const k=e.code
  if(locked()||e.ctrlKey||e.metaKey||e.altKey)return
  if(!page&&k==='Enter'&&!e.repeat&&!e.target.closest('button')){
   e.preventDefault();openChat();return
  }
  if(!e.repeat&&k==='Escape')return show(page?'':'pause')
  if(!e.repeat&&k==='KeyM')return show(page==='map'?'':'map')
  if(page)return
  enableAudio()
  if(k==='KeyP'){e.preventDefault();if(!e.repeat)tryPoop();return}
  if(k==='Space'){e.preventDefault();if(!e.repeat)honk()}
  keys.add(k);pressed.add(k)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!page&&!locked())show('pause')})
 $('world').onpointerdown=e=>{
  if(drag||page||locked())return
  enableAudio();drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  e.target.setPointerCapture(e.pointerId)
 }
 $('world').onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  lookX-=(e.clientX-drag.x)*(mobile?.0075:.005)
  lookY+=(e.clientY-drag.y)*.004
  drag.x=e.clientX;drag.y=e.clientY
 }
 $('world').onlostpointercapture=()=>drag=null
 const pad=$('stick')
 pad.onpointerdown=e=>{enableAudio();stick=e.pointerId;pad.setPointerCapture(stick);pad.onpointermove(e)}
 pad.onpointermove=e=>{
  if(e.pointerId!==stick)return
  const b=pad.getBoundingClientRect()
  x=(e.clientX-b.x-b.width/2)/40;z=(b.y+b.height/2-e.clientY)/40
  const d=Math.max(1,hypot(x,z));x/=d;z/=d
  pad.firstChild.style.transform='translate('+x*34+'px,'+(-z*34)+'px)'
 }
 pad.onlostpointercapture=()=>{x=z=0;stick=null;pad.firstChild.style.transform=''}
 const down=(...k)=>k.some(key=>keys.has(key)||pressed.has(key))
 return {
  openAudio,get sound(){return sound},
  release,toast,cooldown,dismiss:()=>show(),
  plop(distance,own,label='PLOP!',power=0){
   const delay=label==='PLOP!'?.36:0
   const volume=Math.max(own?.48:0,clamp(1-distance/(14+power*12),0,1))
   if(volume){
    tone(260,72-power*27,.13+power*.08,.145*volume,delay)
    tone(385,142,.088,.065*volume,delay+.105)
    if(power)tone(label==='SPLASH!'?720:175,80,.22,.08*volume*power,delay+.04)
   }
   if(!own)return
   $('plop').textContent=label
   $('plop').hidden=false
   clearTimeout(plopTimer)
   plopTimer=setTimeout(()=>$('plop').hidden=true,1160)
  },
  chime(win){enableAudio();tone(win?725:310,win?1100:175,.12,.057)},
  get paused(){return !!page||$('jobBoard').open||$('arcade').open||$('gooseAccountDialog').open},
  control(flying=false){
   if(locked()){release();return {x:0,z:0,lookX:0,lookY:0,turn:0}}
   const input={x:x+down('KeyD')-down('KeyA'),z:z+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),turn:down('ArrowLeft','KeyQ')-(down('ArrowRight')||(!flying&&down('KeyE'))),sprint:down('ShiftLeft','ShiftRight')||hypot(x,z)>.91,lookX,lookY}
   lookX=lookY=0;pressed.clear()
   return input
  },
  speak(){
   call();$('call').hidden=false;clearTimeout(honkTimer);honkTimer=setTimeout(()=>$('call').hidden=true,610)
  },
  answer(d){call(.43*clamp(1-d/17,0,1),325+Math.random()*120)},
  frame(p,y,t){
   pos=p;yaw=y
   if(t-lastMini<.048)return
   map('mini',pos,yaw,goal(),markers());lastMini=t
   let where=shore(p.x,p.z,true)??town(p.x,p.z),range=52
   for(const [name,x,z] of places){
    const d=hypot(x-p.x,z-p.z)
    if(d<range){where=name;range=d}
   }
   if(p.x>-65&&p.x<-25&&p.z>-178&&p.z<-128)where='Student Union'
   if(p.x>112&&p.x<193&&p.z<-7&&p.z>-62)where='Center for the Arts'
   if(p.x>-263&&p.x<-110&&Math.abs(p.z+83)<6)where='The Spine'
   if(p.x>-22&&p.x<116&&p.z>-157&&p.z<-78)where='Special Events Field'
   if(p.x>94&&p.x<221&&p.z<-173&&p.z>-219)where='Lake LaSalle'
   if(atVenue(p,2))where='Baird Point'
   if(p.x>-16&&p.x<18&&p.z>-267&&p.z<-205)where='The Commons'
   if(p.x>-226&&p.x<-197&&p.z<-166&&p.z>-224)where='Furnas Hall'
   if(p.x>-404&&p.x<-334&&p.z<-14&&p.z>-45)where='Capen Hall'
   if(p.x>-29&&p.x<34&&p.z<-886&&p.z>-969)where='Ellicott Complex'
   if(p.x>185&&p.x<240&&p.z>-25&&p.z<23)where='Broadview Arena'
   if(p.x>515&&p.x<707&&p.z>1&&p.z<225)where='Broadview Stadium'
   if($('location').textContent!==where)$('location').textContent=where
  }
 }
}
