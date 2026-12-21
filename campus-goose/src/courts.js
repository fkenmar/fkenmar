import {T,scene,group,tube,pole,box,ball,canvasMat,panel,shadow,batch,mesh,TAU,clamp} from './kit'
import {venues,buoys,sauces,counter,tees,drums,landing,distanceTo,canVolley,postWidth,beatLength,hitWindow,padRadius,pickupRadius,buoyRadius,volleyRadius} from '../shared/arcade.js'

const ink=0x122643,blue=0x0756b7,red=0xd12a39,chalk=0xfffbea,gold=0xffc42b,green=0x56ffa4
const teams=[0x1975ef,0xfa465b],sides=[-1,1]
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide})
const hex=n=>'#'+n.toString(16).padStart(6,'0')
function ring(g,x,y,z,r,width,c){
 const o=mesh(g,new T.RingGeometry(r-width,r,56),c,x,y,z)
 o.rotation.x=-Math.PI/2
 return o
}
function lettering(g,text,x,y,z,w,h,color=ink,rounded=false){
 const mat=canvasMat(Math.ceil(100*w/h),100,(ctx,a)=>{
  ctx.fillStyle=hex(color);ctx.strokeStyle='#fffef0';ctx.lineWidth=5
  ctx.beginPath();ctx.roundRect(3,3,a-6,94,rounded?48:5);ctx.fill();ctx.stroke()
  ctx.fillStyle='white';ctx.font='900 61px "Nunito Variable",sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,a/2,54,a-30)
 })
 return panel(g,mat,x,y,z,w,h)
}
function pennant(g,x,y,z,c,length=1.1){
 const root=group(g,x,y,z)
 for(let i=0;i<8;i++){
  const s=i/8
  box(root,c,(s+.0625)*length,0,.048*Math.sin(.85*i),.13*length,(1-s)*.59,.05)
 }
}
function bannerLine(g,w,y,z,c){
 const p=i=>[w*(i/16-.5),y-.6*Math.sin(Math.PI*i/16),z]
 for(let i=0;i<16;i++){
  pole(g,ink,p(i),p(i+1),.019)
  const [u,h]=p(i+.5)
  tube(g,[chalk,c,gold,c][i%4],u,h-.22,z,.015,.47,.265,3)
 }
}
// Goose mascots have a different uniform and silhouette from the players.
// Reuse one baked mesh for the entire brass section.
function mascot(g,band=false){
 const root=group(g)
 for(const s of sides){
  ball(root,ink,.165*s,.08,.05,.11,.075,.24)
  ball(root,0xc7a989,.321*s,.61,-.06,.165,.22,.42,1)
 }
 ball(root,chalk,0,.435,0,.415,.31,.59,1)
 ball(root,band?blue:red,0,.65,0,.42,.28,.57,1)
 tube(root,ink,0,1.055,.31,.165,.8,.135,12)
 ball(root,ink,0,1.46,.33,.246,.243,.265,1)
 for(const s of sides){
  ball(root,chalk,.164*s,1.401,.352,.082,.089,.136)
  ball(root,chalk,.161*s,1.51,.504,.04,.046,.043)
  ball(root,ink,.166*s,1.512,.53,.032)
 }
 ball(root,0x352c28,0,1.399,.62,.124,.078,.186)
 tube(root,band?gold:chalk,0,.971,.31,.19,.084,.193,14)
 if(band){
  tube(root,blue,0,1.855,.316,.219,.49,.251,16)
  for(const y of [1.68,2.06])tube(root,gold,0,y,.316,.254,.036,.255,16)
  ball(root,ink,0,1.653,.55,.194,.042,.19)
  ball(root,chalk,0,2.266,.3,.091,.245,.095,1).rotation.x=-.23
  // Coiled horn and flared bell.
  mesh(root,new T.TorusGeometry(.206,.037,6,14),gold,.204,1.18,.74)
  pole(root,gold,[.13,1.42,.71],[.13,1.42,1.1],.044)
  pole(root,gold,[.13,1.42,1.06],[.13,1.42,1.41],.043,.224,14)
  pole(root,0x995120,[.13,1.42,1.41],[.13,1.42,1.425],.185,.185,14)
 }else{
  tube(root,red,0,1.609,.333,.24,.083,.226,16)
  tube(root,chalk,0,1.614,.333,.245,.035,.234,16)
  box(root,chalk,0,.633,.549,.167,.31,.037)
 }
 batch(root)
 return root
}
function sideline(g,game){
 const v=venues[game],p=landing(game),x=p.x-v.x,z=p.z-v.z
 const c=parseInt(v.color.slice(1),16)
 const pad=group(g,x,0,z)
 const title=lettering(pad,v.name,0,3,0,5.5,.98,ink,true)
 const live=lettering(pad,'LIVE',0,3.93,0,1.7,.67,red,true)
 const point=group(pad,0,2,0)
 tube(point,ink,0,0,0,.03,.68,.53,3)
 tube(point,c,0,.09,0,.036,.65,.45,3)
 batch(point)
 return (t,camera,active,pos)=>{
  // Hide the large overhead sign at the venue, especially on arrival.
  pad.visible=distanceTo(pos,p)>15&&distanceTo(camera.position,p)>11
  if(!pad.visible)return
  live.visible=active
  pad.position.y=.16*Math.sin(t*2.4)
  title.quaternion.copy(camera.quaternion);live.quaternion.copy(camera.quaternion)
 }
}
// One shared instanced draw call per venue for contact sprays and celebrations.
function particles(g){
 const count=37,geom=new T.BoxGeometry(.114,.185,.068),mat=new T.MeshLambertMaterial()
 const bits=new T.InstancedMesh(geom,mat,count),p=new T.Object3D()
 bits.frustumCulled=false;bits.visible=false;g.add(bits)
 let seq,origin
 return (t,s,actors,cut)=>{
  if(cut)seq=origin=null
  const age=s?(s.elapsed-s.at)/1250:1
  if(s&&seq!==s.event){
   seq=s.event
   const mud=s.kind==='return',success=s.kind==='score'||s.kind==='point'
   const where=s.game===3?s.balls[s.who]:s.game===0?s.ball:actors[s.who]
   origin=(mud||success)&&where?{x:where.x,z:where.z,y:s.game===3?4:.38,mud}:null
   if(origin){
    for(let i=0;i<count;i++)bits.setColorAt(i,new T.Color(mud?[0x714022,0x9a5526,0xc68347][i%3]:[gold,chalk,teams[0],teams[1]][i%4]))
    bits.instanceColor.needsUpdate=true
   }
  }
  bits.visible=!!origin&&age>=0&&age<(origin.mud?.5:1)
  if(!bits.visible)return
  for(let i=0;i<count;i++){
   const a=i*2.4,d=.19+age*(1.9+i%4)
   p.position.set(origin.x+d*Math.cos(a),origin.y+(origin.mud?3:8+i%5)*age-11*age**2,origin.z+d*Math.sin(a))
   p.rotation.set(t*6+i,t*9,i)
   p.updateMatrix();bits.setMatrixAt(i,p.matrix)
  }
  bits.instanceMatrix.needsUpdate=true
 }
}
function mudCourt(g){
 const field=group(g)
 const mud=canvasMat(512,768,(ctx,w,h)=>{
  ctx.fillStyle='#965933';ctx.fillRect(0,0,w,h)
  let seed=3781
  const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
  // Overlapping muddy footprints, flecks and smaller reflective puddles.
  for(let i=0;i<3700;i++){
   const x=random()*w,y=random()*h,r=(i<100?73:9)*random()
   ctx.fillStyle=['#632e1744','#bc866e48','#59291364','#ffcc7939'][i%4]
   ctx.beginPath();ctx.ellipse(x,y,r,r*.53,random()*3,0,TAU);ctx.fill()
  }
  for(let i=0;i<27;i++){
   const x=random()*w,y=random()*h,r=random()*36+9
   ctx.fillStyle='#734a30';ctx.beginPath();ctx.ellipse(x,y,r,r*.46,0,0,TAU);ctx.fill()
   ctx.fillStyle='#bb936b';ctx.fillRect(x-.8*r,y-2,r*.73,2)
  }
 },true)
 mud.polygonOffset=true;mud.polygonOffsetFactor=-4
 const bed=panel(g,mud,0,.033,0,12.6,18.6)
 bed.rotation.x=-Math.PI/2;bed.receiveShadow=true
 for(const i of sides){
  box(field,chalk,6*i,.058,0,.08,.015,18)
  box(field,chalk,0,.058,9*i,12,.016,.085)
  box(field,0xe0ceb4,0,.057,3*i,12,.015,.054)
  for(let j=0;j<45;j++){
   const r=.066+.07*Math.sin(j)**2
   ball(field,j%3?0x774025:0xa46038,(6.18+r)*i,.04,(j/45-.5)*18.6,.22,r,.38)
  }
  tube(field,ink,i*6.47,1.68,0,.074,3.36,.074,12)
  tube(field,blue,i*6.47,.82,0,.205,1.64,.205,16)
  for(const y of [.3,1.4])tube(field,chalk,i*6.47,y,0,.209,.069,.209,16)
  pennant(field,i*6.47,3.02,0,i<0?blue:red)
 }
 for(const y of [1.21,2.29])box(field,chalk,0,y,0,12.9,.088,.06)
 for(let i=-18;i<=18;i++)box(field,ink,i*.34,1.75,0,.022,1.08,.022)
 for(let i=0;i<3;i++)box(field,ink,0,1.48+.27*i,0,12.9,.022,.022)
 for(const x of [-6.47,6.47])for(const z of [-1,1])lettering(field,'OOZEFEST',x,1.93,.105*z,2.73,.58,blue).rotation.y=z<0?Math.PI:0
 batch(field)
 const texture=canvasMat(512,256,(ctx,w,h)=>{
  ctx.fillStyle='#12366d';ctx.fillRect(0,0,w,h)
  for(let i=-1;i<=6;i++){
   ctx.fillStyle=['#ffe433','#1653d1','#fffbe7'][(i+3)%3]
   ctx.beginPath()
   for(let y=0;y<=h;y+=4)ctx.lineTo(w*i/6+42*Math.sin(y*.026),y)
   for(let y=h;y>=0;y-=4)ctx.lineTo(w*(i+1)/6+42*Math.sin(y*.026)-2,y)
   ctx.fill()
  }
 },true)
 texture.transparent=false;texture.depthWrite=true
 const orb=mesh(g,new T.SphereGeometry(.405,24,16),texture)
 const bot=mascot(g)
 const shade=shadow(g,0,0,1.98,1.94,.084)
 const target=ring(g,0,.081,0,volleyRadius,.133,flat(gold))
 const center=ring(g,0,.08,0,.86,.08,flat(chalk))
 const mark=shadow(g,0,0,1.8,2.26,.093)
 return ({t,dt,s,seat,cut})=>{
  const b=s?.ball??{x:0,z:5,h:.43},v=orb.position
  const f=!cut&&s?.phase==='flight'?1-Math.exp(-dt*28):1
  orb.rotation.x+=(b.z-v.z)*f*.84;orb.rotation.z-=(b.x-v.x)*f*.84
  v.set(v.x+(b.x-v.x)*f,v.y+(b.h-v.y)*f,v.z+(b.z-v.z)*f)
  shade.position.set(v.x,.084,v.z);shade.scale.setScalar(1/(1+v.y*.145))
  target.visible=center.visible=!!s&&s.phase!=='point'&&(seat===s.receiver||seat<0)
  if(target.visible){
   const {x,z}=s.landing
   target.position.set(x,.081,z);center.position.set(x,.08,z)
   target.material.color.setHex(canVolley(s)?green:gold)
   center.scale.setScalar(1+.13*Math.cos(t*6))
  }
  bot.visible=mark.visible=s?.scores.length===1
  if(bot.visible){
   const x=s.receiver===1?s.landing.x:0,z=s.receiver===1?s.landing.z:-5
   const k=cut?1:1-Math.exp(-dt*6)
   bot.position.x+=(x-bot.position.x)*k
   bot.position.z+=(z-.9-bot.position.z)*k
   bot.position.y=.05+.06*Math.abs(Math.cos(t*8))
   bot.rotation.z=Math.sin(t*7)*.05
   mark.position.set(bot.position.x,.093,bot.position.z)
  }
 }
}

// Two creased side panels meet at the bow. Reinforced seams, deck tape
// and the paddle shafts stay attached as the cardboard hull rolls.
function cardboard(g,index){
 const root=group(g),hull=group(root),tape=0xffe2a7,card=0xc88c48,c=teams[index]
 for(const k of sides){
  box(hull,card,k*.644,.101,.183,.072,.473,1.66)
  box(hull,tape,k*.644,.344,.183,.091,.037,1.68)
  box(hull,c,k*.687,.176,.19,.018,.114,1.66)
  for(const z of [-.46,.76])box(hull,tape,k*.649,.1,z,.107,.499,.114)
  const bow=group(hull,.322*k,.124,-.955)
  bow.rotation.y=.805*k
  box(bow,card,0,0,0,.063,.51,.9)
  box(bow,tape,0,.26,0,.078,.037,.91)
  box(bow,c,0,.075,0,.069,.114,.91)
  box(hull,tape,k*.644,.372,.16,.16,.11,.125)
 }
 box(hull,0x996630,0,.02,.168,1.22,.037,1.67)
 for(const z of [-.58,.54,.89])box(hull,tape,0,.049,z,1.25,.052,.092)
 box(hull,card,0,.086,1.01,1.32,.446,.065)
 box(hull,c,0,.142,1.047,1.31,.121,.035)
 for(const x of [-.4,0,.4])box(hull,tape,x,.094,1.015,.138,.479,.107)
 tube(hull,0x705037,-.578,.627,.898,.032,1.29)
 pennant(hull,-.578,1.144,.898,c,.64)
 batch(hull)
 // Pivot about the taped oarlocks. During each drive the blade sweeps
 // towards the stern beneath the water and rises on the return stroke.
 const oars=sides.map(k=>{
  const shaft=group(hull,k*.68,.39,.16)
  pole(shaft,0x84542b,[-k*.28,0,0],[k*.854,0,0],.033)
  box(shaft,c,k*.913,0,0,.421,.258,.051)
  box(shaft,tape,k*1.055,0,0,.045,.26,.055)
  batch(shaft)
  return shaft
 })
 let stroke=0
 const wake=group(root)
 for(const k of sides)for(let i=0;i<6;i++){
  box(wake,0xeafaff,k*(.7+i*.105),.018,.85+i*.34,.068,.023,.275).rotation.y=.27*k
 }
 batch(wake)
 return (t,dt,p,cut)=>{
  root.visible=!!p
  if(!p)return
  const v=root.position,dx=p.x-v.x,dz=p.z-v.z
  const moving=!cut&&dx*dx+dz*dz>.000012
  if(cut)root.rotation.y=0
  if(moving){
   const a=Math.atan2(-dx,-dz)-root.rotation.y
   root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*14))
  }
  v.set(p.x,0,p.z)
  hull.position.y=.045+.025*Math.sin(t*2+index)
  hull.rotation.z=.037*Math.sin(t*2.8+index)
  hull.rotation.x=moving?.038+.013*Math.cos(t*8):0
  stroke+=((moving?1:0)-stroke)*(1-Math.exp(-dt*11))
  const phase=t*7.5+index
  oars.forEach((shaft,i)=>{
   shaft.rotation.y=-sides[i]*stroke*.81*Math.sin(phase)
   shaft.rotation.z=-sides[i]*(.11+stroke*(.24+.23*Math.cos(phase)))
  })
  wake.visible=moving
  wake.scale.z=.9+.1*Math.sin(8*t)
 }
}
function regatta(g){
 const boats=teams.map((_,i)=>cardboard(g,i))
 const list=buoys.map(({x,z},i)=>{
  const pair=group(g,x,0,z),finish=i===buoys.length-1
  for(const side of sides){
   const v=group(pair,side*buoyRadius,0,0)
   tube(v,ink,0,.056,0,.49,.21,.49,18)
   tube(v,finish?blue:0xf67426,0,.444,0,.495,.71,.22,18)
   tube(v,chalk,0,.547,0,.369,.178,.293,18)
   tube(v,ink,0,1.34,0,.04,1.52)
   pennant(v,0,1.824,0,finish?blue:0xf67426)
   if(finish)for(let j=0;j<5;j++)for(let k=0;k<3;k++)
    box(v,(j+k)%2?ink:chalk,.159+j*.247,2.36+k*.247,0,.247,.247,.036)
  }
  batch(pair)
  const number=lettering(pair,finish?'FINISH':String(i+1),0,2.86,0,finish?4.05:1.19,1.16,ink,true)
  const halo=ring(g,x,.091,z,buoyRadius,.164,flat(gold))
  const arrow=group(pair,0,1.88,0)
  tube(arrow,gold,0,0,0,.01,.57,.435,4)
  return {pair,number,halo,arrow}
 })
 return ({t,dt,camera,s,seat,cut,actors})=>{
  list.forEach(({pair,number,halo,arrow},i)=>{
   pair.position.y=.063+.061*Math.sin(t*2.2+i)
   number.quaternion.copy(camera.quaternion)
   const active=s?seat<0?s.scores.includes(i):s.scores[seat]===i:i===0
   halo.visible=arrow.visible=active
   number.visible=active||!s||i===buoys.length-1
   arrow.position.y=1.899+.16*Math.sin(5*t)
   arrow.rotation.y=t*1.5
  })
  boats.forEach((move,i)=>move(t,dt,s?actors[i]:{x:i?1:-1,z:1},cut))
 }
}

// A distinct glaze and price-card color at each food tent. Wings on the
// counter and the skewer carried back by a goose use the same recipe.
function wing(g,x,y,z,i){
 const root=group(g,x,y,z)
 const crust=[0xc86a17,0xc94412,0x962422][i]
 const glaze=[0xf59321,0xf0500a,0xb71132][i]
 pole(root,chalk,[-.125,0,0],[-.32,-.044,0],.036)
 for(const s of sides)ball(root,chalk,-.31,-.042,s*.031,.051)
 ball(root,crust,.052,0,0,.248,.119,.147,1)
 ball(root,glaze,.104,.029,0,.234,.13,.176,1)
 for(let j=0;j<7;j++)
  ball(root,j%2?crust:0xffbc61,.115+.123*Math.cos(j*2.4),.132,.087*Math.sin(j*2.4),.024,.019,.021)
 return root
}
function tent(g,x,z,c,title,accent){
 const base=group(g,x,0,z)
 for(const i of sides)for(const j of sides){
  tube(base,ink,2.48*i,1.43,1.48*j,.056,2.86)
  box(base,ink,2.48*i,.12,1.48*j,.27,.24,.27)
 }
 box(base,accent,0,2.81,0,5.38,.43,3.4)
 // Alternating fabric panels over the ridge.
 for(let i=0;i<11;i++)for(const j of sides){
  const u=(i-5)*.49
  box(base,i%2?chalk:c,u,3.35,.825*j,.49,.068,1.88).rotation.x=.451*j
  if(j>0)box(base,i%2?chalk:c,u,2.635,1.751,.49,.189,.053)
 }
 box(base,accent,0,1.356,-1.454,4.91,2.55,.072)
 box(base,accent,0,.44,1.108,4.83,.88,.729)
 box(base,chalk,0,.913,1.108,4.98,.116,.865)
 for(let j=0;j<2;j++)for(let i=0;i<26;i++)box(base,(i+j)%2?chalk:c,(i-12.5)*.184,.155+.182*j,1.487,.184,.182,.033)
 lettering(base,title,0,2.631,1.824,3.93,.706,accent)
 return base
}
function foodFestival(g){
 const shades=[0x8e4911,0x99300e,0x900f2f]
 const booths=sauces.map(({x,z,name,color},i)=>{
  const b=tent(g,x,z-4.13,color,name.toUpperCase(),shades[i])
  for(let k=0;k<3;k++){
   const u=1.26+.344*k
   tube(b,color,u,1.242,1.161,.116,.54,.117,12)
   tube(b,chalk,u,1.531,1.161,.117,.103,.117,12)
   tube(b,red,u,1.649,1.161,.051,.147,.012)
   tube(b,shades[i],u,1.216,1.161,.118,.126,.118,12)
  }
  for(const u of [-1.616,-.55,.514]){
   tube(b,0xe2c9a3,u,1.047,1.144,.327,.128,.403,15)
   for(let k=0;k<3;k++){
    const leg=wing(b,u,1.134+.052*k,1.145+.126*(k-1),i)
    leg.rotation.y=.51*k
    leg.scale.setScalar(.814)
   }
  }
  wing(b,0,1.778,-1.386,i).scale.set(3.87,3.87,1)
  batch(b)
  shadow(b,0,0,8,5)
  const spot=ring(g,x,.066,z,pickupRadius,.145,flat(color))
  const pulse=ring(g,x,.077,z,pickupRadius*.9,.082,flat(chalk))
  const pointer=group(g,x,1.76,z)
  tube(pointer,ink,0,0,0,.02,.862,.613,4)
  tube(pointer,color,0,.084,0,.03,.785,.629,4)
  batch(pointer)
  return {spot,pulse,pointer}
 })
 const serving=group(g,counter.x,counter.y??0,counter.z)
 for(const side of sides){
  const booth=group(serving,3.77*side,0,.72)
  box(booth,blue,0,.502,0,1.96,1.004,1.281)
  box(booth,chalk,0,1.046,0,2.09,.128,1.4)
  box(booth,red,0,.797,0,2,.117,1.302)
  for(let j=0;j<8;j++)
   tube(booth,j%2?0xe5b692:chalk,.227*side,1.159+.047*j,0,.363,.057,.395,18)
  tube(booth,ink,0,1.969,.47,.048,3.93)
  pennant(booth,0,3.579,.47,red)
  lettering(booth,'SERVE',0,2.647,.388,2.92,.79,blue).rotation.y=Math.PI
  lettering(booth,'SERVE',0,2.647,.552,2.92,.79,blue)
 }
 batch(serving)
 const home=ring(serving,0,.088,0,pickupRadius,.154,flat(blue))
 const goal=ring(serving,0,.091,0,pickupRadius*.92,.11,flat(chalk))
 const cargo=teams.map((c,j)=>{
  const tray=group(g)
  tube(tray,c,0,0,0,.366,.137,.465,16)
  tube(tray,chalk,0,.07,0,.47,.052,.47,16)
  batch(tray)
  const plates=sauces.map((_,i)=>{
   const dish=wing(tray,0,.187,0,i)
   dish.scale.setScalar(1.27);batch(dish)
   return dish
  })
  return {tray,plates}
 })
 return ({t,s,seat,actors,camera})=>{
  const needed=i=>s&&(seat<0?s.orders.some((n,j)=>!s.cargo[j]&&n===i):!s.cargo[seat]&&s.orders[seat]===i)
  const returning=s&&(seat<0?s.cargo.some(Boolean):s.cargo[seat])
  goal.visible=!!returning;goal.scale.setScalar(.93+.06*Math.sin(7*t))
  home.material.color.setHex(returning?green:blue)
  booths.forEach(({spot,pulse,pointer},i)=>{
   const active=!!needed(i)
   pulse.visible=pointer.visible=active
   spot.material.color.setHex(active?green:sauces[i].color)
   pointer.position.y=1.653+.21*Math.sin(t*4)
   pointer.rotation.y=t
   pulse.scale.setScalar(.88+.085*Math.sin(7*t))
  })
  cargo.forEach(({tray,plates},i)=>{
   const p=actors[i]
   tray.visible=!!p&&!!s?.cargo[i]
   if(!tray.visible)return
   tray.position.set(p.x,2.236+.076*Math.sin(t*6),p.z)
   tray.rotation.y=camera.rotation.y
   plates.forEach((dish,k)=>dish.visible=s.orders[i]===k)
  })
 }
}

// Lathe the football along its long axis. Draw both bands into the surface
// profile and lace the longitudinal seam on the side facing the kicker.
function gridironBall(g){
 const root=group(g)
 const profile=Array.from({length:23},(_,i)=>{
  const t=i/11-1
  return new T.Vector2(.246*Math.pow(1-t*t,.725),t*.387)
 })
 const stripes=[0,3,5,17,19,22]
 for(let i=1;i<stripes.length;i++){
  const curve=profile.slice(stripes[i-1],stripes[i]+1)
  mesh(root,new T.LatheGeometry(curve,18),i%2?0x883819:chalk)
 }
 pole(root,0x461b10,[0,-.14,.233],[0,.14,.233],.025)
 for(let i=-3;i<=3;i++){
  const y=i*.045
  box(root,chalk,0,y,.251-y*y,.123,.019,.026)
 }
 for(const x of [-.03,.03])box(root,chalk,x,0,.251,.016,.28,.025)
 batch(root)
 return root
}
function supporters(g){
 // Rows line up with the two side stands in stadium.js. A few blocks remain
 // empty and stair aisles cut across the seats. One draw call per section.
 const geo=new T.IcosahedronGeometry(1),mat=new T.MeshLambertMaterial(),dummy=new T.Object3D()
 const sections=[]
 for(const side of sides){
  const n=3300,stands=new T.InstancedMesh(geo,mat,n)
  let count=0
  function put(c,x,y,z,w,h,d){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix()
   stands.setMatrixAt(count,dummy.matrix)
   stands.setColorAt(count++,new T.Color(c))
  }
  for(let row=0;row<16;row++){
   for(let i=0;i<64;i++){
    if(i%14===0||Math.cos(i*31+row*3.2)>.52)continue
    const x=(side>0?51.28:-49.72)+row*side
    const z=-26+i*1.38,base=1+row*.47
    const c=[chalk,red,blue,0x053574,0x1d7aea][(i+7*row)%5]
    put(c,x,base+.62,z,.49,.56,.378)
    put(ink,x-.24*side,base+1.11,z,.19,.43,.19)
    put(ink,x-.29*side,base+1.484,z,.258,.269,.255)
    put(i%3===0?red:chalk,x-.29*side,base+1.666,z,.255,.134,.255)
   }
  }
  stands.count=count;stands.computeBoundingSphere();g.add(stands);sections.push(stands)
 }
 return (t,wave)=>{
  sections.forEach((section,i)=>section.position.y=wave?.132*(1+Math.sin(14*t+i)):0)
 }
}
function bills(g){
 const sceneProps=group(g)
 // The stadium already has regulation uprights. The wind flags, goal
 // padding and moving crossbar marker align with the north end zone.
 tube(sceneProps,blue,0,1.57,-20,.306,3.12,.306,16)
 for(const y of [.433,2.36,2.64])tube(sceneProps,y===2.36?red:chalk,0,y,-20,.31,.185,.31,16)
 for(const side of sides){
  pennant(sceneProps,postWidth*side,10.68,-20,red,1.4)
  const panelRoot=group(sceneProps,side*11,0,-23)
  panelRoot.rotation.y=-side*.16
  for(const x of [-4.41,4.41]){
   tube(panelRoot,ink,x,2.156,0,.091,4.3)
   ball(panelRoot,gold,x,4.38,0,.153)
   pennant(panelRoot,x,3.865,0,red)
  }
  box(panelRoot,blue,0,1.953,0,9.13,2.494,.154)
  for(const y of [.765,3.141])box(panelRoot,red,0,y,.086,9.156,.231,.06)
  lettering(panelRoot,side<0?'GO BILLS!':'BUFFALO',0,1.96,.096,8.82,1.957,0x07387a)
  const tentRoot=tent(sceneProps,side*20,-11,blue,'BILLS COUNTRY',0x183871)
  tentRoot.rotation.y=-side*1.19
  for(let i=0;i<3;i++){
   const x=side*(19+2.5*i)
   box(sceneProps,i%2?blue:red,x,.46,-3,1.43,.854,.97)
   box(sceneProps,chalk,x,.921,-3,1.498,.163,1.025)
   box(sceneProps,ink,x,.627,-2.5,.474,.105,.035)
  }
 }
 for(const {x,z} of tees){
  tube(sceneProps,0xd95310,x,.105,z,.225,.139,.131)
  ring(sceneProps,x,.095,z,.64,.064,chalk)
 }
 batch(sceneProps)
 const wave=supporters(g)
 const pair=tees.map(({x,z},i)=>{
  const leather=gridironBall(g),contact=shadow(g,x,z,1.679,1.62,.093)
  // Reticule and flight preview follow the same shared aim value used by
  // server scoring, without client-only prediction of a winning kick.
  const target=group(g),dotMat=flat(0xffdc74)
  mesh(target,new T.TorusGeometry(.68,.111,6,28),dotMat)
  ball(target,dotMat,0,0,0,.206)
  const trail=new T.InstancedMesh(new T.IcosahedronGeometry(.086),dotMat,12)
  const matrix=new T.Matrix4();trail.frustumCulled=false;g.add(trail)
  const here=ring(g,x,.093,z,pickupRadius,.093,flat(teams[i],.79))
  return ({s,seat,dt,cut})=>{
   const b=s?.balls[i]??{x,z,h:.45},inAir=!!s?.flying[i]
   const a=leather.position,k=cut||!inAir?1:1-Math.exp(-dt*23)
   leather.visible=contact.visible=!s||i<s.scores.length
   contact.visible=contact.visible&&b.z>-20
   a.set(a.x+(b.x-a.x)*k,a.y+(b.h-a.y)*k,a.z+(b.z-a.z)*k)
   leather.rotation.x=inAir?leather.rotation.x-dt*17:.16
   leather.rotation.z=inAir?.11:0
   contact.position.set(a.x,.091,a.z)
   target.visible=trail.visible=here.visible=!!s&&!inAir&&i<s.scores.length&&(seat===i||seat<0)
   if(!target.visible)return
   const aim=s.aim[i]
   dotMat.color.setHex(Math.abs(aim)<postWidth?green:0xffce47)
   target.position.set(aim,5.75,-19.78)
   for(let j=0;j<trail.count;j++){
    const f=(j+1)/13
    matrix.makeTranslation(x+(aim-x)*f,.45+5.3*f+7.3*f*(1-f),-20*f)
    trail.setMatrixAt(j,matrix)
   }
   trail.instanceMatrix.needsUpdate=true
  }
 })
 return frame=>{
  const s=frame.s
  wave(frame.t,s?.kind==='score'&&s.elapsed-s.at<1350)
  for(const fn of pair)fn(frame)
 }
}

// The brass section faces the four walkable drum heads. Only the lead
// goose is baked, so the rest share its hat, uniform and horn geometry.
function homecoming(g){
 const stage=group(g,0,0,-9)
 box(stage,ink,0,.208,0,17.5,.41,4.3)
 box(stage,blue,0,.42,0,17.6,.065,4.4)
 for(const side of sides){
  const x=8.38*side
  for(const z of [-1.82,-1.23])tube(stage,0x8999a2,x,2.58,z,.086,5.13)
  for(let i=0;i<7;i++)pole(stage,0xc6ced1,[x,.4+i*.66,-1.82],[x,1.06+i*.66,-1.23],.053)
  pennant(stage,x,4.953,-1.55,gold,1.48)
  box(stage,ink,7.74*side,1.33,.56,1.19,1.812,1.21)
  for(const y of [.961,1.813]){
   pole(stage,0x576374,[7.74*side,y,1.167],[7.74*side,y,1.225],.39,.395,20)
   pole(stage,ink,[7.74*side,y,1.221],[7.74*side,y,1.244],.28,.281,20)
   ball(stage,0xa1a7b0,7.74*side,y,1.238,.134,.134,.041)
  }
 }
 for(const y of [4.38,4.97])box(stage,0xa9b5bc,0,y,-1.52,16.86,.127,.19)
 for(let j=0;j<24;j++){
  const x=(j-12)*.7
  pole(stage,0x8b9ea9,[x,4.38,-1.52],[x+.7,4.97,-1.52],.05)
  box(stage,j%2?gold:chalk,x+.35,.226,2.16,.69,.259,.045)
 }
 bannerLine(stage,16,4.27,-1.69,blue)
 lettering(stage,'UB  •  HOMECOMING',0,4.56,-1.265,10.32,1.07,blue)
 batch(stage)
 const musicians=group(g,0,.457,-9)
 const lead=mascot(musicians,true)
 const band=Array.from({length:9},(_,i)=>{
  const bird=i===4?lead:lead.clone()
  if(i!==4)musicians.add(bird)
  bird.position.set((i-4)*1.58,0,1.04-.083*(i-4)**2)
  bird.rotation.y=(4-i)*.085
  return bird
 })
 const lamps=drums.map(({color},i)=>{
  const gobo=flat(color)
  for(const side of sides){
   const x=side*(5.72+i*.67)
   ball(stage,gobo,x,4.64,-1.29,.225,.223,.134)
  }
  return gobo
 })
 const pads=drums.map(({x,z,color,name})=>{
  const drum=group(g,x,0,z)
  tube(drum,ink,0,.058,0,padRadius,.06,padRadius,48)
  tube(drum,color,0,.089,0,padRadius-.086,.046,padRadius-.086,48)
  ring(drum,0,.114,0,1.527,.054,chalk)
  for(let j=0;j<12;j++){
   const a=TAU*j/12
   box(drum,chalk,1.723*Math.sin(a),.119,1.723*Math.cos(a),.083,.028,.102).rotation.y=a
  }
  batch(drum)
  const badge=lettering(drum,name.toUpperCase(),0,.123,.18,2.59,.89,ink,true)
  badge.rotation.x=-Math.PI/2
  const band=ring(drum,0,.142,0,padRadius,.204,flat(gold))
  const sweep=ring(drum,0,.155,0,1.56,.09,flat(chalk))
  const pointer=group(drum,0,1.45,-1.28)
  const signal=flat(gold)
  tube(pointer,ink,0,0,0,.021,.86,.65,4)
  tube(pointer,signal,0,.096,0,.012,.785,.669,4)
  return {band,sweep,pointer,signal}
 })
 return ({t,s,seat})=>{
  const phase=s?s.beat:t*1000/beatLength%1
  const beat=phase>=hitWindow?3:Math.floor(phase*3/hitWindow)
  const strike=s&&s.elapsed>=0&&beat===3
  const accent=phase<hitWindow?phase*3/hitWindow:3+(phase-hitWindow)/(1-hitWindow)
  const bounce=Math.sin(Math.PI*(accent-beat))
  band.forEach((bird,i)=>{
   bird.position.y=.17*bounce
   bird.rotation.x=-(strike?.19:.077)*bounce
   bird.rotation.z=.084*Math.sin((accent+i%2)*Math.PI)
  })
  lamps.forEach((m,i)=>m.color.setHex(beat===i?(strike?green:gold):0x404e6a))
  const current=s?s.pad:Math.floor(t*1000/beatLength)%4
  const complete=s&&seat>=0&&s.played[seat]===s.bar
  pads.forEach(({band,sweep,pointer,signal},i)=>{
   const active=i===current
   band.visible=active
   pointer.visible=sweep.visible=active&&!complete
   if(!active)return
   band.material.color.setHex(strike?green:gold)
   signal.color.copy(band.material.color)
   sweep.scale.setScalar(1-.39*Math.min(phase/hitWindow,1))
   pointer.position.y=1.41+.35*bounce
   pointer.rotation.y=t*1.97
  })
 }
}

// Build each venue on first approach. All actors in a round, including
// those observed from a sideline, use the same local coordinate frame.
function station(v,i){
 const g=group(scene,v.x,i===1?-.245:0,v.z)
 const sign=sideline(g,i),draw=[mudCourt,regatta,foodFestival,bills,homecoming][i](g)
 const rings=teams.map(c=>ring(g,0,.16,0,.96,.12,flat(c)))
 const spray=particles(g)
 let previous
 g.visible=false
 function frame(t,dt,pos,camera,m,actor){
  const cut=!g.visible||previous!==m?.id
  g.visible=true;previous=m?.id
  const s=m?.state
  const actors=rings.map((o,j)=>{
   const a=m?.roster[j]&&actor(m,j)
   o.visible=!!a
   if(!a)return null
   o.position.set(a.x-v.x,i===1?.075:.16,a.z-v.z)
   return o.position
  })
  sign(t,camera,!!m,pos)
  draw({t,dt,camera,s,seat:m?.seat??-1,cut,actors})
  spray(t,s,actors,cut)
 }
 return {g,frame}
}
export function courts(){
 const fields=[]
 return {
  hide(){for(const f of fields)if(f)f.g.visible=false},
  frame(t,dt,pos,camera,matches,actor){
   venues.forEach((v,i)=>{
    if(distanceTo(v,pos)>(i===3?180:145)){
     if(fields[i])fields[i].g.visible=false
     return
    }
    fields[i]??=station(v,i)
    fields[i].frame(t,dt,pos,camera,matches[i],actor)
   })
  }
 }
}
