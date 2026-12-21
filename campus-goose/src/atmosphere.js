import {T, TAU} from './kit'

// A seamless field shared between the cloud deck and lake normals. Bake the
// octaves once, so neither material needs a noise loop or another render pass.
function windField(){
 const n=256, pixels=new Uint8Array(n*n*4)
 let seed=812
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const ease=x=>x*x*(3-2*x)
 function octave(size){
  const field=Float32Array.from({length:size*size},random)
  const a=new Float32Array(n*n)
  for(let y=0;y<n;y++){
   const v=y*size/n,j=Math.floor(v),k=(j+1)%size,t=ease(v-j)
   for(let x=0;x<n;x++){
    const u=x*size/n,i=Math.floor(u),l=(i+1)%size,s=ease(u-i)
    const first=(1-s)*field[j*size+i]+s*field[j*size+l]
    const last=(1-s)*field[k*size+i]+s*field[k*size+l]
    a[y*n+x]=first*(1-t)+last*t
   }
  }
  return a
 }
 const [a,b,c,d,e]=[8,16,32,64,128].map(octave)
 const ripple=i=>d[i]*.72+e[i]*.28
 for(let i=0;i<n*n;i++){
  const x=i%n
  pixels[4*i]=255*(a[i]*.52+b[i]*.29+c[i]*.13+d[i]*.06)
  pixels[4*i+1]=255*(c[i]*.55+d[i]*.29+e[i]*.16)
  pixels[4*i+2]=128+126*(ripple(x===n-1?i-x:i+1)-ripple(x===0?i+n-1:i-1))
  pixels[4*i+3]=128+126*(ripple((i+n)%(n*n))-ripple((i+n*n-n)%(n*n)))
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

const daylight={
 weather:{value:windField()},
 sunlight:{value:new T.Vector3(53,71,33).normalize()},
 evening:{value:0},haze:{value:new T.Vector3(.82,.9,.96)},
 breeze:{value:0}
}
// Both shaders work in display space to match the final fog blend used by
// Three's lit materials. The same sky colors are reflected at the lake.
const skyColors=`
 uniform sampler2D weather;
 uniform vec3 sunlight,haze;
 uniform float evening,breeze;
 vec3 skyColor(vec3 ray){
  float y=max(ray.y,0.);
  float sunSide=max(0.,dot(ray,sunlight));
  vec3 blue=mix(vec3(.19,.57,.85),vec3(.34,.49,.72),evening);
  vec3 zenith=mix(vec3(.08,.32,.61),vec3(.14,.25,.5),evening);
  vec3 tint=mix(blue,zenith,smoothstep(.27,1.,y));
  vec3 sky=mix(haze,tint,1.-exp(-4.4*y));
  float air=smoothstep(-.025,.062,ray.y);
  sky+=vec3(.19,.151,.10)*sunSide*sunSide*sunSide*air;
  sky+=vec3(.36,.109,.036)*evening*exp(-6.5*y)*sunSide*air;
  return sky;
 }
 vec3 sunColor(){return mix(vec3(1.,.986,.925),vec3(1.,.79,.47),evening);}
`

function skyDome(){
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:daylight,
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;
   }`,
  fragmentShader:skyColors+`
   varying vec3 direction;
   void main(){
    vec3 d=normalize(direction);
    float y=max(d.y,0.);
    float toward=max(0.,dot(d,sunlight));
    vec3 sky=skyColor(d);
    vec3 light=sunColor();
    // The two layers shear past one another. Higher, thinner streaks move
    // at a different apparent speed than the broken lower cumulus layer.
    vec2 view=d.xz/(y+.115);
    vec2 wind=vec2(.00115,-.00039)*breeze;
    vec2 high=view*vec2(.041,.122)-wind*.39;
    vec2 curl=texture2D(weather,high*.74).rg-.5;
    float veil=texture2D(weather,high+curl*.066).r;
    sky=mix(sky,light,.34*smoothstep(.50,.81,veil)*smoothstep(.012,.22,y));
    float glow=1.-toward;
    sky+=light*(.16*exp(-glow*10.)+.43*exp(-glow*147.)+.59*exp(-glow*2400.));
    sky=mix(sky,vec3(1.,1.,.964),1.-smoothstep(.000075,.000145,glow));
    vec2 p=.084*view-wind;
    vec2 base=texture2D(weather,p).rg;
    vec2 drift=texture2D(weather,2.7*p-wind*.44).rg;
    float density=.70*base.r+.14*base.g+.10*drift.r+.06*drift.g;
    float cover=smoothstep(.51,.60,density)*smoothstep(.005,.133,y);
    // The sun-facing edge transmits more light than the dense underside.
    vec2 offset=.012*(sunlight.xz-d.xz*sunlight.y/(y+.115));
    float lee=texture2D(weather,p+offset).r;
    float shade=clamp(.54+(base.r-lee)*2.14+(drift.g-.5)*.42-.30*smoothstep(.6,.8,density),0.,1.);
    vec3 low=mix(vec3(.655,.735,.823),vec3(.565,.534,.653),evening);
    vec3 cloud=mix(low,light,shade);
    cloud+=light*(.19+.39*toward*toward)*(1.-smoothstep(.53,.655,density));
    cloud+=light*.23*exp(-glow*24.);
    gl_FragColor=vec4(mix(sky,cloud,cover),1.);
   }`
 })
 const sky=new T.Mesh(new T.SphereGeometry(1,32,16),material)
 sky.frustumCulled=false
 // Let opaque buildings reject hidden sky fragments before shading.
 sky.renderOrder=100
 return sky
}

export function lakeWater(time){
 return new T.ShaderMaterial({
  uniforms:{...daylight,time},
  vertexShader:`
   varying vec3 point;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    point=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:skyColors+`
   varying vec3 point;
   uniform float time;
   void main(){
    vec3 eye=cameraPosition-point;
    float dist=length(eye);
    vec3 v=eye/max(.01,dist);
    vec2 wind=vec2(-.014,.003)*time;
    vec2 uv=point.xz;
    vec4 swell=texture2D(weather,uv*vec2(.034,.014)+wind);
    vec2 chop=texture2D(weather,uv*vec2(.093,.17)-wind.yx*1.83+swell.r*.035).ba;
    vec2 slope=(swell.ba-.5)*.49+(chop-.5)*.29;
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    vec3 ray=reflect(-v,normal);
    float grazing=1.-clamp(dot(v,normal),0.,1.);
    float fresnel=.072+.84*grazing*grazing*grazing;
    vec3 water=mix(vec3(.054,.313,.386),vec3(.18,.496,.55),swell.r);
    water*=mix(vec3(1.),vec3(.91,.78,.88),evening);
    vec3 reflection=skyColor(ray);
    float layer=texture2D(weather,.084*ray.xz/(max(ray.y,0.)+.115)-vec2(.00115,-.00039)*breeze).r;
    reflection=mix(reflection,sunColor(),.51*smoothstep(.54,.76,layer));
    vec3 color=mix(water,reflection,fresnel);
    float shine=1.-max(0.,dot(ray,sunlight));
    color+=sunColor()*(.31*exp(-shine*108.)+1.34*exp(-shine*1050.));
    gl_FragColor=vec4(mix(color,haze,1.-exp(-.0000053*dist*dist)),1.);
   }`
 })
}

// A passing V, independent of the playable geese. Each wing bends at the
// wrist. All the birds share one draw and fly above the tallest campus roofs.
function migration(){
 const positions=[],joints=[]
 function tri(phase,a,b,c){
  for(const [x,y,z,tip=0] of [a,b,c]){
   positions.push(x,y,z)
   joints.push(phase,tip)
  }
 }
 for(let i=0;i<11;i++){
  const side=i%2?1:-1,rank=Math.ceil(i/2)
  const x=rank*side*2.38, z=rank*3.35+(side===1?1.8:0)
  const y=.51*Math.sin(i*1.38)
  const p=(dx,dy,dz,flap)=>[x+dx,y+dy,z+dz,flap]
  const add=(a,b,c)=>tri(i*4.32,a,b,c)
  const beak=p(0,.09,-.88)
  for(const sign of [-1,1]){
   const breast=p(.155*sign,0,-.21),tail=p(.105*sign,.023,.49)
   add(beak,p(.048*sign,0,-.46),p(0,0,.23))
   add(p(0,0,-.42),breast,tail)
   add(p(0,0,-.42),tail,p(0,.023,.49))
   const elbow=p(.57*sign,.072,-.12,.53)
   const rear=p(.62*sign,.06,.17,.6)
   const tip=p(1.13*sign,-.034,.26,1.13)
   add(breast,elbow,rear)
   add(breast,rear,p(.13*sign,0,.23))
   add(elbow,tip,rear)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('joint',new T.Float32BufferAttribute(joints,2))
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{seconds:{value:0},fade:{value:0}},
  vertexShader:`
   attribute vec2 joint;
   uniform float seconds;
   varying float wing;
   void main(){
    vec3 p=position;
    float beat=sin(seconds*14.+joint.x-.62*abs(joint.y));
    float activeWing=smoothstep(-.65,.2,cos(seconds*.97+joint.x*.3));
    p.y+=.12*sin(.9*seconds+joint.x)+joint.y*(beat*.69*activeWing+.08);
    wing=joint.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float wing;
   uniform float fade;
   void main(){gl_FragColor=vec4(mix(vec3(.17,.15,.16),vec3(.31,.27,.25),wing),fade);}`
 })
 const flock=new T.Mesh(geometry,material)
 flock.frustumCulled=false
 flock.rotation.y=2.26
 const dx=-Math.sin(flock.rotation.y),dz=-Math.cos(flock.rotation.y)
 function move(t,camera){
  // Follow a world-space flight path. Wrap only while invisible in haze.
  const span=530
  const wrap=v=>v-span*Math.round(v/span)
  const x=wrap(dx*15*t-camera.position.x)
  const z=wrap(dz*15*t-camera.position.z)
  flock.position.set(camera.position.x+x,73+2*Math.sin(t*.11),camera.position.z+z)
  material.uniforms.seconds.value=t
  const opacity=1-T.MathUtils.smoothstep(Math.hypot(x,z),74,257)
  material.uniforms.fade.value=.92*opacity
  flock.visible=opacity>0
 }
 return {flock,move}
}

export function createAtmosphere(scene){
 const sky=skyDome()
 const {flock,move}=migration()
 const fill=new T.HemisphereLight(0xf2f7ff,0xe0d6c6,1.92)
 const sun=new T.DirectionalLight(0xffedd1,2.38)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-48,top:48,near:1,far:160})
 sun.shadow.bias=-.00016
 sun.shadow.normalBias=.023
 scene.add(sky,flock,fill,sun,sun.target)
 scene.background=new T.Color(0xa3e0ff)
 scene.fog=new T.FogExp2(0xd3e6f4,.00224)
 const warmSun=new T.Color(0xffc38a),coolFill=new T.Color(0xdadffb)
 const eveningMist=new T.Color(0xf5d7bf),horizon=new T.Color()
 const lastDirection=new T.Vector3()
 // A shared clock keeps visitors in the same light. Bound elapsed seconds so
 // cloud movement and wing beats retain precision on mobile GPUs.
 const origin=Date.now()*.001%43200-performance.now()*.001
 return function animateSky(camera,pos,renderer,now){
  const seconds=origin+now
  const phase=.5-.5*Math.cos(TAU*seconds/600)
  const warm=T.MathUtils.smoothstep(phase,.21,1)
  const elevation=.77-.47*phase,heading=.91-1.96*phase
  const direction=daylight.sunlight.value
  direction.set(Math.sin(heading)*Math.cos(elevation),Math.sin(elevation),Math.cos(heading)*Math.cos(elevation))
  daylight.evening.value=warm
  daylight.breeze.value=seconds
  sky.position.copy(camera.position)
  move(seconds,camera)
  fill.color.setHex(0xf2f7ff).lerp(coolFill,warm)
  fill.intensity=1.92+.1*warm
  sun.color.setHex(0xffedd1).lerp(warmSun,warm)
  sun.intensity=2.38-.24*warm
  scene.fog.color.setHex(0xcde4f1).lerp(eveningMist,warm)
  scene.fog.density=.00224+.00026*warm
  horizon.copy(scene.fog.color).convertLinearToSRGB()
  daylight.haze.value.set(horizon.r,horizon.g,horizon.b)
  // Keep the shadow map cached until the player moves or the sun has
  // shifted enough to affect the direction of the shadows.
  if(renderer.shadowMap.needsUpdate||sun.target.position.distanceToSquared(pos)>400||
     lastDirection.distanceToSquared(direction)>.0012){
   sun.target.position.copy(pos)
   lastDirection.copy(direction)
   renderer.shadowMap.needsUpdate=true
  }
  sun.position.copy(sun.target.position).addScaledVector(direction,93)
 }
}
