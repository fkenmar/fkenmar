import {stadium} from "./stadium"
import {T,scene,world,group,mesh,box,ball,tube,pole,panel,canvasMat,rand,sin,cos,TAU,hypot} from './kit'
import {shape,data,footprint,barrier,bounds} from './land'

const white=0xeeeae0,teal=0x376574,brick=0x904f39,glass=0x345666,dark=0x283842
const styles={
 brick:['#975d48',.5,.43],plain:['#8c5241',0,0],tan:['#be9e7a',.34,.44],rust:['#ac7355',1,.46],
 dark:['#704b3d',.98,.32],library:['#94583c',.39,.49],plaza:['#b26949',.8,.56],
 pale:['#c8b393',0,0],knox:['#71534b',0,0],concrete:['#d8d1bd',.78,.36],
 davis:['#ac5737',1,.21],steel:['#99acb1',1,.79],glass:['#557588',1,.94],
 union:['#efece4',0,0],house:['#c29c74',.43,.47],arena:['#925946',.77,.36]
}
const mats={}
function cladding(key){
 if(mats[key])return mats[key]
 const [base,width,height]=styles[key]
 const m=canvasMat(768,384,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const masonry=!['concrete','pale','glass','steel','davis','knox','union'].includes(key)
  const size=masonry?9:key==='pale'?24:key==='union'?96:48
  for(let y=0;y<h;y+=size)for(let x=(y/size%2&&masonry?-size:0);x<w;x+=size*2){
   c.fillStyle='rgba(255,245,210,'+rand(.02,.1)+')'
   c.fillRect(x,y,size*2,size)
   c.fillStyle='rgba(50,30,28,'+rand(.024,masonry?.16:.07)+')'
   c.fillRect(x+.7,y+.8,size*2-1,size-1)
  }
  if(key==='knox')for(let x=0;x<w;x+=4){c.fillStyle='#3f302c44';c.fillRect(x,0,1.8,h)}
  if(!width)return
  for(let i=0;i<2;i++){
   const a=w/2*width,b=h*height,x=w*(i+.5)/2-a/2,y=h*.49-b/2
   if(key==='concrete'){
    c.fillStyle='#aa9c85';c.fillRect(i*384+8,8,368,368)
    c.fillStyle='#e9dfc9';c.beginPath();c.moveTo(x-34,y-98);c.lineTo(x+a+34,y-98);c.lineTo(x+a,y+4);c.lineTo(x,y+4);c.fill()
    c.fillStyle='#ded1b6';c.fillRect(x-11,y+b,a+22,101)
   }
   c.fillStyle='#543e3999';c.fillRect(x-3,y-4,a+6,b+14)
   c.fillStyle='#25343c';c.fillRect(x,y,a,b)
   const grad=c.createLinearGradient(0,y,0,y+b)
   grad.addColorStop(0,'#25343c');grad.addColorStop(.14,'#517384');grad.addColorStop(.59,i?'#516875':'#485e69');grad.addColorStop(1,'#2c4046')
   c.fillStyle=grad;c.fillRect(x+6,y+8,a-12,b-14)
   c.fillStyle='#95c9e62e';c.fillRect(x+6,y+9,a*.43,b-15)
   c.fillStyle='#23373e';c.fillRect(x+a/2-2,y,5,b)
   if(key==='steel'||key==='glass'||key==='house'||key==='plaza')c.fillRect(x,y+b*.29,a,6)
   c.fillStyle='#dfdbca';c.fillRect(x-2,y+b,a+4,4)
  }
 },true)
 m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.transparent=false;m.depthWrite=true
 return mats[key]=m
}
function section(a,b){
 const u=b[0]-a[0],v=b[1]-a[1]
 const g=group(world,a[0]+u/2,0,a[1]+v/2);g.rotation.y=Math.atan2(v,-u);return g
}
function shell(p,h,key,levels=1,base=0,custom){
 const roof=new T.ShapeGeometry(shape([p]));roof.rotateX(-Math.PI/2)
 const top=mesh(world,roof,key==='plaza'?0x73a39b:0x7f8281,0,base+h,0)
 if(base){const under=mesh(world,roof.clone().scale(1,-1,1),0x8e8981,0,base,0);under.material.side=T.DoubleSide}
 const faces={}
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],u=b[0]-a[0],v=b[1]-a[1],len=hypot(u,v)
  if(len<.01)continue
  const type=custom?.(i,a,b,len)??key
  const f=faces[type]??={points:[],uv:[],idx:[]}
  const n=f.points.length/3
  f.points.push(...[a[0],base,a[1],a[0],base+h,a[1],b[0],base+h,b[1],b[0],base,b[1]])
  const span=(styles[type][1]===0?len/8:Math.max(.5,Math.round(len/(type==='concrete'?3:3.52))*.5))
  f.uv.push(0,0,0,levels,span,levels,span,0)
  f.idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(const [kind,{points,uv,idx}] of Object.entries(faces)){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  const o=mesh(scene,geo,cladding(kind));o.castShadow=true
 }
}
function rect(x,z,w,d){
 return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
}
function textSign(g,label,x,y,z,w,h,color='#fff',background='#0753ab'){
 const mat=canvasMat(1024,128,c=>{
  if(background){c.fillStyle=background;c.fillRect(0,0,1024,128)}
  c.fillStyle=color;c.font='bold 85px Arial, sans-serif';c.textAlign='center';c.fillText(label,512,94,954)
 })
 panel(g,mat,x,y,z,w,h)
}
// Floor-to-ceiling curtain wall with reflected sky, trees, and warm interior lighting.
const visionGlass=canvasMat(512,512,(c,w,h)=>{
 const sky=c.createLinearGradient(0,0,0,h)
 for(const [stop,color] of [[0,'#6295ae'],[.4,'#87abb5'],[.69,'#6d9297'],[.86,'#334a50'],[1,'#283d44']])sky.addColorStop(stop,color)
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 for(let i=0;i<45;i++){
  const x=(i*72.91)%530,y=306+59*sin(i*1.4),r=23+23*cos(i*1.8)
  c.fillStyle=i%2?'#183e403e':'#31524665'
  c.beginPath();c.arc(x,y,r+14,0,TAU);c.fill()
  c.fillStyle='#2133395c';c.fillRect(x,y+42,4,104)
 }
 for(const x of [42,235,416]){c.fillStyle='#ffe3a6ac';c.fillRect(x,352,63,5)}
 c.fillStyle='#d7f7ff15';c.beginPath();c.moveTo(50,0);c.lineTo(185,0);c.lineTo(391,512);c.lineTo(254,512);c.fill()
},true)
visionGlass.transparent=false;visionGlass.depthWrite=true
function glazing(g,x,y,z,w,h,m,n,c=dark){
 box(g,glass,x,y,z,w,h,.1)
 const pane=panel(g,visionGlass,x,y,z+.056,w-.1,h-.1);pane.receiveShadow=true
 for(let j=0;j<=m;j++)box(g,c,x+w*(j/m-.5),y,z+.083,.082,h,.088)
 for(let k=0;k<=n;k++)box(g,c,x,y+h*(k/n-.5),z+.085,w,.092,.091)
}
function doors(g,x,z,w=6,n=4,c=white){
 glazing(g,x,1.5,z,w,3,n,1,c)
 box(g,c,x,2.35,z+.16,w,.11,.13)
 for(let i=0;i<n;i++)box(g,c,x+(i+.5-n/2)*w/n,1,z+.2,w/n*.74,.068,.06)
}
function entrance(x,z,a,label,w=7){
 const g=group(world,x,0,z);g.rotation.y=a
 doors(g,0,.51,w)
 box(g,0x3c4b4d,0,3.24,.82,w+1,.34,1.33)
 textSign(g,label,0,3.78,.51,Math.max(3.1,label.length*.35),.6)
}
function union(p){
 shell(p,16.3,'brick',3,0,i=>i>=1&&i<=11?'union':undefined)
 // White curved entrance and deep upper loggias along the Lee Road arc.
 for(let i=1;i<=11;i++){
  const g=section(p[i],p[i+1]),w=hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])
  box(g,teal,0,16.33,0,w+.11,.24,.46)
  box(g,0xaaa49d,0,1.3,.02,w,2.6,.12)
  if(i===1)continue
  if(i===11){glazing(g,0,4,.17,3.7,7.99,2,4);continue}
  const width=w*.73
  glazing(g,0,4,.17,width,7.99,2,4)
  box(g,0x4f504e,0,11.45,.12,width,3.25,.1)
  box(g,0x8e8d81,0,12.3,.26,width,1.51,.2)
  for(const s of [-1,1])box(g,white,s*width/2,11.44,.38,.24,3.44,.8)
  box(g,0xdedbd2,0,13.07,.37,width+.15,.22,.83)
  box(g,dark,0,10.77,.69,width,.091,.1)
  for(let j=0;j<17;j++)box(g,dark,width*(j/16-.5),10.32,.69,.037,.94,.05)
  if(i===6||i===5){
   doors(g,0,.48,w*.95,4,dark)
   box(g,0x304859,0,3.27,.74,w+.08,.55,1.6)
  }
  if(i===6)textSign(g,'STUDENT UNION',0,3.27,1.56,6.51,.58,'#ffffff',null)
 }
 // Low, ribbed green roof behind the curved parapet.
 const g=group(world,-96,16.22,-136)
 tube(g,teal,0,.83,0,29.6,1.82,23.5,48)
 for(let i=0;i<48;i++){
  const a=i*TAU/48;pole(g,0x74999b,[cos(a)*29.6,0,sin(a)*29.6],[cos(a)*23.5,1.78,sin(a)*23.5],.065)
 }
 shell(rect(-110,-119,50,27),3.5,'plain',1,16.31)
 entrance(-107,-95.11,0,'Student Union')
}
function arts(p){
 shell(p,15.6,'pale',3,0,i=>i===0||i===4||i===16?'pale':i===21?'brick':undefined)
 shell(rect(192,-113,53,54),7,'pale',1,15.65)
 shell(rect(188,-108,28,30),7.5,'pale',1,22.7)
 for(const s of [-1,1]){
  const g=group(world,s>0?156.51:156,0,s>0?-58.69:-169.23)
  g.rotation.y=s<0?Math.PI:0
  glazing(g,0,6.09,.17,9.17,12.18,6,5,white)
  for(const j of [-1,1])box(g,white,j*4.73,8,.77,.71,16,2.55)
  box(g,white,0,14.46,.73,10.16,4.23,2.61)
  for(let j=-4;j<=4;j++)box(g,0xd7d9d6,j*1.07,14.45,2.05,.025,4.2,.02)
  textSign(g,'CENTER FOR THE ARTS',0,14.5,2.09,9.44,1.08,'#242d33',null)
  box(g,white,0,3.42,.63,5.87,1.1,1.2)
  doors(g,0,.73,5.39)
  for(const j of [-1,1]){
   box(g,white,2.82*j,1.5,.62,.28,3,1.19)
   const dx=s===1?-j*13.7:j*12
   box(g,white,dx,8.83,-3.67,4.66,7.89,1.1)
   glazing(g,dx,8.96,-3.07,4.18,6.76,3,4,white)
  }
 }
 const g=group(world,156.27,16.49,-113.95)
 for(const j of [-1,1]){
  box(g,0x6595a6,j*2.55,2.59,0,7.3,.19,114.7).rotation.z=-j*Math.PI/4
  for(let k=-57;k<=57;k+=2.28)box(g,white,j*2.55,2.72,k,7.49,.156,.112).rotation.z=-j*Math.PI/4
  for(let k=0;k<=5;k++)box(g,white,j*k,5.27-k,0,.11,.11,115.02)
 }
 for(const z of [-57.4,57.4]){
  for(let i=-14;i<=14;i++){
   const h=5.13-Math.abs(i*.35)
   box(g,0x587887,i*.35,h/2,z,.36,h,.12)
  }
  for(const j of [-1,1])box(g,white,j*2.55,2.59,z+.15*Math.sign(z),7.43,.31,.39).rotation.z=-j*Math.PI/4
  box(g,white,0,2.56,z,.135,5.2,.45)
 }
 for(const x of [134,141,174,186,199,210,218])glazing(world,x,1.6,-62.31,4.05,3.1,3,2,white)
}
function baird(p){
 shell(p,.72,'knox');footprint(p,.71)
 const g=group(world,285.87,0,-346.18);g.rotation.y=-Math.PI/4
 const marble=0xf6efda
 for(let i=-1;i<=1;i++){
  const x=i*4.33
  box(g,0x837765,x,1.12,0,3.58,1.31,3.92)
  box(g,marble,x,1.96,0,2.02,.42,2.06)
  tube(g,0xd8d0bc,x,2.37,0,1.03,.39,.95,24)
  tube(g,marble,x,9.33,0,.86,13.76,.69,28)
  for(let j=0;j<20;j++){
   const a=j*TAU/20
   pole(g,0xefe6cc,[x+.85*sin(a),2.51,.85*cos(a)],[x+.68*sin(a),16.16,.68*cos(a)],.062,.052,5)
  }
  tube(g,marble,x,16.31,0,.77,.57,1.07,20)
  box(g,marble,x,16.75,0,2.43,.43,2.41)
  for(const j of [-1,1])for(const k of [-1,1]){
   const o=tube(g,0xede6d3,x+j*.89,16.41,k*1.01,.386,.59,.386,16);o.rotation.x=Math.PI/2
   ball(g,0xc9c1af,x+j*.89,16.41,k*1.31,.17,.17,.079,1)
  }
 }
 box(g,marble,0,17.58,0,9.29,1.41,1.73)
 box(g,0xe0d7be,0,18.29,0,8.85,.22,1.94)
 box(g,marble,0,18.93,0,3.42,1.22,1.8)
 for(const [x,z,h] of [[-5,5,2.1],[-7,-2,1.6],[7,2,1.9],[1,6,2.2]]){
  box(g,0x96897b,x,.64,z,3.11,1.77,3.1)
  tube(g,marble,x,1.52+h/2,z,.9,h,.92,16)
 }
}
function commons(p){
 shell(p,9.1,'plaza',2)
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],w=hypot(b[0]-a[0],b[1]-a[1])
  const g=section(a,b)
  box(g,white,0,8.74,0,w+.24,.82,.65)
  if(w>2.9)box(g,0x82ad9e,0,9.37,-.27,w+.09,.31,1.43).rotation.x=.64
  box(g,0x95604b,0,4.36,0,w+.16,.25,.42)
 }
 const g=group(world,8.15,0,-206.48);g.rotation.y=Math.PI
 box(g,white,0,8,0,11,1.54,.45)
 textSign(g,'THE COMMONS',0,7.96,.24,9.97,1.3,'#a42027',null)
 doors(g,0,.38,7,4,dark)
 const tower=group(world,6,0,-227.6)
 box(tower,0x756554,0,.24,0,11,.48,11)
 for(const x of [-2.25,2.25])for(const z of [-2.25,2.25]){
  box(tower,brick,x,2.45,z,1.49,4.9,1.49)
  box(tower,dark,x,11,z,.23,15.76,.23)
  pole(tower,dark,[x,18.8,z],[0,23,0],.143)
  for(let i=0;i<7;i++)pole(tower,dark,[x,5+i*1.88,z],[x,6.88+i*1.88,-z],.055)
 }
 for(let y=5;y<19;y+=1.88)for(const s of [-1,1]){
  box(tower,dark,0,y,s*2.27,4.74,.126,.12)
  box(tower,dark,s*2.27,y,0,.12,.126,4.74)
 }
 const clock=canvasMat(256,256,c=>{
  c.fillStyle='#e6e2cf';c.beginPath();c.arc(128,128,123,0,TAU);c.fill()
  c.translate(128,128);c.fillStyle='#273646'
  for(let j=0;j<12;j++){c.fillRect(-3,94,6,23);c.rotate(TAU/12)}
  c.fillRect(-5,-83,10,88);c.rotate(.91);c.fillRect(-5,-63,10,68)
 })
 for(let y=19;y<22.91;y+=.69)for(const s of [-1,1]){
  const r=2.26*(23-y)/4;box(tower,dark,0,y,s*r,2*r,.1,.11);box(tower,dark,s*r,y,0,.11,.1,2*r)
 }
 for(let i=0;i<4;i++){
  const face=group(tower);face.rotation.y=i*Math.PI/2
  panel(face,clock,0,16.2,2.51,3.78,3.78)
 }
 barrier(6,-227.6,5.86,5.86,19)
}
function arena(p){
 shell(p,13.41,'arena',2)
 shell(rect(305,-18,86,141),8.5,'plain',1,13.44)
 const g=group(world,240.49,0,-6);g.rotation.y=-Math.PI/2
 box(g,0x5f7c85,0,7,1.64,36,6.79,3.53)
 glazing(g,0,7,3.42,35.45,6.62,18,2)
 box(g,0x9a9d97,0,11.28,1.82,36.5,.22,4.13).rotation.x=.53
 doors(g,0,1.31,31.66,18,dark)
 textSign(g,'HOME OF THE BULLS',0,6.46,3.59,17,2.16,'#ffffff','#0651a5')
 for(const j of [-1,1])box(g,brick,j*17,1.84,2,1.37,3.68,2.22)
}
function davis(p){
 // Pale north wing, suspended copper-clad laboratory bar and a glazed ground floor.
 shell(p,3.55,'glass')
 shell(rect(-175.53,-311.45,60,34.85),10.82,'concrete',3,3.58)
 shell(rect(-216.45,-295,24.68,70),17.12,'davis',4,3.57)
 const a=[-228.86,-335.65],b=[-205.01,-328.52]
 const g=section(a,b)
 const width=hypot(a[0]-b[0],a[1]-b[1])
 box(g,0xa66241,0,12.16,0,width,17.19,.44)
 for(let i=0;i<130;i++)box(g,0x8c533e,0,3.7+.131*i,.253,width,.032,.078)
 for(const [y,h] of [[5.6,1],[9.86,.39],[15.15,.54],[18.36,2.17]])box(g,0x674336,0,y,.3,width,h,.14)
 for(let y of [7.72,12.19])glazing(g,0,y,.378,width-.4,1.42,13,1)
 glazing(g,0,1.68,-.49,width-4.4,3.3,9,1)
 const entry=group(world,-201.5,0,-329.09);entry.rotation.y=Math.PI
 glazing(entry,0,7.17,0,6.43,14.3,4,7)
 doors(entry,0,.26,5.78,4,dark)
 textSign(entry,'Davis Hall',-6.55,5.5,.33,5.42,.84,'#252d37',null)
 glazing(world,-174,7.61,-293.42,48,15.08,18,5,dark)
}
function offices(name,p,floors){
 const style={'Clemens Hall':'rust','Furnas Hall':'concrete','Jarvis Hall':'concrete','Bell Hall':'concrete','Davis Hall':'davis','Knox Lecture Hall':'knox','Baldy Hall':'tan','Lockwood Memorial Library':'library',"O'Brian Hall":'tan','Natural Sciences Complex':'dark','Greiner Hall':'house','Murchie Field House':'pale','University Bookstore':'pale','Slee Hall':'plain','Baird Hall':'tan','Norton Hall':'dark','Bonner Hall':'concrete','Talbert Hall':'dark','Ketter Hall':'concrete','Fronczak Hall':'dark'}[name]||(!name?'house':'brick')
 if(name==='Capen Hall'){
  shell(p,11.7,'dark',3)
  shell(rect(-371,-106,64,62),8.5,'dark',2,11.75)
  shell(rect(-369,-106,42,29),5.66,'plain',1,20.28)
  shell(rect(-369,-106,36,25),3.3,'steel',1,25.96)
  glazing(world,-372,4.3,-57.62,25,8.42,14,3)
  entrance(-371,-57.36,0,'Capen Hall',12)
  return
 }
 const levels=floors||({'Baird Hall':4,'Slee Hall':3,'Greiner Hall':6,'Natural Sciences Complex':5}[name]??3)
 const h=levels*(name?4.05:3.26)+(levels===1?5:0)
 shell(p,h,style,levels,0,(i,a,b,w)=>{
  if(name==='Clemens Hall'&&w<16||name==='Furnas Hall'&&w<23)return 'plain'
  if(style==='concrete'&&w<8)return 'knox'
  if(name==='Davis Hall'&&w>52&&a[1]>-315)return 'glass'
  if(w<2.6)return style==='tan'?'pale':'plain'
 })
 if(name==='Furnas Hall'){
  for(let i=0;i<=14;i++)box(world,0xd1c8b2,-190.4+i*3.1,20.4,-204.88,.21,40.03,.58)
  for(let i=0;i<=10;i++)box(world,0xe5dcc9,-168.7,i*4.05,-204.82,43.61,.36,.65)
  box(world,0x795446,-156,41.85,-215,9,3.06,13)
 }
 if(name==='Clemens Hall'||name==='Baldy Hall')box(world,0x795344,bounds(p).x,h+1,bounds(p).z,14,3,9)
 if(name==='Slee Hall'){
  const g=group(world,81,0,-66.77);g.rotation.y=Math.PI
  glazing(g,0,3.7,.11,28.54,7.22,14,4,dark)
  box(g,0x784635,0,8,1.1,39,1,3)
  textSign(g,'Slee Hall',0,8,2.61,4.7,.58)
  doors(g,0,.35,10,6,dark)
 }
}
export function campus(){
 stadium()
 for(const [name,levels,bridge,p,id] of data.structures){
  if(name.endsWith("Grandstand"))continue
  if(name==='Baird Point Columns'){baird(p);continue}
  if(bridge){
   shell(p,4.15,'steel',1,5.11)
   for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],w=hypot(b[0]-a[0],b[1]-a[1]),g=section(a,b)
    box(g,white,0,5.6,0,w+.11,1.02,.47)
    box(g,white,0,9.18,0,w+.11,.34,.49)
    if(w>6)for(let j=-w/2+1;j<w/2;j+=2.61)box(g,0x374a50,j,7.58,0,.106,3.07,.24)
   }
   continue
  }
  footprint(p,Math.max(levels*4,11))
  if(name==='Student Union')union(p)
  else if(name==='Center for the Arts')arts(p)
  else if(name==='Davis Hall')davis(p)
  else if(name==='UB Commons')commons(p)
  else if(name==='Broadview Arena')arena(p)
  else offices(name,p,levels)
 }
 for(const [x,z] of [[-65,-168],[-53,-182],[-183,-97],[-84,-88]]){
  tube(world,white,x,2.67,z,.36,5.34,.25)
  tube(world,0x918d80,x,.52,z,.62,1.04)
  barrier(x,z,1.12,1.12)
 }
 for(const [x,z,a,label] of [[-168,-204.62,0,'Furnas Hall'],[-170,-153.8,0,'Bell Hall'],[-237,-89.72,0,'Knox Lecture Hall'],[-183,-293,0,'Davis Hall'],[-90,-68.6,Math.PI,'Lockwood Memorial Library'],[-309,-84.34,0,'Norton Hall'],[-180,-62.5,Math.PI,'Baldy Hall'],[-5,-65.2,Math.PI,'Clemens Hall'],[48,2.27,0,'Baird Hall'],[26,-267.7,0,'University Bookstore']])entrance(x,z,a,label)
}
