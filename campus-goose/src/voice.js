import './voice.css'
import {speechMeter} from './voice-meter'
import {icon} from './icons'
import {voiceRate,voiceSamples,speakerIdBytes,radius} from './rules'
import {setRecording,output,currentAudio,resetAudio} from './audio'
import processor from './mic-worklet.js?raw'

const $=id=>document.getElementById(id)
const decode=Float32Array.from({length:256},(_,b)=>{
 const x=b/127.5-1
 return Math.sign(x)*(256**Math.abs(x)-1)/255
})

export function createVoice({ui,peers,pos,send,localLabel,transmit}){
 const button=$('voiceButton'),sources=new Map()
 let online=false,mode='off',muted=new Set(),attempt=0,pending=false
 let ctx,stream,input,node,loaded,meter
 function render(){
  const live=mode==='mic'
  button.dataset.mode=mode
  button.setAttribute('aria-pressed',String(live))
  button.setAttribute('aria-busy',String(pending))
  button.querySelector('span').textContent=live?'Mic on':'Mic off'
  button.querySelector('svg')?.remove()
  button.insertAdjacentHTML('afterbegin',icon(live?'mic':'micOff'))
  button.title=pending?'Cancel microphone request':live?'Mute microphone (V)':'Turn on microphone'
 }
 function prepare(){
  if(!window.localPlaytest&&ui.sound&&!document.hidden)ctx=ui.openAudio()
 }
 // Listening and capture are independent. Only the mic button requests input.
 function sync(){
  const next=!online||document.hidden||!ctx?'off':stream&&!pending?'mic':ui.sound?'listen':'off'
  if(next==='off')for(const id of sources.keys())cut(id)
  const sent=next===mode||send({type:'voice',mode:next})
  mode=sent?next:'off'
  render()
  return sent
 }
 function start(){
  if(window.localPlaytest)return
  online=true
  prepare()
  sync()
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
  if(mode==='off'||!ui.sound||document.hidden||!ctx||ctx.state!=='running'||data.byteLength!==speakerIdBytes+1+voiceSamples)return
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
  src.buffer=sound;src.connect(output().voice)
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
 function quiet(notify=true){
  const wasLive=mode==='mic',hadCapture=pending||!!stream
  attempt++;pending=false
  releaseMic()
  if(hadCapture){
   setRecording(false)
   prepare()
  }
  sync()
  if(notify&&wasLive)ui.toast('Microphone off')
 }
 function stop(){
  online=false
  quiet(false)
 }
 async function loadProcessor(context){
  const url=URL.createObjectURL(new Blob([processor],{type:'application/javascript'}))
  try{await context.audioWorklet.addModule(url)}
  finally{URL.revokeObjectURL(url)}
 }
 async function turnOn(){
  if(!online||document.hidden||obscured())return
  if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode||!isSecureContext){
   return ui.toast('Microphone unavailable. Use HTTPS and a supported browser.')
  }
  ctx=ui.openAudio()
  if(!ctx)return ui.toast('Audio unavailable in this browser.')
  const ticket=++attempt
  pending=true;render()
  setRecording(true)
  try{
   const media=await navigator.mediaDevices.getUserMedia({
    audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false
   })
   if(ticket!==attempt){
    media.getTracks().forEach(t=>t.stop())
    if(!pending&&!stream)setRecording(false)
    return
   }
   stream=media
   const track=media.getAudioTracks()[0]
   track.onended=()=>{if(stream===media)quiet()}
   await (loaded??=loadProcessor(ctx).catch(error=>{loaded=null;throw error}))
   if(ticket!==attempt)return
   if(document.hidden||obscured()||track.readyState!=='live')return quiet(false)
   input=ctx.createMediaStreamSource(stream)
   node=new AudioWorkletNode(ctx,'campus-speech',{processorOptions:{rate:voiceRate,size:voiceSamples}})
   node.onprocessorerror=()=>{if(stream===media)quiet()}
   meter=speechMeter(localLabel(),button)
   node.port.onmessage=({data})=>{
    if(ticket!==attempt||mode!=='mic'||document.hidden)return
    meter.sample(data.peak)
    transmit(data.frame)
   }
   input.connect(node).connect(output().capture)
   pending=false
   if(!sync())throw Error('Disconnected')
  }catch(error){
   if(ticket!==attempt)return
   quiet(false)
   ui.toast(error.name==='NotAllowedError'?'Mic access denied. Allow it in site settings.':'Mic unavailable. Check your device.')
  }
 }
 button.hidden=!!window.localPlaytest
 button.onclick=()=>pending||mode==='mic'?quiet():turnOn()
 window.addEventListener('keydown',e=>{
  if((pending||mode==='mic')&&e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,[contenteditable]'))quiet()
 })
 function soundChanged(){
  if(!online)return
  prepare()
  sync()
 }
 // Backgrounding always releases the mic. Only listening resumes automatically.
 let returnAt=0,returnClock=0
 function hide(){
  quiet(false)
  currentAudio()?.suspend().catch(()=>{})
 }
 function visibility(){
  if(document.hidden)return hide()
  if(currentAudio()&&ui.sound){
   if(!pending&&!stream)setRecording(false)
   returnAt=performance.now();returnClock=currentAudio().currentTime
   ctx=ui.openAudio()
  }
  soundChanged()
 }
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',hide)
 window.addEventListener('pageshow',visibility)
 // After an interruption Safari can report "running" with a frozen clock.
 // Rebuild on the next gesture without ever re-requesting the microphone.
 function resume(){
  const audio=currentAudio()
  if(document.hidden||!ui.sound||!audio)return
  if(audio.currentTime>returnClock)returnAt=0
  if(!pending&&!stream&&returnAt&&performance.now()-returnAt>350){
   for(const id of sources.keys())cut(id)
   returnAt=0;loaded=null;resetAudio()
   ctx=ui.openAudio()
   soundChanged()
  }else if(audio.state!=='running')ctx=ui.openAudio()
 }
 window.addEventListener('pointerup',resume)
 window.addEventListener('touchend',resume,{passive:true})
 window.addEventListener('keydown',resume)
 function obscured(){
  return !$('veil').hidden||document.body.matches('.dressing,.socialOpen')||document.querySelector('dialog[open]')
 }
 const menus=new MutationObserver(()=>{
  if((pending||mode==='mic')&&obscured())quiet()
 })
 menus.observe(document.body,{attributes:true,attributeFilter:['class']})
 menus.observe($('veil'),{attributes:true,attributeFilter:['hidden']})
 for(const d of document.querySelectorAll('dialog'))menus.observe(d,{attributes:true,attributeFilter:['open']})
 render()
 return {prepare,start,soundChanged,hear,cut,checkRange,stop,preferences(ids){muted=new Set(ids);for(const id of muted)cut(id)}}
}
