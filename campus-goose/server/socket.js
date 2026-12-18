import {WebSocketServer,WebSocket} from 'ws'
import {mkdtempSync,appendFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Room} from './room.js'
import {playerName,capacity,voiceSamples,speakerIdBytes} from '../src/rules.js'

// Leave space for pending handshakes so a full room can reply to new guests.
const connectionLimit=capacity+24

export function attach(server,{dedicated=false,report,verify,claimed,wallet,monitor}={}){
 let reports
 const room=new Room(report??(entry=>{
  if(!reports){
   reports=join(mkdtempSync(join(tmpdir(),'goose-lab-')),'reports.jsonl')
   console.info('Private playtest reports:',reports)
  }
  appendFileSync(reports,JSON.stringify(entry)+'\n',{mode:0o600})
 }))
 const sockets=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
 function upgrade(req,socket,head){
  if(!dedicated&&req.url!=='/api/flock')return
  // Do not let unrelated pages connect to a local playtest.
  const sameOrigin=(dedicated?['https://']:['http://','https://']).some(scheme=>req.headers.origin===scheme+req.headers.host)
  const proxyOrigin=!dedicated&&process.env.PLAYTEST_ORIGIN
  if((!sameOrigin&&(!proxyOrigin||req.headers.origin!==proxyOrigin))||sockets.clients.size>=connectionLimit){
   socket.destroy();return
  }
  // Optional account check (founder role, username). Failures just mean a guest goose.
  const checked=verify?Promise.race([Promise.resolve().then(()=>verify(req)).catch(()=>false),new Promise(r=>setTimeout(()=>r(false),3000))]):Promise.resolve(false)
  checked.then(result=>sockets.handleUpgrade(req,socket,head,ws=>{
   const account=result&&typeof result==='object'?result:{founder:result===true}
   ws.accountId=account.accountId
   ws.founder=account.founder===true
   ws.username=typeof account.username==='string'?account.username:null
   sockets.emit('connection',ws,req)
  }))
 }
 server.on('upgrade',upgrade)
 sockets.on('connection',ws=>{
  let p,tracking
  const socket={accountId:ws.accountId,founder:ws.founder===true,username:ws.username,close(){ws.close()},send(event){
   if(ws.readyState!==WebSocket.OPEN)return
   if(ws.bufferedAmount>262144)return ws.terminate()
   ws.send(JSON.stringify(event))
  },audio(id,volume,frame){
   // Each listener gets the server's sender ID and distance gain. Drop
   // late audio instead of letting it back up gameplay messages.
   if(ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>16384)return
   const packet=Buffer.alloc(speakerIdBytes+1+voiceSamples)
   packet.write(id,0,speakerIdBytes,'ascii')
   packet[speakerIdBytes]=Math.round(255*volume)
   frame.copy(packet,speakerIdBytes+1)
   ws.send(packet)
  }}
  const timer=setTimeout(()=>ws.close(1008,'Join timeout'),10000)
  ws.alive=true
  ws.on('pong',()=>ws.alive=true)
  ws.on('error',()=>ws.terminate())
  ws.on('close',()=>{clearTimeout(timer);tracking?.close();if(p)room.leave(p)})
  let messages=0,since=Date.now(),joining=false
  ws.on('message',(data,binary)=>{
   if(Date.now()-since>=1000){messages=0;since=Date.now()}
   if(++messages>120){ws.close(1008,'Too many messages');return}
   if(binary){
    if(!p||data.length!==voiceSamples)return ws.close(1008)
    return room.audio(p,data)
   }
   let msg
   try{msg=JSON.parse(data.toString())}catch{ws.close(1007);return}
   if(typeof msg?.type!=='string'){ws.close(1008);return}
   if(p)return room.receive(p,msg)
   if(msg.type!=='join'){ws.close(1008);return}
   if(joining)return
   joining=true
   // Guests can't take a name an account has claimed. Signed-in players join as their username.
   const name=playerName(msg.name)
   // An expected account must not silently fall back to guest name checks.
   if(msg.account===true&&!socket.username){
    socket.send({type:'sessionExpired'})
    ws.close()
    return
   }
   const check=!claimed||socket.username||!name?Promise.resolve(false):
    Promise.race([Promise.resolve().then(()=>claimed(name)),new Promise((_,no)=>setTimeout(()=>no(Error('timeout')),3000))])
   check.then(taken=>{
    if(!taken)return null
    if(!msg.flexible)return 'That name belongs to an account. Sign in or pick another.'
    msg.name=room.guestName(name)
    return null
   },
    ()=>'Couldn’t check that name. Try again in a moment.').then(async refusal=>{
    if(!refusal&&wallet&&msg.jobs===1&&ws.readyState===WebSocket.OPEN){
     try{socket.wallet=await wallet(socket.accountId,msg.guest)}
     catch{socket.wallet={storage:'offline'}}
    }
    joining=false
    if(ws.readyState!==WebSocket.OPEN)return
    const result=refusal??room.join(socket,msg)
    if(typeof result==='string'){
     socket.send(result==='duplicateTab'?{type:result}:{type:'rejected',text:result})
     ws.close()
     return
    }
    clearTimeout(timer);p=result
    tracking=monitor?.(msg.visit)
    socket.track=tracking?.track
   })
  })
 })
 const heartbeat=setInterval(()=>{
  for(const ws of sockets.clients){
   if(!ws.alive)ws.terminate()
   else{ws.alive=false;ws.ping()}
  }
 },15000)
 const broadcast=setInterval(()=>room.flush(),1000/15)
 heartbeat.unref();broadcast.unref()
 function stop(){
  clearInterval(heartbeat);clearInterval(broadcast)
  server.off('upgrade',upgrade)
  for(const ws of sockets.clients)ws.terminate()
  sockets.close()
 }
 server.once('close',stop)
 return {room,stop}
}
