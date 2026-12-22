import {catalog} from '../shared/jobs.js'
import {rewards} from '../shared/passport.js'
// Shared by the browser and the local room. Only indices cross the wire.
export const maxAltitude=28
export const spatialDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,(a.y??0)-(b.y??0))
export const capacity=50, radius=20, nameLimit=16, chatLimit=140
export const voiceRate=16000,voiceSamples=640,speakerIdBytes=24
export const poopCooldownMs=4000, droppingLifetimeMs=30000
export const palettes={
 feathers:[
  ['Canada',0x99765a],['Snow',0xf3f1e5],['Slate',0x576984],
  ['Honey',0xe59737],['Rose',0xe57684],['Mallard',0x278b80]
 ],
 beak:[
  ['Charcoal',0x363948],['Orange',0xff882b],['Gold',0xffcb39],
  ['Cherry',0xdf4054],['Peach',0xf5978b],['Lilac',0x9878d9]
 ],
 scarf:[
  ['Campus blue',0x1767ef],['Cherry',0xf24452],['Sunshine',0xffc632],
  ['Clover',0x17ac7b],['Grape',0x8a5de7],['Pink',0xfc81ba]
 ]
}
export const hats=['None','Cap','Beanie','Crown',...[...catalog,...rewards].map(i=>i.name)]
export const classic={feathers:0,beak:0,scarf:0,hat:0,shades:false}
const valid=(values,k)=>Number.isInteger(k)&&k>=0&&k<values.length
export function appearance(value){
 if(!value||!Object.entries(palettes).every(([k,v])=>valid(v,value[k]))||
    !valid(hats,value.hat)||typeof value.shades!=='boolean')return null
 return Object.fromEntries(Object.keys(classic).map(k=>[k,value[k]]))
}
export function cleanText(value){
 if(typeof value!=='string')return ''
 return value.normalize('NFKC').replace(/[\p{Cc}\p{Z}]/gu,' ').replace(/[\p{Cf}\p{Cs}]/gu,'').trim().replace(/ +/g,' ')
}
export function playerName(value){
 const name=cleanText(value)
 return name.length<=nameLimit&&/^[\p{L}\p{N}_][\p{L}\p{N}\p{M} _'-]*$/u.test(name)?name:''
}
export const reasons=['Harassment','Hateful language','Spam','Inappropriate name','Other']
