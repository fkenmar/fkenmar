import {T,group,tube} from './kit'
import {appearance,classic,hats,palettes,playerName} from './rules'
import {icon} from './icons'
import {goose} from './goose'

const $=id=>document.getElementById(id)
const key='campus-goose.style.v1'+(window.localPlaytest?.slot??'')
const pick=list=>list[Math.floor(Math.random()*list.length)]
const randomName=()=>pick(['Maple','Pip','Dumpling','Bagel','Pebble','Zippy','Mochi','Waffles','Scout','Mango','Sprout','Noodle'])+Math.floor(10+Math.random()*90)
const hex=n=>'#'+n.toString(16).padStart(6,'0')
export function createStudio({scene,camera,choose,finish}){
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 let look=appearance(saved?.look)??{...classic}
 const stage=$('studio'),form=$('designer'),field=$('nickname'),area=$('runway')
 field.value=playerName(saved?.guest??saved?.name)||randomName()
 let tab='feathers',original
 function selectTab(key){
  tab=key
  form.dataset.tab=tab
  for(const b of form.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  measure()
 }
 for(const b of form.querySelectorAll('[data-tab]'))b.onclick=()=>selectTab(b.dataset.tab)
 const podium=group(scene)
 for(const [color,y,h,r,top] of [
  [0x152f54,.052,.1,1.23,1.26],[0x2461cb,.136,.088,1.255,1.255],
  [0xffdd61,.192,.024,1.256,1.256],[0x163e89,.224,.045,1.26,1.25],
  [0xfcfcff,.251,.022,1.25,1.24],[0x79c9ff,.264,.014,1.18,1.18]
 ])tube(podium,color,0,y,0,r,h,top,80)
 const base=new T.Vector3(-28,0,-159)
 podium.position.copy(base)
 let model,turn=0,drag,busy=false
 const makeBird=()=>{
  model?.dispose()
  model=goose(scene,look,true)
  model.root.position.copy(base);model.root.position.y=.282
 }
 function label(){
  $('badgeName').textContent=field.value.trim()||'Your goose'
  $('nameCount').textContent=field.value.length+'/16'
  $('joinError').textContent=''
 }
 field.oninput=label
 field.onfocus=()=>field.select()
 const colors=$('colors')
 for(const [key,values] of Object.entries(palettes)){
  const title=key[0].toUpperCase()+key.slice(1)
  const row=document.createElement('div')
  row.className='trait';row.dataset.trait=key
  row.innerHTML='<div class="traitTitle">'+title+'<span id="'+key+'Value"></span></div>'+
   '<div class="swatches" role="group" aria-label="'+title+'">'+values.map(([label,color],i)=>
    '<button type="button" style="--swatch:'+hex(color)+'" title="'+label+'" aria-label="'+label+'" data-part="'+key+'" data-choice="'+i+'">'+icon('tick')+'</button>'
   ).join('')+'</div>'
  colors.append(row)
 }
 $('gear').innerHTML=hats.slice(0,4).map((name,i)=>
  '<button type="button" data-part="hat" data-choice="'+i+'">'+icon(name.toLowerCase())+name+'</button>').join('')+
  '<button type="button" data-part="shades" aria-label="Sunglasses">'+icon('shades')+'Shades</button>'
 function update(){
  for(const [part,values] of Object.entries(palettes))$(part+'Value').textContent=values[look[part]][0]
  form.style.setProperty('--fabric',hex(palettes.scarf[look.scarf][1]))
  for(const b of form.querySelectorAll('[data-part]')){
   const {part,choice}=b.dataset
   b.setAttribute('aria-pressed',part==='shades'?look.shades:look[part]===Number(choice))
  }
  makeBird()
 }
 form.onclick=e=>{
  const b=e.target.closest('[data-part]')
  if(!b||busy)return
  const {part,choice}=b.dataset
  look[part]=part==='shades'?!look.shades:Number(choice)
  update()
 }
 $('shuffle').onclick=()=>{
  if(busy)return
  for(const [key,values] of Object.entries({...palettes,hat:hats.slice(0,4)}))look[key]=Math.floor(Math.random()*values.length)
  look.shades=Math.random()<.5;update()
 }
 for(const [id,svg] of Object.entries({shuffle:'dice',turnLeft:'left',turnRight:'right',nameIcon:'edit'}))$(id).innerHTML=icon(svg)
 if(!window.localPlaytest&&window.AudioContext){
  $('voiceNote').hidden=false
  $('voiceNote').insertAdjacentHTML('afterbegin',icon('headphones'))
  $('join').setAttribute('aria-describedby','voiceNote')
 }
 $('join').insertAdjacentHTML('beforeend',icon('arrow'))
 const spin=d=>{turn+=d}
 $('turnLeft').onclick=()=>spin(-Math.PI/3)
 $('turnRight').onclick=()=>spin(Math.PI/3)
 area.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag={x:e.clientX,id:e.pointerId};area.setPointerCapture(e.pointerId)
 }
 area.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  spin((e.clientX-drag.x)*.013);drag.x=e.clientX
 }
 area.onlostpointercapture=()=>drag=null
 function setBusy(value){
  busy=value
  $('join').disabled=field.disabled=$('shuffle').disabled=busy
  $('join').firstElementChild.textContent=busy?'Joining…':original?'Save outfit':'Join campus'
 }
 function submit(solo){
  if(busy)return
  if(original){
   if(solo)look=original
   else if(!finish({...look})){
    $('joinError').textContent='Still reconnecting. Try saving again in a moment.'
    return
   }
   original=null
   close()
   return
  }
  const name=playerName(field.value)
  if(!name){field.focus();$('joinError').textContent='Start with a letter or number. Use up to 16 characters.';return}
  field.value=name;label()
  setBusy(true)
  $('joinError').textContent=''
  choose({name,look:{...look}},solo)
 }
 form.onsubmit=e=>{e.preventDefault();submit(false)}
 $('solo').onclick=()=>submit(true)
 let size
 function measure(){
  const rect=area.getBoundingClientRect()
  size={x:rect.left+rect.width/2,y:rect.top+rect.height*.51,h:Math.max(60,Math.min(rect.height,rect.width*.99))}
 }
 window.addEventListener('resize',measure)
 new ResizeObserver(measure).observe(area)
 function show(message='',editing=false){
  if(original)look=original
  original=editing?{...look}:null
  stage.classList.toggle('editing',editing)
  form.querySelector('h1').textContent=editing?'Change outfit':'Make your goose'
  $('solo').textContent=editing?'Cancel':'Play solo'
  document.body.classList.add('dressing')
  stage.hidden=false;podium.visible=true;setBusy(false)
  turn=0;update();label();selectTab(tab)
  $('joinError').textContent=message
 }
 window.addEventListener('keydown',e=>{
  if(original&&e.code==='Escape'&&!e.repeat)submit(true)
 })
 function close(){
  try{localStorage.setItem(key,JSON.stringify({name:field.readOnly?undefined:field.value,guest:field.dataset.guest||undefined,look}))}catch{}
  stage.hidden=true;podium.visible=false;model.dispose();model=null
  document.body.classList.remove('dressing')
  document.activeElement?.blur()
  camera.clearViewOffset()
  camera.fov=innerWidth<innerHeight?64:56
  camera.updateProjectionMatrix()
 }
 return {show,close,wear(hat){look.hat=hat;if(original)original.hat=hat;if(!stage.hidden)update()},get editing(){return !!original},get active(){return !stage.hidden},
  fail(text){setBusy(false);$('joinError').textContent=text},
  frame(t,dt){
   const {x,y,h}=size
   const angle=1.84,distance=3.65
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(1.64*innerHeight/(distance*h)))
   camera.setViewOffset(innerWidth,innerHeight,innerWidth/2-x,innerHeight/2-y,innerWidth,innerHeight)
   camera.position.copy(base).add(new T.Vector3(distance*Math.sin(angle),1.55,distance*Math.cos(angle)))
   camera.lookAt(base.x,.975,base.z)
   model.root.rotation.y=angle+Math.PI+.96+turn
   model.pose(t,0,0,0,dt)
  }
 }
}
