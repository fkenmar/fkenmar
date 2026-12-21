import {limits,campusCount} from './spots'
import {venues} from '../shared/arcade.js'
import {TAU,sin,cos} from './kit'
import {data,structures,stops,places} from './land'
function disc(c,x,z,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,TAU);c.fill()
}
const [left,top,right,bottom]=limits
const widthMetres=right-left+500,depthMetres=bottom-top+500
const midX=(left+right)/2,midZ=(top+bottom)/2
function landscape(c){
 c.fillStyle='#a4c97e';c.fillRect(left-250,top-250,widthMetres,depthMetres)
 function plot(rings,col,stroke){
  c.beginPath()
  for(const p of rings){
   c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath()
  }
  if(stroke){c.lineWidth=1.57;c.strokeStyle=stroke;c.stroke()}
  c.fillStyle=col;c.fill('evenodd')
 }
 for(const [type,p] of data.golf)plot(p,type==='bunker'?'#efe2ae':type==='course'?'#8abb67':'#c1dd72')
 for(const [,p] of data.fields)plot(p,'#68a253','#fffdd1')
 for(const [x,z] of data.stands)disc(c,x,z,4,'#709e52')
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
export function setupMap(){
 let targets=[],selected,drawnWidth,drawnHeight
 const readout=document.getElementById('mapReadout')
 const hint=()=>map.dataset.scope==='area'?'Tap a number to travel there.':map.dataset.live?'Tap a red gamepad to watch a live round.':'Tap a player marker or a game.'
 function select(group){
  selected=group?.geese[0].id
  const names=group?group.geese.map(p=>p.name).join(' · '):hint()
  if(readout.textContent!==names)readout.textContent=names
 }

 const map=document.getElementById('map')
 map.onclick=e=>{
  // Between a resize and the next map refresh the browser stretches the
  // previous bitmap. Its markers must retain the same relative hit areas.
  const r=map.getBoundingClientRect(),x=e.clientX-r.left-map.clientLeft,y=e.clientY-r.top-map.clientTop
  const sx=map.clientWidth/drawnWidth,sy=map.clientHeight/drawnHeight
  const hit=targets.map(p=>({...p,d:Math.hypot(x-p.x*sx,y-p.y*sy)})).sort((a,b)=>a.d-b.d)[0]
  if(!hit||hit.d>19)return
  if(hit.stop!=null)map.dispatchEvent(new CustomEvent('destination',{detail:hit.stop}))
  else if(hit.game!=null)map.dispatchEvent(new CustomEvent('venue',{detail:hit.game}))
  else select(hit)
 }
 // Reuse one background for the local radar and both map scales.
 // Bound the cached bitmap on phones. Keep projection and hit testing in metres.
 const bg=document.createElement('canvas'),density=Math.min(1,3808/Math.max(widthMetres,depthMetres))
 bg.width=Math.round(widthMetres*density);bg.height=Math.round(depthMetres*density)
 const ctx=bg.getContext('2d')
 ctx.scale(bg.width/widthMetres,bg.height/depthMetres);ctx.translate(250-left,250-top);landscape(ctx)
 return function draw(id,pos,yaw,goal,players=[]){
  const mini=id==='mini',canvas=document.getElementById(id),c=canvas.getContext('2d')
  const wide=!mini&&map.dataset.scope==='area'
  const scale=mini?3.25:wide?Math.min(canvas.width/(right-left+240),canvas.height/(bottom-top+240)):.773
  const cx=mini?pos.x:wide?midX:-19,cz=mini?pos.z:wide?midZ:-440
  c.textBaseline='alphabetic'
  c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
  c.translate(-cx,-cz)
  c.fillStyle='#95b970';c.fillRect(cx-widthMetres/2,cz-depthMetres/2,widthMetres,depthMetres)
  c.drawImage(bg,left-250,top-250,widthMetres,depthMetres)
  if(wide){
   c.strokeStyle='#254258aa';c.lineWidth=5;c.setLineDash([18,15]);c.strokeRect(left,top,right-left,bottom-top);c.setLineDash([])
  }else if(!mini){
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
  // Draw in CSS pixels. The same pin stays legible at every canvas size.
  const width=canvas.clientWidth||canvas.width,height=width*canvas.height/canvas.width
  const ratio=canvas.width/width,k=scale/ratio
  c.setTransform(ratio,0,0,ratio,0,0)
  const project=({x,z})=>({x:width/2+(x-cx)*k,y:height/2+(z-cz)*k})
  const me=project(pos)
  const within=({x,y},r)=>mini?Math.hypot(x-me.x,y-me.y)<width/2-r:x>=r&&x<width-r&&y>=r&&y<height-r
  const occupied=[{...me,r:mini?6:9}]
  const pins=[]
  function marker(point,r){
   let {x,y}=point
   const clear=(a,b)=>within({x:a,y:b},r)&&occupied.every(o=>Math.hypot(o.x-a,o.y-b)>=o.r+r+2)
   if(!clear(x,y)){
    outer:for(const d of [r*2+4,r*3+6,r*4+8])for(let i=0;i<16;i++){
     const a=point.x+d*cos(i*TAU/16),b=point.y+d*sin(i*TAU/16)
     if(clear(a,b)){x=a;y=b;break outer}
    }
    c.strokeStyle='#172941';c.lineWidth=2;c.beginPath();c.moveTo(point.x,point.y);c.lineTo(x,y);c.stroke()
   }
   occupied.push({x,y,r})
   disc(c,x,y,r+1,'#142843');disc(c,x,y,r-.4,'#fff')
   return {x,y}
  }
  const groups=[]
  for(const p of players){
   let {x,y}=project(p)
   if(mini){
    const d=Math.hypot(x-me.x,y-me.y)
    if(d>width/2)continue
    if(d>width/2-8){x=me.x+(x-me.x)*(width/2-8)/d;y=me.y+(y-me.y)*(width/2-8)/d}
   }
   if(!mini&&!within({x,y},0))continue
   const near=groups.find(g=>Math.hypot(x-g.x,y-g.y)<(mini?13:20))
   if(near)near.geese.push(p)
   else groups.push({x,y,geese:[p]})
  }
  for(const group of groups){
   const n=group.geese.length,r=n>1?(mini?9:11):(mini?6:8)
   const {x,y}=marker(group,r)
   disc(c,x,y,r-2,n>1?'#bb1753':'#f82175')
   if(n>1){
    c.textAlign='center';c.textBaseline='middle';c.font='1000 '+(mini?9:12)+'px "Nunito Variable"'
    c.fillStyle='white';c.fillText(String(n),x,y+.5,2*r-5)
   }
   pins.push({x,y,geese:group.geese})
  }
  venues.forEach((v,game)=>{
   const point=project(v),r=mini?7:11
   if(!within(point,r))return
   const {x,y}=marker(point,r)
   const color=map.dataset.live?.includes(String(game))?'#c62244':'#1250b5'
   disc(c,x,y,r-1.7,color)
   c.save();c.translate(x,y);c.scale(r/11,r/11);c.fillStyle='white'
   c.beginPath();c.roundRect(-7,-4.5,14,9,3.2);c.fill()
   c.fillStyle=color;c.fillRect(-5,-.7,4,1.4);c.fillRect(-3.7,-2,1.4,4)
   disc(c,2,1,1.2,color);disc(c,4.5,-1,1.2,color);c.restore()
   pins.push({x,y,game})
  })
  if(wide)stops.slice(campusCount).forEach(([,x,z],i)=>{
   const p=marker(project({x,z}),11)
   disc(c,p.x,p.y,9.4,'#ffda54')
   c.fillStyle='#142843';c.font='1000 13px "Nunito Variable"'
   c.textBaseline='middle';c.textAlign='center';c.fillText(String(i+1),p.x,p.y+1)
   pins.push({...p,stop:campusCount+i})
  })
  if(wide){
   // Keep town and road names legible, yielding to nearby travel and player pins.
   c.save()
   c.font='1000 '+Math.max(10,85*k)+'px "Nunito Variable"'
   c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3
   c.strokeStyle='#fffcdf';c.fillStyle='#1a3854'
   const labels=[]
   for(const [label,x,z,vertical] of [
    ['N',1640,-1480],['UB North',-310,-600],['Maple Rd',-460,1005],
    ['Niagara Falls Blvd',-3070,-880,true],['N Bailey Ave',-2340,330,true],
    ['Sweet Home Rd',-1200,-405,true],['Audubon',1130,544],['Ridge Lea Rd',-2360,-150],
    ['Ellicott',-56,-1050],['Lake LaSalle',415,-575]
   ]){
    const p=project({x,z}),half=c.measureText(label).width/2+3
    const w=vertical?8:half,h=vertical?half:8
    if(occupied.some(o=>Math.abs(o.x-p.x)<w+o.r&&Math.abs(o.y-p.y)<h+o.r))continue
    if(labels.some(o=>Math.abs(o.x-p.x)<w+o.w&&Math.abs(o.y-p.y)<h+o.h))continue
    labels.push({...p,w,h})
    c.save();c.translate(p.x,p.y)
    if(vertical)c.rotate(-Math.PI/2)
    c.strokeText(label,0,0);c.fillText(label,0,0);c.restore()
   }
   c.restore()
  }
  if(!mini){
   targets=pins;drawnWidth=width;drawnHeight=height
   if(!selected)select(null)
   if(selected)select(groups.find(g=>g.geese.some(p=>p.id===selected)))
   const label=players.length+(players.length===1?' other goose':' other geese')
   const count=document.getElementById('mapPopulation')
   if(count.textContent!==label)count.textContent=label
  }
  if(goal){
   const p=project(goal),dx=p.x-me.x,dy=p.y-me.y,d=Math.hypot(dx,dy)
   const edge=mini?width/2-11:d
   c.save()
   c.translate(me.x+dx*Math.min(1,edge/(d||1)),me.y+dy*Math.min(1,edge/(d||1)))
   c.rotate(d>edge?Math.atan2(dy,dx)+Math.PI/2:0)
   c.beginPath();c.moveTo(0,-10);c.lineTo(9,1);c.lineTo(0,d>edge?-2:10);c.lineTo(-9,1);c.closePath()
   c.fillStyle='#ffce38';c.strokeStyle='#341d15';c.lineWidth=2.4;c.fill();c.stroke();c.restore()
  }
  c.save();c.translate(me.x,me.y);c.rotate(-yaw)
  c.scale(mini?2.2:3,mini?2.2:3)
  c.fillStyle='#006bf0';c.strokeStyle='#fff';c.lineJoin='round';c.lineWidth=.72;c.shadowBlur=4;c.shadowColor='#0d224e'
  c.beginPath();c.moveTo(0,-3.25);c.lineTo(2.18,2.27);c.lineTo(0,1.35);c.lineTo(-2.18,2.27);c.closePath();c.stroke();c.fill();c.restore()
 }
}
