import {TAU,sin,cos} from './kit'
import {data,structures,stops,feathers,places} from './land'
function disc(c,x,z,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,TAU);c.fill()
}
function landscape(c){
 c.fillStyle='#a4c97e';c.fillRect(-1000,-1350,2100,1900)
 function plot(rings,col,stroke){
  c.beginPath()
  for(const p of rings){
   c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath()
  }
  if(stroke){c.lineWidth=1.57;c.strokeStyle=stroke;c.stroke()}
  c.fillStyle=col;c.fill('evenodd')
 }
 for(const p of data.woods)plot(p,'#638e57')
 for(const p of data.lake)plot(p,'#67bfdd','#fff8bb')
 for(const p of data.lots)plot(p,'#b6b7a7')
 for(const p of data.roads)plot(p,'#7d888e')
 for(const p of data.paving)plot(p,'#fff1d0')
 c.fillStyle='#549053';c.fillRect(578,36,64,114)
 c.strokeStyle='#e4efd2';c.lineWidth=1
 for(let i=0;i<=10;i++)c.strokeRect(583,39+10*i,54,10)
 for(const [,l,b,p,,holes=[]] of structures)plot([p,...holes],b?'#cedee1':l>5?'#c68c69':'#d3a07b','#8a604e')
 for(const [x,z] of data.trees)disc(c,x,z,3.62,['#638638','#ca793f','#e59a29','#628c36'][Math.floor(Math.abs(x))%4])
}
function feather(c,x,z,s){
 c.save();c.translate(x,z);c.scale(s,s);c.rotate(.6)
 c.beginPath();c.moveTo(0,1.42);c.lineTo(0,.67);c.bezierCurveTo(-1,.33,-.6,-.68,0,-1.17)
 c.quadraticCurveTo(.49,-.89,.57,-.25);c.lineTo(.32,-.03);c.lineTo(.61,-.1);c.quadraticCurveTo(.59,.47,0,.73)
 c.lineJoin='round';c.strokeStyle='#754729';c.lineWidth=.37;c.stroke()
 c.fillStyle='#ffcb21';c.fill()
 c.strokeStyle='#ffffc6';c.lineWidth=.135;c.beginPath();c.moveTo(0,1.29);c.lineTo(0,-.67);c.stroke();c.restore()
}
export function setupMap(){
 const bg=document.createElement('canvas');bg.width=4000;bg.height=3500
 const ctx=bg.getContext('2d');ctx.translate(2000,2450);ctx.scale(2,2);landscape(ctx)
 return function draw(id,pos,yaw,got,players=[]){
  const mini=id==='mini',canvas=document.getElementById(id),c=canvas.getContext('2d')
  const scale=mini?3.25:.773
  c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
  c.translate(mini?-pos.x:19,mini?-pos.z:440)
  c.fillStyle='#95b970';c.fillRect(-1300,-1550,2550,2400)
  c.drawImage(bg,-1000,-1225,2000,1750)
  if(!mini){
   c.font='900 33px "Nunito Variable"';c.textAlign='center';c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#fffcdf'
   for(const i of [0,2,3,4,8,9,11,20,22,23,32,33]){
    let [label,x,z]=places[i]
    if(i===0)z+=24
    if(i===9)z+=33
    if(i===4)z-=18
    if(i===3)z-=26
    if(i===11)z+=14
    if(i===32)z-=14
    if(i===33)x+=55
    c.fillStyle='#273c53';c.strokeText(label,x,z,199);c.fillText(label,x,z,199)
   }
   c.fillStyle='#214262';c.font='900 33px "Nunito Variable"';c.fillText('N',732,-1080)
  }
  feathers.forEach(([x,z],i)=>{if(!got.has(i))feather(c,x,z,mini?6.1:18)})
  for(const {x,z} of players){
   disc(c,x,z,mini?2.1:9,'#fff')
   disc(c,x,z,mini?1.45:6,'#d02d72')
  }
  c.translate(pos.x,pos.z);c.rotate(-yaw)
  c.scale(mini?3.35:9,mini?3.35:9)
  c.fillStyle='#006bf0';c.strokeStyle='#fff';c.lineJoin='round';c.lineWidth=.72;c.shadowBlur=6;c.shadowColor='#0d224e'
  c.beginPath();c.moveTo(0,-3.25);c.lineTo(2.18,2.27);c.lineTo(0,1.35);c.lineTo(-2.18,2.27);c.closePath();c.stroke();c.shadowBlur=0;c.fill()
 }
}
