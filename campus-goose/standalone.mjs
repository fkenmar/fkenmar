// Build a self-contained copy for offline play, including attribution.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const file=path=>read('dist/'+path,'utf8')
const uri=(path,type)=>'data:'+type+';base64,'+read('dist/'+path).toString('base64')
let html=file('index.html')
  .replaceAll('/goose.svg',uri('goose.svg','image/svg+xml'))
  .replace(/<link rel="stylesheet" crossorigin href="\/(.*?)">/,(_,path)=>{
    const css=file(path).replace(/url\(\/(.*?)\)/g,(_,font)=>'url('+uri(font,'font/'+font.split('.').pop())+')')
    return '<style>'+css+'</style>'
  })
  .replace(/<script type="module" crossorigin src="\/(.*?)"><\/script>/,(_,path)=>'<script type="module">'+file(path).replaceAll('</script','<\\/script')+'</script>')
const licenses=['three','@vercel/analytics','@fontsource/fredoka','@fontsource-variable/nunito'].map(name=>read('node_modules/'+name+'/LICENSE','utf8')).join('\n')
write('Campus-Goose.html',html+'\n<!--\n'+licenses.replaceAll('--','—')+'\n-->\n')
