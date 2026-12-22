// Only the trusted HTTP and socket handlers call this module. Anonymous and
// signed-in Data API clients have no direct wallet or analytics privileges.
import {createHash,createPrivateKey,sign} from 'node:crypto'
import {campusDay} from '../shared/jobs.js'

export async function database(op,params){
 const url=process.env.GOOSE_SUPABASE_URL,key=process.env.GOOSE_STORAGE_SIGNING_KEY
 if(!/^https:\/\/[\w-]+\.supabase\.co$/.test(url)||!key)throw Error('Storage not configured')
 const body=JSON.stringify({at:Date.now(),op,params})
 const privateKey=createPrivateKey({key:Buffer.from(key,'base64'),type:'pkcs8',format:'der'})
 const signature=sign('sha256',Buffer.from(body),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')
 const headers={'Content-Type':'application/json','X-Goose-Signature':signature}
 const res=await fetch(url+'/functions/v1/goose-storage',{method:'POST',headers,body,signal:AbortSignal.timeout(4900),cache:'no-store',redirect:'error'})
 if(!res.ok)throw Error('Storage request failed '+res.status)
 if(res.status!==204)return res.json()
}
const hash=s=>createHash('sha256').update(s).digest('hex')
export const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
export async function openWallet(accountId,guest,request=database){
 const account=uuid(accountId)
 if(!account&&!uuid(guest))return
 const owner=account?'user-'+accountId:'guest-'+hash(guest)
 const [row]=await request('read',{owner})
 let revision=row?.revision??0
 return {storage:account?'account':'guest',data:row?.data,async save({coins,done,day,hat,owned,passport}){
  // A conditional write prevents two rooms spending the same coins. The
  // first insert is protected by the primary key. Never persist a live run.
  const expires=account?null:new Date(Date.now()+2*86400000).toISOString()
  const rows=await request('save',{owner,previous:revision,data:{coins,done,day,hat,owned,passport},expires})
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
export const writeActivity=row=>database('record',row)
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
