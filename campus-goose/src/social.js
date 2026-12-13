import {icon} from './icons'
import {radius,reasons} from './rules'
const $=id=>document.getElementById(id)
function el(tag,text='',className=''){
 const node=document.createElement(tag)
 node.textContent=text;node.className=className
 return node
}
function button(label,action){
 const node=el('button',label)
 node.onclick=action
 return node
}

export function social({ui,send,peers,pos}){
 let muted=new Set(),blocks=new Map(),page='',target,me,limit,online=false
 const log=$('log'),field=$('message'),panel=$('social')
 for(const [id,key] of Object.entries({exitSocial:'x',send:'send',playersButton:'people',talk:'chat'})){
  $(id).insertAdjacentHTML('afterbegin',icon(key))
 }
 for(const reason of reasons)$('reason').append(new Option(reason,reason))

 function display(which=''){
  page=which
  panel.hidden=!which
  ui.release()
  $('quick').hidden=!!which
  $('conversation').hidden=which!=='chat'
  $('people').hidden=which!=='players'
  $('flag').hidden=which!=='report'
  $('socialTitle').textContent={players:'On campus',chat:'Nearby chat',report:'Report a player'}[which]??''
  document.body.classList.toggle('socialOpen',!!which)
  if(!which){
   field.value=''
   document.activeElement?.blur()
  }else if(which==='chat'){
   updateRange()
   log.scrollTop=log.scrollHeight
   field.focus({preventScroll:true})
  }else{
   if(which==='players')list()
   $('exitSocial').focus({preventScroll:true})
  }
 }
 function list(){
  const people=$('people')
  if(limit)$('socialTitle').textContent='On campus · '+(peers.size+1)+'/'+limit
  people.replaceChildren(el('div',me.name+' · You','mine'))
  const sorted=[...peers.values()].sort((a,b)=>a.root.position.distanceTo(pos)-b.root.position.distanceTo(pos))
  for(const q of sorted){
   const row=el('div','','person'),d=Math.round(q.root.position.distanceTo(pos))
   const action=(type,on)=>()=>send({type,id:q.id,on})
   const title=el('strong',q.name)
   title.append(el('small',d+' m'))
   row.append(title,
    button(muted.has(q.id)?'Unmute':'Mute',action('mute',!muted.has(q.id))),
    button('Block',action('block',true)))
   if(!window.localPlaytest)row.append(button('Report',()=>{
     target=q.id
     $('subject').textContent=q.name
     display('report')
    }))
   people.append(row)
  }
  if(!sorted.length)people.append(el('p','No other players on campus yet.'))
  for(const [id,name] of blocks){
   const row=el('div','','blocked')
   row.append(el('strong',name),button('Unblock',()=>send({type:'block',id,on:false})))
   people.append(row)
  }
  people.append(el('p','Mute turns off this player’s voice, chat, honks and droppings. Block also hides both geese from each other.'))
 }
 function updateRange(){
  let count=0
  for(const q of peers.values())if(q.root.position.distanceTo(pos)<=radius)count++
  $('distanceHint').textContent=count+' nearby · Only players within '+radius+' m receive your message.'
 }
 function update(){
  $('population').textContent=peers.size+1
  if(page==='players')list()
  if(page==='chat')updateRange()
  if(page==='report'&&!peers.has(target)){display('players');ui.toast('This player left campus.')}
 }
 function openChat(){if(online&&!page&&!ui.paused)display('chat')}
 $('talk').onclick=openChat
 $('playersButton').onclick=()=>{if(online)display('players')}
 $('exitSocial').onclick=()=>display(page==='report'?'players':'')
 window.addEventListener('keydown',e=>{
  if(!page)return
  e.stopPropagation()
  if(e.key==='Escape'&&!e.isComposing){
   e.preventDefault()
   display(page==='report'?'players':'')
  }
 },true)
 document.addEventListener('pointerdown',e=>{
  if(page&&!panel.contains(e.target))display()
 },true)
 $('compose').onsubmit=e=>{
  e.preventDefault()
  if(!field.value.trim()||!online)return
  if(send({type:'chat',text:field.value}))display()
 }
 $('flag').onsubmit=e=>{
  e.preventDefault()
  send({type:'report',id:target,reason:$('reason').value})
  display()
 }
 // Mobile browsers can shrink only the visual viewport above the keyboard.
 function keyboard(){
  const v=window.visualViewport
  if(!v)return
  panel.style.setProperty('--keyboard',Math.max(0,innerHeight-v.height-v.offsetTop)+'px')
  panel.style.setProperty('--usable',v.height+'px')
 }
 window.visualViewport?.addEventListener('resize',keyboard)
 window.visualViewport?.addEventListener('scroll',keyboard)
 keyboard()
 return {
  get typing(){return !!page},
  openChat,update,
  frame(){if(page==='chat')updateRange()},
  begin(self,capacity){
   limit=window.localPlaytest?2:capacity
   me=self;online=true
   $('multiplayer').hidden=false;$('offlineHint').hidden=true;$('quick').hidden=false
   update()
  },
  offline(){
   online=false;display()
   $('offlineHint').hidden=false;$('quick').hidden=true
  },
  end(){
   online=false;display()
   $('multiplayer').hidden=true;log.replaceChildren()
   muted.clear();blocks.clear()
  },
  preferences(msg){
   if(msg.muted)muted=new Set(msg.muted)
   if(msg.blocks)blocks=new Map(msg.blocks)
   for(const row of [...log.children]){
    if(muted.has(row.dataset.id)||blocks.has(row.dataset.id))row.remove()
   }
   for(const id of muted)peers.get(id)?.label.clear()
   update()
  },
  chat(speaker,text){
   const row=el('div')
   row.dataset.id=speaker.id
   row.append(el('strong',speaker.name+' '),document.createTextNode(text))
   log.append(row)
   if(log.childElementCount>30)log.firstChild.remove()
   log.scrollTop=log.scrollHeight
   if(!page)$('heard').textContent=speaker.name+' says '+text
   speaker.label.bubble(text)
  }
 }
}
