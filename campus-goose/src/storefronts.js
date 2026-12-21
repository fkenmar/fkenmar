// The wall and horizontal offset for each sign are based on the mapped
// shop or host in the Amherst extract. The windows are display cases with
// raised sills. None of these business nodes identifies an entrance.
import {world,group,box,tube,pole,ball,panel,canvasMat,cos,sin,TAU} from './kit'


const ink=0x25353f,stone=0xc4b59e,cream=0xf1e8d5,bronze=0x533830
export const storefronts={
 '478636033':[
  [0,0,4.1,'Blue Bull Tavern',0x145184],[13,-1,11.5,'ICHA Cafe',0x266652],
  [11,0,10,'Grab-N-Go Market',0x873528],[9,-4,7.6,'Insomnia Cookies',0x43235c],
  [9,4,7.5,'Buffalo Trim',0x273845],[7,0,8,'Mighty Taco',0xaf3023]],
 '478636034':[[2,13.8,9.7,'Pho 54',0xa63326],[2,4.2,8.9,'China Taste',0x963f2a],
  [2,-6,10.2,'Break’n Eggs',0x225562],[2,-15,7.2,'Forno Napoli',0x28594b]],
 '396886931':[[7,-.4,7.2,'Tea Leaf Cafe',0x2c593b],[9,21,10,'Anchi A La Carte',0x86452d],
  [9,-8,12,'Leon Studio One',0x30313b],[10,0,13,'POP! Party Supply',0x9c3a4b],
  [11,-3.8,11,'K-BBQ & Hot Pot',0x462c26],[11,-13.6,6,'Subway',0x276139],[0,2,19,'Price Rite',0x9e201a]],
 '478636041':[[5,0,18,'AMC',0xb3202d],[5,-22,15,'Papi Grande’s',0x285b42]],
 '478636052':[[1,0,15,'ANCHOR BAR',0xa92418]],
 '949763828':[[4,-13,8,'Halal Hot N Fresh',0x28594b],[4,-2,8,'Chinese Cookery',0x994127],
  [4,10,8,'Pho Cafe',0x42716c],[4,19,8,'Elmo’s',0x7d2028],
  [3,-28,8,'Bullseye Pizza',0x9f3426],[3,-16,9,'Burrito Bay',0x22624b],
  [3,-2,9,'Towne Cleaners',0x276795],[3,18,14,'Dollar General',0x504623],
  [3,29,7,'Subway',0x276139],[1,-15,9,'Salon Concepts',0x382b3e],[1,-5.5,9,'Euro Deli & Gifts',0x7d3122],
  [1,8.4,8,'Xpress Nails',0x8a4263],[0,-1,13,'Bank of America',0x303c76]],
 '949763829':[[0,0,12,'John & Mary’s',0xb64a26]],
 '97047590':[[1,-9,13.4,'NORTHTOWN CENTER',0x184882]],
 '639167198':[[37,0,22,'SWEET HOME HIGH SCHOOL',0x264574]],
 '236504981':[[1,0,17,'Center for Tomorrow',0x174387]],
 '639175899':[[3,0,9,'Tim Hortons',0xb4202d]],
 '396886937':[[2,0,8,'Taco Bell',0x532785]],
 '396886933':[[1,4,7,'Speedway',0xb32130],[1,-5,8,'Tim Hortons',0xa42423]],
 '805515355':[[1,0,24,'Value City Furniture',0x343846]],
 '1132932122':[[0,0,11,'Crosby’s',0x18573b]],
 '724020371':[[3,0,12,'Mo’z Pizza & Wings',0x83221a]],
 '724020368':[[2,0,9,'To & Fro',0x253444]],
 '639156787':[[3,0,14,'George’s Convenience',0x293d85]],
 '671340157':[[0,0,17,'Student Health Services',0x134c99]]
}

function lacquer(w,h,paint,lit=true){
 const m=canvasMat(w,h,paint,lit)
 m.transparent=false;m.depthWrite=true
 return m
}

// Four shared window treatments, with high clerestories and reflections
// over the displays. Drawing the small fittings into the window material
// keeps the store interiors cheap on phones.
const windows=[]
function display(type){
 if(windows[type])return windows[type]
 const cafe=type===0,retail=type===1
 return windows[type]=lacquer(768,256,(c,w,h)=>{
  const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
  const back=c.createLinearGradient(0,0,0,h)
  back.addColorStop(0,'#0d161b');back.addColorStop(.55,cafe?'#865037':'#42515b');back.addColorStop(1,'#312321')
  rect(back,0,0,w,h)
  for(let i=0;i<10;i++){
   const x=i*83-8
   rect('#211b1a',x,63,80,131)
   if(retail||cafe){
    for(let row=0;row<4;row++){
     const y=91+row*28
     for(let k=0;k<9;k++){
      const a=x+3+k*8,b=7+11*Math.abs(sin(k*18+row+i))
      rect(['#d89445','#87493b','#444f49','#efe2ac','#a55237'][(k+i*3+row)%5],a,y-b,6,b)
      if(cafe)rect('#c5a87f',a+2,y-b-6,2,6)
     }
     rect('#b38e66',x,y,78,3)
    }
   }else{
    rect('#9aa2a4',x+3,63,73,91)
    for(let y=66;y<150;y+=6)rect('#505d65',x+3,y,73,2)
    rect('#213137',x+13,149,48,25)
   }
  }
  for(let i=0;i<6;i++){
   const x=65+127*i
   if(cafe){
    rect('#372d24',x,0,3,71)
    c.fillStyle='#ffd27a'
    c.beginPath();c.arc(x,72,14,Math.PI,TAU);c.fill()
    rect('#fffbd0',x-14,72,28,4)
    const glow=c.createRadialGradient(x,76,4,x,76,44)
    glow.addColorStop(0,'#ffdf9188');glow.addColorStop(1,'#ffbf7000')
    rect(glow,x-44,32,88,88)
    rect('#3e302a',x-49,188,99,14);rect('#cf935d',x-49,184,99,5)
    rect('#231e1a',x-5,202,10,54)
    for(let j of [-34,34])rect('#702e21',x+j-13,214,26,53)
   }else rect('#ffe5ac',x-31,43,62,7)
  }
  const reflection=c.createLinearGradient(0,0,0,h)
  reflection.addColorStop(0,'#477288b5');reflection.addColorStop(.46,'#b9e3f973')
  reflection.addColorStop(.8,'#3a595e79');reflection.addColorStop(1,'#243a42bc')
  rect(reflection,0,0,w,h)
  for(let i=0;i<25;i++){
   const x=i*36-42,y=125+19*sin(i*3),r=11+26*Math.abs(cos(i*5))
   c.fillStyle=i%3?'#173d403e':'#86623552';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   rect('#172c353d',x,y+r*.5,4,77)
  }
  for(let i=0;i<4;i++){
   const x=i*194
   c.fillStyle='#ffffff12';c.beginPath()
   c.moveTo(x,0);c.lineTo(x+51,0);c.lineTo(x-39,h);c.lineTo(x-90,h);c.fill()
  }
  rect('#0918276a',0,0,w,14);rect('#162432a8',0,h-10,w,10)
 })
}

function curtain(g,x,w,top,type){
 const base=.82,h=top-base
 if(w<.4||h<.8)return
 const y=(base+top)/2,n=Math.max(1,Math.round(w/1.57))
 const pane=panel(g,display(type),x,y,.105,w,h);pane.receiveShadow=true
 box(g,stone,x,.43,.13,w,.75,.29)
 box(g,cream,x,base-.045,.18,w+.15,.13,.42)
 for(let i=0;i<=n;i++){
  const u=x+w*(i/n-.5)
  box(g,ink,u,y,.15,.093,h,.13)
  box(g,0x859598,u-.03,y,.22,.017,h,.018)
 }
 for(const v of [base,top-h*.23,top])box(g,ink,x,v,.17,w,.089,.117)
}

const boards=new Map()
function lettering(label,color,variant=0){
 const key=label+color+variant
 if(boards.has(key))return boards.get(key)
 const anchor=label==='ANCHOR BAR'
 const height=anchor?160:96
 const m=lacquer(528,Math.round(height*528/768),(c,w,h)=>{
  c.scale(w/768,h/height);w=768;h=height
  const hex='#'+color.toString(16).padStart(6,'0')
  c.fillStyle=hex;c.fillRect(0,0,w,h)
  const sheen=c.createLinearGradient(0,0,0,h)
  sheen.addColorStop(0,'#0a0c1952');sheen.addColorStop(.25,'#ffffff14');sheen.addColorStop(.84,'#080b1400');sheen.addColorStop(1,'#10091855')
  c.fillStyle=sheen;c.fillRect(0,0,w,h)
  if(anchor||variant===1){
   c.strokeStyle='#f8dc9c';c.lineWidth=3;c.strokeRect(8,7,w-16,h-14)
  }
  c.textAlign='center';c.textBaseline='middle'
  c.shadowColor='#141416c9';c.shadowBlur=2;c.shadowOffsetY=4
  const font=anchor?'900 86px Georgia, serif':variant===1?'bold 63px Georgia, serif':variant===2?'italic bold 64px Arial, sans-serif':'900 64px Arial, sans-serif'
  c.font=font;c.fillStyle=variant===1?'#ffeeb9':'#fff9ec'
  c.fillText(label,w/2,anchor?61:h*.52,w-48)
  if(anchor){
   c.font='bold 26px Arial';c.fillStyle='#ffe7a2'
   c.fillText('B U F F A L O   •   N E W   Y O R K',w/2,125,w-40)
  }
 },false)
 boards.set(key,m)
 return m
}

function sign(g,x,y,z,w,h,label,color,style=0){
 box(g,0x3a3530,x,y,z*.5,w+.12,h+.12,z)
 box(g,color,x,y,z-.022,w+.065,h+.065,.106)
 panel(g,lettering(label,color,style),x,y,z+.036,w,h)
}

function shade(g,x,w,top,color,striped){
 const front=top-.34
 const width=w-.22
 box(g,color,x,top-.12,.89,width,.095,1.62).rotation.x=.275
 box(g,color,x,front-.09,1.654,width,.21,.08)
 box(g,cream,x,front-.18,1.7,width,.036,.034)
 if(striped){
  const n=Math.round(width/.72)
  for(let j=0;j<n;j++){
   const u=x+width*((j+.5)/n-.5)
   box(g,cream,u,top-.07,.904,.28,.013,1.62).rotation.x=.275
   box(g,cream,u,front-.09,1.697,.28,.21,.015)
  }
 }
 for(const s of [-1,1]){
  const a=x+s*(width/2-.09)
  pole(g,ink,[a,top-.71,.18],[a,front-.12,1.56],.038,.038,5)
 }
}

// Architectural details for the Maple Ridge cinema. The marquee and its
// pilasters are anchored to the mapped wall and share flight clearance.
function cinema(g,x,w,solid){
 solid(g,0xc6b09c,x,4.62,.37,w+2,9.25,.8)
 box(g,0x423733,x,5.12,.84,w*.87,8,.35)
 const glass=group(g,x,0,1.07)
 curtain(glass,0,w*.84,3.6,2)
 solid(g,0x30343b,x,4.22,2.3,w+1,.55,4.8)
 for(const y of [4.04,4.28,4.52])box(g,0xc12622,x,y,4.73,w+1,.116,.24)
 for(const s of [-1,1]){
  const a=x+s*9.15
  solid(g,0xb39178,a,4.78,1.25,1.72,9.56,1.5)
  box(g,0x654437,a,9.48,1.25,1.98,.29,1.8)
  for(let i=1;i<=5;i++)box(g,0xd7b996,a,4.42+i*.69,2.08,1.44,.1,.2)
  solid(g,0x8e6751,x+s*5.6,2,4.25,.62,4,.75)
  box(g,cream,x+s*5.6,.53,4.25,.87,1.06,.97)
 }
 for(let i=-10;i<=10;i++)box(g,0xffe1a4,x+i*.86,3.92,4.31,.21,.08,.19)
 for(const s of [-1,1]){
  const poster=lacquer(176,268,(c,a,b)=>{
   const sky=c.createLinearGradient(0,0,0,b)
   sky.addColorStop(0,s>0?'#6d2439':'#19324a');sky.addColorStop(.65,s>0?'#ffb24b':'#cf7f8e');sky.addColorStop(1,'#21324a')
   c.fillStyle=sky;c.fillRect(0,0,a,b)
   c.fillStyle='#ffeba6';c.beginPath();c.arc(88,120,45,0,TAU);c.fill()
   c.fillStyle='#111733'
   for(let i=0;i<21;i++)c.fillRect(i*9,151+34*sin(i*21),12,161)
   c.font='bold 24px Arial';c.textAlign='center';c.fillStyle='#faffef'
   c.fillText(s>0?'SUNSET':'LAKE EFFECT',88,48,155)
   c.font='bold 16px Arial';c.fillText('NOW SHOWING',88,242,158)
  })
  box(g,ink,x+s*6.1,6.79,1.09,2.5,3.75,.21)
  panel(g,poster,x+s*6.1,6.79,1.204,2.13,3.32)
 }
 sign(g,x,6.7,1.34,8.17,3.3,'AMC',0xb42125)
}

function anchorEmblem(g,x,y){
 const frame=group(g,x,y,.55)
 const medallion=tube(frame,0x8f2018,0,0,0,.91,.22,.91,24)
 medallion.rotation.x=Math.PI/2
 const glyph=lacquer(200,200,c=>{
  c.fillStyle='#8f2018';c.fillRect(0,0,200,200)
  c.strokeStyle='#ffe9b9';c.lineWidth=6
  for(const [x,y,r] of [[100,100,91],[100,55,11]]){
   c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
  }
  c.lineWidth=9;c.beginPath();c.moveTo(100,67);c.lineTo(100,155)
  c.moveTo(70,86);c.lineTo(130,86)
  c.moveTo(42,114);c.quadraticCurveTo(100,194,158,114)
  c.moveTo(43,133);c.lineTo(41,112);c.lineTo(62,116)
  c.moveTo(139,116);c.lineTo(159,112);c.lineTo(157,133);c.stroke()
 },false)
 panel(frame,glyph,0,0,.119,1.8,1.8)
}

function shrub(g,x,solid){
 solid(g,bronze,x,.29,.72,.76,.58,.83)
 box(g,0x9d6b46,x,.55,.72,.86,.11,.92)
 for(const s of [-1,0,1])ball(g,s?0x435f34:0x668340,x+s*.23,.79+(s?0:.19),.72,.34,.38,.38)
 for(let i=0;i<6;i++)ball(g,i%2?0xffb942:0xcd4935,x+.32*cos(i),1+.078*sin(i*3),.72+.34*sin(i),.086)
}

export function shops(p,id,h,floors,facade,solid){
 const anchor=id==='478636052',rink=id==='97047590',school=id==='639167198'
 const civic=school||rink||id==='236504981'||id==='671340157'
 const plaza=id==='949763828'||id==='396886931'
 const signs=storefronts[id]
 for(const i of new Set(signs.map(row=>row[0]))){
  const g=facade(p,i),w=g.width
  const top=Math.min(rink?4.46:anchor?3.24:3.16,h-1.01)
  const n=Math.max(1,Math.round(w/7.6)),step=w/n
  const row=signs.filter(s=>s[0]===i)
  // Keep bays at a humane scale and draw a continuous masonry plinth.
  box(g,0x6d5041,0,.39,.13,w,.73,.29)
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*step
   if(id==='478636041'&&Math.abs(x)<9)continue
   const near=row.find(([,u,b])=>Math.abs(x-u)<b*.65)
   const type=civic?2:near&&/Market|Furniture|Rite|Supply|Speedway|Trim|Cleaners|Nails|Dollar/.test(near[3])?1:0
   curtain(g,x,step-.51,top,type)
  }
  for(let j=0;j<=n;j++){
   const x=(w-.37)*(j/n-.5)
   box(g,civic?0x6b7986:0x884e38,x,top/2,.135,.38,top,.36)
   box(g,stone,x,.47,.19,.55,.92,.43)
   box(g,cream,x,.97,.205,.6,.11,.46)
   box(g,stone,x,top-.19,.17,.57,.23,.51)
  }
  box(g,ink,0,top+.025,.18,w,.17,.53)
  if(floors>1)box(g,cream,0,4.55,.16,w,.27,.45)
  if(plaza||civic){
   const depth=plaza?2.4:1.72
   solid(g,plaza?0x755448:ink,0,top-.1,depth/2,w,.22,depth)
   box(g,plaza?stone:0x336296,0,top-.06,depth,w,.35,.23)
   box(g,cream,0,top+.1,depth+.08,w,.065,.14)
   for(let j=0;j<n;j++)box(g,0xffe6b8,(j+.5-n/2)*step,top-.222,depth*.63,1.44,.037,.29)
  }
  for(const [,offset,width,label,color] of row){
   if(label==='AMC'){cinema(g,offset,width,solid);continue}
   const height=anchor?1.96:rink?1.63:Math.min(1.01,h-top-.24)
   const y=top+.19+height/2
   const font=anchor||/Tavern|Forno|Cafe|John|Taco|Del/i.test(label)?1:label.length%3===0?2:0
   sign(g,offset,y,.5,width,height,label,color,font)
   if(!plaza&&!civic&&top>2.72)shade(g,offset,width,top,color,anchor||font===1)
   if(anchor){
    for(const s of [-1,1])anchorEmblem(g,s*9.29,y)
    for(const s of [-1,1])shrub(g,s*8.71,solid)
   }
   if(width>6){
    for(const s of [-1,1]){
     const a=offset+s*width*.36
     pole(g,ink,[a,y+.31,.48],[a,y+.31,.94],.041)
     tube(g,ink,a,y+.23,.94,.177,.16,.065)
     tube(g,0xffe4b6,a,y+.15,.94,.152,.045)
    }
   }
  }
 }
}

// Pump cabinets line up with the canopy supports, so the driving aisles
// remain open. Only mapped fuel canopies receive this treatment.
const fuel={
 '639156645':['Mobil',0x23468d,0xd7352e],
 '396886939':['Speedway',0xb11c2f,0xf49937],
 '396886940':['Crosby’s',0x19593d,0xf7be3e],
 '724020369':['Sunoco',0x214a8a,0xf6ce43]
}
export function fuelStation(g,w,d,base,id,solid){
 if(!fuel[id])return false
 const [name,color,accent]=fuel[id]
 for(const s of [-1,1]){
  const face=group(g,0,0,s*d/2);face.rotation.y=s===-1?Math.PI:0
  box(face,color,0,base+.208,.02,w+.07,.84,.18)
  box(face,accent,0,base-.04,.12,w+.07,.12,.029)
  box(face,cream,0,base-.19,.12,w+.07,.1,.03)
  box(g,color,s*w/2,base+.208,0,.11,.84,d+.12)
  panel(face,lettering(name,color,2),0,base+.31,.139,4.33,.67)
 }
 const rows=d>10?2:1,n=w>21?3:2
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const x=(i-(n-1)*.5)*w/(n+.18),z=(j-(rows-1)*.5)*d*.48
  const pump=group(g,x,0,z)
  solid(pump,0x9ca5a7,0,base/2,0,.48,base,.46)
  solid(pump,stone,0,.094,0,3.25,.18,1.1)
  solid(pump,color,0,.92,0,1.35,1.64,.72)
  box(pump,cream,0,1.57,0,1.3,.94,.77)
  box(pump,color,0,2.12,0,1.51,.21,.9)
  box(pump,accent,0,2.02,0,1.52,.068,.92)
  for(const s of [-1,1]){
   box(pump,ink,0,1.59,s*.407,.86,.61,.053)
   box(pump,0x91ccc2,0,1.73,s*.446,.63,.18,.022)
   for(let i=-1;i<=1;i++)box(pump,accent,.23*i,1.39,s*.446,.165,.124,.018)
   tube(pump,0xe5b342,s*1.29,.57,0,.097,1.14)
   box(pump,0xf9eecf,0,base-.057,s*1.4,1.4,.08,.56)
   pole(pump,ink,[s*.66,1.93,0],[s*.93,.56,.05],.05)
   pole(pump,ink,[s*.93,.56,.05],[s*.64,1.15,.27],.046)
  }
 }
 if(id==='396886939'){
  // OSM advertising=totem, Maple Road. No live fuel prices.
  const pylon=group(world,-1598.43,0,1055.77)
  pylon.rotation.y=.52
  solid(pylon,0x77483d,0,.55,0,3.47,1.1,1.31)
  solid(pylon,ink,0,3.46,0,2.86,5.16,.77)
  for(const s of [-1,1]){
   const face=group(pylon,0,0,s*.42);face.rotation.y=s<0?Math.PI:0
   sign(face,0,5.58,.19,3.75,1.29,name,color,2)
   sign(face,0,4.12,.068,2.66,.7,'FUEL',ink)
   sign(face,0,3.09,.068,2.66,.7,'MARKET',ink)
   sign(face,0,2.06,.068,2.66,.7,'COFFEE',ink)
  }
 }
 return true
}

const landmarks={
 '94190814':[23,'Marriott',0x742538,1],
 '379491687':[9,'DoubleTree',0x654938,1],
 '724020356':[18,'100  CORPORATE  PARKWAY',0x213d4e,0],
 '379491651':[1,'Candlewood Suites',0x224779,1],
 '379491827':[0,'Comfort Inn',0x275486,1],
 '1069708793':[8,'Staybridge Suites',0x604534,1],
 '1070041768':[7,'Fairfield Inn & Suites',0x284867,1],
 '1080377255':[10,'Hampton Inn',0x224375,1],
 '122348842':[2,'Red Roof',0xa6242e,1],
 '639157489':[1,'AUDUBON CENTER',0x415763,0],
 '591265971':[0,'CROFTS HALL',0x15518c,0],
 '639157541':[15,'NEWMAN CENTER',0x4c423d,0],
 '639809227':[0,'BAIRD RESEARCH PARK',0x2a4a69,0],
 '591219246':[0,'JOHN BEANE CENTER',0x15518c,0],
 '669542502':[1,'Sweet Home Federal Credit Union',0x304c69,0]
}
const hotelIds=new Set(['94190814','379491687','379491651','379491827','1069708793','1070041768','1080377255','122348840','122348842'])
const upper={'94190814':28.31,'379491687':11.14,'724020356':19.97}
const officeIds=new Set(['639157489','724020356','724020357','724020358','724020360','724020355'])

// Attach all setbacks and projecting courses to their own surveyed wing.
export function architecture(p,id,base,top,floors,facade){
 const hotel=hotelIds.has(id),office=officeIds.has(id)
 const exchange=id==='478636033'||id==='478636034'
 const industrial=id==='236504980'||id==='591244389'||id==='1561712500'
 if(!hotel&&!office&&!exchange&&!industrial&&!landmarks[id])return
 const start=exchange?4.6:base,levels=exchange?floors-1:floors
 const h=top-start
 const ledge=hotel?0xf0e5cc:office?0xaebcbb:0xdbcbb7
 for(let i=0;i<p.length;i++){
  const g=facade(p,i),w=g.width
  if(w<2.7)continue
  if(industrial&&w>9){
   const count=Math.round(w/8)
   for(let j=0;j<count;j++){
    const x=w*((j+.5)/count-.5),a=w/count-.91
    box(g,0x3c484b,x,start+h*.54,.065,a,h*.61,.21)
    for(let l=0;l<8;l++)box(g,0x8c9997,x,start+h*(.264+l*.079),.215,a,.11,.22).rotation.x=.29
    box(g,cream,x,start+h*.223,.175,a+.15,.19,.41)
   }
   continue
  }
  if((hotel||exchange||office)&&w>3.9&&h>2.45){
   const n=Math.max(1,Math.round(w/3.52))
   const pitch=w/n
   box(g,ledge,0,top-.107,.06,w+.09,.23,.39)
   box(g,0x554943,0,top-.285,.099,w,.105,.24)
   for(let j=0;j<=n;j++){
    const x=(w-.22)*(j/n-.5)
    if(hotel||office||j%3===0)box(g,office?ink:ledge,x,start+h/2,.11,.19,h-.21,.29)
    if(j===n)continue
    if(hotel&&pitch>2.5){
     const center=pitch*(j+.5-n/2)
     for(let level=0;level<levels;level++){
      const y=start+h*(level+.229)/levels
      box(g,ledge,center,y,.11,pitch*.62,.147,.32)
     }
    }
   }
   for(let j=1;j<levels;j++){
    const y=start+h*j/levels
    box(g,office?ink:0x88674e,0,y-.155,.11,w,.119,.255)
    if(base)box(g,ledge,0,y,.14,w,.175,.32)
   }
   if(office){
    for(const s of [-1,1])box(g,ledge,s*(w*.5-.16),start+h/2,.185,.33,h,.42)
   }
  }
 }
 const landmark=landmarks[id]
 if(!landmark||(upper[id]?top!==upper[id]:base!==0))return true
 const [i,label,color,style]=landmark
 const g=facade(p,i)
 const size=Math.min(g.width-.97,Math.max(8,label.length*.84))
 if(size<4.5)return true
 const height=Math.min(size*.169,top>15?1.8:top>8?1.38:.81)
 sign(g,0,top-height*.5-.32,.47,size,height,label,color,style)
 return true
}

export {sign,curtain,shade}
