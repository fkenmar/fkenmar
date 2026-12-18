import {openWallet,monitor} from '../lib/campus-goose/server/progress.js'
import {createServer} from 'node:http'
import {attach} from '../lib/campus-goose/server/socket.js'

// Vercel Fluid compute can serve many socket upgrades from a single instance.
// Each instance hosts one campus. No names or chat go to traffic analytics.
const server=createServer((req,res)=>{
 res.writeHead(426,{'Cache-Control':'no-store',Upgrade:'websocket'})
 res.end('WebSocket required')
})

// A signed-in account plays under its verified username. The founder role
// controls the DEV badge. The access cookie (Path=/api)
// rides along on the socket upgrade; Supabase checks the token and row-level
// security returns the role and username only to their owner.
const cookieName='__Secure-goose-access='
const usernamePattern=/^[A-Za-z0-9_]{3,16}$/
async function rows(url,key,token,path){
 const r=await fetch(url+path,{headers:{apikey:key,Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(2500)})
 if(!r.ok)throw Error('Account verification unavailable')
 const value=await r.json().catch(()=>null)
 return Array.isArray(value)?value:[]
}
async function verify(req){
 const url=process.env.GOOSE_SUPABASE_URL,key=process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'')||!key)return false
 const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName))
 if(!raw)return false
 let token
 try{token=decodeURIComponent(raw.slice(cookieName.length))}catch{return false}
 if(!token||token.length>4096)return false
 const [profiles,roles]=await Promise.all([
  rows(url,key,token,'/rest/v1/goose_profiles?select=owner_id,username'),
  rows(url,key,token,'/rest/v1/goose_roles?select=role').catch(()=>[])
 ])
 const username=profiles[0]?.username
 return {accountId:profiles[0]?.owner_id,founder:roles.some(row=>row?.role==='founder'),username:usernamePattern.test(username||'')?username:null}
}

// A claimed username belongs to its account alone. Guests can't read profiles, so
// goose_name_claimed answers only yes or no. If the check can't run, the join is
// refused rather than letting a claimed name through.
async function claimed(name){
 const url=process.env.GOOSE_SUPABASE_URL,key=process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'')||!key)return false
 const r=await fetch(url+'/rest/v1/rpc/goose_name_claimed',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({candidate:name}),cache:'no-store',signal:AbortSignal.timeout(2500)})
 if(!r.ok)throw Error('Name check failed')
 const result=await r.json()
 if(typeof result!=='boolean')throw Error('Name check failed')
 return result
}

attach(server,{
 dedicated:true,
 wallet:openWallet,
 monitor:v=>process.env.VERCEL_ENV==='production'?monitor(v):undefined,
 verify,
 claimed,
 report:entry=>console.warn(JSON.stringify({event:'goose_report',...entry}))
})
export default server
