import test from 'node:test'
import assert from 'node:assert/strict'
import {createPlayCounter} from '../src/analytics.js'

function client(){
 const saved=new Map(),calls=[]
 let lock=Promise.resolve()
 const page={
  location:new URL('https://www.kenmar.dev/campus-goose/?name=test'),
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  navigator:{locks:{request:(key,fn)=>lock=lock.then(fn)}},
  fetch:async(...args)=>{calls.push(args);return {status:204}}
 }
 return {page,calls,saved}
}
test('two tabs, a reload and a wardrobe change count once per UTC day',async()=>{
 const {page,calls,saved}=client()
 const a=createPlayCounter(page),b=createPlayCounter(page)
 const day=new Date('2026-12-12T23:59:59Z')
 await Promise.all([a(day),b(day),a(day)])
 await createPlayCounter(page)(day)
 assert.equal(calls.length,1)
 const [path,options]=calls[0]
 assert.equal(path,'/api/goose-player')
 assert.equal(options.body,undefined)
 assert.equal(options.method,'POST')
 assert.equal(options.credentials,'omit')
 assert.equal(options.referrerPolicy,'no-referrer')
 assert.deepEqual([...saved.values()],['2026-12-12'])
 await b(new Date('2026-12-13T00:00:00Z'))
 assert.equal(calls.length,2)
})
test('storage errors do not break play, and a failed count can retry',async()=>{
 const {page,calls,saved}=client()
 page.navigator={}
 const real=page.fetch
 page.fetch=async()=>{throw Error('offline')}
 const start=createPlayCounter(page)
 await start()
 assert.equal(saved.size,0)
 page.fetch=real
 page.localStorage=null
 await start();await start()
 assert.equal(calls.length,1)
})
test('no analytics for local games, offline copies, previews or other pages',async()=>{
 const {page,calls}=client()
 for(const url of ['file:///Campus-Goose.html','http://localhost:5173/','https://www.kenmar.dev/','https://preview.vercel.app/campus-goose/']){
  await createPlayCounter({...page,location:new URL(url)})()
 }
 await createPlayCounter({...page,localPlaytest:{}})()
 assert.equal(calls.length,0)
})
