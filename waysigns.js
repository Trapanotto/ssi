// Boards "Kommt von / Geht nach" at the stations beside the four streams. The words come from streams.js, here stands
// only where each board hangs: on top of the name sign of its station, on a wall, on a rack or on a pole of its own.
import {beside} from './streams.js'
const PI=Math.PI
// x,y,z of the middle; ry: 0 faces south, PI/2 east. both: lettered on the back as well. pole: its lower end. wall:
// length of the brackets. hang: upper end of the ropes.
export const places={
 displays:[{at:[38,3.42,-11.37],ry:0,w:4.46}],
 train:[{at:[45.95,2.85,-22.5],ry:PI/2,w:2.2,both:true,pole:2.58}],
 pockets:[{at:[41.72,4.92,20.31],ry:0,w:3.2,h:.4},{at:[41.72,4.92,12.29],ry:PI,w:3.2,h:.4}],
 check:[{at:[14.85,3.94,-67.06],ry:0,w:2.7}],
 washer:[{at:[51.25,3.21,-51.74],ry:0,w:4.2,both:true}],
 baler:[{at:[-79.67,2.6,17.84],ry:PI/2,w:1.94,wall:.17}],
 long:[{at:[10.91,5.65,34.6],ry:PI/2,w:5.6,h:.56,both:true}],
 heavy:[{at:[-29.55,2.02,36.35],ry:PI,w:1.5,h:.36,both:true,pole:1.6}],
 cold:[{at:[-55.135,3.24,21.7],ry:-PI/2,w:2.9,h:.4}],
 mobile:[{at:[49.88,1.895,14.56],ry:-PI/2,w:.86,h:.2}],
 reserve:[{at:[54.31,3,55],ry:PI/2,w:2.2}],
 piece:[{at:[50.4,2.8,-33.75],ry:0,w:2.1}],
 school:[{at:[-9.2,4.6,57.2],ry:PI,w:4,h:.62,both:true,hang:16.75}]
}
export function buildWaySigns({box,tube,sign,range,round,matt,S,Y}){
 const night=0x17232e,yellow='#ffd400',white='#ffffff'
 for(const q of beside)for(const {at:[x,y,z],ry,w,h=.46,both,pole,wall,hang} of places[q.key]??[]){
  range(73);box(x,y,z,w,h,.03,night,undefined,0,round,matt,0,ry);box(x,y-.47*h,z,w-.03,.06*h,.034,Y,undefined,0,undefined,undefined,0,ry)
  if(pole)tube(x,(pole+y-h/2)/2,z,.05,y-h/2-pole,.05,S)
  if(hang)for(const e of [-1,1])tube(x+e*.42*w*Math.cos(ry),(y+h/2+hang)/2,z-e*.42*w*Math.sin(ry),.012,hang-y-h/2,.012,S)
  if(wall)for(const e of [-1,1])box(x-Math.sin(ry)*wall+e*.36*w*Math.cos(ry),y,z-Math.cos(ry)*wall-e*.36*w*Math.sin(ry),.04,.04,2*wall,S,undefined,0,undefined,undefined,0,ry)
  for(const a of both?[ry,ry+PI]:[ry]){
   const c=Math.cos(a),s=Math.sin(a),put=(t,u,v,wide,high,ink)=>sign(t,x+u*c+.018*s,y+v,z-u*s+.018*c,wide,high,undefined,a,'transparent',ink)
   // Letters as large as the words allow.
   const line=(t,u,wide)=>put(t,u,-.13*h,wide,Math.min(.46*h,wide*2.55/t.length),white)
   if(q.own){put('EIGENER KREISLAUF',0,.29*h,w*.9,.26*h,yellow);line(q.own,0,w*.96)}
   else{put('KOMMT VON',-w*.26,.29*h,w*.44,.24*h,yellow);put('GEHT NACH',w*.26,.29*h,w*.44,.24*h,yellow);line(q.from,-w*.26,w*.455);line(q.to,w*.26,w*.455);put('→',0,-.10*h,.06*w,.5*h,yellow)}
  }
 }
 range(300)
}
