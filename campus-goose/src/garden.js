import {T,scene,world,group,ball,tube,pole,mesh,box,pick,rand,TAU,cos,sin,abs,hypot,batch} from './kit'
import {data,barrier,shore,inside,bounds,nearFootprint} from './land'
import {bench,lamp} from './campus'
const foliage=[
 [0xa44319,0xd86017,0xed821c,0xf69a28],
 [0x9c381b,0xbb4318,0xe96724,0xfb8a21],
 [0xbf7817,0xe6a318,0xf1bb21,0xfdd842],
 [0x638039,0x829432,0x96a535,0xc3c943],
 [0x882828,0xa92a21,0xcd3a1c,0xe35a23],
 [0x375d37,0x4c7134,0x628438,0x7b9b43]
]
const bark=0x614332
const crown=new T.IcosahedronGeometry(1)
function prototype(k,far){
 const g=new T.Group(),c=foliage[k]
 tube(g,bark,0,2.51,0,.27,5.04,.13,far?5:7)
 if(far){
  // Give the horizon the same layered crowns as the nearby foliage.
  mesh(g,crown,c[1],-1.1,5.92,.5,3.06,2.8,3.44)
  mesh(g,crown,c[2],1.34,6.41,-.42,2.97,2.89,3.37)
  mesh(g,crown,c[3],-.21,8.28,-.08,2.74,2.22,2.64)
 }
 else{
  for(let i=0;i<9;i++){
   const a=i*2.4,u=cos(a),v=sin(a),h=rand(4.5,5.91)+i*.24
   pole(g,bark,[0,h*.49,0],[2.07*u,h-.5,2.07*v],.148,.059,5)
   ball(g,c[1+i%2],u*1.83,h,v*1.83,1.84,1.71,1.78)
   for(let j=0;j<3;j++)ball(g,c[(i+j)%3+1],u*2.44+rand(-1,1),h+rand(-1.08,1.31),v*2.44+rand(-1,1),1.04,.84,1.08)
  }
  ball(g,c[3],0,8.33,0,2.52,2.13,2.42,1)
 }
 batch(g)
 return g.children[0].geometry
}
const leafShape=new T.Shape()
;[[0,-1],[.095,-.42],[.6,-.44],[.5,-.27],[1,.12],[.74,.2],[.84,.53],[.34,.32],[.42,.84],[.2,.65],[0,1.2],[-.2,.65],[-.42,.84],[-.34,.32],[-.84,.53],[-.74,.2],[-1,.12],[-.5,-.27],[-.6,-.44],[-.095,-.42],[0,-1]].forEach(([x,y],i)=>i?leafShape.lineTo(x,y):leafShape.moveTo(x,y))
const leafGeo=new T.ShapeGeometry(leafShape)
const fall=[0xffb20b,0xf36a16,0xf09213,0xffcc25,0xdf4112]
// Bake small clusters of leaves once. Each tip shares light and shade with
// its neighbours. Wrapped copies prevent seams between the repeating tiles.
function leafTexture(){
 const canvas=document.createElement('canvas')
 const w=canvas.width=canvas.height=512,c=canvas.getContext('2d')
 let seed=481
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 c.fillStyle='#929292';c.fillRect(0,0,w,w)
 for(let i=0;i<940;i++){
  const x=w*next(),y=w*next(),light=next(),angle=next()*TAU
  for(let j=0;j<12;j++){
   const t=j/11,size=4+next()*9,a=angle+1.27*(j%2?1:-1)+next()*.6
   const dx=x+cos(angle)*37*t+next()*7,dz=y+sin(angle)*37*t+next()*7
   const lum=Math.round(78+light*85+t*51+next()*55)
   for(const u of [dx,dx<w/2?dx+w:dx-w])for(const v of [dz,dz<w/2?dz+w:dz-w]){
    if(u<-15||v<-15||u>w+15||v>w+15)continue
    c.setTransform(cos(a),sin(a),-sin(a),cos(a),u,v)
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(size*.24,-size*.57,size,0)
    c.quadraticCurveTo(size*.56,size*.44,0,0)
    c.fillStyle='rgb('+lum+','+lum+','+lum+')';c.fill()
    c.strokeStyle='#17151139';c.lineWidth=.92;c.stroke()
   }
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
export function garden(){
 const leafMap=leafTexture(),wind={value:0}
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 // Fade the whole tree when its crown blocks the flight camera, avoiding
 // a sliced trunk. Keep the shadow pass and physical trees unchanged.
 mat.onBeforeCompile=shader=>{
  const varying='varying float obstruction; varying vec3 treePoint; varying float leafMask;\n'
  shader.uniforms.leafMap={value:leafMap}
  shader.uniforms.wind=wind
  shader.vertexShader=varying+'uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   treePoint=position;
   // The brown trunk is the only dark vertex colour in this model.
   leafMask=step(.175,max(color.r,color.g));
   float breeze=sin(wind*1.23+instanceMatrix[3].z*.51+position.y*.42);
   transformed.x+=leafMask*(breeze+.3*sin(wind*3.+position.z))*.016*max(0.,position.y-3.);
   vec3 crown=(modelViewMatrix*instanceMatrix*vec4(0.,6.35,0.,1.)).xyz;
   crown.z+=clamp(-crown.z,0.,6.8);
   float scaleX=length(instanceMatrix[0].xyz);
   obstruction=smoothstep(2.3,3.7,cameraPosition.y)*
    (1.-smoothstep(4.3,5.2,length(crown)/scaleX));
  `)
  shader.fragmentShader=varying+'uniform sampler2D leafMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uvTree=vec2(treePoint.x+.67*treePoint.z,treePoint.y-.42*treePoint.z);
   float lightTree=texture2D(leafMap,uvTree*.28).r;
   float canopy=texture2D(leafMap,(treePoint.zy-treePoint.xx*.33)*.097).r;
   float tint=(lightTree*1.27+canopy*.65)*(.66+.55*smoothstep(2.9,9.5,treePoint.y));
   diffuseColor.rgb*=mix(1.,tint,leafMask);
  `).replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if (obstruction > 0. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) < obstruction) discard;
  `)
 }
 const dummy=new T.Object3D()
 // Leave a clear envelope around façades and skybridges. Do not let
 // neighbouring trees shrink one another as their trunk colliders are added.
 const props=data.trees.map(([x,z],i)=>{
  const k=pick([0,1,2,2,2,3,4,5,5,3,5])
  let s=rand(.74,1.42)*(x>-6&&x<24&&z<-206&&z>-255?.58:1)
  while(s>.45&&nearFootprint(x,z,5*s,s*3.8))s*=.79
  dummy.position.set(x,0,z);dummy.rotation.y=rand(0,TAU);dummy.scale.set(s,s*rand(.91,1.27),s);dummy.updateMatrix()
  if(s>.45)barrier(x,z,.45*s,.45*s,4.55*s)
  return {x,z,k,s,matrix:dummy.matrix.clone()}
 }).filter(t=>t.s>.45)
 // Fill mapped woodlands with representative tree stands. Keep individual surveyed trees separate.
 for(const [outer,...holes] of data.woods){
  const {x,z,w,d}=bounds(outer)
  for(let a=x-w/2;a<x+w/2;a+=17)for(let b=z-d/2;b<z+d/2;b+=17){
   const u=a+4*sin(a+b),v=b+4*cos(b-a)
   if(!inside(u,v,outer)||holes.some(loop=>inside(u,v,loop)))continue
   dummy.position.set(u,0,v);dummy.scale.set(2.8,1.76+.33*cos(b),2.8);dummy.updateMatrix()
   props.push({x:u,z:v,s:1.65,k:Math.abs(Math.floor(b))%3?5:3,matrix:dummy.matrix.clone(),wood:true})
  }
 }
 // High, irregular LiDAR returns outside the surveyed tree rows.
 for(const [x,z,height] of data.stands){
  const s=Math.min(1.8,height/11)*(.91+.15*cos(z*.87+x))
  const k=Math.floor(Math.abs(x*3))%foliage.length
  dummy.position.set(x,0,z);dummy.rotation.y=x+z
  dummy.scale.set(s,height/10.46,s);dummy.updateMatrix()
  props.push({x,z,s,k,matrix:dummy.matrix.clone()})
  barrier(x,z,.46*s,.46*s,height*.45)
 }
 const counts=foliage.map((_,i)=>props.filter(p=>p.k===i).length)
 const sets=foliage.map((_,i)=>[false,true].map(far=>{
  const mesh=new T.InstancedMesh(prototype(i,far),mat,counts[i])
  mesh.frustumCulled=false;mesh.castShadow=!far;mesh.receiveShadow=!far;scene.add(mesh);return mesh
 }))
 let cx=1e5,cz=1e5
 const foliageUpdate=pos=>{
  if(hypot(pos.x-cx,pos.z-cz)<8)return
  cx=pos.x;cz=pos.z
  for(const pair of sets)for(const m of pair)m.count=0
  for(const {x,z,k,matrix,wood} of props){
   const d=(x-cx)**2+(z-cz)**2
   if(d>480**2)continue
   const m=sets[k][wood||d>61**2?1:0];m.setMatrixAt(m.count++,matrix)
  }
  for(const pair of sets)for(const m of pair)m.instanceMatrix.needsUpdate=true
 }
 for(const [x,z] of data.lamps)lamp(x,z,0,false)
 for(const [x,z] of data.seats)bench(x,z,0)
 for(const [x,z,a] of [[-39,-149,0],[-49,-164,0],[-25,-144,Math.PI],[-25,-108,Math.PI],[-39,-120,0],[-25,-69,Math.PI],[-47,-180,Math.PI],[-69,-183,0],[-93,-180,0],[-56,-87,0],[144,-45,0],[168,-45,Math.PI],[118,-49,0],[204,-44,Math.PI],[173,-11,Math.PI]]){
  lamp(x,z,a,true)
 }
 for(let x=-344;x<-74;x+=24)lamp(x,-78,Math.PI/2,x%3===0)
 for(const [x,z,a] of [[-48,-110,-1.57],[-49,-119,-1.57],[-104,-89,0],[-169,-90,0],[142,-46,0],[169,-47,0],[113,-179,Math.PI],[127,-182,Math.PI],[-15,-215,1.57],[137,-188,Math.PI]])bench(x,z,a)
 for(const ring of data.lake[0]){
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   const n=Math.ceil(hypot(x-u,z-v)/2.7)
   for(let j=0;j<n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n
    const r=rand(.2,1)
    ball(world,0x8b897b,a,-.19,b,r,r*.47,r*.71)
    if(i%3)for(let k=0;k<3;k++)tube(world,0x809144,a+k*.19,.12,b,.071,rand(.44,1.09),0,4).rotation.x=rand(-.39,.39)
   }
  }
 }
 for(const [x,z] of [[-58,-132],[-80,-169],[-52,-109],[-49,-125],[-40,-146],[169,-51],[142,-50],[-11,-211]]){
  for(let j=0;j<12;j++){
   const a=rand(0,TAU),r=rand(.9,2.3)
   ball(world,pick(foliage[5]),x+cos(a)*r,.52,z+r*sin(a),1.16,rand(.68,1.1),1.25)
  }
 }
 const leaves=new T.InstancedMesh(leafGeo,new T.MeshLambertMaterial({side:T.DoubleSide}),74)
 const floorLeaves=new T.InstancedMesh(leafGeo,matForLeaves(),5000)
 function matForLeaves(){return new T.MeshLambertMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4})}
 floorLeaves.frustumCulled=false;floorLeaves.receiveShadow=true;leaves.frustumCulled=false
 scene.add(leaves,floorLeaves)
 const seeds=Array.from({length:leaves.count},(_,i)=>{
  leaves.setColorAt(i,new T.Color(pick(fall)))
  return [rand(0,30),rand(0,30),rand(0,11),rand(.041,.092)]
 })
 let lastX=1e4,lastZ=1e4
 function carpet(pos){
  if(hypot(pos.x-lastX,pos.z-lastZ)<8)return
  lastX=pos.x;lastZ=pos.z
  let n=0
  for(const {x,z,s} of props){
   if((x-lastX)**2+(z-lastZ)**2>33**2)continue
   for(let i=0;i<74&&n<5000;i++){
    const a=x+5.7*s*sin(x*i+z),b=z+5.7*s*sin(z*i+x)
    if(a>60&&b<-173&&shore(a,b)<0)continue
    dummy.position.set(a,.031,b);dummy.scale.setScalar(.055+.049*cos(i*z))
    dummy.rotation.set(-Math.PI/2,0,i*3.42);dummy.updateMatrix()
    floorLeaves.setMatrixAt(n,dummy.matrix);floorLeaves.setColorAt(n++,new T.Color(fall[i%5]))
   }
  }
  floorLeaves.count=n;floorLeaves.instanceMatrix.needsUpdate=true
  if(n)floorLeaves.instanceColor.needsUpdate=true
 }
 return (t,pos)=>{
  wind.value=t
  foliageUpdate(pos);carpet(pos)
  seeds.forEach(([x,z,y,s],i)=>{
   dummy.position.set(x+30*Math.round((pos.x-x)/30)+1.34*sin(t*.7+i),.1+(y+11-t*.79%11)%11,z+30*Math.round((pos.z-z)/30)+cos(t+i))
   dummy.rotation.set(t+i,sin(t*2+i),t*1.4+i)
   dummy.scale.setScalar(s);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix)
  });leaves.instanceMatrix.needsUpdate=true
 }
}
