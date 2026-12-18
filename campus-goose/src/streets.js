import {T,world,group,box,tube,panel,canvasMat,cos,sin} from './kit'
import {barrier} from './land'
import {parking} from './parking'
import {streetscape} from './streetscape'

import {signal,signalHeads as signals,tracks} from '../shared/traffic.js'
const heads=[],lenses=[0x38f19e,0xffbd17,0xff3d22]
export function updateSignals(time){
 for(const {id,lamps,cross} of heads){
  const on=signal(time,id,cross)
  for(const lamp of lamps)lamp.position.y=5.92+on*.4
  lamps[0].material.color.set(lenses[on+1])
 }
}
export function streets(){
 for(const [id,[x,z,label,angle]] of signals.entries()){
  const cross=tracks.some(track=>track.lights.some(light=>light.id===id&&light.cross))
  const a=angle+(cross?Math.PI/2:0)
  const lamps=[],lit=new T.MeshBasicMaterial()
  heads.push({id,lamps,cross})
  const reach=label==='Amherst Manor Dr'?12:8
  const sign=canvasMat(512,96,c=>{
   c.fillStyle='#116844';c.fillRect(0,0,512,96)
   c.strokeStyle='#f8f9f3';c.lineWidth=5;c.strokeRect(4,4,504,88)
   c.font='bold 57px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText(label,256,68,475)
  })
  for(const s of [-1,1]){
   const g=group(world,x,0,z);g.rotation.y=a+(s===1?0:Math.PI)
   g.translateZ(-6)
   tube(g,0x666971,reach,3.59,0,.17,7.18,.105)
   box(g,0x61676b,reach/2-.2,6.57,0,reach+.6,.18,.18)
   barrier(x+s*(reach*cos(a)-6*sin(a)),z+s*(-reach*sin(a)-6*cos(a)),.32,.32,7.2)
   for(const i of [0,3.2]){
    box(g,0xd78924,i,5.92,0,.55,1.34,.32)
    for(const j of [-1,0,1])box(g,0x34363b,i,5.92+j*.4,.18,.32,.32,.1)
    lamps.push(box(g,lit,i,5.92,.239,.32,.32,.025))
   }
   panel(g,sign,5.93,6.51,.15,3.45,.7)
  }
 }
 streetscape()
 parking()
}
