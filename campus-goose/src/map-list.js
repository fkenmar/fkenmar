import {stops,campusCount} from './spots'
import {venues} from '../shared/arcade.js'
import {icon} from './icons'
import {art,badges} from './arcade-art'
import {landmark,landmarkKind} from './map-art'

const $=id=>document.getElementById(id)
const searchable=name=>name.toLowerCase().replace(/['’]/g,'').trim()

export function destinations(choose,paint,viewport){
 const search=$('mapSearch'),clear=$('mapClear'),list=$('travel')
 const rows=[
  ...stops.map(([name,x,z],stop)=>({name,x,z,stop})),
  ...venues.map(({name,x,z,place,intro},game)=>({name,x,z,game,place,intro}))
 ].sort((a,b)=>a.name.localeCompare(b.name))
 let lastLive=null,active=null,hovered,match
 for(const row of rows){
  const {name,game,stop,place,intro}=row
  const b=document.createElement('button'),isGame=game!=null
  const kind=isGame?'game':landmarkKind(stop)
  b.dataset[isGame?'game':'stop']=game??stop
  b.innerHTML='<span class="badge '+kind+'">'+(isGame?art(badges[game]):landmark(kind))+
   '</span><span class="stopName">'+name+'<small></small></span>'+icon('right')
  row.button=b;row.note=b.querySelector('small')
  row.key=searchable(name+(isGame?' games '+place+' '+intro:''))
  b.onclick=()=>choose(row)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){hovered=row;paint()}}
  b.onfocus=()=>{hovered=row;paint()}
  b.onblur=b.onpointerleave=()=>{if(row===hovered){hovered=null;paint()}}
  list.append(b)
 }
 function filter(){
  const term=searchable(search.value)
  const campus=term==='ub'||term==='campus'||term==='north campus'
  const collecting=term==='stamps'
  active=term?rows.filter(row=>{
   if(campus)return row.stop!=null&&row.stop<campusCount
   if(collecting)return row.stop!=null&&!row.collected
   return row.key.includes(term)
  }):null
  match=active?.length===1?active[0]:active?.find(row=>searchable(row.name)===term)
  for(const row of rows)row.button.hidden=!!active&&!active.includes(row)
  hovered=null;list.scrollTop=0
  clear.hidden=!search.value
  $('mapEmpty').hidden=active?.length!==0
  $('mapEmpty').textContent=collecting?'All '+stops.length+' stamps collected!':'No matches. Try a different name.'
 }
 search.oninput=()=>{
  filter()
  if(match)viewport.centerOn(match)
  else viewport.fit(active)
 }
 clear.onclick=()=>{search.value='';search.oninput();search.focus({preventScroll:true})}
 search.onkeydown=e=>{
  if(e.isComposing){e.stopPropagation();return}
  if(e.key==='Escape'){
   if(!search.value)return
   clear.click()
  }else if(e.key==='Enter'&&active?.length){
   if(match)choose(match)
   else active[0].button.focus()
  }else if(e.key==='ArrowDown')(active??rows)[0]?.button.focus()
  else if(e.key==='Tab')return
  else{e.stopPropagation();return}
  e.preventDefault();e.stopPropagation()
 }
 function update(pos,live){
  if(lastLive===live)return
  lastLive=live
  $('mapPage').querySelector('.liveKey').hidden=!live
  for(const row of rows){
   const d=Math.hypot(row.x-pos.x,row.z-pos.z)
   const playing=row.game!=null&&live.includes(row.game)
   row.button.toggleAttribute('data-live',playing)
   row.note.textContent=playing?'Watch live':row.game!=null?'Play game':row.featured?'Daily bonus':d<12?'You’re here':d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
  }
 }
 return {
  reset({stamps=[],featured}={}){
   for(const row of rows)if(row.stop!=null){
    row.collected=stamps.includes(row.stop)
    row.featured=row.stop===featured
    row.button.toggleAttribute('data-stamped',row.collected)
    row.button.toggleAttribute('data-featured',row.featured)
    row.button.title=row.collected?'Stamp collected':'Land and honk for a stamp'
   }
   lastLive=null;search.value='';filter()
  },
  update,
  get focus(){return hovered??match},
  get matches(){return active}
 }
}
