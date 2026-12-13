import {createServer} from 'node:http'
import {attach} from '../lib/campus-goose/server/socket.js'

// Vercel Fluid compute can serve many socket upgrades from a single instance.
// Each instance hosts one campus. No names or chat go to traffic analytics.
const server=createServer((req,res)=>{
 res.writeHead(426,{'Cache-Control':'no-store',Upgrade:'websocket'})
 res.end('WebSocket required')
})
attach(server,{
 dedicated:true,
 report:entry=>console.warn(JSON.stringify({event:'goose_report',...entry}))
})
export default server
