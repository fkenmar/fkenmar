// Only the trusted HTTP and socket handlers call this module. Anonymous and
// signed-in Data API clients have no direct wallet or analytics privileges.
import {createHash} from 'node:crypto'
import {campusDay} from '../shared/jobs.js'

export async function database(path,{method='GET',body,prefer}={}){
 const url=process.env.GOOSE_SUPABASE_URL,key=process.env.GOOSE_SUPABASE_SECRET_KEY
 if(!/^https:\/\/[\w-]+\.supabase\.co$/.test(url)||!key)throw Error('Storage not configured')
 const headers={apikey:key,'Content-Type':'application/json'}
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key
 if(prefer)headers.Prefer=prefer
 const res=await fetch(url+'/rest/v1/'+path,{method,headers,body:body&&JSON.stringify(body),signal:AbortSignal.timeout(3500),cache:'no-store'})
 if(!res.ok)throw Error('Storage request failed '+res.status)
 if(res.status!==204&&prefer!=='resolution=merge-duplicates,return=minimal')return res.json()
}
const hash=s=>createHash('sha256').update(s).digest('hex')
export const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
export async function openWallet(accountId,guest,request=database){
 const account=uuid(accountId)
 if(!account&&!uuid(guest))return
 const owner=account?'user-'+accountId:'guest-'+hash(guest)
 const path='goose_wallets?owner=eq.'+owner
 const [row]=await request(path+'&select=revision,data')
 let revision=row?.revision??0
 return {storage:account?'account':'guest',data:row?.data,async save({coins,done,day,hat,owned}){
  // A conditional write prevents two rooms spending the same coins. The
  // first insert is protected by the primary key. Never persist a live run.
  const body={data:{coins,done,day,hat,owned},revision:revision+1}
  if(!account)body.expires=new Date(Date.now()+2*86400000).toISOString()
  const rows=await request(revision?path+'&revision=eq.'+revision:'goose_wallets',{
   method:revision?'PATCH':'POST',body:revision?body:{owner,...body},prefer:'return=representation'})
  if(rows?.length!==1)throw Error('Wallet changed')
  revision++
 }}
}
export function validVisit(v){
 return uuid(v?.device)&&uuid(v.id)&&['touch','desktop'].includes(v.screen)&&
 ['direct','portfolio','search','social','ub','other'].includes(v.channel)
}
export function activity(v,event,ended=false,now=Date.now()){
 if(!validVisit(v))throw Error('Invalid visit')
 const visitor=hash('browser:'+v.device)
 return {visitor,visit:hash(visitor+v.id),event,screen:v.screen,channel:v.channel,ended,
  seen:new Date(now).toISOString(),day:campusDay(now)}
}
export const writeActivity=row=>database('goose_activity?on_conflict=visit,event,day',{
 method:'POST',body:row,prefer:'resolution=merge-duplicates,return=minimal'
})
export function monitor(v,publish=writeActivity){
 if(!validVisit(v))return
 const sent=new Set()
 let queue=Promise.resolve()
 function send(event,ended){
  const row=activity(v,event,ended)
  queue=queue.then(()=>publish(row)).catch(()=>console.warn('Campus activity unavailable'))
 }
 send('campus',false)
 const heartbeat=setInterval(()=>send('campus',false),25000)
 heartbeat.unref()
 return {
  track(event,id){
   if(event==='equip')return
   const tag=event+'-'+id
   if(sent.has(tag))return
   sent.add(tag);send(tag,false)
  },
  close(){clearInterval(heartbeat);send('campus',true);return queue}
 }
}
