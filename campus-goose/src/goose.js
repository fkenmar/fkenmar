import {T,group,box,ball,mesh,tube,pole,shadow,batch,sin,cos,TAU} from './kit'
const black=0x202331,slate=0x333544,cream=0xfff4db,blue=0x1164ef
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
 const root=group(parent),body=group(root),legs=[],wings=[]
 const contact=shadow(root,0,.04,1.25,1.65)
 const shape=group(body)
 form(shape,cream,[[.165,.03,0,0],[.22,.05,.245,.4],[.31,.08,.347,.56],[.46,.045,.389,.675],[.60,-.03,.338,.6],[.75,-.23,.24,.34],[.86,-.375,.184,.18],[.89,-.38,0,0]])
 ball(shape,0xb39778,0,.577,.047,.346,.241,.565,1).rotation.x=.18
 form(shape,black,[[.736,-.35,.205,.185],[.87,-.39,.157,.16],[1.06,-.41,.12,.128],[1.26,-.425,.113,.128],[1.42,-.46,.135,.147]])
 for(let i=-2;i<=2;i++)ball(shape,slate,i*.078,.505,.635-Math.abs(i)*.024,.086,.063,.245,1).rotation.x=-.32
 for(const s of [-1,1]){
  const side=group(body,s*.255,.58,-.09);wings.push(side)
  ball(side,0x805e46,s*.028,-.063,.207,.149,.208,.512,1).rotation.x=.075
  for(let j=0;j<3;j++){
   ball(side,0x524239,s*(.032-.021*j),-.133+j*.064,.48,.075,.065,.284-j*.024,1).rotation.x=-.13
  }
  for(let j=0;j<4;j++){
   const feather=ball(side,[0x99765a,0x856249,0x916e55,0xa27e62][j],s*(.105-.012*j),-.142+j*.075,.19-j*.047,.075,.085,.283,1)
   feather.rotation.x=.21
  }
  ball(side,0xab8768,s*.02,.041,.04,.142,.116,.303,1).rotation.x=.14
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
 ball(head,0x363948,0,.065,-.313,.113,.073,.178,1).rotation.x=-.14
 ball(head,0x141723,0,.028,-.317,.116,.035,.176,1)
 for(const s of [-1,1])ball(head,0x10121e,s*.065,.104,-.369,.013,.009,.023)
 batch(head)
 const beak=group(head,0,.014,-.235)
 ball(beak,slate,0,0,-.085,.104,.031,.158,1)
 const scarf=group(body,-.09,.973,-.27)
 if(player){
  for(let i=0;i<3;i++)tube(shape,[0x0648c1,blue,0x257cff][i],0,.862+i*.056,-.396,.202-i*.009,.075,.202-i*.009,16).rotation.z=.09*(1-i)
  ball(shape,0x1049b0,-.11,.95,-.256,.084,.082,.082,1)
  for(const s of [-1,1]){
   const end=group(scarf,s*.034,0,0)
   end.rotation.y=s===-1?-.57:.08;end.rotation.x=s===-1?.26:.33
   const len=s===-1?.57:.4
   box(end,blue,0,0,len/2,.151,.045,len)
   for(const d of [.065,.13])box(end,0xfffdf1,0,0,len-d,.154,.047,.032)
   for(let i=-2;i<=2;i++)box(end,0x084ee5,i*.031,0,len+.02,.023,.035,.055)
  }
  batch(scarf)
 }
 batch(shape)
 let step=0
 function pose(t,speed,water,call,dt){
  step+=speed*16*dt
  const walk=Math.min(1,speed*1.5),beat=sin(step)*walk
  body.position.y=.042+.012*sin(t*2)+Math.abs(beat)*.058*(1-water)-water*(.3+.023*sin(t*3))
  body.rotation.z=beat*.096*(1-water)
  body.rotation.x=walk*.068+call*.16
  head.rotation.x=cos(step*2)*.047*walk+.037*sin(t*2.2)+call*.27
  head.rotation.y=(1-walk)*(.38+.34*sin(t*1.27)+.2*sin(t*.66))+.045*beat
  beak.rotation.x=-call*.38
  scarf.rotation.x=-.08*walk*(sin(t*14)+1)
  scarf.rotation.y=-.08+.11*sin(t*5)
  contact.visible=water<.5
  for(let i=0;i<2;i++){
   legs[i].rotation.x=beat*(i?1:-1)*.74
   legs[i].visible=water<.45
   wings[i].rotation.z=(i?1:-1)*(.034*sin(t*3.2)+call*.96)
  }
 }
 return {root,pose,head}
}
