import {limits} from './spots'
import {clamp} from './kit'

const [west,north,east,south]=limits
const midX=(west+east)/2,midZ=(north+south)/2
const center=()=>({x:midX,z:midZ,zoom:1})

// World coordinates are metres. All input, label layout and marker hit tests
// share the same projection in CSS pixels, even on a high DPI phone.
export function mapView(canvas,draw,choose,hit){
 const $=id=>document.getElementById(id)
 const view=center(),touches=new Map()
 let moved=false,anchor,pinch,goose,frame
 // The main WebGL loop is paused while this overlay is open.
 function update(){
  if(!frame)frame=setTimeout(()=>{frame=null;draw()},12)
 }
 function fit(points){
  if(points?.length){
   const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
   const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
   const scale=Math.min(.44,(view.w-90)/(r-l),(view.oy*2-80)/(b-t))
   return centerOn({x:(l+r)/2,z:(t+b)/2},scale)
  }
  Object.assign(view,center())
  draw()
 }
 function layout(pos){
  goose=pos
  const w=canvas.clientWidth,h=canvas.clientHeight
  const pad=Math.min(28,w*.055,h*.065),foot=Math.min(h*.18,47)
  const base=Math.min((w-2*pad)/(east-west),(h-2*pad-foot)/(south-north))
  const scale=base*view.zoom
  const dx=(w/2-pad)/scale,dz=((h-foot)/2-pad)/scale
  // Permit enough panning to keep edge markers clear of controls.
  const margin=view.zoom>1?Math.min(95/scale,Math.min(dx,dz)*.55):0
  view.x=clamp(view.x,Math.min(midX,west+dx-margin),Math.max(midX,east-dx+margin))
  view.z=clamp(view.z,Math.min(midZ,north+dz-margin),Math.max(midZ,south-dz+margin))
  Object.assign(view,{scale,w,h,ox:w/2,oy:(h-foot)/2})
  for(const [key,n] of Object.entries({zoom:view.zoom,centerX:view.x,centerZ:view.z})){
   if(canvas.dataset[key]!==String(n))canvas.dataset[key]=n
  }
  $('mapZoomIn').disabled=view.zoom>=24
  $('mapZoomOut').disabled=view.zoom<=1
  return view
 }
 function change(factor,x=view.ox,y=view.oy,panX=0,panY=0){
  const zoom=clamp(view.zoom*factor,1,24)
  const scale=view.scale*zoom/view.zoom
  const dx=(x-view.ox)*(1/view.scale-1/scale)-panX/scale
  const dz=(y-view.oy)*(1/view.scale-1/scale)-panY/scale
  view.zoom=zoom
  view.x+=dx
  view.z+=dz
  layout(goose)
 }
 function zoom(factor){change(factor);draw()}
 $('mapZoomIn').onclick=()=>zoom(1.7)
 $('mapZoomOut').onclick=()=>zoom(1/1.7)
 $('mapAll').onclick=()=>fit()
 function centerOn(point,scale=.44){
  view.zoom=clamp(scale*view.zoom/view.scale,1,24)
  view.x=point.x;view.z=point.z
  draw()
 }
 $('mapLocate').onclick=()=>centerOn(goose)
 canvas.onkeydown=e=>{
  const move={ArrowLeft:[65,0],ArrowRight:[-65,0],ArrowUp:[0,65],ArrowDown:[0,-65]}[e.key]
  if(move){change(1,view.ox,view.oy,...move);draw()}
  else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1/1.5:1.5)
  else if(e.key==='Home')fit()
  else return
  e.preventDefault()
 }
 const point=e=>{
  const r=canvas.getBoundingClientRect()
  return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 canvas.onwheel=e=>{
  e.preventDefault()
  const {x,y}=point(e)
  change(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-350,350)*.0027),x,y)
  update()
 }
 const pair=()=>{
  const [a,b]=touches.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||touches.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,point(e))
  moved=touches.size>1
  if(moved)pinch=pair()
  else anchor=point(e)
 }
 canvas.onpointermove=e=>{
  const p=point(e),last=touches.get(e.pointerId)
  if(!last){
   if(e.pointerType==='mouse')canvas.toggleAttribute('data-hover',!!hit(p))
   return
  }
  if(!moved&&Math.hypot(p.x-anchor.x,p.y-anchor.y)<6)return
  moved=true;touches.set(e.pointerId,p)
  if(touches.size===2){
   const next=pair()
   change(next.d/pinch.d,pinch.x,pinch.y,next.x-pinch.x,next.y-pinch.y)
   pinch=next
  }else change(1,view.ox,view.oy,p.x-last.x,p.y-last.y)
  update()
 }
 canvas.onpointerup=e=>touches.delete(e.pointerId)
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId))moved=true}
 canvas.onclick=e=>{if(!moved)choose(hit(point(e)))}
 // The mobile keyboard can reduce the visible height without resizing
 // the layout viewport. Keep both search and the results above it.
 const visual=window.visualViewport
 function sizePanel(){
  const veil=$('veil')
  if(!visual||$('mapPage').hidden||visual.scale!==1||visual.height>=innerHeight-60){
   veil.style.removeProperty('height')
   veil.style.removeProperty('top')
   return
  }
  veil.style.height=visual.height+'px'
  veil.style.top=visual.offsetTop+'px'
 }
 visual?.addEventListener('resize',sizePanel)
 visual?.addEventListener('scroll',sizePanel)
 new ResizeObserver(()=>{if(canvas.clientWidth)draw()}).observe(canvas)
 return {layout,fit,centerOn,reset(){
  sizePanel()
  Object.assign(view,center())
  touches.clear();moved=false;clearTimeout(frame);frame=null
 }}
}
