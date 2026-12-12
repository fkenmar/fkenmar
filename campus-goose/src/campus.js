import {T,world,group,box,ball,pole,tube,panel,canvasMat,shadow,pick,rand,TAU,cos,sin} from './kit'
import {data,barrier,shore} from './land'
const glass=[0x42657e,0x3d586e,0x537d93,0x6995a9,0x38546a],sand=0xf2deba,stone=0xd6c6ac,brick=0xb35637,trim=0x374657,blue=0x004bb4
function ub(c,x,y,h){
 c.font='bold '+h+'px Georgia,serif'
 c.fillText('U',x,y);c.fillText('B',x+h*.405,y+h*.176)
}
export const logo=canvasMat(320,320,c=>{c.fillStyle='white';ub(c,23,218,240)})
const banner=canvasMat(256,560,c=>{
 c.fillStyle='#0551bc';c.fillRect(0,0,256,560);c.fillStyle='#1671e7';c.beginPath();c.moveTo(0,455);c.lineTo(256,300);c.lineTo(256,560);c.lineTo(0,560);c.fill()
 c.fillStyle='white';ub(c,22,211,192)
 c.font='bold 37px sans-serif';c.textAlign='center';c.fillText('BUFFALO',128,501)
})
export function lamp(x,z,a,flag){
 const g=group(world,x,0,z);g.rotation.y=a
 const c=0x263a43
 tube(g,c,0,.26,0,.16,.52,.14)
 tube(g,c,0,3.83,0,.095,7.47,.065)
 box(g,c,.63,7.34,0,1.33,.083,.1)
 ball(g,c,1.37,7.29,0,.57,.221,.29,1)
 box(g,0xfffbd9,1.37,7.19,0,.76,.036,.34)
 if(flag){
  for(let h of [2.88,5.63])box(g,c,.68,h,0,1.47,.05,.052)
  box(g,blue,.74,4.25,0,1.23,2.71,.04)
  for(const s of [-1,1])panel(g,banner,.74,4.25,s*.022,1.23,2.71,s<0?Math.PI:0)
 }
 barrier(x,z,.23,.23,7.45)
}
export function bench(x,z,a){
 const g=group(world,x,0,z);g.rotation.y=a
 for(let i=0;i<4;i++){
  box(g,0xb66938,0,.463,-.204+i*.14,2.51,.08,.126)
  if(i<3)box(g,0xbe713b,0,.63+i*.147,-.265-i*.029,2.51,.122,.066).rotation.x=-.18
 }
 for(let s of [-1,1]){
  for(let t of [-1,1])box(g,trim,s*.925,.23,t*.21,.086,.422,.08)
  box(g,trim,s*.925,.4,0,.1,.081,.61)
  box(g,trim,s*.925,.696,-.341,.084,.59,.067).rotation.x=-.18
  box(g,trim,s*.925,.59,.19,.061,.24,.061)
  box(g,trim,s*.925,.716,-.02,.068,.066,.54)
 }
 shadow(g,0,0,3.46,1.3)
 barrier(x,z,Math.abs(cos(a))*2.45+.52,Math.abs(sin(a))*2.45+.52,1)
}
