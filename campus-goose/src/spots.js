export const limits=[-3260,-1670,1840,1980]
export const onCampus=(x,z)=>x>=-807&&x<=766&&z>=-1140&&z<=259
// Arrival point and camera bearing. The map can take the player directly to each viewpoint.
const campus=[
 ['Student Union',-28,-159,1.84,.081],['Baird Point',282,-305,-.097,.037],['Center for the Arts',149,-16,-.159,.001],
 ['The Spine',-141,-83,1.57,.12],['Furnas Hall',-215,-169,-.84,-.208],['Capen Hall',-343,-30,.47,-.11],
 ['Lake LaSalle',116,-181,-.81,.185],['The Commons',6,-264,Math.PI,-.143],
 ['Davis Hall',-192,-357,Math.PI-.45,-.112],['Ellicott Complex',6,-920,.78,-.082],['Broadview Arena',201,-6,-1.57,.077],['Broadview Stadium',610,139,0,.14]
]

// Append destinations so existing multiplayer indices remain stable.
export const campusCount=campus.length
export const stops=[...campus,
 ['University Place',-1271,334,.23,-.08],['Maple Ridge',-1555,762.5,1.57,.01],['Anchor Bar',-1477,1012,0,.045],
 ['Northtown Center',203,503,Math.PI+.071,.012],['Audubon Fields',507,625,-.75,.22],['Muir Lake',691,-1172,0,.13],
 ['Sweet Home High',-983,-992,0,.07],['Getzville Plaza',1290,-1540,-1.98,.045],['Kunz Stadium',-582,355,.625,.14],
 ['The Boulevard',-2702,144,3.24,-.072],['Trader Joe’s',-2993,271,.055,-.07],
 ['Boulevard Mall',-2944,1297,-1.52,-.05],['Wegmans',-2622,1160,-1.62,-.079],
 ['North Bailey',-2486,946,.16,-.06],['Liberty Square',-2403,-664,.4,-.035]
]

// Fit full-room arrivals on the sidewalk beside the driving lanes.
// Row spacing, rows behind the arrival point and optional grid bearing.
const formations={0:[1.36,1],2:[1.54,2],5:[1.9,1,1.57],8:[1.36,4,1.57]}
export function arrival(index,slot=0){
 const [,x,z,angle]=stops[index]
 // Lake LaSalle has an obstruction on the right edge of the fifth row.
 const outer=index===6?-4:4
 const across=[0,1,-1,2,-2,3,-3,outer][slot%8]*1.36
 const [spacing,behind,bearing=angle]=formations[index]??[1.9,0]
 const row=Math.floor(slot/8)
 const forward=(row>=7-behind?row-7:row)*spacing
 return {
  x:x+Math.cos(bearing)*across-Math.sin(bearing)*forward,
  z:z-Math.sin(bearing)*across-Math.cos(bearing)*forward,
  heading:angle+.74
 }
}
