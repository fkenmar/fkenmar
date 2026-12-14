// Capture only. No signal is sent to the local speakers.
class Speech extends AudioWorkletProcessor {
 constructor({processorOptions:{rate,size}}){
  super()
  this.rate=rate
  this.samples=new Uint8Array(size)
  this.i=this.phase=this.sum=this.n=this.hold=this.peak=0
 }
 process(inputs){
  const mono=inputs[0][0]
  if(!mono)return true
  for(const sample of mono){
   this.sum+=sample;this.n++
   this.phase+=this.rate
   if(this.phase<sampleRate)continue
   this.phase-=sampleRate
   const x=Math.max(-1,Math.min(1,this.sum/this.n))
   this.sum=this.n=0
   this.peak=Math.max(this.peak,Math.abs(x))
   this.samples[this.i++]=Math.round(127.5*(1+Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256)))
   if(this.i!==this.samples.length)continue
   // Keep a short tail after speech so quiet syllables aren't clipped.
   if(this.peak>.005)this.hold=7
   if(this.hold>0){this.port.postMessage({frame:this.samples,peak:this.peak});this.hold--}
   this.i=this.peak=0
  }
  return true
 }
}
registerProcessor('campus-speech',Speech)
