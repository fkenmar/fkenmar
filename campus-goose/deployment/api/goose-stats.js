import {activity,validVisit,database,writeActivity} from '../lib/campus-goose/server/progress.js'
import {summarize} from '../lib/campus-goose/server/summary.js'
import {campusDay} from '../lib/campus-goose/shared/jobs.js'

// Authorize using the caller's existing session and read-own-role RLS.
// Do not use the privileged database connection for this check.
async function founder(req){
 const token=req.headers.cookie?.match(/(?:^|;\s*)__Secure-goose-access=([^;]+)/)?.[1]
 const url=process.env.GOOSE_SUPABASE_URL,key=process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY
 if(!token||!url||!key)return false
 const r=await fetch(url+'/rest/v1/goose_roles?select=role&limit=1',{
  headers:{apikey:key,Authorization:'Bearer '+decodeURIComponent(token)},cache:'no-store',signal:AbortSignal.timeout(3000)})
 return r.ok&&(await r.json())?.[0]?.role==='founder'
}
async function report(){
 const now=Date.now(),since=campusDay(now-31*86400000),rows=[]
 // PostgREST caps individual responses. Keep the ordering stable as pages
 // arrive, bound the date range, and only return aggregates to the owner.
 for(;;){
  const batch=await database('goose_activity?select=visit,visitor,event,first_seen,seen,ended,channel,screen,day&day=gte.'+since+
   '&first_seen=lte.'+new Date(now).toISOString()+'&order=first_seen,visit,event,day&limit=1000&offset='+rows.length)
  if(!batch.length)break
  rows.push(...batch)
 }
 return summarize(rows,now)
}
export default async function stats(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Cookie')
 const finish=(status,body)=>{res.statusCode=status;res.end(body&&JSON.stringify(body))}
 try{
  if(req.method==='GET'){
   if(!await founder(req))return finish(403)
   res.setHeader('Content-Type','application/json')
   return finish(200,await report())
  }
  if(req.method!=='POST')return finish(405)
  if(process.env.VERCEL_ENV!=='production'||req.headers.origin!=='https://'+req.headers.host||
   req.headers['x-campus-goose']!=='metrics'||Number(req.headers['content-length'])>1024)return finish(403)
  const {visit,event,ended}=req.body??{}
  // Only the socket service can publish campus joins or online heartbeats.
  if(!validVisit(visit)||typeof event!=='string'||!(/^(view|solo|shop|game-[012]|(?:start|complete)-(?:[0-9]|1[0-4])|buy-(?:[4-9]|1[0-5]))$/.test(event)))return finish(400)
  await writeActivity(activity(visit,event,ended===true))
  finish(204)
 }catch{finish(503)}
}
