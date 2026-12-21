import './social.css'
import {T,clamp} from './kit'
import {goose} from './goose'
import {shore,blocked} from './land'
import {palettes} from './rules'
import {createVoice} from './voice'
import {social} from './social'

const $=id=>document.getElementById(id)
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const round=x=>Math.round(x*1000)/1000
function sessionKey(fresh=false){
 const key='campus-goose.tab'+(window.localPlaytest?.slot??'')
 try{
  const saved=sessionStorage.getItem(key)
  if(!fresh&&/^[0-9a-f]{32}$/.test(saved))return saved
 }catch{}
 const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{sessionStorage.setItem(key,token)}catch{}
 return token
}

function nameplate(profile,own=false){
 const node=document.createElement('div'),name=document.createElement('span'),bubble=document.createElement('div')
 node.className='playerLabel'+(own?' own':'')
 node.dataset.id=profile.id
 node.classList.toggle('dev',!!profile.founder)
 const text=document.createTextNode(profile.name)
 name.append(text)
 const scarf=index=>name.style.setProperty('--scarf','#'+palettes.scarf[index][1].toString(16).padStart(6,'0'))
 scarf(profile.look.scarf)
 node.hidden=bubble.hidden=true
 node.append(bubble,name)
 $('labels').append(node)
 let expiry
 const clear=()=>{bubble.hidden=true;clearTimeout(expiry)}
 return {node,clear,scarf,rename(value){text.data=value},
  get speaking(){return !bubble.hidden||node.classList.contains('speaking')},
  bubble(text){
   clear()
   bubble.textContent=text;bubble.hidden=false
   expiry=setTimeout(clear,clamp(text.length*90,4800,10500))
  },
  dispose(){clear();node.remove()}
 }
}
export function createFlock({quests,traffic,scene,camera,pos,ui,droppings,drop,enter,reject,correct,arcadeMessage}){
 const peers=new Map()
 let token=sessionKey(),generation=0,refreshing=false
 let ws,me,profile,landings=0,attempts=0,retry,lastSent=0,lastState='',running=false
 const voice=createVoice({ui,peers,pos,send,localLabel:()=>me.label.node,transmit:frame=>{
  if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<16384)ws.send(frame)
 }})
 const panel=social({ui,send,peers,pos})
 function send(event){
  if(ws?.readyState!==WebSocket.OPEN||ws.bufferedAmount>65536)return false
  ws.send(JSON.stringify(event))
  return true
 }
 function remove(p){
  voice.cut(p.id)
  droppings.clear(p.id)
  p.label.dispose();p.dispose();peers.delete(p.id)
 }
 function clear(){
  voice.stop()
  droppings.clear()
  for(const p of peers.values())remove(p)
  me?.label.dispose();me=null;landings=0
 }
 function leave(){
  generation++;refreshing=false
  clearTimeout(retry)
  const old=ws;ws=null;old?.close()
  attempts=0;running=false;lastState=''
  traffic.reset()
  panel.end();clear()
 }
 window.addEventListener('goose:account',({detail})=>{
  if(!detail?.signedIn||!profile)return
  profile.name=detail.name
  if(ws&&running)ws.close()
  else if(ws){const old=ws;ws=null;old.close();connect()}
 })
 function here(peer){
  if(peers.has(peer.id))remove(peers.get(peer.id))
  for(const pile of peer.piles)droppings.add(pile)
  const bird=goose(scene,peer.look)
  bird.carry(peer.cargo)
  bird.root.position.set(peer.x,peer.y??0,peer.z);bird.root.rotation.y=peer.heading
  peers.set(peer.id,{...bird,...peer,altitude:peer.y??0,call:0,speed:0,label:nameplate(peer)})
 }
 function event(msg){
  switch(msg.type){
   case 'jobs':quests.receive(msg);break
   case 'traffic':traffic.receive(msg.state);break
   case 'welcome':{
    traffic.receive(msg.traffic)
    refreshing=false
    const rejoining=running
    attempts=0;lastState='';running=true
    clear()
    me={...msg.self,label:nameplate(msg.self,true)}
    for(const peer of msg.peers)here(peer)
    arcadeMessage({action:'fields',games:msg.games??[]})
    if(rejoining){correct(me);ui.toast('Back on campus')}
    else enter(profile,me)
    quests.receive(msg.jobs)
    if(profile.name!==me.name){
     profile.name=me.name
     ui.toast('Playing as '+me.name+' · name in use')
    }
    ui.cooldown(msg.cooldown)
    panel.begin(me,msg.capacity);panel.preferences(msg)
    voice.preferences(msg.muted)
    voice.start()
    break
   }
   case 'arcade':
    if(msg.action==='arrive'){landings=0;lastState=''}
    arcadeMessage(msg);break
   case 'duplicateTab':
    // A duplicated browser tab inherits a copy of the original sessionStorage.
    // Give the second tab its own guest key without disconnecting the first.
    leave();token=sessionKey(true);connect();break
   case 'cargo':{
    const p=peers.get(msg.id)
    if(p){p.cargo=msg.load;p.carry(p.cargo)}
    break
   }
   case 'outfit':{
    const p=peers.get(msg.id)
    if(!p)break
    const bird=goose(scene,msg.look)
    bird.carry(p.cargo)
    bird.root.position.copy(p.root.position)
    bird.root.rotation.copy(p.root.rotation)
    bird.root.visible=p.root.visible
    p.dispose()
    Object.assign(p,bird,{look:msg.look})
    p.label.scarf(msg.look.scarf)
    break
   }
   case 'renamed':{
    const p=msg.id===me.id?me:peers.get(msg.id)
    if(!p)break
    if(p!==me)voice.cut(p.id)
    p.name=msg.name;p.label.rename(msg.name)
    if(p===me){profile.name=p.name;ui.toast('Your guest name is now '+p.name)}
    panel.update()
    break
   }
   case 'sessionExpired':{
    if(refreshing){leave();reject('Your session needs a refresh. Sign in again.');break}
    refreshing=true
    const old=ws;ws=null;old.close()
    connect(true)
    break
   }
   case 'rejected':leave();reject(msg.text);break
   case 'here':here(msg.peer);panel.update();break
   case 'left':{
    const peer=peers.get(msg.id)
    if(peer)remove(peer)
    panel.update();break
   }
   case 'tick':
    for(const state of msg.changes){
     const p=peers.get(state.id)
     if(!p)continue
     Object.assign(p,state)
     if(Math.hypot(p.root.position.x-p.x,p.root.position.z-p.z)>6){
      p.altitude=p.y??0
      p.root.position.set(p.x,p.altitude,p.z);p.root.rotation.y=p.heading
     }
    }
    break
   case 'landed':
    if(--landings>0)break
    correct(msg.state);lastState='';break
   case 'correct':if(!landings)correct(msg.state);lastState='';break
   case 'cooldown':ui.cooldown(msg.remaining);break
   case 'poop':{
    if(msg.id===me.id)drop(msg)
    else if(peers.has(msg.id))drop(msg,peers.get(msg.id))
    break
   }
   case 'honk':{
    const peer=peers.get(msg.id)
    if(peer){
     peer.call=.64
     ui.answer(peer.root.position.distanceTo(pos)*.76)
    }
    break
   }
   case 'chat':{
    const speaker=msg.id===me?.id?me:peers.get(msg.id)
    if(speaker)panel.chat(speaker,msg.text)
    break
   }
   case 'muted':
    voice.preferences(msg.muted)
    for(const id of msg.muted)droppings.clear(id)
    panel.preferences(msg);break
   case 'blocks':panel.preferences(msg);break
   case 'notice':ui.toast(msg.text);break
  }
 }
 function openSocket(){
  if(window.localPlaytest)return window.localPlaytest.open()
  const url=new URL('/api/flock',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  return new WebSocket(url)
 }
 async function connect(force=false){
  const current=++generation
  await window.accountReady
  const username=await window.gooseIdentity?.(force)
  if(current!==generation)return
  if(!username&&(force||profile.account)){
   leave();reject('Sign in again to rejoin with your account.');return
  }
  if(username)profile.name=username
  profile.account=!!username
  const socket=ws=openSocket()
  if(!window.localPlaytest)socket.binaryType='arraybuffer'
  const timeout=setTimeout(()=>{if(ws===socket&&!me)socket.close()},8000)
  socket.onopen=()=>{if(ws===socket)send({type:'join',...profile,jobs:1,traditions:1,guest:quests.guest(),visit:quests.visit,traffic:1,flexible:!profile.account,token,resume:running})}
  socket.onmessage=e=>{
   if(ws!==socket)return
   if(e.data instanceof ArrayBuffer)return voice.hear(e.data)
   const msg=JSON.parse(e.data)
   clearTimeout(timeout);event(msg)
  }
  socket.onclose=()=>{
   clearTimeout(timeout)
   if(ws!==socket)return
   ws=null
   clear()
   arcadeMessage({action:'offline'})
   arcadeMessage({action:'ended',reason:'You disconnected. Rejoin to start a new match.'})
   if(running&&attempts<6){
    panel.offline()
    retry=setTimeout(connect,Math.min(8000,500*2**attempts++))
   }else{
    leave()
    reject('Campus is offline. Try again or play solo.')
   }
  }
 }
 function join(info,solo){
  profile=info
  if(!solo){
   // Unlock playback in the Join campus gesture, before waiting for the socket.
   voice.prepare()
   connect();return
  }
  enter(profile,{x:pos.x,z:pos.z,heading:1.84+.74})
 }
 // Labels live in screen space, anchored above animated heads. Cull them
 // outside the view and behind walls before measuring their screen bounds.
 const projection=new T.Vector3()
 function project(p,xyz,height,labels){
  const node=p.label.node
  const dx=xyz.x-camera.position.x,dz=xyz.z-camera.position.z,d=Math.hypot(dx,dz)
  projection.copy(xyz);projection.y+=height
  const dy=projection.y-camera.position.y
  projection.project(camera)
  if(projection.z<0||projection.z>1||Math.abs(projection.x)>1||Math.abs(projection.y)>1||d>36){
   node.hidden=true;return
  }
  if(p!==me){
   // Sample a few points along the line to a distant player.
   for(let i=1;i<d;i+=1.6){
    if(blocked(camera.position.x+dx*i/d,camera.position.z+dz*i/d,camera.position.y+dy*i/d,.03)){
     node.hidden=true;return
    }
   }
  }
  if(node.hidden)node.hidden=false
  labels.push({node,d,speaking:p.label.speaking,x:(projection.x+1)*innerWidth*.5,y:(1-projection.y)*innerHeight*.5})
 }
 function placeLabels(labels){
  // Prioritize the local goose, speakers and nearby geese. Leave extra names
  // in the player list rather than stacking them across the whole sky.
  const occupied=[]
  const own=me.label.node
  // Off-camera names can extend below the controls
  // on phones. Keep the corner clear as the speaker list changes.
  const speakers=$('voiceSpeakers')
  if(speakers.childElementCount){
   for(const el of [$('quick'),$('voiceButton'),speakers]){
    const {left,width,bottom,height}=el.getBoundingClientRect()
    if(height)occupied.push({x:left+width/2,half:width/2,top:0,bottom:bottom+5})
   }
  }
  const priority=a=>a.node===own?0:a.speaking?1:2
  labels.sort((a,b)=>priority(a)-priority(b)||a.d-b.d)
  for(const item of labels){
   item.half=item.node.offsetWidth/2
   item.height=item.node.offsetHeight
  }
  for(const {node,x:anchor,y:base,half,height,speaking} of labels){
   const x=clamp(anchor,half+5,innerWidth-half-5)
   let y=Math.max(height+6,base)
   // Check again after each upward move, since a previous row may now overlap.
   for(;;){
    const hit=node!==own&&occupied.find(r=>Math.abs(x-r.x)<half+r.half+5&&y>r.top&&y-height<r.bottom)
    if(!hit)break
    y=hit.top
   }
   const show=node===own||(
    y-height>=6&&base-y<=(speaking?110:38)&&
    (speaking||y-height>Math.min(115,innerHeight*.2))
   )
   node.style.visibility=show?'':'hidden'
   if(!show)continue
   occupied.push({x,half,top:y-height-5,bottom:y})
   node.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'
  }
 }
 function frame(t,dt,heading,walk,altitude){
  if(!me)return
  const now=performance.now()
  if(!landings&&now-lastSent>=60){
   const movement=JSON.stringify({type:'move',x:round(pos.x),z:round(pos.z),heading:round(angle(heading)),walk:round(walk),y:round(altitude)})
   if(lastState!==movement&&ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536){
    ws.send(movement);lastState=movement
   }
   lastSent=now
  }
  const labels=[]
  project(me,pos,2.12-(pos.y<-.16?.3:0),labels)
  const blend=1-Math.exp(-dt*18)
  for(const p of peers.values()){
   const root=p.root,xyz=root.position
   xyz.x+=(p.x-xyz.x)*blend;xyz.z+=(p.z-xyz.z)*blend
   const before=p.altitude??0
   p.altitude=before+((p.y??0)-before)*blend
   const edge=shore(xyz.x,xyz.z),water=p.altitude>.02?0:clamp(-edge*1.41,0,1)
   xyz.y=clamp(edge*.3,-.245,.025)+p.altitude
   root.visible=xyz.distanceToSquared(pos)<88**2
   p.call=Math.max(0,p.call-dt)
   if(!root.visible){p.label.node.hidden=true;continue}
   root.rotation.y+=angle(p.heading-root.rotation.y)*blend
   p.speed+=(p.walk-p.speed)*blend
   p.pose(t,p.speed,water,Math.min(1,p.call*4),dt,p.altitude,clamp((p.altitude-before)/Math.max(dt,.01),-8,8))
   project(p,xyz,2.15-water*.3,labels)
  }
  placeLabels(labels)
  voice.checkRange()
  panel.frame()
 }
 return {
  join,leave,frame,quest:(action,id)=>!!me&&send({type:'jobs',action,id}),soundChanged:voice.soundChanged,
  changeLook(look){
   if(running&&(!me||!send({type:'outfit',look})))return false
   profile.look=look
   if(me){me.look=look;me.label.scarf(look.scarf)}
   return true
  },
  openChat:panel.openChat,
  get typing(){return panel.typing},
  travel(index){if(me&&send({type:'travel',index}))landings++},
  get publicRoom(){return !!me},
  arcade(data){return !!me&&send({type:'arcade',...data})},
  get multiplayer(){return running},
  poop(){return !!me&&send({type:'poop'})},
  honk(){if(me)send({type:'honk'})},
  peer:id=>peers.get(id),
  markers:()=>[...peers.values()]
 }
}
