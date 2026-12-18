import {inject} from '@vercel/analytics'

const key='campus-goose.played-utc'
export function productionGame(page){
 return !page.localPlaytest&&!page.navigator?.globalPrivacyControl&&page.navigator?.doNotTrack!=='1'&&['https://www.kenmar.dev','https://kenmar.dev'].includes(page.location.origin)&&
        /^\/campus-goose\/?$/.test(page.location.pathname)
}

// Vercel Web Analytics tracks visits to the game page, even if the player
// stays in the wardrobe. Do not include query strings or fragments.
export function measureVisits(){
 if(productionGame(window)){
  inject({mode:'production',beforeSend:event=>({...event,url:location.origin+'/campus-goose/'})})
 }
}

// Count actual starts separately. No beacon for opening the wardrobe, failed
// joins, or reconnects. Persist only today's date, never a visitor identifier.
export function createPlayCounter(page){
 let sent,request
 async function submit(day){
  try{if(page.localStorage.getItem(key)===day){sent=day;return}}catch{}
  const response=await page.fetch('/api/goose-player',{
   method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
   headers:{'X-Campus-Goose':'play'}
  })
  if(response.status!==204)return
  sent=day
  try{page.localStorage.setItem(key,day)}catch{}
 }
 return function countStart(now=new Date()){
  if(!productionGame(page))return
  const day=now.toISOString().slice(0,10)
  if(sent===day||request)return request
  // Two tabs starting simultaneously share the lock where available.
  request=Promise.resolve().then(()=>page.navigator.locks?
   page.navigator.locks.request(key,()=>submit(day)):submit(day))
   .catch(()=>{}).finally(()=>{request=null})
  return request
 }
}

// Coarse acquisition labels only. Never send the referring URL or query.
export function sourceOf(referrer){
 if(!referrer)return 'direct'
 try{
  const host=new URL(referrer).hostname.toLowerCase()
  if(/(^|\.)kenmar\.dev$/.test(host))return 'portfolio'
  if(/(^|\.)(google|bing|duckduckgo)\.com$/.test(host))return 'search'
  if(/(^|\.)buffalo\.edu$/.test(host))return 'ub'
  if(/(^|\.)(instagram|tiktok|facebook|reddit|discord|x|linkedin|snapchat)\.com$|^t\.co$/.test(host))return 'social'
 }catch{}
 return 'other'
}
export function createMetrics(page){
 const noop=()=>{}
 if(!productionGame(page)||!page.crypto?.randomUUID)
  return {feature:noop,leave:noop,solo:noop,online:noop}
 const fresh=()=>page.crypto.randomUUID()
 const key='campus-goose.measure.v1'
 let device=fresh()
 try{
  const previous=JSON.parse(page.localStorage.getItem(key))
  if(previous?.expires>Date.now())device=previous.id
  else page.localStorage.setItem(key,JSON.stringify({id:device,expires:Date.now()+30*86400000}))
 }catch{}
 const visit={device,id:fresh(),channel:sourceOf(page.document.referrer),screen:page.matchMedia('(pointer:coarse)').matches?'touch':'desktop'}
 let mode='',timer
 const features=new Set()
 function send(event,ended=false){
  page.fetch('/api/goose-stats',{method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',
   headers:{'Content-Type':'application/json','X-Campus-Goose':'metrics'},
   body:JSON.stringify({visit,event,ended})}).catch(noop)
 }
 function leave(){
  if(mode==='solo')send('solo',true)
  clearInterval(timer);mode=''
 }
 function feature(name,id){
  if(!mode||name==='equip')return
  const tag=name+(id==null?'':'-'+id)
  if(features.has(tag))return
  features.add(tag)
  if(mode==='solo'||name==='shop')send(tag)
 }
 send('view')
 page.addEventListener('pagehide',leave)
 return {visit,leave,feature,
  solo(){leave();mode='solo';send(mode);timer=page.setInterval(()=>{if(!page.document.hidden)send('solo')},25000)},
  online(){leave();mode='campus'}
 }
}
