import {world,group,box,tube,panel,canvasMat,cos,sin} from './kit'
import {data,stops,footprint,barrier,blocked} from './land'

// Surveyed traffic signal nodes on the main routes. Each group of lights
// shares one mast and street blade to keep the approaches readable.
const signals=[
 [-1118,0,'Rensch Rd',0],[-1118,-476,'Chestnut Ridge Rd',0],
 [-1139,-1367,'Skinnersville Rd',0],[-1133,-927,'Sweet Home Rd',0],
 [-589,975,'Flint Rd',1.57],[-1565,1029,'Sweet Home Rd',1.57],
 [-1435,1031,'Corporate Pkwy',1.57],[310,960,'Maplemere Rd',1.57],
 [294,322,'Amherst Manor Dr',-.11],[927,-888,'North Forest Rd',-.55],
 [1360,-721,'Stahl Rd',1.85],[496,-1194,'Audubon Pkwy',.84]
]
const paint=[0xf8f4eb,0xc7402d,0x49627a,0xbfc7ce,0x344148,0x294670,0xf0e6cf]
const tire=0x252e37,windshield=0x384e60
export function streets(){
 for(const [x,z,label,a] of signals){
  const sign=canvasMat(512,96,c=>{
   c.fillStyle='#116844';c.fillRect(0,0,512,96)
   c.strokeStyle='#f8f9f3';c.lineWidth=5;c.strokeRect(4,4,504,88)
   c.font='bold 57px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText(label,256,68,475)
  })
  for(const s of [-1,1]){
   const g=group(world,x,0,z);g.rotation.y=a+(s===1?0:Math.PI)
   g.translateZ(-6)
   tube(g,0x666971,8,3.59,0,.17,7.18,.105)
   box(g,0x61676b,3.8,6.57,0,8.6,.18,.18)
   barrier(x+s*(8*cos(a)-6*sin(a)),z+s*(-8*sin(a)-6*cos(a)),.32,.32,7.2)
   for(const i of [0,3.2]){
    box(g,0xd78924,i,5.92,0,.55,1.34,.32)
    for(const j of [-1,0,1])box(g,j===s?(j>0?0xe04527:0x38ce85):0x34363b,i,5.92+j*.4,.18,.32,.32,.1)
   }
   panel(g,sign,5.93,6.51,.15,3.45,.7)
  }
 }
 // Two rows at the cinema, between the mapped east-west parking aisles.
 const cinema=[]
 for(const z of [758,766.9]){
  for(let i=0;i<=15;i++){
   box(world,0xe5e3cf,-1571.5+3*i,.027,z,.1,.012,4.96)
  }
  cinema.push([-1570,z,0],[-1540,z,0])
 }
 for(const [i,[x,z,a]] of [...data.parking,...cinema].entries()){
  if(stops.some(([,u,v])=>Math.hypot(u-x,v-z)<15)||blocked(x,z,0,2.5))continue
  const g=group(world,x,0,z);g.rotation.y=a
  const color=paint[i%paint.length],tall=i%3===2
  box(g,tire,0,.35,0,1.78,.32,4.02)
  box(g,color,0,.72,0,1.88,.62,4.28)
  box(g,windshield,0,1.22,tall?-.42:-.1,1.69,.54,tall?3.12:2.43)
  box(g,color,0,1.52,tall?-.42:-.1,1.72,.12,tall?3.18:2.48)
  for(const s of [-1,1]){
   box(g,color,s*.84,1.27,-.14,.065,.51,.11)
   box(g,0xffefc8,s*.62,.77,2.15,.47,.19,.04)
   box(g,0xa8342a,s*.62,.77,-2.15,.47,.19,.04)
   box(g,0xf4eecd,s*1.46,.024,0,.08,.009,4.82)
   for(const j of [-1,1]){
    tube(g,tire,s*.91,.36,j*1.38,.35,.18,.35,8).rotation.z=Math.PI/2
   }
  }
  footprint([[-.94,-2.14],[.94,-2.14],[.94,2.14],[-.94,2.14]].map(([u,v])=>
   [x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]),1.59)
 }
}
