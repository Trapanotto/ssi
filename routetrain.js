// What the route train looks like: a tow tractor that is driven standing, four bridge frames that are open on both
// sides, the stops and their marks. Where it drives and what it carries is decided in ancillary.js.
import {frames,cab,rear,stops,along} from './ancillary.js'

const PI=Math.PI,sides=[-1,1],wrap=a=>a-2*PI*Math.round(a/(2*PI))

export function buildRouteTrain(api){
 const {scene,train:m,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,K,D,W,S,Y}=api
 const blue=0x274f78,steel=0xa9b0b3,dark=0x2b3137
 // Everything is built looking along +x, with the right side towards +z.
 const put=(g,x,z,a)=>{g.position.set(x,0,z);g.rotation.y=-a}

 // ---- Tow tractor: drive unit in front, low platform with an entrance on both sides, battery and backrest behind.
 const g=group(0,0,0)
 box(.57,.19,0,.74,.15,.74,dark,g,0,round);box(-.78,.19,0,.34,.15,.74,dark,g,0,round);box(-.20,.11,0,.84,.06,.82,dark,g)
 box(.585,.61,0,.70,.76,.82,Y,g,0,round);box(.60,1.0,0,.58,.05,.68,dark,g,0,round);box(.935,.25,0,.06,.18,.84,K,g)
 box(-.785,.59,0,.33,.76,.82,Y,g,0,round);box(-.785,.985,0,.29,.04,.66,dark,g,0,round);box(-.60,1.02,0,.06,.32,.44,K,g,0,round)
 for(const s of sides)box(-.20,.112,s*.413,.80,.04,.006,Y,g)
 range(60);for(let i=0;i<7;i++)box(-.50+i*.1,.1415,0,.03,.003,.72,0x454c52,g);range(300)
 // Console: display, handles for both hands, emergency stop.
 box(.23,1.075,0,.17,.13,.46,dark,g,0,round);glow(.245,1.142,0,.09,.004,.15,0x2a6f8c,g);tube(.25,1.15,.17,.04,.03,.04,0xc22b20,g)
 const wheel=group(.11,1.12,0,g);box(.02,0,0,.05,.045,.12,D,wheel,0,round);for(const s of sides){box(0,0,s*.13,.03,.03,.16,K,wheel);tube(-.005,.012,s*.20,.034,.09,.034,K,wheel)}
 const steered=sides.map(s=>{const w=group(.62,0,s*.30,g);tube(0,.15,0,.30,.11,.30,K,w,0,PI/2);tube(0,.15,0,.16,.114,.16,S,w,0,PI/2);return w})
 for(const s of sides){
  tube(-.78,.15,s*.33,.30,.11,.30,K,g,0,PI/2);tube(-.78,.15,s*.33,.16,.114,.16,S,g,0,PI/2)
  glow(.937,.70,s*.28,.008,.07,.13,0xfff6df,g);glow(-.952,.78,s*.30,.008,.06,.10,0x9c1a14,g)
  logoPlate(.585,.70,s*.414,.46,g,s>0?0:PI);sign('RZ 50',.585,.47,s*.414,.24,.08,g,s>0?0:PI,'#ffd000','#15191f')
 }
 tube(-.86,1.42,.33,.028,.86,.028,dark,g);tube(-.86,1.90,.33,.11,.11,.11,0xf08010,g);const flash=group(-.86,1.90,.33,g);glow(0,0,0,.115,.075,.115,0xffb040,flash)
 box(-1.0,.22,0,.14,.07,.10,D,g);shadow(0,0,2.5,1.6,g)

 // ---- Bridge frames: two portals and a beam above, so that a cage can go in from either side. Rails lift it by the
 // edges of its floor. All four wheels steer, which keeps every frame in the track of the tractor.
 const cars=frames.map((d,k)=>{
  const t=group(0,0,0),p=.475;range(300)
  for(const e of sides){
   for(const s of sides)box(e*p,1.16,s*.47,.06,1.86,.06,blue,t)
   box(e*p,2.055,0,.06,.07,.94,blue,t);box(e*p,.27,0,.07,.10,.94,blue,t);box(e*.58,.22,0,.12,.07,.10,D,t)
   range(75);box(e*p,1.15,0,.03,.04,.90,blue,t);for(const s of sides)box(e*p,.62,s*.502,.064,.12,.004,Y,t);range(300)
  }
  box(0,2.07,0,.90,.09,.12,blue,t);for(const s of sides)sign('ROUTENZUG  '+(k+1),0,2.07,s*.0615,.62,.075,t,s>0?0:PI,'#274f78','#ffffff')
  const wheels=sides.flatMap(e=>sides.map(s=>{const w=group(e*.485,0,s*.40,t);box(0,.205,0,.05,.05,.09,D,w);tube(0,.10,0,.20,.06,.20,K,w,0,PI/2);tube(0,.10,0,.09,.064,.09,S,w,0,PI/2);return [w,e*.485]}))
  const rails=group(0,0,0,t);for(const e of sides){box(e*.345,.15,0,.03,.03,.88,steel,rails);range(75);for(const s of sides)box(e*.41,.15,s*.24,.10,.026,.06,D,rails);range(300)}
  if(k===3)for(const s of sides)glow(-.512,.27,s*.36,.008,.05,.10,0x9c1a14,t)
  shadow(0,0,1.7,1.7,t)
  const bar=group(0,0,0);box(0,.22,0,.40,.04,.06,dark,bar)
  return {t,wheels,rails,bar}
 })

 // ---- Stops: a box for the train and a sign on the side where nobody works.
 const box4=(x0,z0,x1,z1,open)=>{for(const z of open?[z0]:[z0,z1])line((x0+x1)/2,z,Math.abs(x1-x0),.07);for(const x of [x0,x1])line(x,(z0+z1)/2,.07,Math.abs(z1-z0))}
 for(const [key,x,z] of [['W',68.6,5.6],['D',39.9,-12.7],['K',45.95,-22.5],['T',69.3,-18.6]]){
  const {name,at:[u,v],h}=stops[key],along=Math.abs(h[1])>.5,way=key==='K'||key==='T'?1:-1,a=-way*(rear+.15),b=way*1.25
  // At the kitting area the border of that area closes the box.
  if(along)box4(u+a,v-.62,u+b,v+(key==='D'?.8:.62),key==='D');else box4(u-.62,v+a,u+.62,v+b)
  sign('ROUTENZUG',along?u-way*3:u,.013,along?v:v-way*3,3.2,.40,scene,Math.atan2(-h[0],-h[1]),'transparent','#ffd400',-PI/2)
  tube(x,1.03,z,.06,2.06,.06,dark);box(x,.008,z,.24,.016,.24,steel);box(x,2.32,z,along?.05:.74,.52,along?.74:.05,blue,scene,0,round);solid(x,z,.3,.3);shadow(x,z,.7,.7)
  for(const r of along?[PI/2,-PI/2]:[0,PI]){
   const c=Math.cos(r),s=Math.sin(r),text=(t,q,y,w,hh,fg,bg='#274f78')=>sign(t,x+c*q+s*.0285,y,z-s*q+c*.0285,w,hh,scene,r,bg,fg)
   text('H',-.24,2.36,.20,.26,'#1d2a34','#ffd400');text('ROUTENZUG',.11,2.46,.44,.09,'#ffffff');text(name,.11,2.33,.44,.08,'#ffffff');text('Abfahrt auf Abruf',.11,2.21,.44,.065,'#ffd400')
  }
 }
 range(300)

 // Where a visitor sees the train best: beside the stop where it stands or that it is driving to.
 const spots={W:[69,1.8,-2.77,-.04],D:[37.2,-8.4,-1.1,-.13],K:[50.4,-28.4,1.95,-.05],T:[60.7,-21.2,-1.55,-.03]}
 // Place and heading d metres ahead of the tractor, or behind it. Heading 0 looks towards -z, as people do. For a leg that
 // is done, the place at its stop.
 function at(d,t=m.way){
  const s=(t===m.way?m.s:t.len)+d,over=s-Math.min(t.len,Math.max(0,s)),[x,z,a]=along(t,s)
  return [x+over*Math.cos(a),z+over*Math.sin(a),-a-PI/2]
 }
 function view(t,eye){
  put(g,m.x,m.z,m.a);flash.visible=m.v>.02&&t%1.1<.14
  const near=(m.x-eye.x)**2+(m.z-eye.z)**2<60**2
  let u=m.x-1.05*Math.cos(m.a),v=m.z-1.05*Math.sin(m.a)
  cars.forEach(({t,wheels,rails,bar},k)=>{
   const [x,z,a]=m.pose(frames[k]),c=Math.cos(a),s=Math.sin(a);put(t,x,z,a);rails.position.y=.055*m.raise
   put(bar,(u+x+.62*c)/2,(v+z+.62*s)/2,Math.atan2(v-z-.62*s,u-x-.62*c));u=x-.62*c;v=z-.62*s
   if(near)for(const [w,e] of wheels)w.rotation.y=-wrap(along(m.way,m.s-frames[k]+e)[2]-a)
  })
  if(near){for(const w of steered)w.rotation.y=-m.steer;wheel.rotation.y=-.8*m.steer}
 }
 return {at,view,m,cars,spots,spot:()=>spots[m.goal??m.stop]}
}
