import {venues,atVenue,distanceTo,readyMs,roundMs,lanes,ringTime,tray,deal,freshBoard,advance,play} from '../shared/arcade.js'
import {art,badges,cards} from './arcade-art'
import {icon} from './icons'
import './arcade.css'

const $=id=>document.getElementById(id)
const hints=['Tap bagels +5  ·  Avoid peppers −5','Tap a lane or use ← →  ·  Ring +10  ·  Buoy −5','Match two cards +10  ·  Clear the board for a bonus']
const best=[0,0,0]
const stamp=()=>performance.now()
const button=(id,label,style='')=>'<button id="'+id+'" class="'+style+'">'+label+'</button>'
const heading=(game,title)=>'<div class="gameMedal">'+art(badges[game])+'</div><small>'+venues[game].place+'</small><h2 id="arcadeTitle">'+title+'</h2>'
export function createArcade({ui,network={},reset,pos}){
 const dialog=$('arcade'),content=$('arcadeContent'),near=$('playHere'),launcher=$('gamesButton')
 let game=0,mode='',openings=[],closest=-1,board,seed,match,start,other,opponent,interval,painted,feedback
 launcher.insertAdjacentHTML('afterbegin',art('pad'))
 $('exitArcade').innerHTML=icon('x')
 function send(data){return network.arcade(data)}
 function offers(){
  launcher.classList.toggle('available',openings.length>0)
  if(mode==='directory')venues.forEach((v,i)=>{
   const el=$('venue'+i)
   el.querySelector('em').textContent=openings.includes(i)?'Opponent waiting':atVenue(pos,i)?'Play here':'Travel & play'
   el.classList.toggle('available',openings.includes(i))
  })
  if(mode==='lobby'&&$('duel')){
   $('duel').disabled=!network.publicRoom
   $('duel').textContent=openings.includes(game)?'Join opponent':'Find opponent'
   $('matchHint').textContent=network.publicRoom?'Match with someone in this room.':'Join a multiplayer room to play head-to-head.'
  }
 }
 function show(next,html){
  clearInterval(interval)
  mode=next;dialog.dataset.mode=mode
  dialog.style.setProperty('--game',venues[game].color)
  ui.dismiss();near.hidden=true
  content.innerHTML=html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  $('exitArcade').setAttribute('aria-label',next==='round'?'Leave round':'Close games')
  dialog.focus({preventScroll:true})
 }
 function dismiss(){
  if(match||mode==='waiting')send({action:'leave'})
  match=null;mode='';clearInterval(interval);ui.release();dialog.close()
 }
 $('exitArcade').onclick=dismiss
 dialog.oncancel=e=>{e.preventDefault();dismiss()}
 function directory(){
  show('directory','<div class="arcadeHeading">'+art('pad')+'<div><small>UB North Campus</small><h2 id="arcadeTitle">Campus Arcade</h2></div></div>'+
   '<p>Pick a spot to play solo or race another goose.</p><div class="gameList">'+venues.map((v,i)=>
    '<button id="venue'+i+'" style="--game:'+v.color+'"><span>'+art(badges[i])+'</span><div><small>'+v.place+'</small><strong>'+v.name+'</strong><em></em></div>'+icon('right')+'</button>').join('')+'</div>')
  venues.forEach((v,i)=>$('venue'+i).onclick=()=>visit(i))
  offers()
 }
 function visit(i){
  if(!venues[i])return
  game=i
  if(!atVenue(pos,game))reset(venues[game].spot)
  lobby()
 }
 function lobby(){
  const v=venues[game]
  match=null
  show('lobby',heading(game,v.name)+'<p>'+v.goal+'</p><div class="rulesLine">24 seconds · Best this visit <b>'+best[game]+'</b></div>'+
   button('practice','Play solo','primary')+button('duel','Find opponent','secondary')+
   '<div id="matchHint"></div>'+button('allGames','All games','plain'))
  $('practice').onclick=()=>begin({seed:Math.floor(Math.random()*0xffffffff),delay:readyMs})
  $('duel').onclick=queue
  $('allGames').onclick=directory
  offers()
 }
 function queue(){
  if(!network.publicRoom||!send({action:'queue',game})){ended('Reconnect to find another player.');return}
  show('waiting',heading(game,venues[game].name)+'<div class="searching">Finding an opponent…</div><p>Another player can join from Games anywhere in this room.</p>'+button('stopQueue','Cancel search','secondary'))
  $('stopQueue').onclick=()=>{send({action:'leave'});lobby()}
 }
 function ended(reason){
  match=null
  show('ended',heading(game,'Round closed')+'<p id="reasonText"></p>'+button('again','Back to game','primary')+button('allGames','All games','plain'))
  $('reasonText').textContent=reason
  $('again').onclick=lobby;$('allGames').onclick=directory
 }
 function begin(event){
  match=event.match;seed=event.seed;opponent=event.opponent;other=0
  start=stamp()+event.delay;board=freshBoard();painted='';feedback=-1
  show('round','<div class="roundTitle"><h2 id="arcadeTitle">'+venues[game].name+'</h2></div>'+
   '<div class="scorebar"><div>You <b id="myScore">0</b></div><time id="gameTime">24s</time><div><span id="opponent"></span><b id="otherScore">0</b></div></div>'+
   '<div class="clockRail"><i id="timeLeft"></i></div><div id="boardWrap"><div id="gameBoard" class="'+venues[game].kind+'"></div><div id="countIn"></div><span id="pointFlash"></span></div>'+
   '<div class="gameHelp">'+hints[game]+'</div>')
  $('opponent').textContent=match?opponent:'Best'
  $('otherScore').textContent=match?0:best[game]
  const boardEl=$('gameBoard')
  for(let i=0;i<[9,3,12][game];i++){
   const b=document.createElement('button')
   b.setAttribute('aria-label','Slot '+(i+1))
   b.onclick=()=>input(i)
   boardEl.append(b)
  }
  if(game===1){
   for(let i=0;i<6;i++){
    const token=document.createElement('i')
    token.innerHTML=art(i%2?'buoy':'ring')
    boardEl.append(token)
   }
   boardEl.insertAdjacentHTML('beforeend','<div id="swimmer">'+art('goose')+'</div>')
   ;['Left','Center','Right'].forEach((name,i)=>boardEl.children[i].setAttribute('aria-label',name+' lane'))
  }
  interval=setInterval(tick,33)
  tick()
 }
 function input(cell){
  const ms=stamp()-start
  if(mode!=='round'||ms<0||ms>=roundMs)return
  if(match)send({action:'input',match,cell,turn:board.turn})
  play(game,seed,board,ms,cell,board.turn)
  tick()
 }
 function tick(){
  const elapsed=stamp()-start,ms=Math.max(0,elapsed)
  if(ms>=roundMs&&!match){advance(game,seed,board,roundMs);finish();return}
  if(ms>roundMs+5000){send({action:'leave'});ended('The room did not respond. Try again.');return}
  advance(game,seed,board,ms)
  const cover=$('countIn')
  cover.hidden=elapsed>=0&&elapsed<roundMs
  if(!cover.hidden)cover.textContent=elapsed<0?Math.ceil(-elapsed/1000):'Scoring…'
  $('gameTime').textContent=Math.max(0,Math.ceil((roundMs-ms)/1000))+'s'
  $('timeLeft').style.transform='scaleX('+Math.max(0,1-ms/roundMs)+')'
  $('myScore').textContent=board.score
  if(match)$('otherScore').textContent=other
  // A predicted move and its server confirmation should chime only once.
  const action=[board.score,board.hit,board.delta,board.found].join('/')
  if(board.at>=0&&action!==feedback){
   feedback=action
   if(board.delta){
    const flash=$('pointFlash')
    flash.textContent=(board.delta>0?'+':'')+board.delta
    flash.style.background=board.delta>0?'#087858':'#bd3546'
    flash.animate?.([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-25px)'}],550)
    ui.chime(board.delta>0)
   }
  }
  const tiles=$('gameBoard').children
  if(game===1){
   $('swimmer').style.left=(board.lane+.5)*100/3+'%'
   for(let i=0;i<3;i++){
    const row=i+board.turn,path=lanes(seed,row)
    tiles[i].classList.toggle('current',i===board.lane)
    for(let j=0;j<2;j++){
     const obj=tiles[3+i*2+j]
     obj.style.left=(path[j]+.5)*100/3+'%'
     obj.style.top=(80-(ringTime(row)-ms)*.048)+'%'
    }
   }
   return
  }
  const state=[board.turn,board.first,board.second,board.found].join('/')
  if(state===painted)return
  painted=state
  const layout=game===0?tray(seed,board.turn):deal(seed,board.turn)
  for(let i=0;i<tiles.length;i++){
   const tile=tiles[i],found=board.found&(1<<i)
   if(game===0){
    const index=layout.indexOf(i),food=index<2?'bagel':'pepper'
    tile.className=found||index>2?'empty':food
    tile.innerHTML=tile.className==='empty'?'':art(food)
    tile.setAttribute('aria-label',tile.className)
   }else{
    const face=found||i===board.first||i===board.second
    tile.className=found?'found':face?'face':'back'
    tile.innerHTML=face?art(cards[layout[i]]):'<span>?</span>'
    tile.setAttribute('aria-label',face?cards[layout[i]]:'Card '+(i+1))
   }
  }
 }
 function finish(){
  const score=board.score,duel=!!match
  const title=duel?(other===score?'A tie!':score>other?'You win!':'Good game!'):score>best[game]?'New best!':'Time’s up!'
  best[game]=Math.max(best[game],score)
  match=null
  show('result','<div class="gameMedal">'+art('trophy')+'</div><small>'+venues[game].name+'</small><h2 id="arcadeTitle">'+title+'</h2>'+
   '<div class="finalScores"><div>You <strong>'+score+'</strong></div><div><span id="finalOther"></span><strong>'+(duel?other:best[game])+'</strong></div></div>'+
   button('again',duel?'Find another match':'Play again','primary')+button('allGames','All games','secondary')+button('backCampus','Back to campus','plain'))
  $('finalOther').textContent=duel?opponent:'Best this visit'
  $('again').onclick=duel?queue:()=>begin({seed:Math.floor(Math.random()*0xffffffff),delay:readyMs})
  $('allGames').onclick=directory;$('backCampus').onclick=dismiss
 }
 function message(event){
  if(event.action==='offline'){openings=[];offers();return}
  if(event.action==='openings'){openings=event.games;offers();return}
  if(event.action==='ended'&&(match||mode==='waiting')){ended(event.reason);return}
  if(mode==='waiting'&&event.action==='start'&&event.game===game){begin(event);return}
  if(!match||mode!=='round'||match!==event.match)return
  if(event.action==='score'||event.action==='result'){
   board=event.board;other=event.other
   if(event.action==='result')finish()
   else tick()
  }
 }
 launcher.onclick=directory
 near.onclick=()=>{if(closest!==-1)visit(closest)}
 $('map').addEventListener('venue',e=>visit(e.detail))
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(dialog.open){
   if(mode!=='round')return
   if(game===1&&['ArrowLeft','KeyA','KeyD','ArrowRight'].includes(e.code)){
    e.preventDefault()
    input(Math.min(2,Math.max(0,board.lane+(['KeyA','ArrowLeft'].includes(e.code)?-1:1))))
   }else if(e.code.startsWith('Digit'))input(Number(e.code.slice(-1))-1)
   return
  }
  if(ui.paused||network.typing||document.body.classList.contains('dressing')||document.querySelector('dialog[open]'))return
  if(e.code==='KeyG')directory()
  if(e.code==='KeyR'&&closest!==-1)visit(closest)
 })
 function frame(){
  const i=venues.findIndex(v=>distanceTo(pos,v)<=7)
  if(i!==closest){
   closest=i
   if(i!==-1)near.innerHTML=art(badges[i])+'Play '+venues[i].name+' <kbd>R</kbd>'
  }
  near.hidden=i===-1||network.typing
 }
 return {frame,message,close(){if(dialog.open)dismiss();near.hidden=true;openings=[];offers()}}
}
