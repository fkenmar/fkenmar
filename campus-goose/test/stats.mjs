// Run after deployment/export.mjs. No external requests or real accounts.
import assert from 'node:assert/strict'
import stats from '../release/api/goose-stats.js'
import {activity} from '../server/progress.js'
const url='https://example.supabase.co'
process.env.GOOSE_SUPABASE_URL=url
process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY='test-public'
process.env.GOOSE_SUPABASE_SECRET_KEY='sb_secret_fixture'
process.env.VERCEL_ENV='production'
const rows=[]
global.fetch=async(path,{headers,body})=>{
 if(path.includes('goose_roles')){
  assert.equal(headers.apikey,'test-public')
  return Response.json(headers.Authorization==='Bearer owner'?[{role:'founder'}]:[])
 }
 assert.equal(headers.apikey,'sb_secret_fixture')
 if(body){
  rows.push({...JSON.parse(body),first_seen:new Date().toISOString()})
  return new Response(null,{status:204})
 }
 return Response.json(path.includes('offset=0')?rows:[])
}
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
rows.push({...activity(visit,'campus',false),first_seen:new Date().toISOString()})
const response=await call('GET',null,'__Secure-goose-access=owner')
assert.equal(response.statusCode,200)
const report=JSON.parse(response.body)
assert.deepEqual([report.live,report.campus,report.solo,report.sessions],[1,1,1,1])
for(const secret of ['visitor',rows[0].visit,rows[0].visitor,visit.id,'sb_secret_fixture'])assert(!response.body.includes(secret))
console.log('Founder-only aggregate report, anonymous views, solo play and trusted joins passed.')
