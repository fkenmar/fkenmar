import {world,group,box,pole,tube,ball,TAU,cos,sin} from './kit'
import {footprint,barrier} from './land'

// Bronze buffalo and clipped hedge inside the circular walk opposite CFA.
// The south bed drops towards the path, the north steps face the gallery.
export function buffalo(){
 const x=167.43,z=-5.52
 const mound=group(world,x,0,z)
 tube(mound,0x627f39,0,.68,0,7.73,1.36,3.25,48)
 tube(mound,0xbdb49f,0,1.34,0,3.12,.16,3.12,40)
 const disc=r=>Array.from({length:32},(_,i)=>[x+r*cos(i*TAU/32),z+r*sin(i*TAU/32)])
 footprint(disc(7.69),.62)
 footprint(disc(5.91),1.4)
 barrier(x,z,2.1,3.15,3.36)
 for(let i=0;i<8;i++){
  const h=(8-i)*.175
  box(mound,0xbcb6ad,0,h/2,-3.1-.575*i,2.97,h,.61)
  box(mound,0xe1d9c9,0,h,-3.1-.575*i,3.03,.058,.62)
 }
 const bed=group(mound,0,1.11,4.49);bed.rotation.x=.33
 box(bed,0x73523c,0,-.11,0,5.98,.16,4.96)
 box(bed,0x706e65,0,-.01,0,4.04,.11,4.5)
 box(bed,0xe0ded3,0,.06,0,3.73,.05,4.19)
 for(const s of [-1,1]){
  ball(bed,0x6f6e6b,s*2.47,.21,-.2,.42,.54,.52,1)
  ball(bed,0x7b7368,s*1.44,.19,s*1.43,.31,.39,.33)
  for(let j=0;j<6;j++){
   const a=2.7*s+.19*sin(j*2)
   ball(bed,0x72873d,a,.08,j*.71-1.87,.27,.17,.28)
   ball(bed,j%2?0xf1d543:0xdb583f,a,.22,j*.71-1.87,.13,.094,.14)
  }
 }
 function hedge(points){
  for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],[a,b]=points[i],n=Math.ceil(Math.hypot(a-u,b-v)*7)
   for(let j=0;j<n;j++){
    ball(bed,[0x3d6524,0x426d2b,0x537d2c][(i+j)%3],u+(a-u)*j/n,.27,v+(b-v)*j/n,.21,.25+.026*cos(j),.19)
   }
  }
 }
 hedge([[-1.29,-1.62],[-1.29,-.49],[-1.04,-.12],[-.55,.005],[-.06,-.12],[.22,-.49],[.22,-1.62]])
 hedge([[-.33,-.88],[.69,-.88],[1.1,-.73],[1.23,-.37],[1.19,.01],[.86,.28],[-.33,.28]])
 hedge([[.86,.28],[1.29,.54],[1.37,.93],[1.19,1.33],[.7,1.48],[-.33,1.48],[-.33,-.88]])
 const bull=group(mound,0,1.42,.08);bull.rotation.y=.31
 const bronze=0x484037,patina=0x544b3d,dark=0x332e29
 ball(bull,bronze,0,1.14,-.24,.58,.65,1.05,1)
 ball(bull,patina,0,1.31,.23,.67,.79,.72,1)
 ball(bull,bronze,0,1.66,.32,.51,.51,.52,1)
 ball(bull,dark,0,1.12,.82,.53,.64,.52,1)
 ball(bull,bronze,0,1.41,.99,.48,.39,.41,1)
 ball(bull,patina,0,.9,1.26,.32,.29,.35,1)
 ball(bull,dark,0,.82,1.49,.28,.17,.15,1)
 tube(bull,dark,0,.55,1.02,.07,.45,.25,8)
 for(const s of [-1,1]){
  ball(bull,dark,s*.323,1.19,1.298,.057,.047,.052,1)
  ball(bull,bronze,s*.51,1.31,.77,.21,.086,.13)
  pole(bull,patina,[s*.36,1.51,.93],[s*.62,1.6,.87],.127,.077)
  pole(bull,patina,[s*.62,1.6,.87],[s*.69,1.87,.86],.078,.008)
  for(const k of [-1,1]){
   const u=s*.35,v=k>0?.36:-.86,end=v+.14*s*k,mid=v-.13
   ball(bull,bronze,u,.92,v,.215,.46,.28,1)
   pole(bull,bronze,[u,.93,v],[u,.45,mid],.195,.107)
   pole(bull,bronze,[u,.48,mid],[u,.08,end],.11,.078)
   ball(bull,dark,u,.074,end+.042,.108,.085,.16)
  }
 }
 pole(bull,bronze,[0,1.31,-1.16],[.26,.49,-1.4],.051,.033)
 ball(bull,dark,.26,.41,-1.39,.078,.18,.072)
}
