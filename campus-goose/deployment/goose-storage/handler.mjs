// Only these four signed server actions are allowed. No caller-supplied paths,
// database credentials, headers, table names or arbitrary query strings.
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const enc = new TextEncoder()
const algorithm = {name:'ECDSA',namedCurve:'P-256'}
const deny = status => new Response(null,{status})
export function storage(publicKey, env, send=fetch) {
 const key=crypto.subtle.importKey('spki',bytes(publicKey),algorithm,false,['verify'])
 return async req=>{
  if(req.method!=='POST')return deny(405)
  const signature=req.headers.get('x-goose-signature')
  if(!signature||signature.length!==88)return deny(403)
  if(Number(req.headers.get('content-length'))>8192)return deny(413)
  try{
   const raw=await req.text()
   if(raw.length>8192)return deny(413)
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await key,bytes(signature),enc.encode(raw)))return deny(403)
   const {at,op,params}=JSON.parse(raw)
   if(!Number.isSafeInteger(at)||Math.abs(Date.now()-at)>45000)return deny(403)
   let path,body,method='GET',prefer
   if(op==='read'||op==='save'){
    const {owner,previous,data,expires}=params
    if(!/^(?:guest-[a-f0-9]{64}|user-[a-f0-9-]{36})$/.test(owner))return deny(400)
    path='goose_wallets?owner=eq.'+owner
    if(op==='read')path+='&select=revision,data'
    else{
     if(!Number.isSafeInteger(previous)||previous<0)return deny(400)
     method=previous?'PATCH':'POST'
     path=previous?path+'&revision=eq.'+previous:'goose_wallets'
     body={...(previous?{}:{owner}),data,revision:previous+1,expires}
     prefer='return=representation'
    }
   }else if(op==='record'){
    path='goose_activity?on_conflict=visit,event,day'
    method='POST';body=params
    prefer='resolution=merge-duplicates,return=minimal'
   }else if(op==='report'){
    const {since,through,offset}=params
    if(!Number.isSafeInteger(offset)||offset<0||!/^\d{4}-\d{2}-\d{2}$/.test(since))return deny(400)
    path='goose_activity?select=visit,visitor,event,first_seen,seen,ended,channel,screen,day&day=gte.'+since+
     '&first_seen=lte.'+new Date(through).toISOString()+'&order=first_seen,visit,event,day&limit=1000&offset='+offset
   }else return deny(400)
   const secret=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default||env('SUPABASE_SERVICE_ROLE_KEY')
   if(!secret)return deny(503)
   const headers={apikey:secret,'Content-Type':'application/json'}
   if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret
   if(prefer)headers.Prefer=prefer
   const res=await send(env('SUPABASE_URL')+'/rest/v1/'+path,{
    method,headers,body:body&&JSON.stringify(body),signal:AbortSignal.timeout(3200),redirect:'error'
   })
   if(!res.ok)return deny(res.status===409?409:502)
   if(op==='record')return deny(204)
   return new Response(res.body,{headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}})
  }catch{return deny(400)}
 }
}
