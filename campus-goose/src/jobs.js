import {patrol} from './patrol'
import {T,group,scene} from './kit'
import {goose} from './goose'
import {icon} from './icons'
import {jobs,catalog,gear,book,offers,jobAction,target,dailyLimit,campusDay,cargo,hunted,canWear} from '../shared/jobs.js'
import {stops} from './spots'
import {gameXP,questXP,levelAt,nearbyStamp,rewards,rewardFor,stampValue,dayXP,passport,featuredStop} from '../shared/passport.js'
import {drawPassport} from './passport'
import {passportArt,rewardArt} from './passport-art'
import {stampWorld} from './stamp-world'
import './jobs.css'
import './passport.css'

const $=id=>document.getElementById(id)
const coin='<i class="coin" aria-hidden="true">★</i>'
const icons={
 Delivery:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10 M8 5l9 5v3',
 Flight:'M2 11 22 2 14 22l-3-8zM11 14 22 2',
 Escape:'M12 5a8 8 0 1 0 .1 0 M12 1v4M9 1h6M18 7l2-2M12 13l3-4',
 Heist:'M2 9l5-6h10l5 6-10 12z M2 9h20M12 21 8 9l4-6 4 6-4 12',
 Prank:'M3 4c5 4 13 4 18 0v6c0 7-4 11-9 11S3 17 3 10zM7 10l2 1m6 0 2-1M9 15q3 3 6 0'
}
const badge=k=>'<i class="jobArt '+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg></i>'
function waypoint(){
 const root=group(scene)
 const ring=new T.Mesh(new T.RingGeometry(5.62,6,56),new T.MeshBasicMaterial({color:0xffda39,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;root.add(ring)
 const gem=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffc41b}))
 gem.scale.y=1.5
 gem.add(new T.LineSegments(new T.EdgesGeometry(gem.geometry),new T.LineBasicMaterial({color:0xfff7ae})))
 root.add(gem)
 const beam=new T.Mesh(new T.CylinderGeometry(6,6,1,56,1,true),new T.MeshBasicMaterial({color:0xffda39,transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false}))
 beam.position.y=.5;root.add(beam)
 root.visible=false
 return (goal,t,d)=>{
  root.visible=!!goal
  if(!goal)return
  root.position.set(goal.x,goal.action==='fly'?4.2:.09,goal.z)
  gem.rotation.y=t*1.6
  gem.position.y=3.6+.24*Math.sin(t*3)
  gem.visible=d>5
 }
}
// Render the real rig on demand, without spinning up a second game loop.
function fittingRoom(){
 const canvas=$('tryOn'),stage=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,10)
 const render=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 render.setSize(384,384,false)
 const sun=new T.DirectionalLight(0xffefce,2.3);sun.position.set(2,4,-2)
 stage.add(new T.HemisphereLight(0xfafcff,0xffebda,1.94),sun)
 camera.position.set(0,1.58,-3.9);camera.lookAt(0,1.08,0)
 let bird,angle=.72
 function draw(){bird.root.rotation.y=angle;render.render(stage,camera)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.025;draw()}}
 return look=>{
  bird?.dispose();bird=goose(stage,look);bird.pose(0,0,0,0,.1);draw()
 }
}
export function createJobs({ui,pos,network,look,wear,carry,reset,metrics,honk}){
 function guest(){
  // A separate browser-day key limits guest quests even across new tabs.
  const key='campus-goose.guest-day',day=campusDay(Date.now())
  try{
   const old=JSON.parse(localStorage.getItem(key))
   if(old?.day===day&&old.id)return old.id
   const id=crypto.randomUUID()
   localStorage.setItem(key,JSON.stringify({day,id}))
   return id
  }catch{return undefined}
 }
 const marker=waypoint(),dialog=$('jobBoard'),dock=$('jobDock')
 const key='campus-goose.solo-quests.v1'
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 if(!Array.isArray(saved?.owned)||!Array.isArray(saved?.done)||!Number.isSafeInteger(saved.coins))saved=null
 const solo=book(Date.now(),saved||{})
 let q=solo,screen='quests',selected,preview,delta=0,storage='local',lastCheck=0
 const now=()=>Date.now()+delta
 const distance=g=>Math.hypot(pos.x-g.x,pos.z-g.z)
 const active=()=>network()?.multiplayer
 const stamp=stampWorld(pos),hint=$('stampHint'),banner=$('progressToast')
 const points=stops.map(([name,x,z])=>({name,x,z}))
 let burst,timeout,prize
 dock.innerHTML='<b id="dockLevel"></b><strong>Passport</strong>'+coin+'<b id="balance">0</b><i class="dockTrack"></i>'
 hint.onclick=()=>{if(!ui.paused&&!network()?.typing)honk()}
 $('jobClose').innerHTML=icon('x')
 function wallet(){
  for(const id of ['balance','shopBalance'])$(id).textContent=q.coins
  const xp=q.passport.xp,{level,start,end}=levelAt(xp)
  $('dockLevel').textContent='Lv '+level
  dock.style.setProperty('--earned',100*(xp-start)/(end-start)+'%')
  dock.setAttribute('aria-label','Level '+level+', '+xp+' XP. Passport, quests and shop')
 }
 function paint(){
  wallet()
  $('passportTab').setAttribute('aria-pressed',screen==='passport')
  $('passport').hidden=screen!=='passport'
  $('jobsTab').setAttribute('aria-pressed',screen==='quests')
  $('shopTab').setAttribute('aria-pressed',screen==='shop')
  $('jobList').hidden=screen!=='quests';$('goods').hidden=screen!=='shop'
  $('saveInfo').textContent=storage==='account'?'Saved to your account':storage==='local'?'Solo progress saved on this device':storage==='offline'?'Saving unavailable · rejoin to retry':storage==='guest'?'Guest progress expires at midnight in Buffalo. Sign in before playing to keep future progress.':'Progress lasts for this session only'
  if(screen==='passport')return drawPassport($('passport'),q,look().hat)
  if(screen==='shop')return shop()
  const limit=q.done.length>=dailyLimit,a=q.active
  const available=offers(q.day)
  if(!available.some(j=>j.id===selected))selected=available.find(j=>!q.done.includes(j.id))?.id??available[0].id
  if(a)selected=a.id
  const j=jobs[selected],goal=target(q)??j.steps[0]
  const start=stops.findIndex(s=>s[1]===goal.x&&s[2]===goal.z)
  $('jobList').innerHTML='<div class="daily"><b>'+q.done.length+' / '+dailyLimit+' done</b><span>'+questXP+' XP each · Resets at midnight</span></div>'+
    '<div class="jobRows">'+(a?[j]:available).map(job=>{
     const done=q.done.includes(job.id)
     return '<button data-mission="'+job.id+'" aria-pressed="'+(selected===job.id)+'">'+badge(job.kind)+'<span><small>'+job.kind+(job.seconds?' · '+job.seconds+'s':'')+'</small>'+job.title+'</span><b>'+(done?'✓ Done':coin+job.reward)+'</b></button>'
    }).join('')+'</div><section class="brief"><strong>'+(limit?'All done for today!':j.story)+'</strong>'+(!limit&&hunted(j)?'<p>Patrol gives chase after the first stop. Move 12 m every 16 seconds to escape.</p>':'')+
    (limit?'<button class="accept" data-task="shop">Spend your coins</button>':
    (a?'<ol>'+j.steps.map((s,i)=>'<li class="'+(a.index===i?'current':a.index>i?'past':'')+'">'+s.text+' · '+s.name+'</li>').join('')+
     '<p>'+(a.index?'Fast travel ends this quest.':'Travel to the first stop or follow the gold marker.')+'</p>'+
     (a.index===0&&start>=0&&distance(goal)>12?'<button class="accept" data-travel="'+start+'">Go to '+goal.name+'</button>':'<button class="accept" data-task="back">Keep going</button>')+
     '<button class="abandon" data-task="cancel">Drop quest</button>':
     '<p>Start at '+goal.name+' · '+j.steps.length+' steps'+(j.seconds?' · Clock starts at first checkpoint':'')+'</p>'+
     '<button class="accept" data-task="start" '+(q.done.includes(j.id)?'disabled':'')+'>'+(q.done.includes(j.id)?'Completed':'Start quest')+'</button>'))+'</section>'
 }
 let item=catalog[0]
 function shop(){
  const worn=look().hat===item.id,owned=canWear(q,item.id)
  $('inventory').innerHTML=[...catalog,...rewards].map(g=>{
   const price=g.xp?'Lv '+levelAt(g.xp).level:coin+g.price
   const tag=canWear(q,g.id)?(look().hat===g.id?'On':'✓'):price
   return '<button data-gear="'+g.id+'" aria-pressed="'+(g===item)+'"><i style="background:'+g.color+'"></i>'+g.name+'<b>'+tag+'</b></button>'
  }).join('')
  $('itemTitle').textContent=item.name
  const buy=$('purchase')
  buy.disabled=!owned&&(!!item.xp||q.coins<item.price)
  buy.textContent=worn?'Take off':owned?'Equip':item.xp?'Earn '+(item.xp-q.passport.xp)+' more XP':buy.disabled?'Need '+(item.price-q.coins)+' more coins':'Buy & wear · '+item.price
  preview??=fittingRoom()
  preview({...look(),hat:item.id})
  const list=$('inventory'),row=list.querySelector('[aria-pressed="true"]')
  const offset=row.getBoundingClientRect().top-list.getBoundingClientRect().top
  if(offset<0||offset+row.offsetHeight>list.clientHeight)list.scrollTop+=offset-(list.clientHeight-row.offsetHeight)/2
 }
 function close(){dialog.close();ui.release()}
 function tab(name){
  screen=name;dialog.scrollTop=0;paint()
 }
 function open(name=q.active?'quests':'passport'){
  if(ui.paused||document.body.matches('.onField,.dressing,.socialOpen'))return
  if(!active())act('sync')
  $('jobStatus').textContent=''
  ui.release();banner.hidden=true;dialog.showModal();tab(name)
  if(active())act('sync')
 }
 dock.onclick=()=>open()
 $('objective').onclick=()=>open('quests')
 banner.onclick=()=>{
  if(prize)item=rewardFor(prize)
  open(prize?'shop':'passport')
 }
 $('passportTab').onclick=()=>tab('passport')
 $('jobClose').onclick=close
 dialog.onclose=()=>ui.release()
 $('jobsTab').onclick=()=>tab('quests')
 $('shopTab').onclick=()=>{metrics.feature('shop');tab('shop')}
 $('purchase').onclick=()=>act(canWear(q,item.id)?'equip':'buy',look().hat===item.id?0:item.id)
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {gear:id,mission,travel,task}=b.dataset
  const {prize:unlock,warp,action}=b.dataset
  if(action==='quests')tab('quests')
  if(action==='games'){close();$('gamesButton').click()}
  if(warp!=null&&!q.active){
   close();reset(+warp)
  }
  if(unlock){item=rewardFor(+unlock);$('jobStatus').textContent='';tab('shop')}
  if(id){$('jobStatus').textContent='';item=gear(+id)??rewardFor(+id);shop()}
  if(mission!==undefined){selected=+mission;paint()}
  if(travel!==undefined){close();reset(+travel)}
  if(task==='shop')$('shopTab').click()
  if(task==='start'||task==='cancel'){act(task,selected);if(task==='start')close()}
  if(task==='back')close()
 })
 window.addEventListener('keydown',e=>{
  if(e.code!=='KeyJ'||e.repeat||network()?.typing||e.ctrlKey||e.metaKey||e.altKey)return
  if(dialog.open)close();else open()
 })
 function celebrate({gain,notice}){
  const {xp,coins,level,unlock,stamp}=gain
  burst=points[stamp]
  prize=unlock
  const title=level?'Level '+level+' · '+(unlock?rewardFor(unlock).name:'Buffalo legend'):
   burst?burst.name+' stamped':notice
  const detail=(unlock?'Try it on':level?'Level up!':gain.first?'First activity today':'Passport')+
   ' · +'+xp+' XP'+(coins?' · +'+coins+' coins':'')
  banner.innerHTML=(unlock?rewardArt(unlock):passportArt())+'<span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('right')
  banner.hidden=false
  clearTimeout(timeout)
  timeout=setTimeout(()=>{banner.hidden=true},level?5600:3300)
  ui.chime(true)
 }
 function feedback(result){
  if(result.gain)celebrate(result)
  else if(result.notice){
   ui.toast(result.notice)
   $('jobStatus').textContent=screen==='shop'?result.notice:''
   ui.chime(result.event!=='cancel')
  }
  wallet()
  if(dialog.open)paint()
 }
 function act(action,id){
  if(active()){
   if(['move','poop','honk','travel','game'].includes(action))return
   if(!network().quest(action,id))ui.toast('Waiting for campus to reconnect')
   return
  }
  const result=jobAction(q,action,id,pos,now())
  if(!result)return
  if(result.wear)wear(q.hat)
  if(['start','complete','buy'].includes(result.event))metrics.feature(result.event,result.id)
  if(result.save)try{localStorage.setItem(key,JSON.stringify({...q,active:null}))}catch{storage='session'}
  feedback(result)
 }
 function receive(packet){
  if(!packet)return
  delta=packet.now-Date.now();q=packet.wallet;storage=packet.storage
  // A tab can briefly reconnect to a room running the prior release.
  if(!q.passport){q.passport=passport();storage='offline'}
  if(packet.hat!==look().hat)wear(packet.hat)
  feedback(packet)
 }
 function changedStyle(next){
  if(!active()&&q.hat&&next.hat!==q.hat){
   q.hat=0
   try{localStorage.setItem(key,JSON.stringify({...q,active:null}))}catch{storage='session'}
  }
 }
 function leave(){banner.hidden=true;burst=null;q=solo;delta=0;storage='local';wallet()}
 function enterSolo(){
  delta=0;storage='local';q=solo
  if(q.hat||look().hat>=4)wear(canWear(q,q.hat)?q.hat:0)
  wallet()
 }
 function updateStamp(t,hidden){
  const index=hidden||q.active||storage==='offline'?-1:nearbyStamp(q,pos,45)
  const point=points[index]
  stamp(burst??point,t,!!burst);burst=null
  const canStamp=point&&distance(point)<=10&&pos.y<=.55
  hint.hidden=!canStamp
  if(!canStamp)return
  const xp=stampValue(q,index)+(q.passport.today?0:dayXP)
  const label='Honk at '+point.name
  if(hint.dataset.label!==label||hint.dataset.xp!==String(xp)){
   hint.dataset.label=label;hint.dataset.xp=xp
   hint.innerHTML=passportArt()+'<span>Honk to stamp<small>'+point.name+'</small></span><b>+'+xp+' XP</b>'
  }
 }
 let warning
 function frame(t,hidden,dt){
  if(q.active?.pursuit&&!warning)warning=patrol()
  const watch=hidden?null:q.active?.pursuit
  warning?.(pos,t,watch?Math.max(0,(watch.until-now())/1000):null,dt)
  updateStamp(t,hidden)
  if(hidden){marker(null);$('objective').hidden=true;return}
  if(!active()&&(q.active||t-lastCheck>5)){act('move');lastCheck=t}
  if(dock.dataset.location!==$('location').textContent)dock.dataset.location=$('location').textContent
  const g=target(q),a=q.active,button=$('objective')
  carry(cargo(a))
  button.hidden=!g
  if(!g){marker(null);return}
  const d=distance(g),j=jobs[a.id]
  marker(g,t,d)
  const seconds=a.deadline?' · '+Math.max(0,Math.ceil((a.deadline-now())/1000))+'s':''
  const risk=a.pursuit?Math.max(0,Math.ceil((a.pursuit.until-now())/1000)):null
  button.classList.toggle('danger',risk!==null&&risk<9)
  const wanted=risk===null?'':risk<9?'Patrol closing in · Run! '+risk+'s\n':'★ Wanted · Keep moving\n'
  const message=wanted+(a.index+1)+'/'+j.steps.length+' · '+g.text+'\n'+g.name+' · '+(d>6?Math.round(d)+' m':g.action==='fly'?'Fly above 4 m':pos.y>.55?'Land here':g.action==='poop'?'Poop now':g.action==='honk'?'Honk now':'Here')+seconds
  if(button.textContent!==message)button.textContent=message
 }
 return {guest,act,leave,receive,changedStyle,enterSolo,frame,visit:metrics.visit,goal:()=>target(q),
  mapProgress:()=>({stamps:q.passport.stamps,featured:q.passport.featured?null:featuredStop(q.day)}),
  gameReward:i=>q.passport.games.includes(i)?'XP earned':'+'+gameXP+' XP'}
}
