// The parent page runs the room in memory. Each player gets a private port
// with the small subset of the WebSocket interface used by the game.
window.localPlaytest={
 slot:window.name,
 open(){
  const {port1,port2}=new MessageChannel()
  const socket={
   readyState:1,bufferedAmount:0,
   send(data){port1.postMessage(data)},
   close(){
    if(socket.readyState===3)return
    socket.readyState=3
    port1.postMessage(null)
    port1.close()
    socket.onclose?.()
   }
  }
  port1.onmessage=event=>socket.onmessage?.(event)
  window.parent.postMessage('campus-join','*',[port2])
  queueMicrotask(()=>socket.onopen?.())
  return socket
 }
}
