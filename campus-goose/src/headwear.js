import {T,group,mesh,tube,box,ball,pole,sin,cos,TAU} from './kit'
const ink=0x18233e,cream=0xfff4df,ruby=0xe83c55,gold=0xffc72b
const visorRing=new T.TorusGeometry(.195,.022,8,28).rotateX(Math.PI/2)
// Local to the animated head. All pieces are baked into the same mesh.
export function headwear(g,id){
 const brim=(c,r=.305,y=.052)=>tube(g,c,0,y,0,r,.035,r,32)
 const band=(c,r,y,h=.047)=>tube(g,c,0,y,0,r,h,r,32)
 switch(id){
  case 4:
   brim(ink);tube(g,0x34334c,0,.19,0,.19,.28,.215,24)
   band(ruby,.204,.118,.065);box(g,gold,0,.118,-.21,.069,.055,.018);break
  case 5:
   brim(0xf1ac47,.37);brim(0xffd579,.354,.062)
   ball(g,0xffcc69,0,.067,0,.221,.17,.225,2);band(0xe05341,.224,.104)
   ball(g,cream,.204,.12,-.1,.045);break
  case 6:
   for(let i=0;i<12;i++){
    const a=i*Math.PI/12,b=a+Math.PI/12
    pole(g,ink,[.25*cos(a),.26*sin(a)-.127,0],[.25*cos(b),.26*sin(b)-.127,0],.024)
   }
   for(const s of [-1,1])for(const [x,r,c] of [[.218,.115,ink],[.264,.094,0x23c3a8],[.29,.053,cream]])
    tube(g,c,s*x,-.117,0,r,.053,r,18).rotation.z=Math.PI/2
   break
  case 7:
   brim(0xffae11,.241)
   ball(g,0xffad09,0,.055,-.22,.213,.028,.12,1)
   ball(g,gold,0,.06,0,.231,.194,.231,2)
   for(const x of [-.086,0,.086])ball(g,0xffaf09,x,.07,0,.033,.2-Math.abs(x)*.22,.22,2)
   break
  case 8:
   band(cream,.194,.143,.19);band(0xcad7e8,.198,.074,.021)
   for(let i=0;i<8;i++)ball(g,0xfffdf3,.164*cos(i*TAU/8),.26,.164*sin(i*TAU/8),.123,.145,.123,2)
   ball(g,cream,0,.31,0,.19,.128,.19,2);break
  case 9:
   ball(g,0x9d512b,0,.063,.01,.36,.039,.324,2)
   for(const s of [-1,1])ball(g,0xb96632,s*.273,.09,0,.10,.032,.245,2).rotation.z=s*.41
   tube(g,0xbf7440,0,.167,0,.213,.19,.182,20)
   band(0x583627,.214,.116);ball(g,gold,0,.119,-.218,.047,.047,.014)
   break
  case 10:
   for(let i=0;i<8;i++)ball(g,[ruby,0x5cbaf8,gold,0x06c186][i%4],.112*sin(i*TAU/8),.094,.112*cos(i*TAU/8),.103,.112,.103,1)
   band(0x1e599f,.214,.043);tube(g,ink,0,.23,0,.012,.12)
   for(const s of [-1,1])ball(g,ruby,s*.116,.298,0,.113,.012,.039,1).rotation.x=s*.3
   ball(g,gold,0,.3,0,.038);break
  case 11:
   band(ink,.18,.11,.15)
   box(g,0x224684,0,.199,0,.49,.037,.49).rotation.y=.785
   ball(g,gold,0,.23,0,.028)
   pole(g,gold,[0,.223,0],[.31,.223,0],.011)
   pole(g,gold,[.31,.223,0],[.311,.072,0],.011)
   tube(g,gold,.311,.022,0,.035,.097,.015);break
  case 12:
   brim(0x5538ab,.32)
   tube(g,0x6d48df,0,.276,0,.222,.45,.019,20).rotation.z=-.15
   band(gold,.209,.111)
   for(let j=0;j<8;j++)ball(g,cream,.13*sin(j*TAU/8),.23,.13*cos(j*TAU/8),.024,.035,.024)
   ball(g,gold,.035,.519,0,.043);break
  case 13:
   band(0x1c996b,.212,.065)
   for(let i=0;i<9;i++){
    const a=i*TAU/9,x=.205*sin(a),z=.205*cos(a)
    for(let j=0;j<5;j++){
     const b=j*TAU/5
     ball(g,[0xff6994,cream,0xcb90f9][i%3],x+.043*cos(a)*cos(b),.083+.043*sin(b),z-.043*sin(a)*cos(b),.035)
    }
    ball(g,gold,1.1*x,.083,1.1*z,.035)
   }
   break
  case 14:
   brim(cream,.21)
   for(const s of [-1,1])for(const [r,h,z,c] of [[.078,.221,0,cream],[.048,.172,-.035,0xff9dae]])
    ball(g,c,.135*s,.222,z,r,h,r*.74,2).rotation.z=-s*.24
   break
  case 15:
   g.rotation.z=-.16
   for(let i=0;i<28;i++){
    const a=i*TAU/28,b=a+TAU/28
    pole(g,0xffda38,[.244*sin(a),.21,.244*cos(a)],[.244*sin(b),.21,.244*cos(b)],.022)
   }
   for(const s of [-1,1])for(let i=0;i<3;i++)
    ball(g,cream,s*(.222+i*.034),.014+i*.044,.036,.029,.104,.065,1).rotation.z=-s*.67
   break
  case 16:{
   // Varsity visor. The open band shows the goose's head from above.
   const blue=0x0854ce
   mesh(g,visorRing,blue,0,.034,0,1,1.95,1)
   mesh(g,visorRing,gold,0,.067,0,1,.51,1)
   const bill=group(g,0,.008,-.235)
   bill.rotation.x=-.08
   ball(bill,gold,0,0,0,.231,.019,.186,2)
   ball(bill,blue,0,.011,.006,.226,.021,.179,2)
   // Matching wing flashes on the front and back.
   for(const s of [-1,1]){
    for(const x of [-1,1])for(let j=0;j<2;j++)
     box(g,j?cream:gold,x*(.044-j*.012),.04-j*.018,s*.211,.094-j*.025,.013,.012).rotation.set(0,s*x*.221,x*.27)
    box(g,gold,0,.034,s*.225,.041,.041,.016).rotation.z=Math.PI/4
   }
   break
  }
  case 17:{
   // Buffalo wing on a tied kitchen bandana.
   band(0xb51632,.209,.045,.081)
   band(ruby,.217,.05,.054)
   band(cream,.214,.024,.012)
   ball(g,ruby,-.105,.057,.182,.065,.056,.05,1)
   for(const s of [-1,1])
    ball(g,ruby,-.146+s*.057,-.012,.219,.038,.116,.02,1).rotation.z=s*.51-.45
   const wing=group(g,0,.213,0)
   wing.rotation.z=.39
   pole(wing,cream,[.045,0,0],[.252,0,0],.039,.031)
   for(const s of [-1,1])ball(wing,cream,.266,s*.032,0,.051,.046,.048,1)
   ball(wing,0xc44614,-.07,0,0,.182,.124,.118,2)
   ball(wing,0xf16a13,-.108,.023,0,.157,.119,.119,2)
   ball(wing,0xe6510e,.047,.001,0,.113,.082,.086,1)
   for(const s of [-1,1]){
    ball(wing,0xffbd57,-.135,.088,s*.098,.049,.017,.014,1).rotation.z=.2
    ball(wing,0xffbb57,-.061,.089,s*.095,.015)
   }
   break
  }
  case 18:{
   const blue=0x135ad6,red=0xe0253b
   ball(g,blue,0,.077,0,.22,.196,.22,2)
   for(const s of [-1,1]){
    const ear=group(g,s*.219,-.023,.046)
    ear.rotation.z=s*.13
    ball(ear,cream,0,0,0,.046,.147,.095,1)
    ball(ear,blue,s*.017,.008,0,.043,.137,.087,1)
    pole(ear,red,[0,-.108,0],[0,-.209,.027],.015)
    ball(ear,cream,0,-.218,.026,.041,.048,.04,1)
   }
   band(blue,.234,.048,.085)
   band(red,.237,.069,.033)
   band(cream,.236,.041,.022)
   for(let i=0;i<12;i++){
    const a=i*TAU/12
    const stitch=group(g,.207*sin(a),.142,.207*cos(a))
    stitch.rotation.set(-.34,a,0,'YXZ')
    box(stitch,cream,0,0,0,.043,.043,.012).rotation.z=Math.PI/4
   }
   ball(g,red,0,.25,0,.105,.045,.105,1)
   ball(g,cream,0,.329,0,.102,.096,.105,1)
   for(let i=0;i<6;i++)ball(g,0xffffff,.068*sin(i*TAU/6),.33,.068*cos(i*TAU/6),.045)
   break
  }
  case 19:{
   // Bison tufts and two tapered horns with an upward sweep.
   ball(g,0x552e26,0,.078,0,.24,.188,.235,2)
   for(let i=0;i<12;i++){
    const a=i*TAU/12
    ball(g,i%2?0x713d27:0x874728,.165*sin(a),.089,.165*cos(a),.086,.111,.085)
   }
   for(let i=-1;i<=1;i++)
    ball(g,0x9f552d,i*.082,.207,-.028,.079,.092,.124,1).rotation.z=-.46
   for(const s of [-1,1]){
    ball(g,0x522b25,.237*s,.039,0,.113,.056,.059,1).rotation.z=-.37*s
    ball(g,0xc97c55,.257*s,.031,-.034,.072,.032,.031,1).rotation.z=-.37*s
    const a=[.189*s,.124,0],b=[.318*s,.173,0],c=[.379*s,.259,-.02]
    pole(g,0xe3bb82,a,b,.082,.061)
    ball(g,cream,...b,.061,.061,.061,1)
    pole(g,cream,b,c,.061,.041)
    ball(g,cream,...c,.041)
    pole(g,cream,c,[.398*s,.383,-.059],.041,.002)
   }
   break
  }
  case 20:{
   // A diadem of faceted aurora crystals, tallest in front and behind.
   band(0xbf720f,.218,.092,.11)
   band(0x333171,.225,.092,.063)
   for(const y of [.045,.14])band(gold,.229,y,.031)
   for(let i=0;i<10;i++){
    const a=i*TAU/10,k=i%5
    const shard=group(g,.179*sin(a),.134,.179*cos(a))
    shard.rotation.set(k ? .38 : .2,a,0,'YXZ')
    const h=k===0?.222:k===1||k===4?.104:.155
    const tint=k===0?0x18e9df:k===1||k===4?0xae65ff:0x596fff
    tube(shard,tint,0,h/2,0,.055,h,.07,5)
    tube(shard,k===0?0xbcfff6:0xe2b5ff,0,h+.054,0,.07,.108,0,5)
    tube(shard,gold,0,.018,0,.068,.054,.074,5)
    const gem=group(g,.227*sin(a),.092,.227*cos(a))
    gem.rotation.y=a
    box(gem,gold,0,0,0,.055,.055,.018).rotation.z=Math.PI/4
    box(gem,tint,0,0,.012,.037,.037,.011).rotation.z=Math.PI/4
   }
   break
  }
 }
}
