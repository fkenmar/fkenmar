export const limits=[-807,-1140,766,259]
// Arrival point and camera bearing. The map can take the player directly to each viewpoint.
export const stops=[
 ['Student Union',-28,-159,1.84],['Baird Point',282,-305,-.097],['Center for the Arts',149,-16,-.159],
 ['The Spine',-141,-83,1.57],['Furnas Hall',-215,-169,-.84],['Capen Hall',-343,-30,.47],
 ['Lake LaSalle',116,-181,-.81],['The Commons',6,-264,Math.PI],
 ['Davis Hall',-192,-357,Math.PI-.45],['Ellicott Complex',6,-920,.78],['Broadview Arena',198,-6,-1.57],['Broadview Stadium',610,139,0]
]

export function arrival(index,slot=0){
 const [,x,z,angle]=stops[index]
 // Lake LaSalle has an obstruction on the right edge of the fifth row.
 const outer=index===6?-4:4
 const across=[0,1,-1,2,-2,3,-3,outer][slot%8]*1.36
 const forward=Math.floor(slot/8)*1.9
 return {
  x:x+Math.cos(angle)*across-Math.sin(angle)*forward,
  z:z-Math.sin(angle)*across-Math.cos(angle)*forward,
  heading:angle+.74
 }
}
