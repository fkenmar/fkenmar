import assert from 'node:assert/strict'
import test from 'node:test'
import {occupies,simulation,signal,tracks} from '../shared/traffic.js'

// Project the two oriented vehicle rectangles onto each set of local axes.
function separate(a,b){
 const x=b.x-a.x,z=b.z-a.z
 const cos=Math.abs(a.dx*b.dx+a.dz*b.dz),sin=Math.abs(a.dx*b.dz-a.dz*b.dx)
 return Math.abs(x*a.dx+z*a.dz)>=a.half+b.half*cos+b.width*sin||
  Math.abs(x*a.dz-z*a.dx)>=a.width+b.width*cos+b.half*sin
}
test('the fleet completes every route, clears crossings and leaves stops',()=>{
 const sim=simulation(),fleet=sim.vehicles
 const travel=fleet.map(()=>0),waiting=fleet.map(()=>0),visited=new Set()
 for(let i=0;i<4500;i++){
  sim.advance(.2,[])
  for(const a of fleet){
   travel[a.id]+=a.speed*.2
   waiting[a.id]=a.speed<.05?waiting[a.id]+.2:0
   assert.ok(waiting[a.id]<45,'Stalled vehicle '+a.id)
   if(a.wait>0){
    const station=a.track.stations.find(p=>p.s===a.s)
    if(station){
     assert.ok(a.bus&&a.brake&&!a.speed)
     visited.add(station)
    }
   }
   for(let j=0;j<a.id;j++){
    const b=fleet[j]
    if(Math.abs(a.x-b.x)>14||Math.abs(a.z-b.z)>14)continue
    assert.ok(separate(a,b)||separate(b,a),'Overlap at '+[a.id,b.id,sim.time])
   }
  }
 }
 for(const v of fleet)assert.ok(travel[v.id]>v.track.length)
 for(const t of tracks)for(const stop of t.stations)assert.ok(visited.has(stop),stop.name)
})
test('a bus yields to a goose, then drives under it when it takes flight',()=>{
 const sim=simulation(),v=sim.vehicles[0]
 const {x,z}=v.track.points[33]
 const goose={x,z,y:0}
 sim.advance(8,[goose])
 assert.ok(v.speed===0&&v.brake)
 assert.ok(!occupies(v,x,z,0,.62))
 assert.ok(Math.hypot(x-v.x,z-v.z)<v.half+2)
 assert.ok(occupies(v,v.x,v.z,1,.3))
 assert.ok(!occupies(v,v.x,v.z,4.5,.3))
 goose.y=5
 sim.advance(5,[goose])
 assert.ok(v.s>33&&v.speed>0)
})
test('red holds a car at the line, green releases it and stops cross traffic',()=>{
 const sim=simulation(),car=sim.vehicles.find(v=>!v.bus&&v.route===2)
 const light=car.track.lights.find(l=>l.id===6)
 sim.vehicles.splice(0,sim.vehicles.length,car)
 sim.advance(13,[])
 car.s=light.s-car.half-12;car.speed=5;car.wait=0
 car.next=car.stops.findIndex(p=>p.s>car.s)
 sim.advance(7,[])
 assert.equal(signal(sim.time,light.id,light.cross),1)
 assert.ok(Math.abs(car.s+car.half-light.s)<.01&&car.speed===0&&car.brake)
 sim.advance(14,[])
 assert.equal(signal(sim.time,light.id,light.cross),-1)
 assert.equal(signal(sim.time,light.id,!light.cross),1)
 assert.ok(car.s>light.s)
})

test('Boulevard buses use separate carriageways and stream only in the expanded district',()=>{
 const sim=simulation()
 const south=tracks.find(t=>t.label==='Boulevard')
 const north=tracks.find(t=>t.label==='Ridge Lea')
 for(const [track,direction] of [[south,1],[north,-1]]){
  assert.ok(track.stations.length&&track.lights.length)
  const points=track.points
  const i=points.findIndex(p=>p.x < -3000&&Math.abs(p.z-652)<1)
  assert.ok(i>0)
  assert.ok((points[i].z-points[i-1].z)*direction>.9)
  assert.ok((points[i].x+3059)*direction < -5)
 }
 // The simulation uses separate leader lists for these geographically
 // isolated roads. Verify that no future edit brings them into range.
 const westEdge=Math.min(...tracks.slice(0,5).map(t=>Math.min(...t.points.map(p=>p.x))))
 assert.ok([south,north].every(t=>t.points.every(p=>p.x<westEdge-65)))
 const routes=p=>new Set(sim.snapshot(p).filter((_,i)=>i%3===1).map(id=>sim.vehicles[id].track))
 const plaza={x:-3054,z:260}
 assert.deepEqual(routes(plaza),new Set([south,north]))
 assert.equal(routes({...plaza,oldGames:true}).size,0)
 const union=routes({x:-28,z:-159})
 assert.ok(union.size&&!union.has(north)&&!union.has(south))
})
