import {inject} from '@vercel/analytics'

const key='campus-goose.played-utc'
export function productionGame(page){
 return !page.localPlaytest&&['https://www.kenmar.dev','https://kenmar.dev'].includes(page.location.origin)&&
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
