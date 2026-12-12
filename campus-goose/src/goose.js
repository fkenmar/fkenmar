import {T,group,box,ball,mesh,tube,pole,shadow,batch,sin,cos,TAU} from './kit'
import {classic,palettes} from './rules'
const black=0x202331,slate=0x333544,cream=0xfff4db
function tint(color,factor){
 return new T.Color(color).multiplyScalar(factor).getHex()
}
function accessories(head,hat,shades,color){
 const top=group(head,0,.229,-.035)
 top.rotation.z=-.055
 if(hat===1){
  ball(top,color,0,.051,0,.223,.159,.233,2)
  tube(top,tint(color,.73),0,.014,0,.226,.058,.219,24)
  ball(top,color,0,.01,-.213,.219,.029,.186,2).rotation.x=-.095
  ball(top,cream,0,.21,0,.031,.02,.031,1)
  for(const x of [-.18,0,.18])pole(top,cream,[0,.201,0],[x,.138,-Math.sqrt(.036-x*x)],.006)
  ball(top,cream,0,.104,-.209,.047,.047,.015,1)
 }else if(hat===2){
  ball(top,color,0,.085,0,.216,.19,.215,2)
  tube(top,tint(color,.76),0,.069,0,.233,.102,.232,24)
  for(let i=0;i<24;i++){
   const a=i*TAU/24
   ball(top,color,sin(a)*.223,.07,cos(a)*.223,.021,.053,.021,1)
  }
  ball(top,cream,0,.307,0,.084,.079,.084,1)
 }else if(hat===3){
  top.rotation.z=-.16
  tube(top,0xe99a16,0,.091,0,.169,.118,.195,24)
  tube(top,0xffd049,0,.05,0,.185,.033,.187,24)
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   const spike=group(top,.18*sin(a),.135,.18*cos(a))
   spike.rotation.y=a
   tube(spike,0xffc120,0,.05,0,.083,.143,.011,4)
   ball(spike,0xffdc58,0,.118,0,.025,.025,.025)
   ball(spike,i%2?0x3ab4dc:0xf14860,0,-.029,.008,.029,.031,.022,1)
  }
 }
 if(shades){
  for(const s of [-1,1]){
   const lens=group(head,s*.164,.142,-.187)
   lens.rotation.y=s*2.32
   ball(lens,0x101527,0,0,0,.113,.084,.035,2)
   ball(lens,0x23375a,0,0,.017,.096,.069,.023,2)
   box(lens,0xa2dffc,.02,.019,.04,.048,.011,.004).rotation.z=.79
   pole(head,0x0a1321,[s*.236,.164,-.132],[s*.201,.145,.025],.012)
  }
  box(head,0x101527,0,.144,-.251,.205,.021,.022)
 }
}
// Elliptical cross sections: height, center along Z and the two radii.
function form(parent,color,rings,n=16){
 const pts=[],idx=[]
 rings.forEach(([y,z,w,d],i)=>{
  for(let j=0;j<n;j++){
   pts.push(w*sin(TAU*j/n),y,z+d*cos(TAU*j/n))
   if(i){
    const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n
    idx.push(a,b,a+n,b,b+n,a+n)
   }
  }
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setIndex(idx)
 const faces=geo.toNonIndexed();faces.computeVertexNormals()
 return mesh(parent,faces,color)
}
export function goose(parent,player=false){
 const look=typeof player==='object'?player:classic
 const color=key=>palettes[key][look[key]][1]
 const wing=(original,factor)=>look.feathers?tint(color('feathers'),factor):original
 const blue=color('scarf'),beakColor=color('beak')
 const root=group(parent),body=group(root),legs=[],wings=[]
 const contact=shadow(root,0,.04,1.25,1.65)
 const shape=group(body)
 form(shape,cream,[[.165,.03,0,0],[.22,.05,.245,.4],[.31,.08,.347,.56],[.46,.045,.389,.675],[.60,-.03,.338,.6],[.75,-.23,.24,.34],[.86,-.375,.184,.18],[.89,-.38,0,0]])
 ball(shape,wing(0xb39778,1.15),0,.577,.047,.346,.241,.565,1).rotation.x=.18
 form(shape,black,[[.736,-.35,.205,.185],[.87,-.39,.157,.16],[1.06,-.41,.12,.128],[1.26,-.425,.113,.128],[1.42,-.46,.135,.147]])
 for(let i=-2;i<=2;i++)ball(shape,slate,i*.078,.505,.635-Math.abs(i)*.024,.086,.063,.245,1).rotation.x=-.32
 for(const s of [-1,1]){
  const side=group(body,s*.255,.58,-.09);wings.push(side)
  ball(side,wing(0x805e46,.76),s*.028,-.063,.207,.149,.208,.512,1).rotation.x=.075
  for(let j=0;j<3;j++){
   ball(side,wing(0x524239,.44),s*(.032-.021*j),-.133+j*.064,.48,.075,.065,.284-j*.024,1).rotation.x=-.13
  }
  for(let j=0;j<4;j++){
   const feather=ball(side,wing([0x99765a,0x856249,0x916e55,0xa27e62][j],[1,.77,.94,1.08][j]),s*(.105-.012*j),-.142+j*.075,.19-j*.047,.075,.085,.283,1)
   feather.rotation.x=.21
  }
  ball(side,wing(0xab8768,1.18),s*.02,.041,.04,.142,.116,.303,1).rotation.x=.14
  batch(side)
  const foot=group(root,s*.153,.25,0);legs.push(foot)
  pole(foot,black,[0,.081,0],[0,-.19,.045],.038,.031)
  const footColor=0x39323a
  for(let j=-1;j<=1;j++){
   const digit=ball(foot,footColor,j*.04,-.186,-.058,.058,.034,.145,1)
   digit.rotation.y=-.32*j
  }
  batch(foot)
 }
 const head=group(body,0,1.35,-.44)
 ball(head,black,0,.093,-.045,.203,.212,.242,2)
 for(const s of [-1,1]){
  const cheek=ball(head,cream,s*.146,.04,-.018,.062,.083,.148,2)
  cheek.rotation.x=-.27;cheek.rotation.y=s*.17
  ball(head,0x0e1019,s*.17,.142,-.163,.038,.047,.041,1)
  ball(head,0xffffff,s*.203,.157,-.177,.014,.015,.014,1)
 }
 ball(head,cream,0,-.003,.055,.168,.078,.093,1)
 ball(head,beakColor,0,.065,-.313,.113,.073,.178,1).rotation.x=-.14
 ball(head,tint(beakColor,.36),0,.028,-.317,.116,.035,.176,1)
 for(const s of [-1,1])ball(head,0x10121e,s*.065,.104,-.369,.013,.009,.023)
 accessories(head,look.hat,look.shades,blue)
 batch(head)
 const beak=group(head,0,.014,-.235)
 ball(beak,tint(beakColor,.75),0,0,-.085,.104,.031,.158,1)
 const scarf=group(body,-.09,.973,-.27)
 if(player){
  for(let i=0;i<3;i++)tube(shape,tint(blue,[.65,1,1.34][i]),0,.862+i*.056,-.396,.202-i*.009,.075,.202-i*.009,16).rotation.z=.09*(1-i)
  ball(shape,tint(blue,.84),-.11,.95,-.256,.084,.082,.082,1)
  for(const s of [-1,1]){
   const end=group(scarf,s*.034,0,0)
   end.rotation.y=s===-1?-.57:.08;end.rotation.x=s===-1?.26:.33
   const len=s===-1?.57:.4
   box(end,blue,0,0,len/2,.151,.045,len)
   for(const d of [.065,.13])box(end,0xfffdf1,0,0,len-d,.154,.047,.032)
   for(let i=-2;i<=2;i++)box(end,tint(blue,.7),i*.031,0,len+.02,.023,.035,.055)
  }
  batch(scarf)
 }
 batch(shape)
 let step=0,squatTime=0
 function pose(t,speed,water,call,dt){
  step+=speed*16*dt
  const squat=sin(Math.PI*squatTime/.54)**2
  squatTime=Math.max(0,squatTime-dt)
  const walk=Math.min(1,speed*1.5),beat=sin(step)*walk
  body.position.y=.042+.012*sin(t*2)+Math.abs(beat)*.058*(1-water)-water*(.3+.023*sin(t*3))
  body.position.y-=squat*.105*(1-water)
  body.rotation.z=beat*.096*(1-water)
  body.rotation.x=walk*.068+call*.16-squat*.18
  head.rotation.x=cos(step*2)*.047*walk+.037*sin(t*2.2)+call*.27-squat*.27
  head.rotation.y=(1-walk)*(.38+.34*sin(t*1.27)+.2*sin(t*.66))+.045*beat
  beak.rotation.x=-call*.38
  scarf.rotation.x=-.08*walk*(sin(t*14)+1)
  scarf.rotation.y=-.08+.11*sin(t*5)
  contact.visible=water<.5
  for(let i=0;i<2;i++){
   legs[i].rotation.x=beat*(i?1:-1)*.74
   legs[i].visible=water<.45
   wings[i].rotation.z=(i?1:-1)*(.034*sin(t*3.2)+call*.96+squat*.48)
  }
 }
 function dispose(){
  root.removeFromParent()
  // Batched geometry belongs to this bird. Beak and shadow use shared kit assets.
  root.traverse(o=>{
   if(!o.isMesh||!o.material.vertexColors)return
   o.geometry.dispose();o.material.dispose()
  })
 }
 return {root,pose,head,dispose,squat(){squatTime=.54}}
}
