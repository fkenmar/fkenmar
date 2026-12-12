import {CampusRoom} from '../shared/room.js'

// Only the two embedded players can join. No logins, sockets or stored
// reports. The room's game rules and network messages match the hosted game.
const ids=new Map()
const room=new CampusRoom(null,token=>{
 if(!ids.has(token))ids.set(token,'local-'+(ids.size+1))
 return ids.get(token)
})
const game=JSON.parse(document.querySelector('#game').textContent)
const players=document.querySelector('main')
const toggle=document.querySelector('#toggle')
const hint=document.querySelector('#hint')
const ports=new Map()
function close(frame){
 const connection=ports.get(frame)
 if(!connection)return
 if(connection.player)room.leave(connection.player)
 connection.port.close()
 ports.delete(frame)
}
function add(slot){
 const frame=document.createElement('iframe')
 frame.name='player'+slot
 frame.title='Goose '+slot
 frame.srcdoc=game
 players.append(frame)
}
window.addEventListener('message',event=>{
 if(event.data!=='campus-join'||event.ports.length!==1)return
 const frame=[...players.children].find(f=>f.contentWindow===event.source)
 if(!frame)return
 close(frame)
 const port=event.ports[0],connection={port}
 ports.set(frame,connection)
 const socket={send:data=>port.postMessage(JSON.stringify(data))}
 port.onmessage=({data})=>{
  if(ports.get(frame)!==connection)return
  if(data===null){close(frame);return}
  const message=JSON.parse(data)
  if(connection.player){room.receive(connection.player,message);return}
  if(message.type!=='join')return
  const result=room.join(socket,message)
  if(typeof result==='string'){
   socket.send(result==='duplicateTab'?{type:result}:{type:'rejected',text:result})
   return
  }
  connection.player=result
 }
})
setInterval(()=>room.flush(),1000/15)
toggle.onclick=()=>{
 const second=players.children[1]
 if(second){
  close(second)
  second.remove()
 }else add(2)
 toggle.textContent=second?'+ Add player':'Remove player 2'
 toggle.setAttribute('aria-pressed',String(!second))
 hint.textContent=second?'On this device':'Click a side to control it'
}
add(1)
