import './voice.css'
import {speechMeter} from './voice-meter'
import {icon} from './icons'
import {voiceRate,voiceSamples,speakerIdBytes,radius} from './rules'
import processor from './mic-worklet.js?raw'

const $=id=>document.getElementById(id)
const decode=Float32Array.from({length:256},(_,b)=>{
 const x=b/127.5-1
 return Math.sign(x)*(256**Math.abs(x)-1)/255
})

export function createVoice({ui,peers,pos,send,localLabel,transmit}){
 const dialog=$('voiceDialog'),button=$('voiceButton'),mic=$('useMic')
 const sources=new Map()
 let meter,muted=new Set(),mode='off',ctx,stream,input,node,loaded,attempt=0,pending=false
 const hint=$('voiceHint')
 let offered=false,hintTimer
 function hideHint(){
  clearTimeout(hintTimer);hint.hidden=true
 }
 function showHint(){
  hideHint()
  if(document.hidden||button.hidden||$('multiplayer').hidden)return
  const touch=matchMedia('(pointer:coarse)').matches
  const action=touch?'Tap':'Click'
  hint.textContent=action+(mode==='mic'?(touch?' to mute':' to mute or press V'):mode==='listen'?' to turn on your mic':' to listen or talk')
  hint.hidden=false
  hintTimer=setTimeout(hideHint,5500)
 }
 function render(error){
  const live=mode==='mic',off=mode==='off'
  button.dataset.mode=mode
  button.querySelector('span').textContent=live?'Mic on':off?'Join voice':'Listening'
  button.querySelector('svg')?.remove()
  button.insertAdjacentHTML('afterbegin',icon(mode==='listen'?'headphones':'mic'))
  button.title=live?'Tap or press V to mute':off?'Join voice chat':'Turn on your mic or leave voice'
  button.setAttribute('aria-label',live?'Mic on, tap to mute':off?'Join voice to listen or talk':'Listening, tap for microphone controls')
  $('voiceTitle').textContent=off?'Join voice chat?':'You’re listening'
  $('voiceIntro').textContent=off?'Voice is off. Join to hear other players within '+radius+' m.':'You can hear players within '+radius+' m. Your mic is off.'
  mic.querySelector('strong').textContent=off?'Talk & listen':'Turn on microphone'
  mic.disabled=$('listen').disabled=pending
  $('listen').hidden=$('skipVoice').hidden=!off
  $('leaveVoice').hidden=off
  $('voiceReminder').innerHTML=off?'To join later, use '+icon('mic')+' <b>Join voice</b> near Chat.':'Tap <b>Mic on</b> or press <b>V</b> to mute.'
  $('voiceStatus').textContent=error||(pending?'Connecting…':'')
  $('voiceStatus').hidden=!error&&!pending
 }
 function open(){
  if(button.hidden||dialog.open)return
  hideHint();ui.release();render();dialog.showModal()
 }
 function welcome(){
  if(offered||window.localPlaytest)return
  offered=true
  open()
 }
 function cut(id){
  const channel=sources.get(id)
  if(!channel)return
  for(const src of channel.playing)src.stop()
  clearTimeout(channel.timer)
  channel.meter.dispose()
  sources.delete(id)
 }
 function checkRange(){
  for(const [id,channel] of sources){
   const p=peers.get(id)
   if(!p||Math.hypot(pos.x-p.x,pos.z-p.z)>=radius)cut(id)
   else channel.meter.position()
  }
 }
 function hear(data){
  if(mode==='off'||document.hidden||!ctx||ctx.state!=='running'||data.byteLength!==speakerIdBytes+1+voiceSamples)return
  const packet=new Uint8Array(data),id=String.fromCharCode(...packet.subarray(0,speakerIdBytes))
  const p=peers.get(id)
  if(!p||muted.has(id)||Math.hypot(p.x-pos.x,p.z-pos.z)>=radius)return
  const now=ctx.currentTime,channel=sources.get(id)??{next:0,playing:new Set(),meter:speechMeter(p.label.node)}
  if(channel.next>now+.18)return
  const sound=ctx.createBuffer(1,voiceSamples,voiceRate)
  const samples=sound.getChannelData(0),volume=packet[speakerIdBytes]/255
  let peak=0
  for(let i=0;i<voiceSamples;i++){
   const sample=decode[packet[i+speakerIdBytes+1]]
   samples[i]=sample*volume
   peak=Math.max(peak,Math.abs(sample))
  }
  const src=ctx.createBufferSource()
  src.buffer=sound;src.connect(ctx.destination)
  // A short playout buffer evens out network jitter per speaker.
  const start=channel.next>now?channel.next:now+.05
  src.start(start);channel.next=start+sound.duration
  channel.playing.add(src)
  src.onended=()=>{channel.playing.delete(src);src.disconnect()}
  if(volume>0)channel.meter.sample(peak)
  clearTimeout(channel.timer)
  channel.timer=setTimeout(()=>cut(id),460)
  sources.set(id,channel)
 }
 function releaseMic(){
  meter?.dispose();meter=null
  if(node){node.port.onmessage=null;node.disconnect();node=null}
  input?.disconnect();input=null
  stream?.getTracks().forEach(t=>t.stop());stream=null
 }
 function stop(){
  hideHint()
  attempt++;pending=false
  releaseMic()
  for(const id of sources.keys())cut(id)
  if(mode!=='off')send({type:'voice',mode:'off'})
  mode='off';ctx?.close().catch(()=>{});ctx=null;loaded=null
  if(dialog.open)dialog.close()
  render()
 }
 function quiet(){
  hideHint()
  if(mode!=='mic'&&!pending)return
  attempt++;pending=false
  releaseMic()
  if(mode!=='off'){
   mode='listen'
   if(!send({type:'voice',mode}))return stop()
   ui.toast('Microphone off')
  }else return stop()
  render()
 }
 async function loadProcessor(context){
  const url=URL.createObjectURL(new Blob([processor],{type:'application/javascript'}))
  try{await context.audioWorklet.addModule(url)}
  finally{URL.revokeObjectURL(url)}
 }
 async function join(talk){
  if(pending||document.hidden||!dialog.open||window.localPlaytest)return
  if(!window.AudioContext)return render('Voice requires Web Audio in a supported browser.')
  if(talk&&(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode||!isSecureContext)){
   return render('Microphone access requires HTTPS or localhost and a compatible browser. You can still listen.')
  }
  const ticket=++attempt
  pending=true;render()
  try{
   ctx??=new AudioContext({latencyHint:'interactive'})
   await ctx.resume()
   if(attempt!==ticket)return
   if(talk){
    const context=ctx
    await (loaded??=loadProcessor(context).catch(error=>{
     if(context===ctx)loaded=null
     throw error
    }))
    if(attempt!==ticket)return
    const media=await navigator.mediaDevices.getUserMedia({
     audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false
    })
    if(attempt!==ticket||!dialog.open||document.hidden){media.getTracks().forEach(t=>t.stop());return}
    stream=media
    stream.getAudioTracks()[0].onended=()=>{if(stream===media)quiet()}
    input=ctx.createMediaStreamSource(stream)
    node=new AudioWorkletNode(ctx,'campus-speech',{processorOptions:{rate:voiceRate,size:voiceSamples}})
    node.onprocessorerror=()=>{if(stream===media)quiet()}
    meter=speechMeter(localLabel(),button)
    node.port.onmessage=({data})=>{
     if(ticket!==attempt||mode!=='mic'||document.hidden)return
     meter.sample(data.peak)
     transmit(data.frame)
    }
    input.connect(node).connect(ctx.destination)
   }
   const next=talk?'mic':'listen'
   if(!send({type:'voice',mode:next}))throw Error('Disconnected')
   pending=false;mode=next;render();dialog.close();showHint()
  }catch(error){
   if(ticket!==attempt)return
   pending=false;releaseMic()
   if(mode==='off'){ctx?.close().catch(()=>{});ctx=null;loaded=null}
   render(error.name==='NotAllowedError'?'Microphone permission denied. Allow it in site settings or listen only.':
    talk?'Microphone unavailable. Check your device or listen only.':'Voice unavailable. Check your connection.')
  }
 }
 for(const [id,symbol] of [['useMic','mic'],['listen','headphones']]){
  $(id).insertAdjacentHTML('afterbegin',icon(symbol))
  $(id).insertAdjacentHTML('beforeend',icon('right'))
 }
 $('exitVoice').innerHTML=icon('x')
 button.hidden=!!window.localPlaytest
 button.onclick=()=>mode==='mic'?quiet():open()
 function dismiss(){
  if(pending)quiet()
  dialog.close()
  if(mode==='off')showHint()
 }
 $('exitVoice').onclick=$('skipVoice').onclick=dismiss
 dialog.oncancel=e=>{e.preventDefault();dismiss()}
 dialog.onclose=()=>{if(!dialog.open&&pending)quiet();ui.release()}
 mic.onclick=()=>join(true)
 $('listen').onclick=()=>join(false)
 $('leaveVoice').onclick=stop
 window.addEventListener('keydown',e=>{
  if(mode==='mic'&&e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,[contenteditable]'))quiet()
 })
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return
  hideHint()
  if(mode!=='off'||pending)stop()
 })
 // Never keep transmitting behind a menu that obscures the mic indicator.
 const menus=new MutationObserver(()=>{
  if(!$('veil').hidden||document.body.matches('.dressing,.socialOpen')||document.querySelector('dialog[open]:not(#voiceDialog)'))quiet()
 })
 menus.observe(document.body,{attributes:true,attributeFilter:['class']})
 menus.observe($('veil'),{attributes:true,attributeFilter:['hidden']})
 for(const d of document.querySelectorAll('dialog:not(#voiceDialog)'))menus.observe(d,{attributes:true,attributeFilter:['open']})
 render()
 return {welcome,hear,cut,checkRange,stop,preferences(ids){muted=new Set(ids);for(const id of muted)cut(id)}}
}
