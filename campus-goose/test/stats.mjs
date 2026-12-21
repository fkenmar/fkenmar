// Run after deployment/export.mjs. No external requests or real accounts.
import assert from 'node:assert/strict'
import stats from '../release/api/goose-stats.js'
import {storage} from '../deployment/goose-storage/handler.mjs'
import {generateKeyPairSync} from 'node:crypto'
import {activity,openWallet} from '../server/progress.js'
const url='https://example.supabase.co'
process.env.GOOSE_SUPABASE_URL=url
process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY='test-public'
const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'})
process.env.GOOSE_STORAGE_SIGNING_KEY=privateKey.export({type:'pkcs8',format:'der'}).toString('base64')
process.env.VERCEL_ENV='production'
const rows=[]
const wallets=new Map()
let envelope
const db=async(path,{headers,body,method})=>{
 if(path.includes('goose_roles')){
  assert.equal(headers.apikey,'test-public')
  return Response.json(headers.Authorization==='Bearer owner'?[{role:'founder'}]:[])
 }
 assert.equal(headers.apikey,'sb_secret_fixture')
 if(path.includes('goose_wallets')){
  const search=new URL(path).searchParams
  const record=body&&JSON.parse(body)
  const owner=record?.owner||search.get('owner').slice(3)
  const row=wallets.get(owner)
  if(method==='GET')return Response.json(row?[row]:[])
  if(method==='PATCH'&&search.get('revision')!=='eq.'+row.revision)return Response.json([])
  wallets.set(owner,record)
  return Response.json([record])
 }
 if(body){
  rows.push({...JSON.parse(body),first_seen:new Date().toISOString()})
  return new Response(null,{status:204})
 }
 return Response.json(path.includes('offset=0')?rows:[])
}
const handler=storage(publicKey.export({type:'spki',format:'der'}).toString('base64'),
 name=>({SUPABASE_URL:url,SUPABASE_SECRET_KEYS:'{"default":"sb_secret_fixture"}'})[name],db)
global.fetch=async(path,opts)=>{
 if(path.includes('goose_roles'))return db(path,opts)
 assert.equal(path,url+'/functions/v1/goose-storage')
 envelope=opts
 return handler(new Request(path,opts))
}
assert.equal((await handler(new Request(url,{method:'POST'}))).status,403)
const guest=crypto.randomUUID(),initial=await openWallet(null,guest)
const altered={...envelope,body:envelope.body+' '}
assert.equal((await handler(new Request(url,altered))).status,403)
assert.equal(initial.data,undefined)
const state={coins:80,day:'2026-12-18',done:[1],owned:[],hat:0}
await initial.save(state)
const other=await openWallet(null,guest)
assert.deepEqual(other.data,state)
await initial.save({...state,coins:40,owned:[4],hat:4})
await assert.rejects(()=>other.save(state),/Wallet changed/)
console.log('Signed storage, tamper rejection, guest wallet reload and concurrent updates passed.')
async function call(method,body,cookie=''){
 const req={headers:{host:'sample.test',origin:'https://sample.test','x-campus-goose':'metrics',cookie},method,body}
 const res={setHeader(){},end(text){this.body=text}}
 await stats(req,res)
 return res
}
assert.equal((await call('GET')).statusCode,403)
assert.equal((await call('GET',null,'__Secure-goose-access=member')).statusCode,403)
const visit={device:crypto.randomUUID(),id:crypto.randomUUID(),channel:'social',screen:'touch'}
assert.equal((await call('POST',{visit,event:'campus'})).statusCode,400)
assert.equal((await call('POST',{visit,event:'anything else'})).statusCode,400)
assert.equal((await call('POST',{visit,event:'view'})).statusCode,204)
assert.equal((await call('POST',{visit,event:'solo'})).statusCode,204)
// A cached build may still report a retired game. Its visit must never
// count as a play of a new event, even across multiple in-session rounds.
for(const event of ['game-0','game-2','game-4','game-6','game-6','game-7']){
 assert.equal((await call('POST',{visit,event})).statusCode,204)
}
assert.equal((await call('POST',{visit,event:'game-8'})).statusCode,400)
rows.push({...activity(visit,'campus',false),first_seen:new Date().toISOString()})
const response=await call('GET',null,'__Secure-goose-access=owner')
assert.equal(response.statusCode,200)
const report=JSON.parse(response.body)
assert.deepEqual([report.live,report.campus,report.solo,report.sessions],[1,1,1,1])
assert.deepEqual(report.games.map(g=>[g.name,g.count]),[
 ['Oozefest',0],['Cardboard Regatta',1],['Wing Fest',0],['Bills Kickoff',1],['Homecoming Beat',1]
])
for(const secret of ['visitor',rows[0].visit,rows[0].visitor,visit.id,'sb_secret_fixture'])assert(!response.body.includes(secret))
console.log('Founder-only aggregate report, anonymous views, solo play and trusted joins passed.')
