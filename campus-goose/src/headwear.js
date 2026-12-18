import {tube,box,ball,pole,sin,cos,TAU} from './kit'
const ink=0x18233e,cream=0xfff4df,ruby=0xe83c55,gold=0xffc72b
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
 }
}
