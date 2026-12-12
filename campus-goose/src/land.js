import {T,scene,world,box,mesh,group,ball,canvasMat,rand,sin,cos,TAU,clamp,hypot} from './kit'
import data from './north.json'
export {data}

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
export const limits=[-807,-1140,766,259]
export const places=[
 ['Student Union',-103,-134],['The Commons',3,-202],['Lake LaSalle',242,-436],['Baird Point',289,-340],
 ['Center for the Arts',171,-110],['Slee Hall',81,-50],['Clemens Hall',0,-46],['Baird Hall',39,-6],['Broadview Arena',308,-19],
 ['Capen Hall',-373,-100],['Knox Hall',-234,-115],['Davis Hall',-182,-310],['Furnas Hall',-169,-215],['Lockwood Library',-87,-28],
 ['O’Brian Hall',-248,-44],['Baldy Hall',-164,-43],['Bell Hall',-170,-170],['Capen–Norton',-297,-111],['Talbert Hall',-427,-84],
 ['Bookstore',25,-307],['Ellicott Complex',0,-962],['Greiner Hall',0,-712],['South Lake Village',497,-354],['Broadview Stadium',607,107],
 ['Bonner Hall',-252,-170],['Jarvis Hall',-167,-255],['Ketter Hall',-263,-266],['Jacobs',-157,49],['Park Hall',-247,29],['Fronczak',-479,-139],['Cooke',-535,1],['Hochstetter',-462,1],['Natural Sciences',-554,-82],['Governors',-786,-238],
 ['Evans Quadrangle',-116,-899],['Fargo Quadrangle',-34,-840],['Wilkeson Quadrangle',103,-996],['Red Jacket Quadrangle',-124,-988],['Richmond Quadrangle',-50,-1066],['Spaulding Quadrangle',60,-1071]
]
// Arrival point and camera bearing. The map can take the player directly to each viewpoint.
export const stops=[
 ['Student Union',-28,-159,1.84],['Baird Point',282,-305,-.097],['Center for the Arts',149,-16,-.159],
 ['The Spine',-141,-83,1.57],['Furnas Hall',-215,-169,-.84],['Capen Hall',-343,-30,.47],
 ['Lake LaSalle',116,-181,-.81],['The Commons',6,-264,Math.PI],
 ['Davis Hall',-192,-357,Math.PI-.45],['Ellicott Complex',6,-920,.78],['Broadview Arena',198,-6,-1.57],['Broadview Stadium',610,139,0]
]
export const feathers=[[-44,-154.65],[111,-174],[283,-314],[156,-45],[-172,-83],[-368,-47],[-213,-194],[7,-218],[191,-273],[-187,-352],[224,-9],[-29,-82]]
export function bounds(p){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const [x,z] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)}
 return {x:(l+r)/2,z:(t+b)/2,w:r-l,d:b-t}
}
export function barrier(x,z,w,d,h=6){walls.push({x,z,w,d,h,base:0})}
export function footprint(p,h,base=0,holes=[]){walls.push({...bounds(p),p,h,base,holes})}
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
 for(const b of obstacles){
  if(Math.abs(x-b.x)>b.w*.5+pad||Math.abs(z-b.z)>b.d*.5+pad||y>b.h+pad||y+pad<b.base)continue
  if(b.holes?.some(loop=>inside(x,z,loop)&&edgeDist(x,z,loop)>pad))continue
  if(!b.p||inside(x,z,b.p)||edgeDist(x,z,b.p)<pad)return true
 }
 return false
}
const lakes=data.lake.map(p=>({...bounds(p[0]),p}))
export function shore(x,z){
 for(const {x:a,z:b,w,d,p} of lakes){
  if(Math.abs(a-x)>w/2+4||Math.abs(b-z)>d/2+4)continue
  let dist=1e5,wet=false
  for(const loop of p){
   dist=Math.min(dist,edgeDist(x,z,loop))
   if(inside(x,z,loop))wet=!wet
  }
  return wet?-dist:dist
 }
 return 50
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
 const lawn=tile('grass',9,'#8da950')
 surface([[[-1450,-1680],[1440,-1680],[1440,940],[-1450,940]],...data.lake.map(l=>l[0])],lawn,0)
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
 const mats={lots:tile('lots',6,'#868688'),roads:tile('roads',5,'#696b70'),paving:tile('paving',7.6,'#d4c9b8')}
 for(const [k,y] of [['lots',.006],['roads',.014],['paving',.022]]){
  mats[k].polygonOffset=true;mats[k].polygonOffsetFactor=k==='paving'?-3:k==='roads'?-2:-1
  for(const p of data[k])surface(p,mats[k],y)
 }
 for(const line of data.lines)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i]
  box(world,0xedd481,(x+u)/2,.019,(z+v)/2,.115,.006,hypot(u-x,v-z)).rotation.y=Math.atan2(u-x,v-z)
 }
 for(const [x,z,a] of [[-54,-172,-.73],[-32,-82,0],[-32,-43,0],[-32,13,0],[-89,-194,1.55]]){
  const g=group(world,x,.023,z);g.rotation.y=-a
  for(let i=-5;i<=5;i++)box(g,0xf0ebdb,i*.86,0,0,.43,.006,3.5)
 }
 // Sidewalk edges, paving around the entrance and the Commons courtyard
 const walk=tile('paving',5.8,'#d8ccba')
 walk.polygonOffset=true;walk.polygonOffsetFactor=-3
 for(const p of [[[-3,-254],[14,-254],[14,-204],[-3,-204]],[[-49,-163],[-44,-154.65],[-66,-144],[-71,-149]]])surface([p],walk,.023)
 for(const [a,b,x,z] of [[-58,-169,-47,-159],[-47,-159,-40,-148],[-40,-148,-37,-136],[-37,-136,-37,-88],[-26,-134,-26,-93],[-27,-134,-30,-147],[-30,-147,-36,-158],[-36,-158,-48,-171]]){
  const u=x-a,v=z-b
  box(world,0xbebcb1,a+u/2,.051,b+v/2,.28,.115,hypot(u,v)).rotation.y=Math.atan2(u,v)
 }
 return {sky,clouds}
}
