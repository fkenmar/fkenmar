import passage from './passage.json'
import {T,scene,world,box,mesh,group,ball,canvasMat,rand,sin,cos,TAU,clamp,hypot} from './kit'
import {groundLight} from './ground-light'
import {bays} from './streetscape.json'
import north from './north.json'
import amherst from './amherst.json'
export const data={...north,parking:amherst.parking,stands:amherst.stands,fields:amherst.fields,golf:amherst.golf}
for(const key of ['structures','lake','lines','roads','lots','paving','trees','woods','lamps','seats']){
 data[key]=north[key].concat(amherst[key])
}

data.roads.push([passage.road])

// Norton joins Capen at the northeast corner and partway along its east wall.
// Use the same perimeter for the map, the exterior shell and collisions.
// The original survey rings remain available for checking the join.
const norton=data.structures.find(([name])=>name==='Norton Hall')[3]
export const structures=data.structures.flatMap(row=>{
 const [name,levels,bridge,p,id]=row
 if(name==='Norton Hall')return []
 if(name!=='Capen Hall')return [row]
 const perimeter=[p[0],p[1],...norton.slice(0,-1),p[2],p[3]]
 return [[name,levels,bridge,perimeter,id]]
})

export const time={value:0}
export const walls=[]
import {limits,stops,campusCount} from './spots'
export {limits,stops}
export const places=[
 ['Student Union',-103,-134],['The Commons',3,-202],['Lake LaSalle',242,-436],['Baird Point',289,-340],
 ['Center for the Arts',171,-110],['Slee Hall',81,-50],['Clemens Hall',0,-46],['Baird Hall',39,-6],['Broadview Arena',308,-19],
 ['Capen Hall',-373,-100],['Knox Hall',-234,-115],['Davis Hall',-182,-310],['Furnas Hall',-169,-215],['Lockwood Library',-87,-28],
 ['O’Brian Hall',-248,-44],['Baldy Hall',-164,-43],['Bell Hall',-170,-170],['Capen–Norton',-297,-111],['Talbert Hall',-427,-84],
 ['Bookstore',25,-307],['Ellicott Complex',0,-962],['Greiner Hall',0,-712],['South Lake Village',497,-354],['Broadview Stadium',607,107],
 ['Bonner Hall',-252,-170],['Jarvis Hall',-167,-255],['Ketter Hall',-263,-266],['Jacobs',-157,49],['Park Hall',-247,29],['Fronczak',-479,-139],['Cooke',-535,1],['Hochstetter',-462,1],['Natural Sciences',-554,-82],['Governors',-786,-238],
 ['Evans Quadrangle',-116,-899],['Fargo Quadrangle',-34,-840],['Wilkeson Quadrangle',103,-996],['Red Jacket Quadrangle',-124,-988],['Richmond Quadrangle',-50,-1066],['Spaulding Quadrangle',60,-1071],
 ...stops.slice(campusCount).map(([label,x,z])=>[label,x,z]),
 ['Flint Village',-355,316],['Hadley Village',-859,154],['Flickinger Court',-1284,-598],
 ['Crofts Hall',-836,556],['Center for Tomorrow',-644,871],['Creekside Village',-517,-1221],
 ['Air Buffalo',-1170,409],['Alix Rice Peace Park',216,429],['Audubon Golf Course',1130,635],
 ['Ellicott Creek Trailway',1185,44],['Buffalo Marriott',-646,1270],['UB Buffalo',167.43,-5.52]
]
export const feathers=[[-44,-154.65],[111,-174],[283,-314],[156,-45],[-172,-83],[-368,-47],[-213,-194],[7,-218],[191,-273],[-187,-352],[224,-9],[-29,-82]]
export function bounds(p){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const [x,z] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)}
 return {x:(l+r)/2,z:(t+b)/2,w:r-l,d:b-t}
}
// A camera probe runs many times per frame. Keep it local as the region grows.
const cells=new Map()
function register(b){
 walls.push(b)
 const i=Math.floor((b.x-b.w/2)/40),j=Math.floor((b.z-b.d/2)/40)
 for(let a=i;a<=Math.floor((b.x+b.w/2)/40);a++)for(let k=j;k<=Math.floor((b.z+b.d/2)/40);k++){
  const key=a*1000+k
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(b)
 }
}
export function barrier(x,z,w,d,h=6){register({x,z,w,d,h,base:0})}
export function footprint(p,h,base=0,holes=[]){register({...bounds(p),p,h,base,holes})}
export function inside(x,z,p){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[j],[u,v]=p[i]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit
 }
 return hit
}
export function edgeDist(x,z,p){
 let d=1e8
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[j][0],b=p[j][1],u=p[i][0]-a,v=p[i][1]-b
  const k=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
  d=Math.min(d,(x-a-u*k)**2+(z-b-v*k)**2)
 }
 return Math.sqrt(d)
}
export function blocked(x,z,y=0,pad=.62,obstacles=walls){
 if(obstacles===walls){
  for(let a=Math.floor((x-pad)/40);a<=Math.floor((x+pad)/40);a++){
   for(let k=Math.floor((z-pad)/40);k<=Math.floor((z+pad)/40);k++){
    const local=cells.get(a*1000+k)
    if(local&&blocked(x,z,y,pad,local))return true
   }
  }
  return false
 }
 for(const b of obstacles){
  if(Math.abs(x-b.x)>b.w*.5+pad||Math.abs(z-b.z)>b.d*.5+pad||y>b.h+pad||y+pad<b.base)continue
  if(b.holes?.some(loop=>inside(x,z,loop)&&edgeDist(x,z,loop)>pad))continue
  if(!b.p||inside(x,z,b.p)||edgeDist(x,z,b.p)<pad)return true
 }
 return false
}
const lakes=data.lake.map((p,i)=>({...bounds(p[0]),p,name:amherst.waters[i-north.lake.length]??'Lake LaSalle'}))
export function shore(x,z,label=false){
 let closest=50
 for(const {x:a,z:b,w,d,p,name} of lakes){
  if(Math.abs(a-x)>w/2+4||Math.abs(b-z)>d/2+4)continue
  let dist=1e5,wet=false
  for(const loop of p){
   if(!label)dist=Math.min(dist,edgeDist(x,z,loop))
   if(inside(x,z,loop))wet=!wet
  }
  if(wet)return label?name:-dist
  closest=Math.min(closest,dist)
 }
 return label?null:closest
}
function tile(kind,width,base){
 const m=canvasMat(512,512,c=>{
  c.fillStyle=base;c.fillRect(0,0,512,512)
  if(kind==='paving'){
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    c.fillStyle='rgba(85,75,66,'+rand(0,.06)+')';c.fillRect(i*128,j*128,128,128)
    c.strokeStyle='#857d7259';c.lineWidth=.85;c.strokeRect(i*128,j*128,128,128)
    c.strokeStyle='#ffffef49';c.lineWidth=.45;c.strokeRect(i*128+1,j*128+1,126,126)
   }
  }
  if(kind==='roads'||kind==='lots'){
   for(let i=0;i<6;i++){
    c.fillStyle='rgba(47,44,40,.03)'
    c.fillRect(0,i*86,512,18+i*7)
   }
  }
  const lawn=kind==='grass'
  for(let i=0;i<34000;i++){
   c.fillStyle=i%2?'rgba(255,244,211,'+(lawn?.13:.107)+')':'rgba(36,25,14,.095)'
   c.fillRect(rand(0,512),rand(0,512),rand(.5,lawn?3:2),rand(.6,lawn?6:2))
  }
 },true)
 m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.repeat.set(1/width,1/width)
 m.map.anisotropy=4;m.transparent=false;m.depthWrite=true
 return m
}
export function shape(loops){
 const [outer,...holes]=loops.map(r=>r.map(([x,z])=>new T.Vector2(x,-z)))
 const s=new T.Shape(outer);s.holes=holes.map(p=>new T.Path(p))
 return s
}
export function surface(p,mat,y){
 const o=mesh(scene,new T.ShapeGeometry(shape(p)),mat,0,y,0)
 o.rotation.x=-Math.PI/2;return o
}
export function terrain(){
 const sky=new T.Mesh(new T.SphereGeometry(960,40,22),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 v;
 void main(){
 vec3 d=normalize(v);
 vec3 c=mix(vec3(1.,.944,.796),vec3(.21,.7,.995),smoothstep(-.09,.39,d.y));
 c=mix(c,vec3(.08,.43,.94),smoothstep(.22,1.,d.y));
 c+=vec3(.25,.195,.1)*pow(max(0.,dot(d,normalize(vec3(-.7,.38,-.85)))),8.);
 gl_FragColor=vec4(c,1.);
 }`}))
 scene.add(sky)
 const clouds=group(scene)
 clouds.scale.setScalar(4)
 const cloud=new T.MeshBasicMaterial({color:0xfffcf0,fog:false})
 for(let i=0;i<26;i++){
  const a=i*TAU/26,h=rand(15,57),g=group(clouds,cos(a)*170,h,sin(a)*170)
  g.rotation.y=-a+Math.PI/2
  for(let j=-3;j<=3;j++){
   let r=rand(5,12)*(1-Math.abs(j)*.19)
   ball(g,cloud,j*6,r*.29,rand(-1,1),r*1.6,r*.92,r,0)
  }
 }
 const ao=groundLight(structures,data.trees,data.stands,bays)
 const lawn=tile('grass',10.8,'#80a25b')
 lawn.aoMap=ao
 // Broad changes in lawn colour stop the small grass tile repeating at altitude.
 lawn.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 lawnUV = vMapUv;
   float hue = sin(lawnUV.y*.97 + sin(lawnUV.x*.8))*cos(.6*lawnUV.x-lawnUV.y*.7);
   float mow = smoothstep(-.3,.3,sin(lawnUV.y*6.283));
   diffuseColor.rgb *= vec3(.97,1.,.93)+hue*vec3(.155,.093,.038)+mow*.054;
  `)
 }
 const [left,top,right,bottom]=limits
 surface([[[left-900,top-900],[right+900,top-900],[right+900,bottom+900],[left-900,bottom+900]],...data.lake.map(l=>l[0])],lawn,0)
 const water=new T.ShaderMaterial({uniforms:{time},vertexShader:`
 varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`
 varying vec3 p;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(46.139,81.31)))*3235.73);}
 void main(){
 float dist=distance(cameraPosition,p);
 vec2 uv=p.xz;
 float wave=sin(uv.y*6.+time+cos(uv.x*2.+time))+sin(uv.x*1.67-uv.y*4.7+time);
 vec3 col=mix(vec3(.074,.41,.52),vec3(.365,.642,.78),smoothstep(1.,38.,dist+wave*2.));
 col=mix(col,vec3(.671,.804,.87),smoothstep(25.,345.,dist));
 vec2 a=uv*vec2(1.,6.)+vec2(time*.21,sin(uv.x*2.+time)*.34);
 vec2 b=fract(a)-.5;
 col+=.045*wave+.61*step(abs(b.x)+abs(b.y)*2.1,.34)*smoothstep(.926,1.,hash(floor(a)));
 gl_FragColor=vec4(col,1.);
 }`})
 for(const p of data.lake){
  surface(p,water,-.245)
  for(const [i,r] of p.entries()){
   if(i)surface([r],lawn,0)
   const bank=new T.ExtrudeGeometry(shape([r]),{depth:.3,bevelEnabled:false})
   const o=mesh(scene,bank,0x86714f,0,0,0);o.rotation.x=-Math.PI/2
   // Keep only the vertical shoreline, leaving the water open.
   const side=bank.groups[1];bank.setDrawRange(side.start,side.count);o.material.side=T.DoubleSide
  }
 }
 const mats={lots:tile('lots',6,'#868688'),roads:tile('roads',5,'#626569'),paving:tile('paving',7.6,'#d2c9bb')}
 for(const [k,y] of [['lots',.006],['roads',.014],['paving',.022]]){
  mats[k].aoMap=ao
  mats[k].polygonOffset=true;mats[k].polygonOffsetFactor=k==='paving'?-3:k==='roads'?-2:-1
  for(const p of data[k])surface(p,mats[k],y)
 }
 for(const line of data.lines)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i]
  box(world,0xedd481,(x+u)/2,.019,(z+v)/2,.115,.006,hypot(u-x,v-z)).rotation.y=Math.atan2(u-x,v-z)
 }
 // Sidewalk edges, paving around the entrance and the Commons courtyard
 const walk=tile('paving',5.8,'#d8ccba')
 walk.aoMap=ao
 walk.polygonOffset=true;walk.polygonOffsetFactor=-3
 for(const p of [[[-3,-254],[14,-254],[14,-204],[-3,-204]],[[-49,-163],[-44,-154.65],[-66,-144],[-71,-149]]])surface([p],walk,.023)
 return {sky,clouds}
}
