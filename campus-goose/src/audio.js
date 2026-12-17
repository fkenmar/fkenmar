// One output context, independent paths for sound effects, received speech and
// the silent mic worklet. A mic toggle must never turn down game effects.
let context,outputs,recording=false
export function setRecording(active){
 recording=active
 try{
  const session=navigator.audioSession,type=active?'play-and-record':'playback'
  if(session&&session.type!==type)session.type=type
 }catch{} // Audio Session API is optional.
}
export function openAudio(){
 if(!window.AudioContext)return
 try{
  if(!context||context.state==='closed'){
   setRecording(recording)
   context=new AudioContext()
   outputs={}
   for(const [key,level] of [['effects',1.75],['voice',1],['capture',0]]){
    const bus=context.createGain()
    bus.gain.value=level
    bus.connect(context.destination)
    outputs[key]=bus
   }
  }
  if(context.state!=='running')context.resume().catch(()=>{})
  return context
 }catch{} // The rest of the game still works when audio is disabled.
}
export function output(){return outputs}
export function currentAudio(){return context}
export function resetAudio(){
 const old=context
 context=outputs=null
 try{old?.close().catch(()=>{})}catch{}
}
