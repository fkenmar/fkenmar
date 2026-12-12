import {defineConfig} from 'vite'
import {attach} from './server/socket.js'

// In this development branch the page and the room share a local origin.
function enableRoom({httpServer}){
 if(httpServer)attach(httpServer)
}
export default defineConfig({
 plugins:[{name:'campus-playtest',configureServer:enableRoom,configurePreviewServer:enableRoom}],
 server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}
})
