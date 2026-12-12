import {build} from 'vite'
import {readFileSync as read,writeFileSync as write} from 'node:fs'

const [bundle]=await build({
 configFile:false,logLevel:'error',
 build:{write:false,lib:{entry:'portable/host.js',name:'LocalRoom',formats:['iife']}}
})
const text=path=>read(path,'utf8')
const game=text('Campus-Goose.html').replace('<head>',()=>'<head><script>'+text('portable/client.js')+'</script><style>#solo{display:none}#join{margin-bottom:7px}</style>')
// Keep markup inside the plain-text template inert until a player opens it.
const result=text('portable/index.html')
 .replace('<!-- GAME -->',()=>JSON.stringify(game).replaceAll('<','\\u003c'))
 .replace('<!-- HOST -->',()=>bundle.output[0].code.replaceAll('</script','<\\/script'))
write('Campus-Goose-Playtest.html',result)
