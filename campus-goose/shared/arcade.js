// Campus locations and deterministic round rules shared by the game and room.
export const venues=[
 {name:'Bagel Blitz',spot:0,place:'Student Union',x:-40.5,z:-160,kind:'bagel',color:'#f57546',
  goal:'Tap the bagels before they disappear. Avoid the hot peppers!'},
 {name:'LaSalle Dash',spot:6,place:'Lake LaSalle',x:121,z:-192,kind:'lake',color:'#10adaf',
  goal:'Switch lanes to catch life rings. Dodge the red buoys.'},
 {name:'Capen Pairs',spot:5,place:'Capen Hall',x:-351,z:-39,kind:'pairs',color:'#8266d9',
  goal:'Flip two cards at a time. Match the six pairs to deal a fresh board.'}
]
export const roundMs=24000,readyMs=2200
export const distanceTo=(p,v)=>Math.hypot(v.x-p.x,v.z-p.z)
export const atVenue=(p,index)=>!!venues[index]&&distanceTo(p,venues[index])<26

// Seeding both boards alike gives each goose the same sequence of challenges.
function draw(seed,turn,size){
 let state=(seed+Math.imul(turn+1,0x9e3779b9))>>>0
 const cells=Array.from({length:size},(_,i)=>i)
 for(let i=size-1;i>0;i--){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  const j=Math.floor((state/4294967296)*(i+1))
  ;[cells[i],cells[j]]=[cells[j],cells[i]]
 }
 return cells
}
export function ringTime(i){return 1750+i*1060-Math.min(i,24)**2*8}
export function lanes(seed,i){return draw(seed,i,3)}
export function tray(seed,i){return draw(seed,i,9)}
export function deal(seed,i){return draw(seed,i,12).map(n=>n%6)}
export function freshBoard(){
 return {score:0,turn:0,found:0,first:-1,second:-1,flipAt:0,lane:1,combo:0,delta:0,hit:-1,at:-1500}
}
function points(s,n,now,hit){
 s.score=Math.max(0,s.score+n);s.delta=n;s.at=now;s.hit=hit
 s.combo=n>0?s.combo+1:0
}
export function advance(game,seed,s,ms){
 if(ms<0)return
 ms=Math.min(ms,roundMs)
 if(game===0){
  const turn=Math.floor(ms/1200)
  if(turn!==s.turn){s.turn=turn;s.found=0}
 }else if(game===1){
  while(ringTime(s.turn)<=ms){
   const [ring,buoy]=lanes(seed,s.turn++)
   points(s,s.lane===ring?10:s.lane===buoy?-5:0,ms,s.lane)
  }
 }else if(s.second>=0&&ms>=s.flipAt){
  s.first=s.second=-1
  if(s.found===4095){s.turn++;s.found=0}
 }
}
// The only input is a cell or lane. Scores and timings come from the round.
export function play(game,seed,s,ms,cell,turn){
 if(!Number.isInteger(cell)||cell<0||cell>=[9,3,12][game]||ms<0||ms>=roundMs)return
 advance(game,seed,s,ms)
 if(game===1){s.lane=cell;return}
 if(turn!==s.turn||s.found&(1<<cell))return
 if(game===0){
  const slot=tray(seed,s.turn).indexOf(cell)
  if(slot>2)return
  s.found|=1<<cell
  points(s,slot===2?-5:5,ms,cell)
 }else{
  if(s.second>=0||s.first===cell)return
  if(s.first<0){s.first=cell;return}
  const cards=deal(seed,s.turn),pair=cards[s.first]===cards[cell]
  s.second=cell;s.flipAt=ms+(pair?240:670)
  if(pair){
   s.found|=1<<s.first|1<<cell
   points(s,s.found===4095?25:10,ms,cell)
  }else points(s,0,ms,cell)
 }
}
