// Copy just the function entry points, their dependencies, and the game.
// No development server, playtest UI or extra portfolio files are deployed.
import {copyFileSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const game=fileURLToPath(new URL('../',import.meta.url))
const output=resolve(process.argv[2]??'release')
const serverOnly=process.argv.includes('--server-only')
function write(source,destination){
 const target=resolve(output,destination)
 mkdirSync(dirname(target),{recursive:true})
 copyFileSync(resolve(game,source),target)
}
for(const file of ['flock.js','goose-player.js','goose-account.js','goose-stats.js'])write('deployment/api/'+file,'api/'+file)
for(const file of ['server/room.js','server/socket.js','server/progress.js','server/summary.js','shared/room.js','shared/jobs.js','shared/passport.js','shared/traffic.js','shared/lanes.js','shared/arcade.js','shared/matches.js','src/rules.js','src/spots.js']){
 write(file,'lib/campus-goose/'+file)
}
if(!serverOnly){
 if(!readFileSync(resolve(game,'Campus-Goose.html'),'utf8').includes('/api/goose-player'))throw Error('Rebuild the production client first')
 for(const f of ['account.js','ui.js','stats.html'])write('public/'+f,'public/campus-goose/'+f)
 write('Campus-Goose.html','public/campus-goose/index.html')
}

write('deployment/progress.sql','docs/campus-goose-progress.sql')
