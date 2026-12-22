import {stops} from './spots'
import {venues} from '../shared/arcade.js'
import {levelAt,rewards,featuredStop,stampValue,dayXP,weeklyCoins,extraCoins,stampXP,gameXP,questXP} from '../shared/passport.js'
import {dailyLimit} from '../shared/jobs.js'
import {landmark,landmarkKind} from './map-art'
import {passportArt,rewardArt} from './passport-art'
import {icon} from './icons'

const titles=['Gosling','Campus regular','Wing expert','Snowbird','Herd leader','Buffalo legend']
const stampArt=i=>landmark(landmarkKind(i))
const coin='<i class="coin" aria-hidden="true">★</i>'
const check='<span class="postCheck" aria-label="Collected">✓</span>'
export function drawPassport(el,q,hat){
 const {xp,days,stamps,featured,games,today}=q.passport
 const {level,reward,start,end}=levelAt(xp)
 const current=featuredStop(q.day),i=featured?featuredStop(q.day,1):current
 const earned=days%7||(!days||!today?0:7)
 const disabled=!!q.active
 const expanded=el.querySelector('details')?.open
 const badge=reward?rewardArt(reward.id):coin
 const next=reward?.name??extraCoins+' coins'
 const button=reward?'button':'div'
 const amount=stampValue(q,i)
 const credits=today?'Today’s activity bonus earned':'First stamp, quest or scored round earns +'+dayXP+' XP today'
 const spot=featured?'Tomorrow’s stop':'Today’s stop · +'+amount+' XP'
 el.innerHTML=`
  <div class="passHero">
   ${passportArt()}
   <div class="passTitle"><small>LEVEL ${level}</small><h2>${titles[Math.min(level-1,titles.length-1)]}</h2></div>
   <${button} class="nextPrize" ${reward?'data-prize="'+reward.id+'" aria-label="Preview '+next+'"':''}>${badge}</${button}>
   <div class="xpTrack" role="progressbar" aria-label="Level progress" aria-valuemin="${start}" aria-valuenow="${xp}" aria-valuemax="${end}"><div style="width:${100*(xp-start)/(end-start)}%"></div></div>
   <div class="xpLegend"><b>${xp} / ${end} XP</b><span>Next · ${next}</span></div>
  </div>
  <div class="todayStop${featured?' stamped':''}">
   ${stampArt(i)}
   <div><small>${spot}</small><strong>${stops[i][0]}</strong>
   <span>${featured?'Today’s bonus earned':disabled?'Finish your quest first':'Land and honk'}</span></div>
   ${featured?check:'<button data-warp="'+i+'" '+(disabled?'disabled':'')+'>Go '+icon('right')+'</button>'}
  </div>
  <div class="passWays">
   <button data-action="quests"><b>Quests · ${q.done.length}/${dailyLimit}</b><span>+${questXP} XP each</span>${icon('right')}</button>
   <button data-action="games"><b>Games · ${games.length}/${venues.length}</b><span>+${gameXP} XP each</span>${icon('right')}</button>
  </div>
  <section class="passWeek">
   <div class="passHeading"><h3>Active days</h3><span>7 days earn ${coin} ${weeklyCoins}</span></div>
   <div class="punches" aria-label="${earned} of 7 active days">${Array.from({length:7},(_,i)=>
    '<i class="'+(i<earned?'punched':i===earned&&!today?'nextPunch':'')+'">'+(i<earned?'✓':i+1)+'</i>').join('')}</div>
   <p>${credits}. You keep your days even if you take a break.</p>
  </section>
  <section class="prizes">
   <div class="passHeading"><h3>Level rewards</h3><span>Tap to try on</span></div>
   <div class="hatShelf">${rewards.map((g,n)=>`
    <button data-prize="${g.id}" title="${g.name}" aria-label="Level ${n+2}, ${g.name}, ${xp<g.xp?g.xp+' XP':hat===g.id?'wearing':'unlocked'}" class="${hat===g.id?'worn':xp>=g.xp?'unlocked':''}">
     ${rewardArt(g.id)}<small>${hat===g.id?'On':xp>=g.xp?'✓ Lv '+(n+2):'Lv '+(n+2)}</small>
    </button>`).join('')}</div>
  </section>
  <details class="stampBook" ${expanded?'open':''}>
   <summary><h3>Landmark stamps</h3><b>${stamps.length} / ${stops.length}</b>${icon('right')}</summary>
   <p>${disabled?'Finish your current quest before traveling.':'Pick a stop and honk on the ground. Each new stamp earns '+stampXP+' XP.'}</p>
   <div class="stampGrid">${stops.map(([name],id)=>`
    <button data-warp="${id}" ${disabled?'disabled':''} aria-label="Travel to ${name}${stamps.includes(id)?', collected':''}" class="${stamps.includes(id)?'collected':''}">
     ${stamps.includes(id)?check:''}${stampArt(id)}<span>${name}</span>
    </button>`).join('')}</div>
  </details>`
}
