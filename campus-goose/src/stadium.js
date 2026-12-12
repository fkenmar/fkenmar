import {world,box,group,pole,tube,TAU,sin,cos} from './kit'
import {barrier} from './land'
export function stadium(){
 const field=group(world,610,0,93);field.rotation.y=.005
 const chalk=0xfaf8eb,blue=0x1759ab
 box(field,0x4d7357,0,.005,0,86,.033,127)
 for(let i=0;i<20;i++){
  box(field,i%2?0x52905c:0x4e8855,0,.024,(i-9.5)*4.572,49,.01,4.575)
  box(field,chalk,0,.032,(i-10)*4.572,49,.008,.124)
 }
 for(const s of [-1,1]){
  box(field,blue,0,.037,s*50.29,49,.01,9.1)
  box(field,chalk,s*24.38,.052,0,.14,.007,109.76)
  for(const z of [45.72,54.86])box(field,chalk,0,.052,z*s,49,.009,.138)
  for(let j=-50;j<50;j++)box(field,chalk,6*s,.037,j*.914,.6,.006,.085)
  tube(field,0xf4cc24,0,1.7,s*56,.16,3.4)
  pole(field,0xffd231,[-2.84,3.4,s*56],[2.84,3.4,s*56],.111)
  for(let j of [-1,1])tube(field,0xffd231,2.84*j,7.2,s*56,.082,7.62)
 }
 for(const [x,z,a,w,d,n] of [[560,101,Math.PI/2,136,41,41],[661,93,-Math.PI/2,137,43,42],[610,172,Math.PI,127,47,44]]){
  const g=group(world,x,0,z);g.rotation.y=a
  const step=d/n
  for(let i=0;i<n;i++){
   const h=i*.47+1
   box(g,i%3?0x888b93:0xa3a6a8,0,h/2,-i*step,w,h,step)
   for(let j=-4;j<=4;j++)box(g,i%12?blue:chalk,j*w/9,h+.19,-i*step-.23,w/9-1.35,.44,.25)
  }
  const press=x===560
  if(press){
   box(g,0x8a5944,0,22,-39,74,9,10)
   box(g,0x46677b,0,24,-33.97,70,3,.17)
   box(g,chalk,0,26,-38,77,.44,13)
  }
  for(const j of [-1,1]){
   tube(g,0x8b8986,44*j,17,-d,.57,34,.27)
   box(g,0xe3e5dd,44*j,35,-d,11,3,.39)
  }
  barrier(x-d/2*sin(a),z-d/2*cos(a),a===Math.PI?w:d,a===Math.PI?d:w,21)
 }
 for(let i=0;i<6;i++){
  const x=500+i*14.75+(i>=3?17:0)
  box(world,0x388797,x,.026,-135,11,.018,24)
  for(const j of [-1,1]){
   box(world,chalk,x+5.33*j,.041,-135,.08,.006,24)
   box(world,chalk,x,.041,-135+11.9*j,10.8,.006,.08)
  }
  box(world,0x354140,x,.55,-135,11.4,1,.053)
  box(world,chalk,x,1.04,-135,11.4,.06,.076)
 }
}
