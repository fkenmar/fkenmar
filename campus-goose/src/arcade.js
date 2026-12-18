import {venues,local,atVenue,distanceTo,landing,readyMs,roundMs,hoops,nest,advance,honkAt,freshGame,target} from '../shared/arcade.js'
import {art,badges} from './arcade-art'
import {icon} from './icons'
import './arcade.css'

const $=id=>document.getElementById(id)
const set=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
const clock=()=>performance.now()
const short=['Dribble the ball. Honk to shoot!','Swim through the gold hoops in order.','Honk to gather goslings. Lead them to the nest.']
export function createArcade({ui,metrics,network={},pos,place,stations}){
 const dialog=$('arcade'),content=$('arcadeContent'),near=$('playHere'),launcher=$('gamesButton')
 const fields=[],score=$('fieldScore'),start=$('fieldStart')
 let statuses=[],lobby=-1,waiting=-1,playing=-1,watching=-1,closest=-1,localRound,view=-1,pending=-1
 let lastScore='',lastEvent=0,celebration,celebrateUntil=0,track
 launcher.insertAdjacentHTML('afterbegin',art('pad'))
 $('exitArcade').innerHTML=icon('x')
 $('closeStart').innerHTML=icon('x')
 $('stopPlay').innerHTML=icon('x')
 function offers(){
  launcher.classList.toggle('available',statuses.some(s=>s==='open'||s==='live'))
  $('map').dataset.live=venues.map((_,i)=>statuses[i]==='live'?i:'').join('')
  if(dialog.open)venues.forEach((v,i)=>{
   const el=$('venue'+i),status=statuses[i]
   el.querySelector('em').textContent=status==='live'?'● Live · Watch now':status==='open'?'Opponent waiting':status==='busy'?'In use':'Visit & play'
   el.classList.toggle('available',status==='live'||status==='open')
  })
  if(lobby<0)return
  const state=statuses[lobby],busy=state==='busy',open=state==='open',live=state==='live'
  $('practice').hidden=open||live||busy
  $('duel').hidden=!network.publicRoom||live||busy
  set('duel',open?'Join opponent':'Find opponent')
  $('watch').hidden=!live
  set('fieldIntro',busy?'There’s a round here already. Try another field.':live?'A round is in progress. Watch from the sideline or walk around.':venues[lobby].goal)
 }
 function closeLobby(){
  start.hidden=true;lobby=-1
 }
 function leave(){
  if((playing>=0&&!localRound)||waiting>=0||pending>=0)network.arcade?.({action:'leave'})
  if(playing>=0)fields[playing]=null
  playing=waiting=watching=pending=-1;localRound=null
  $('fieldWaiting').hidden=true
  closeLobby();ui.release()
 }
 function dismiss(){dialog.close();ui.release()}
 $('exitArcade').onclick=dismiss
 dialog.oncancel=e=>{e.preventDefault();dismiss()}
 function directory(){
  if(playing>=0||waiting>=0||pending>=0)return
  watching=-1;closeLobby();ui.dismiss();near.hidden=true
  content.innerHTML='<div class="arcadeHeading">'+art('pad')+'<div><small>UB North Campus</small><h2 id="arcadeTitle">Campus games</h2></div></div>'+
   '<p>Play as your goose or watch a live round.</p><div class="gameList">'+venues.map((v,i)=>
    '<button id="venue'+i+'" style="--game:'+v.color+'"><span>'+art(badges[i])+'</span><div><small>'+v.place+'</small><strong>'+v.name+'</strong><em></em></div>'+icon('right')+'</button>').join('')+'</div>'
  venues.forEach((v,i)=>$('venue'+i).onclick=()=>visit(i))
  dialog.showModal();offers()
 }
 function showStart(i){
  near.hidden=true;lobby=i
  set('fieldName',venues[i].name)
  $('fieldIcon').innerHTML=art(badges[i]);$('fieldIcon').style.background=venues[i].color
  start.hidden=false;offers()
 }
 function visit(i,walked=false){
  if(!venues[i])return
  if(playing>=0||waiting>=0||pending>=0)leave()
  dismiss();ui.dismiss();closeLobby();watching=-1
  if(!walked){
   if(network.publicRoom){
    if(!network.arcade({action:'visit',game:i}))ui.toast('Waiting for campus to reconnect')
    return
   }
   place(landing(i),-1)
  }
  if(statuses[i]==='live')watching=i
  else showStart(i)
 }
 function play(action){
  const game=lobby
  if(game<0)return
  closeLobby();ui.release()
  if(network.publicRoom){
   if(network.arcade({action,game}))pending=game
   else ui.toast('Waiting for campus to reconnect')
  }else if(!network.multiplayer&&action==='solo'){
   metrics.feature('game',game)
   playing=game
   place(landing(game,0),0)
   localRound={game,id:clock(),seat:0,state:freshGame(game,1),roster:[{name:'You'}],start:clock()+readyMs}
   fields[game]=localRound
  }else ui.toast('Waiting for campus to reconnect')
 }
 function finish(m,reason,scores){
  if(!reason&&m.seat>=0&&scores.length===1&&scores[0]===target(m.game,1)){
   window.dispatchEvent(new Event('goose:solo-complete'))
  }
  const winner=scores[1]===scores[0]?'Tie game':scores.length===2?m.roster[scores[0]>scores[1]?0:1].name+' wins!':
   scores[0]===target(m.game,1)?'Challenge complete!':'Time’s up!'
  const title=reason||winner+'  ·  '+scores.join(' – ')
  const mine=m.seat>=0
  if(mine||watching===m.game){
   playing=watching=-1;localRound=null;ui.release()
   showStart(m.game);set('fieldName',title)
   if(!reason)ui.chime(true)
  }else if(view===m.game)ui.toast(title)
  fields[m.game]=null
 }
 function message(e){
  const i=e.game
  if(e.action==='fields'){
   statuses=e.games
   statuses.forEach((s,j)=>{
    if(s!=='live'){
     fields[j]=null
     if(watching===j)watching=-1
    }
   })
   offers();return
  }
  if(e.action==='offline'){
   statuses=[];fields.length=0;leave();offers();return
  }
  if(e.action==='ended'){
   waiting=pending=-1;$('fieldWaiting').hidden=true;ui.toast(e.reason);return
  }
  if(e.action==='arrive'){
   place(e,e.seat)
   if(e.seat<0){
    if(statuses[i]==='live')watching=i
    else showStart(i)
   }
   return
  }
  if(e.action==='waiting'){
   waiting=i;pending=-1
   set('searchText','Looking for a '+venues[i].name+' opponent…')
   $('fieldWaiting').hidden=false;return
  }
  if(e.action==='state'){
   if(e.seat>=0&&playing!==i&&waiting!==i&&pending!==i)return
   fields[i]=e
   if(e.seat>=0&&playing!==i){
    dismiss();ui.dismiss();closeLobby();$('fieldWaiting').hidden=true
    pending=waiting=watching=-1;playing=i
   }
   return
  }
  const m=fields[i]
  if(e.action==='finish'&&m?.id===e.id)finish(m,e.reason,e.scores)
 }
 function actor(m,j){
  if(m.seat===j)return pos
  return network.peer?.(m.roster[j].id)?.root.position
 }
 function objective(m){
  const s=m.state,i=m.game,seat=m.seat,p=local(pos,i)
  if(i===0)return {dest:s.ball,hint:distanceTo(p,s.ball)<=3.4?'Honk now to shoot!':'Chase the ball · Honk to shoot'}
  if(i===1)return {dest:hoops[s.scores[seat]],hint:'Swim through hoop '+Math.min(7,s.scores[seat]+1)+' of 7'}
  const count=s.birds.filter(b=>b.owner===seat&&!b.home).length
  const nearest=s.birds.filter(b=>b.owner<0).sort((a,b)=>distanceTo(a,p)-distanceTo(b,p))[0]
  if(count)return {dest:nest,hint:count+' following · Lead them to the nest'}
  return {dest:nearest,hint:!nearest?'Waiting for the flock':distanceTo(p,nearest)<=5.6?'Honk now to call the goslings!':'Move closer and honk'}
 }
 function hud(m,yaw){
  const {state:s,roster,seat,game:i}=m,mine=seat>=0,watch=watching===i
  const key=[m.id,seat,watch,...s.scores].join('/')
  if(key!==lastScore){
   lastScore=key
   score.dataset.mode=mine?'playing':watch?'watching':'nearby'
   set('fieldTitle',(mine?'':watch?'WATCHING · ':'LIVE · ')+venues[i].name)
   for(const j of [0,1]){
    set('player'+j,roster[j]?seat===j?'You':roster[j].name:'Target')
    set('score'+j,s.scores[j]??target(i,roster.length))
   }
   $('stopPlay').hidden=!mine&&!watch
   $('stopPlay').setAttribute('aria-label',mine?'Leave game':'Stop watching')
   $('watchHere').hidden=mine||watch
  }
  const pre=s.elapsed<0
  set('timeLeft',pre?'Ready':Math.max(0,Math.ceil((roundMs-s.elapsed)/1000))+'s')
  const count=$('fieldCount')
  count.hidden=!pre&&s.elapsed>=710
  if(!count.hidden)set('fieldCount',pre?Math.ceil(-s.elapsed/1000):'GO!')
  if(s.event!==lastEvent){
   lastEvent=s.event
   const msg={goal:'GOAL!',miss:'Own goal!',home:'Home safe!',follow:'Follow me!',gate:'Through!'}[s.kind]
   if(msg&&s.elapsed-s.at<500){
    celebrateUntil=clock()+920;celebration=msg
    ui.chime(s.kind!=='miss')
   }
  }
  const cue=$('goalHint'),arrow=$('direction')
  cue.hidden=!mine&&!watch
  if(cue.hidden)return
  const {hint,dest}=mine?objective(m):{}
  const feedback=clock()<celebrateUntil
  set('arcadeObjective',feedback?celebration:watch?'Sideline view · Tap × to return':pre?short[i]:hint)
  arrow.hidden=!dest||feedback||pre
  if(!arrow.hidden){
   const d=local(pos,i)
   const a=Math.atan2(dest.x-d.x,d.z-dest.z)+yaw
   arrow.style.transform='rotate('+a+'rad)'
  }
 }
 function frame(t,dt,walk,yaw,camera){
  const solo=localRound
  if(solo){
   const prev=solo.state.event
   advance(solo.state,[{x:pos.x,z:pos.z,walk}],clock()-solo.start)
   if(solo.state.kind==='reset'&&prev!==solo.state.event)place(landing(solo.game,0),0)
   if(solo.state.done||!atVenue(pos,solo.game))finish(solo,solo.state.done?'':'Left the playing area',solo.state.scores)
  }
  stations.frame(t,dt,pos,camera,fields,actor)
  if(lobby>=0&&!atVenue(pos,lobby))closeLobby()
  const next=playing>=0?playing:watching>=0?watching:fields.findIndex((m,i)=>m&&atVenue(pos,i))
  if(next!==view){view=next;lastScore='';lastEvent=0;celebrateUntil=0}
  const m=fields[view]
  document.body.classList.toggle('onField',playing>=0||watching>=0)
  document.body.classList.toggle('spectating',watching>=0)
  score.hidden=!m||lobby>=0
  if(!score.hidden)hud(m,yaw)
  closest=venues.findIndex((v,i)=>atVenue(pos,i)&&(!i||i===2||distanceTo(v,pos)<17))
  near.hidden=closest<0||!!m||lobby>=0||waiting>=0||pending>=0||network.typing
  if(!near.hidden&&near.dataset.game!==String(closest)){
   near.dataset.game=closest
   near.innerHTML=art(badges[closest])+'Play '+venues[closest].name+' <kbd>R</kbd>'
  }
 }
 function cameraView(camera,dt){
  const m=fields[watching]
  if(!m){track=null;return false}
  const v=venues[watching],p=actor(m,0),q=m.roster[1]?actor(m,1):p
  if(!p||!q)return false
  const b=m.state.ball,bx=b?v.x+b.x:p.x,bz=b?v.z+b.z:p.z
  const x=(Math.min(p.x,q.x,bx)+Math.max(p.x,q.x,bx))/2
  const z=(Math.min(p.z,q.z,bz)+Math.max(p.z,q.z,bz))/2
  const span=Math.max(distanceTo(p,q),Math.hypot(p.x-bx,p.z-bz),Math.hypot(q.x-bx,q.z-bz))
  const width=Math.min(1,camera.aspect)*Math.tan(camera.fov*Math.PI/360)
  const k=Math.max(1,Math.min(1.65,1/camera.aspect),(span*.6+2.2)/(12*width))
  if(track?.id!==m.id)track={id:m.id,x,z,k}
  const ease=1-Math.exp(-dt*9)
  track.x+=(x-track.x)*ease;track.z+=(z-track.z)*ease
  track.k+=(k-track.k)*ease
  camera.position.set(track.x+10*track.k,7*track.k,track.z+5*track.k)
  camera.lookAt(track.x,.65,track.z)
  return true
 }
 $('closeStart').onclick=closeLobby
 $('practice').onclick=()=>play('solo')
 $('duel').onclick=()=>play('queue')
 $('watch').onclick=()=>{watching=lobby;closeLobby()}
 $('watchHere').onclick=()=>{watching=view;ui.release()}
 $('stopPlay').onclick=$('stopQueue').onclick=leave
 launcher.onclick=directory
 near.onclick=()=>{if(closest>=0)visit(closest,true)}
 $('map').addEventListener('venue',e=>visit(e.detail))
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||ui.paused||network.typing||document.body.classList.contains('dressing'))return
  if(e.code==='KeyG')directory()
  if(e.code==='KeyR'&&!near.hidden)near.click()
 })
 return {frame,message,cameraView,
  get playing(){return playing>=0},
  get watching(){return watching>=0},
  get frozen(){return pending>=0||watching>=0||fields[playing]?.state.elapsed<0},
  honk(){if(localRound)honkAt(localRound.state,0,pos)},
  travel(){if(playing>=0||waiting>=0||watching>=0||pending>=0)leave();closeLobby()},
  close(){leave();dismiss();near.hidden=true;statuses=[];fields.length=0;stations.hide()}
 }
}
