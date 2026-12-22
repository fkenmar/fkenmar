import {limits} from './spots'
import {venues} from '../shared/arcade.js'
import {TAU,sin,cos} from './kit'
import {data,structures,stops} from './land'
import {dividers} from './streetscape.json'
import {landmarkImages,landmarkKind} from './map-art'
import {mapView} from './map-view'
import {destinations} from './map-list'
import './map.css'

function disc(c,x,z,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,TAU);c.fill()
}
const [left,top,right,bottom]=limits
const widthMetres=right-left+500,depthMetres=bottom-top+500
const roads=[...data.lines,...dividers]
function landscape(c){
 c.fillStyle='#bfdc99';c.fillRect(left-250,top-250,widthMetres,depthMetres)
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
 for(const p of data.woods)plot(p,'#80b673')
 for(const p of data.lake)plot(p,'#66c8ec','#fff8bb')
 for(const p of data.lots)plot(p,'#d9d7bc')
 for(const p of data.roads)plot(p,'#fffbed')
 for(const p of data.paving)plot(p,'#f6edca')
 c.fillStyle='#549053';c.fillRect(578,36,64,114)
 c.strokeStyle='#e4efd2';c.lineWidth=1
 for(let i=0;i<=10;i++)c.strokeRect(583,39+10*i,54,10)
 for(const [,l,b,p,,holes=[]] of structures)plot([p,...holes],b?'#cedee1':l>5?'#c68c69':'#d3a07b','#a57961')
 for(const [x,z] of data.trees)disc(c,x,z,3.62,['#638638','#ca793f','#e59a29','#628c36'][Math.floor(Math.abs(x))%4])
}
const $=id=>document.getElementById(id)
const ink='#153656',paper='#fffef4'
const priority=[21,9,19,14,23,16,17,18,12,11,5,7,20,6,22,15,26,24,10,2,8,13,25,1,3,4]
const labels=[
 ['NORTH CAMPUS',-145,-390],['Lake LaSalle',305,-417],['Maple Rd',-142,997],['Audubon',1125,572],
 ['Niagara Falls Blvd',-3070,-790,true],['N Bailey Ave',-2340,325,true],
 ['Sweet Home Rd',-1200,-405,true],['Ridge Lea Rd',-2360,-150]
]

export function setupMap(){
 const map=$('map'),readout=$('mapReadout'),population=$('mapPopulation')
 let current,targets=[],selected,lastState
 const choose=p=>{
  if(p?.stop!=null)map.dispatchEvent(new CustomEvent('destination',{detail:p.stop}))
  else if(p?.game!=null)map.dispatchEvent(new CustomEvent('venue',{detail:p.game}))
  else{selected=p?.geese?.[0].id;paint()}
 }
 const hit=({x,y})=>{
  let best,range=Infinity
  for(const p of targets){
   const d=Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w),Math.max(0,Math.abs(y-p.y)-p.h))
   if(d<=6&&d<range){best=p;range=d}
  }
  return best
 }
 const viewport=mapView(map,paint,choose,hit)
 const directory=destinations(choose,paint,viewport)
 const images=landmarkImages()
 for(const img of images.values())img.onload=paint
 document.fonts.ready.then(paint)
 function paint(){
  if(!current||!map.clientWidth)return
  const {pos,yaw,goal,players}=current,live=map.dataset.live||''
  const {w,h,scale,x,z,ox,oy}=viewport.layout(pos)
  const dpr=Math.min(2.5,Math.max(2,devicePixelRatio))
  if(map.width!==Math.round(w*dpr))map.width=Math.round(w*dpr)
  if(map.height!==Math.round(h*dpr))map.height=Math.round(h*dpr)
  directory.update(pos,live)
  const label=players.length+(players.length===1?' other goose':' other geese')
  if(population.textContent!==label)population.textContent=label
  population.hidden=!players.length
  const distance=$('mapDistance')
  const metres=[1000,500,250,100,50,25,10].find(d=>d*scale<=81)??10
  const length=Math.round(metres*scale)+'px'
  if(distance.style.width!==length)distance.style.width=length
  const units=metres===1000?'1 km':metres+' m'
  if(distance.textContent!==units)distance.textContent=units
  draw(map,false,{w,h,scale,x,z,ox,oy},pos,yaw,goal,players,live)
 }

 // Bake the geographic base once. Keep the largest dimension below the
 // mobile canvas limit and share the bitmap with the small radar.
 const bg=document.createElement('canvas'),density=Math.min(1,3808/Math.max(widthMetres,depthMetres))
 bg.width=Math.round(widthMetres*density);bg.height=Math.round(depthMetres*density)
 const ctx=bg.getContext('2d')
 ctx.scale(bg.width/widthMetres,bg.height/depthMetres);ctx.translate(250-left,250-top);landscape(ctx)
 function draw(canvas,mini,view,pos,yaw,goal,players,live){
  const c=canvas.getContext('2d'),{w,h,scale:k,x:cx,z:cz,ox,oy}=view
  const project=({x,z})=>({x:ox+(x-cx)*k,y:oy+(z-cz)*k})
  const me=project(pos)
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  c.save()
  c.fillStyle=mini?'#bfdc99':'#e2efd9';c.fillRect(0,0,w,h)
  if(!mini){
   // A quiet grid beyond the playable boundary distinguishes the margin
   // from real parks and fields without cropping any travel points.
   const origin=project({x:left,z:top}),sw=(right-left)*k,sh=(bottom-top)*k
   c.lineWidth=1;c.strokeStyle='#82ad9240';c.beginPath()
   for(let x=origin.x%24;x<w;x+=24){c.moveTo(x,0);c.lineTo(x,h)}
   for(let y=origin.y%24;y<h;y+=24){c.moveTo(0,y);c.lineTo(w,y)}
   c.stroke()
   c.strokeStyle='#628a79';c.lineWidth=1.5
   c.beginPath();c.roundRect(origin.x,origin.y,sw,sh,10);c.stroke();c.clip()
  }
  c.translate(ox,oy);c.scale(k,k);c.translate(-cx,-cz)
  c.drawImage(bg,left-250,top-250,widthMetres,depthMetres)
  if(!mini){
   // The regional road network would be thinner than a pixel when zoomed out.
   if(k<.32){
    c.beginPath();c.lineCap='round';c.lineJoin='round'
    for(const path of roads){
     c.moveTo(...path[0]);for(let j=1;j<path.length;j++)c.lineTo(...path[j])
    }
    c.strokeStyle='#ad9f77aa';c.lineWidth=4.2/k;c.stroke()
    c.strokeStyle='#fff8da';c.lineWidth=2.6/k;c.stroke()
   }
  }
  c.restore()
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  const compact=w<500,occupied=[],pins=[]
  const place=(x,y,w,h)=>occupied.push({x,y,w,h})
  const fits=(x,y,a,b)=>x>a+2&&y>b+2&&x<w-a-2&&y<h-b-2&&
    !occupied.some(o=>Math.abs(x-o.x)<a+o.w+3&&Math.abs(y-o.y)<b+o.h+3)
  const within=(p,r)=>mini?Math.hypot(p.x-me.x,p.y-me.y)<w/2-r:
   p.x>=r&&p.x<w-r&&p.y>=r&&p.y<h-r
  if(!mini){
   place(w-74,h-30,74,30)
   place(70,h-26,70,26)
   if(within(me,0)){
    disc(c,me.x,me.y,17,'#0061ff35')
    disc(c,me.x,me.y,12,paper)
    place(me.x,me.y,14,14)
   }
   if(goal){
    const {x,y}=project(goal)
    place(x,y,9,10)
   }
  }else place(me.x,me.y,6,6)

  // Shift nearby players and games away from each other. Keep a leader
  // line to their actual position so that a crowd doesn't hide the player.
  function marker(point,r){
   let {x,y}=point
   if(!fits(x,y,r,r)){
    outer:for(const d of [r*2+6,r*3+9,r*4+12])for(let i=0;i<16;i++){
     const a=point.x+d*cos(i*TAU/16),b=point.y+d*sin(i*TAU/16)
     if(fits(a,b,r,r)){x=a;y=b;break outer}
    }
    c.strokeStyle=ink;c.lineWidth=1.5;c.beginPath();c.moveTo(point.x,point.y);c.lineTo(x,y);c.stroke()
   }
   place(x,y,r,r)
   disc(c,x,y,r+1,ink);disc(c,x,y,r-.4,'#fff')
   return {x,y,w:r,h:r}
  }
  const groups=[]
  for(const p of players){
   let {x,y}=project(p)
   if(mini){
    const d=Math.hypot(x-me.x,y-me.y)
    if(d>w/2)continue
    if(d>w/2-8){x=me.x+(x-me.x)*(w/2-8)/d;y=me.y+(y-me.y)*(w/2-8)/d}
   }else if(!within({x,y},0))continue
   const near=groups.find(g=>Math.hypot(x-g.x,y-g.y)<(mini?13:23))
   if(near)near.geese.push(p)
   else groups.push({x,y,geese:[p]})
  }
  for(const group of groups){
   const n=group.geese.length,r=n>1?(mini?9:12):(mini?6:10)
   const pin=marker(group,r)
   disc(c,pin.x,pin.y,r-2,n>1?'#bb1753':'#f82175')
   if(n>1){
    c.font='1000 '+(mini?9:12)+'px "Nunito Variable"'
    c.fillStyle='white';c.fillText(n,pin.x,pin.y+.5,2*r-5)
   }
   pins.push({...pin,geese:group.geese})
  }
  const focus=directory.focus,matches=directory.matches
  let crowdedGame
  function gamepad(game,allowOffset=false){
   const point=project(venues[game]),r=mini?7:13
   const playing=live.includes(game)
   if(!within(point,r))return
   if(!mini&&!playing&&focus?.game!==game){
    if(matches&&!matches.some(row=>row.game===game))return
    if(!matches&&!allowOffset&&k<.38&&!fits(point.x,point.y,r,r)){
     crowdedGame=game
     return
    }
   }
   const pin=marker(point,r)
   const color=playing?'#c62244':'#1250b5'
   disc(c,pin.x,pin.y,r-1.7,color)
   c.save();c.translate(pin.x,pin.y);c.scale(r/11,r/11);c.fillStyle='white'
   c.beginPath();c.roundRect(-7,-4.5,14,9,3.2);c.fill()
   c.fillStyle=color;c.fillRect(-5,-.7,4,1.4);c.fillRect(-3.7,-2,1.4,4)
   disc(c,2,1,1.2,color);disc(c,4.5,-1,1.2,color);c.restore()
   pins.push({...pin,game})
  }
  venues.forEach((v,i)=>{if(mini||live.includes(i)||focus?.game===i)gamepad(i)})
  if(!mini){
   const size=compact?13:16,ty=compact?12:14
   // A name and its illustration act as one destination. Start with widely
   // spaced landmarks. As the map zooms in more names fit without overlap.
   function stopPin(stop){
    const [title,x,z]=stops[stop],pt=project({x,z})
    const name=stop===0&&k<.2?'UB Student Union':title
    if(!within(pt,0))return
    const focused=focus?.stop===stop
    const near=Math.hypot(x-pos.x,z-pos.z)<12||
     ((stop===0||focused)&&Math.hypot(pt.x-me.x,pt.y-me.y)<29)
    const image=images.get(landmarkKind(stop))
    c.font='600 '+ty+'px Fredoka,sans-serif'
    const half=c.measureText(name).width/2+6
    const px=Math.max(half+4,Math.min(w-half-4,pt.x))
    const r=size+1
    const candidates=near||stop===0?[-1,1]:[1,-1]
    for(const direction of candidates){
     const y=pt.y+(near?direction*(r+20):0)
     const tyPos=y+direction*(r+10)
     if(!fits(pt.x,y,r,r)||!fits(px,tyPos,half,10))continue
     place(pt.x,y,r,r);place(px,tyPos,half,10)
     pins.push({x:pt.x,y,w:r,h:r,stop},{x:px,y:tyPos,w:half,h:10,stop})
     c.save()
     if(near){
      c.strokeStyle=ink;c.lineWidth=1.6;c.beginPath();c.moveTo(pt.x,pt.y);c.lineTo(pt.x,y);c.stroke()
     }
     c.shadowColor='#152e494d';c.shadowBlur=4;c.shadowOffsetY=2
     disc(c,pt.x,y,r+1.5,ink)
     c.shadowColor='transparent'
     disc(c,pt.x,y,r,focused?'#ffd74c':paper)
     if(image.complete&&image.naturalWidth)c.drawImage(image,pt.x-size,y-size,size*2,size*2)
     c.fillStyle=focused?ink:paper
     c.beginPath();c.roundRect(px-half,tyPos-9.5,half*2,20,7);c.fill()
     c.strokeStyle=ink;c.lineWidth=1.4;c.stroke()
     c.fillStyle=focused?'#ffdf65':ink;c.fillText(name,px,tyPos+.5)
     c.restore()
     return
    }
   }
   // Give the campus hub and game icons room before filling in the rest.
   // Travel only from a visible name or its matching illustration.
   if(focus?.stop!=null)stopPin(focus.stop)
   if(focus?.stop!==0&&(!matches||matches.some(row=>row.stop===0)))stopPin(0)
   venues.forEach((v,i)=>{if(!live.includes(i)&&focus?.game!==i)gamepad(i)})
   if(crowdedGame!=null&&!pins.some(pin=>pin.game!=null))gamepad(crowdedGame,true)
   for(const i of priority){
    if(i!==focus?.stop&&(!matches||matches.some(row=>row.stop===i)))stopPin(i)
   }
   c.font='1000 '+(compact?11:13)+'px "Nunito Variable",sans-serif'
   c.strokeStyle='#fffdf4';c.fillStyle='#285377';c.lineWidth=3
   for(const [name,x,z,vertical] of labels){
    const p=project({x,z}),half=c.measureText(name).width/2+2
    const a=vertical?8:half,b=vertical?half:8
    if(!fits(p.x,p.y,a,b))continue
    place(p.x,p.y,a,b)
    c.save();c.translate(p.x,p.y)
    if(vertical)c.rotate(-Math.PI/2)
    c.strokeText(name,0,0);c.fillText(name,0,0);c.restore()
   }
   targets=pins
   const crowd=selected&&groups.find(g=>g.geese.some(p=>p.id===selected))
   const names=crowd?crowd.geese.map(p=>p.name).join(' · '):''
   if(readout.hidden!==!names)readout.hidden=!names
   if(readout.textContent!==names)readout.textContent=names
  }
  if(goal){
   const p=project(goal),dx=p.x-me.x,dy=p.y-me.y,d=Math.hypot(dx,dy)
   const edge=mini?w/2-11:d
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
 const radar=$('mini')
 return {
  mini(pos,yaw,goal,players){
   const w=radar.clientWidth||radar.width
   draw(radar,true,{w,h:w,x:pos.x,z:pos.z,scale:3.25*w/radar.width,ox:w/2,oy:w/2},pos,yaw,goal,players,map.dataset.live||'')
  },
  open(location,passport){
   $('mapLocation').textContent=location||'My goose'
   selected=null
   viewport.reset();directory.reset(passport)
  },
  update(pos,yaw,goal,players){
   // Network updates keep arriving while paused. Avoid repainting the
   // geographic base when all the visible markers are stationary.
   const state=JSON.stringify([pos.x,pos.z,yaw,goal?.name,goal?.x,goal?.z,map.dataset.live,
    players.map(p=>[p.id,p.name,p.x,p.z])])
   if(current&&lastState===state)return
   lastState=state
   current={pos,yaw,goal,players}
   const progress=goal?'◆ '+goal.name:''
   if($('progress').textContent!==progress)$('progress').textContent=progress
   paint()
  },
  close(){current=null;viewport.reset()}
 }
}
