// Route train between the supply stop and the value-added services. Full totes roll
// from the stop onto the first trailer and off again at the other end; empties come
// back on the second trailer. At both stops somebody turns the totes around.
import * as T from 'three'
import {mobilePose,gait} from './crew.js'

const PI=Math.PI,sides=[-1,1]
// Rounded rectangle, driven west along the north side and east along the south side.
export const ring={x0:33,x1:54.4,z0:-14,z1:-4.2,r:2.6}
const {x0,x1,z0,z1,r}=ring,flat=x1-x0-2*r,tall=z1-z0-2*r,bow=PI/2*r
export const round_=2*flat+2*tall+4*bow
// Place and heading at distance s. Heading 0 looks towards -z, as people do.
export function at(s){
 s=((s%round_)+round_)%round_
 const turn=(cx,cz,a,u)=>[cx+r*Math.cos(a-u),cz+r*Math.sin(a-u),0]
 const legs=[[flat,u=>[x1-r-u,z0,PI/2]],[bow,u=>{const w=u/r;return [x0+r-r*Math.sin(w),z0+r-r*Math.cos(w),PI/2+w]}],[tall,u=>[x0,z0+r+u,PI]],[bow,u=>{const w=u/r;return [x0+r-r*Math.cos(w),z1-r+r*Math.sin(w),PI+w]}],
  [flat,u=>[x0+r+u,z1,1.5*PI]],[bow,u=>{const w=u/r;return [x1-r+r*Math.sin(w),z1-r+r*Math.cos(w),1.5*PI+w]}],[tall,u=>[x1,z1-r-u,2*PI]],[bow,u=>{const w=u/r;return [x1-r+r*Math.cos(w),z0+r-r*Math.sin(w),2*PI+w]}]]
 for(const [l,f] of legs){if(s<=l)return f(s);s-=l}
 return legs[0][1](0)
}
// Trailer centres behind the tractor, and where the tractor stands at the two stops.
const back=[2.95,5.95],stops=[{s:x1-r-44.05},{s:flat+2*bow+tall+(50.45-x0-r)}]
const DECK=.80,SIDE=1.04,FLAP=.205,RACK=1.80,GAP=RACK-2*.52
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}

export function buildRouteTrain(api){
 const {scene,box,tube,glow,group,sign,logoPlate,line,solid,shadow,range,round,cube,cyl,tote,employee,machine,daylight,K,D,W,S,Y}=api
 const blue=0x274f78,steel=0xa9b0b3,dark=0x2b3137
 // ---- Tow tractor, nose towards -z: low step, seat, tow coupling at the back.
 const g=group(0,0,0)
 box(0,.28,-.02,.92,.20,1.78,dark,g,0,round);box(0,.56,-.68,.92,.52,.46,Y,g,0,round);box(0,.83,-.70,.78,.06,.34,dark,g,0,round);box(0,.48,-.918,.62,.20,.02,K,g)
 box(0,.56,.64,.92,.56,.50,Y,g,0,round);box(0,.86,.64,.80,.06,.40,dark,g,0,round);box(0,.53,.28,.46,.42,.40,dark,g,0,round);box(0,.745,.27,.46,.09,.42,K,g,0,round);box(0,1.03,.50,.42,.50,.08,K,g,0,round,undefined,-.10)
 for(const s of sides){for(const z of [-.58,.58]){tube(s*.40,.16,z,.32,.13,.32,K,g,PI/2);tube(s*.43,.16,z,.18,.09,.18,S,g,PI/2)}glow(s*.32,.62,-.915,.15,.07,.02,0xfff6df,g);glow(s*.36,.66,.892,.11,.06,.02,0x9c1a14,g);logoPlate(s*.4635,.60,.64,.42,g,s*PI/2);sign('RZ 50',s*.4635,.44,.64,.24,.08,g,s*PI/2,'#ffd000','#15191f')}
 box(0,.98,-.62,.10,.34,.08,dark,g,-.0,round);const pole=group(.36,0,.80,g);tube(0,1.32,0,.03,.92,.03,dark,pole);const beacon=group(.36,1.84,.80,g);tube(0,0,0,.12,.12,.12,0xf08010,beacon);const flash=group(.36,1.84,.80,g);glow(0,0,0,.09,.10,.09,0xffb040,flash)
 shadow(0,0,1.7,2.5,g)
 const seat=group(0,.36,.30,g),column=group(0,.811,-.406,seat);column.rotation.set(-.47,PI,0,'YXZ');const wheel=machine('Steering',daylight).clone();wheel.position.set(0,0,0);column.add(wheel);tube(0,.60,-.50,.05,.46,.05,dark,seat,0,-.30)
 const drive=mobilePose(employee(seat,9),true)
 // ---- Trailers with a powered roller deck across the direction of travel.
 const decks=back.map((d,k)=>{
  const t=group(0,0,0);box(0,.26,0,.90,.09,2.06,blue,t);box(0,.23,-1.38,.06,.05,.80,dark,t);tube(0,.27,-1.80,.05,.14,.05,S,t)
  for(const s of sides)for(const e of [-.70,.70]){tube(s*.33,.11,e,.22,.06,.22,K,t,PI/2);box(s*.33,.18,e,.09,.12,.10,S,t)}
  for(const s of sides)for(const e of sides)box(s*.42,.52,e*.99,.045,.50,.045,blue,t)
  for(const e of sides)box(0,DECK-.03,e*1.0,.92,.09,.035,steel,t);for(const s of sides)box(s*.45,DECK-.045,0,.03,.06,2.0,steel,t)
  range(60);for(let i=0;i<12;i++)tube(-.40+i*.0727,DECK-.030,0,.055,1.92,.055,S,t,0,PI/2);range(300)
  for(const e of sides){box(0,1.28,e*1.0,.90,.04,.04,blue,t);for(const s of sides)box(s*.42,1.03,e*1.0,.035,.50,.035,blue,t)}
  box(.462,.50,0,.012,.16,.80,W,t);sign(k?'LEERGUT':'NACHSCHUB',.4695,.50,0,.70,.13,t,PI/2,'#f3f3f0','#1d2a34');sign(k?'LEERGUT':'NACHSCHUB',-.4695,.50,0,.70,.13,t,-PI/2,'#f3f3f0','#1d2a34')
  // Fixed stop on the far side, hinged roller flap on the side of the stops.
  box(.455,DECK+.05,0,.025,.10,1.96,Y,t);const flap=group(-.465,DECK-.016,0,t);box(-FLAP/2,-.028,0,FLAP,.018,1.94,Y,flap);range(60);for(let i=0;i<3;i++)tube(-.035-i*.065,-.006,0,.042,1.92,.042,S,flap,0,PI/2);range(300);t.flap=flap
  shadow(0,0,1.7,2.7,t);return t
 })
 // ---- Stops: two roller decks each, a post with the timetable, marks on the floor.
 const spots=stops.map((q,n)=>back.map(d=>{const [x,z]=at(q.s-d);return {x,z:z+(n?-SIDE:SIDE)}}))
 const bars=[[],[]]
 spots.forEach((pair,n)=>{
  const out=n?-1:1
  pair.forEach((q,k)=>{
   for(const e of sides){box(q.x+e*1.0,DECK-.03,q.z,.035,.09,.72,steel);for(const f of sides)box(q.x+e*1.0,.38,q.z+f*.31,.05,.76,.05,steel)}
   for(const f of sides){box(q.x,.20,q.z+f*.31,1.98,.04,.04,steel);box(q.x,DECK-.045,q.z+f*.35,2.0,.06,.03,steel)}
   range(60);for(let i=0;i<10;i++)tube(q.x,DECK-.030,q.z-.32+i*.0711,.048,1.96,.048,S,scene,PI/2);range(300);box(q.x,DECK-.082,q.z,1.96,.012,.68,0x2b3137)
   {const b=group(q.x,DECK+.012,q.z-out*.372,scene);box(0,0,0,1.92,.10,.018,Y,b);bars[n].push(b);for(const e of sides)box(q.x+e*.85,DECK-.09,q.z-out*.372,.05,.12,.03,0x59636b)}
   box(q.x,DECK+.03,q.z+out*.36,2.0,.09,.02,Y)
   sign(k?'LEERGUT':'NACHSCHUB',q.x,.62,q.z+out*.337,.70,.13,scene,n?PI:0,'#274f78','#ffffff');solid(q.x,q.z,2.05,.74);shadow(q.x,q.z,2.6,1.4)
  })
  const [a,b]=pair,mid=(a.x+b.x)/2,px=mid,pz=a.z
  tube(px,1.03,pz,.06,2.06,.06,dark);box(px,.008,pz,.24,.016,.24,steel);for(const e of sides)for(const f of sides)tube(px+e*.085,.02,pz+f*.085,.022,.014,.022,dark);box(px,2.32,pz,.74,.52,.05,blue,scene,0,round);for(const s of [0,PI]){const e=s?-1:1;sign('H',px-.22*e,2.37,pz+e*.028,.22,.26,scene,s,'#ffd400','#1d2a34');sign('ROUTENZUG',px+.12*e,2.45,pz+e*.028,.40,.09,scene,s,'#274f78','#ffffff');sign(n?'Konfektionierung':'Nachschub',px+.12*e,2.33,pz+e*.028,.40,.08,scene,s,'#274f78','#ffffff');sign('Takt 2 min',px+.12*e,2.21,pz+e*.028,.40,.07,scene,s,'#274f78','#ffd400')}
  // Flow rack behind the person: a tote goes in on one lane and comes out on the other.
  const rz=a.z+out*RACK,cz=rz+out*.98,cover=n?0x274f78:0x5b6670
  for(const lane of sides){range(60);for(let i=0;i<9;i++)tube(mid+lane*.47,DECK-.03,rz+out*(-.27+i*.075),.05,.70,.05,S,scene,PI/2);range(300);for(const e of sides)box(mid+lane*.47+e*.37,DECK-.02,rz+out*.45,.03,.08,1.5,steel)}
  for(const e of sides){for(const d of [-.28,1.42]){const h=d<0?.80:2.04;box(mid+e*.94,h/2,rz+out*d,.05,h,.05,blue)};box(mid+e*.95,1.02,cz+out*.02,.03,1.50,.86,cover)}
  box(mid,1.76,cz,1.92,.03,.88,cover);box(mid,.95,cz+out*.44,1.92,1.62,.03,cover);box(mid,1.52,rz+out*.55,1.86,.46,.03,cover);box(mid,.42,rz+out*.55,1.86,.62,.03,cover)
  for(const lane of sides)for(let i=0;i<8;i++)box(mid+lane*.47-.33+i*.094,1.06,rz+out*(.555+(i%2)*.008),.090,.48,.004,0x30363b)
  sign(n?'ENTNAHME':'KOMMISSIONIERT',mid,1.54,rz+out*.532,1.1,.20,scene,n?0:PI,n?'#274f78':'#5b6670','#ffffff');for(const [lane,str] of [[-1,'EINLAUF'],[1,'AUSLAUF']])sign(str,mid+lane*(n?-1:1)*.47,1.37,rz+out*.532,.46,.10,scene,n?0:PI,'#ffd400','#1d2a34')
  // Back of the rack: maker, load plate and frame, so that it is no blank wall.
  logoPlate(mid,1.45,cz+out*.459,1.0,scene,n?PI:0);sign('FACHLAST   50 kg',mid,1.12,cz+out*.458,.62,.10,scene,n?PI:0,'#ffd400','#14181b');for(const h of [.20,.80,1.72])box(mid,h,cz+out*.462,1.90,.045,.02,blue)
  for(let i=0;i<3;i++)tote(mid-.62+i*.62,1.775,cz,scene,[Y,0x8f999d,Y][i]);solid(mid,rz+out*.55,1.95,1.75);shadow(mid,rz+out*.55,2.8,2.6)
  // Box for the train on its lane.
  const lane=n?z1:z0;for(const e of sides)line(mid+e*4.6,lane,.09,1.24);for(const e of sides)line(mid,lane+e*.585,9.2,.06);sign('ROUTENZUG',mid,.013,lane,3.2,.42,scene,n?PI:0,'transparent','#ffd400',-PI/2)
 })
 // ---- Totes: three sets of three.
 const totes=[]
 for(let i=0;i<9;i++){
  const p=group(0,0,0),set=Math.floor(i/3),c=[Y,0x8f999d,Y][i%3];range(120);tote(0,0,0,p,c)
  const fill=group(0,0,0,p);range(60);for(let k=0;k<3;k++)for(let j=0;j<4;j++)box((j-1.5)*.148,.13+((i+k*j)%3)*.012,(k-1)*.139,.139,.22,.127,[0xb8402f,0x2f6b9b,0xc9a274,0x3d7f56][(i+(k>1?1:0))%4],fill,0,cube)
  range(300);totes.push({p,fill,slot:i%3,set,f:i%3-1,on:null,full:set===0})
 }
 // on: ['stop',n,deck] or ['train',deck]
 totes.forEach(t=>t.on=t.set===0?['stop',0,0]:t.set===1?['train',1]:['stop',1,1])
 const m={s:stops[0].s-9,v:0,state:'Fahrt',t:0,stop:0,x:0,z:0,a:0,look:0,moves:0}
 let far=0
 const people=[0,1].map(n=>{
  const [f,e]=spots[n],p=group(e.x,0,e.z+(n?-.62:.62)),pose=mobilePose(employee(p,n?3:11),false)
  return {n,p,pose,x:e.x,z:e.z+(n?-.52:.52),home:e.z+(n?-.52:.52),a:n?PI:0,face:n?PI:0,v:0,step:0,stride:0,hold:0,gap:0,t:0,phase:'warten',tote:null,shift:0}
 })
 const wait=n=>m.state==='Halt'&&m.stop===n
 // A person carries every tote from the arrivals to the departures and changes its content.
 function work(q,dt,eye){
  const n=q.n,src=n?0:1,dst=1-src
  const from=spots[n][src],to=spots[n][dst]
  const next=()=>totes.find(t=>t.on?.[0]==='stop'&&t.on[1]===n&&t.on[2]===src)
  const go=(x,dt)=>{const d=x-q.x,want=Math.abs(d)<.01?0:Math.min(1.15,Math.sqrt(3*Math.abs(d)));q.v+=Math.max(-3*dt,Math.min(2*dt,want-q.v));const ds=Math.min(Math.abs(d),q.v*dt);q.x+=Math.sign(d)*ds;q.step+=ds*gait/Math.max(.35,q.stride);q.face=Math.abs(d)>.35?(d>0?-PI/2:PI/2):n?PI:0;return Math.abs(d)<.012}
  if(q.phase==='warten'){q.v=0;q.face=n?PI:0;if(!wait(n)&&next()){q.tote=next();q.phase='hin'}}
  else if(q.phase==='hin'){if(go(slotX(from,q.tote.slot),dt)&&Math.abs(turnLeft(q))<.06){q.phase='greifen';q.t=0}}
  else if(q.phase==='greifen'){q.t+=dt;q.hold=smooth(q.t/.8);if(q.t>1.25){q.tote.on=['hand',n];q.phase='tragen'}else if(q.t>.8)q.lift=smooth((q.t-.8)/.45)}
  else if(q.phase==='tragen'){
   // Round to the rack, tote into the inlet, one step aside, tote out of the outlet.
   const mid=(from.x+to.x)/2,way=Math.sign(from.x-to.x)
   if(go(mid+way*.47,dt)){q.away=1;q.face=n?0:PI;if(Math.abs(turnLeft(q))<.06&&near1(q,1,dt)){q.phase='ablegen';q.t=0}}
  }
  else if(q.phase==='ablegen'){q.t+=dt;q.face=n?0:PI;q.lift=1-smooth(q.t/.45);if(q.t>.45&&q.tote.on[0]==='hand'){q.tote.on=['rack',n,Math.sign(from.x-to.x)];q.tote.u=0}q.hold=1-smooth((q.t-.45)/.6);if(q.t>1.15){q.hold=0;q.phase='wechseln';q.t=0}}
  else if(q.phase==='wechseln'){
   q.t+=dt;const mid=(from.x+to.x)/2,way=Math.sign(from.x-to.x),o=q.tote
   if(q.t<1.6)o.u=smooth(q.t/1.4);else if(q.t>1.9){if(o.on[2]===way){o.on=['rack',n,-way];o.full=n===0}o.u=1-smooth((q.t-2)/1.4)}
   const there=go(mid-way*.47,dt);q.face=n?0:PI;if(there&&q.t>3.6&&Math.abs(turnLeft(q))<.06){q.phase='holen';q.t=0}
  }
  else if(q.phase==='holen'){q.t+=dt;q.face=n?0:PI;q.hold=smooth(q.t/.8);if(q.t>1.25){q.tote.on=['hand',n];q.phase='bringen'}else if(q.t>.8)q.lift=smooth((q.t-.8)/.45)}
  else if(q.phase==='bringen'){if(near1(q,0,dt)&&go(slotX(to,q.tote.slot),dt)&&Math.abs(turnLeft(q))<.06){q.phase='absetzen';q.t=0}else if(q.gap>0)q.face=n?0:PI}
  else if(q.phase==='absetzen'){q.t+=dt;q.lift=1-smooth(q.t/.45);if(q.t>.45&&q.tote.on[0]==='hand')q.tote.on=['stop',n,dst];q.hold=1-smooth((q.t-.45)/.6);if(q.t>1.15){q.hold=0;q.tote=null;q.phase='warten'}}
  const off=turnLeft(q),w=Math.sign(off)*Math.min(3,Math.sqrt(9*Math.abs(off)));q.a+=Math.abs(off)<Math.abs(w*dt)?off:w*dt
  // A step back from the deck while turning, so that the tote clears its neighbours.
  q.z=q.home+(n?-1:1)*Math.max(GAP*q.gap,(q.tote?.on[0]==='hand'?.40:.12)*Math.abs(Math.sin(q.a)))
  const s=Math.max(Math.min(1,q.v/1.05),Math.abs(off)>.06?.3:0);if(Math.abs(off)>.06)q.step+=dt*4.5;q.stride+=Math.max(-4*dt,Math.min(4*dt,s-q.stride))
 }
 // Between table (0) and rack (1).
 const near1=(q,goal,dt)=>{const d=goal-q.gap;q.gap+=Math.sign(d)*Math.min(Math.abs(d),1.1*dt/GAP);if(d)q.step+=dt*4.5;return q.gap===goal}
 const turnLeft=q=>q.face-q.a-2*PI*Math.round((q.face-q.a)/(2*PI))
 // Totes stand with the long side across the rollers of the trailer: 0.66 m pitch.
 const slotX=(q,i)=>q.x+(i-1)*.70
 const busy=n=>people[n].phase!=='warten'||totes.some(t=>t.on[0]==='stop'&&t.on[1]===n&&t.on[2]===(n?0:1))
 function step(dt,eye){
  const goal=stops[m.stop].s;far=((goal-m.s)%round_+round_)%round_
  if(m.state==='Fahrt'){
   const head=at(m.s+1.6),near=eye&&(Math.hypot(eye.x-head[0],eye.z-head[1])<1.7||Math.hypot(eye.x-at(m.s)[0],eye.z-at(m.s)[1])<1.2)
   const p=at(m.s+.6),curve=Math.abs(p[0]-x0)<r+.1&&(Math.abs(p[1]-z0)<r-.05||Math.abs(p[1]-z1)<r-.05)||Math.abs(p[0]-x1)<r+.1&&(Math.abs(p[1]-z0)<r-.05||Math.abs(p[1]-z1)<r-.05)
   // The stop stays closed as long as somebody is still at work there.
   const hold=busy(m.stop)&&far<6.5?Math.max(0,far-3.2):far
   const want=near?0:Math.min(curve?.95:1.65,Math.sqrt(2*.55*Math.max(0,hold)));m.v+=Math.max(-1.8*dt,Math.min(.5*dt,want-m.v))
   const ds=Math.min(far,m.v*dt);m.s+=ds;if(far-ds<.004){m.state='Halt';m.t=0;m.v=0}
  }else{
   m.t+=dt;m.v=0
   const n=m.stop,off=n?0:1,on=1-off
   // First the arrivals roll off, then the departures roll on.
   if(!m.swap&&m.t>1.5){m.swap=1;totes.filter(t=>t.on[0]==='train'&&t.on[1]===off).forEach(t=>{t.roll={from:'train',deck:off,t:-t.slot*.35}})}
   if(m.swap===1&&m.t>7){m.swap=2;totes.filter(t=>t.on[0]==='stop'&&t.on[1]===n&&t.on[2]===on).forEach(t=>{t.roll={from:'stop',deck:on,t:-t.slot*.35}})}
   for(const t of totes)if(t.roll){t.roll.t+=dt;if(t.roll.t>=3.6){if(t.roll.from==='train'){t.on=['stop',n,t.roll.deck];t.slot=n?1+t.f:1-t.f}else{t.on=['train',t.roll.deck];t.f=n?t.slot-1:1-t.slot}t.roll=null}}
   if(m.t>14){m.state='Fahrt';m.swap=0;m.stop=1-n;m.moves++}
  }
  ;[m.x,m.z,m.a]=at(m.s)
  for(const q of people)work(q,dt,eye)
 }
 const pose3=(t,x,y,z,a)=>{t.p.position.set(x,y,z);t.p.rotation.y=a}
 function view(t,eye){
  const place=(o,s,ahead)=>{const a=at(s+ahead),b=at(s-ahead),h=Math.atan2(-(a[0]-b[0]),-(a[1]-b[1]));o.position.set((a[0]+b[0])/2,0,(a[1]+b[1])/2);o.rotation.y=h;return h}
  place(g,m.s,.58);const yaw=back.map((d,k)=>place(decks[k],m.s-d,.70))
  flash.visible=t%1.1<.14
  const open=m.state==='Halt'?smooth(m.t/1.3)*(1-smooth((m.t-11.6)/1.3)):0;for(const d of decks)d.flap.rotation.z=-(1-open)*PI/2;bars.forEach((l,n)=>{const u=m.stop===n?smooth(open*1.6):0;for(const b of l)b.position.y=DECK+.012-.085*u})
  for(const q of totes){
   q.fill.visible=q.full
   if(q.on[0]==='hand'){const w=people[q.on[1]],d=.52;pose3(q,w.x-Math.sin(w.a)*d,DECK+.10*(w.lift??1)+.012*Math.abs(Math.sin(w.step))*w.stride,w.z-Math.cos(w.a)*d,w.a+PI);continue}
   if(q.on[0]==='train'){
    // f counts slots in the direction of travel.
    const k=q.on[1],o=decks[k],h=yaw[k],u=q.roll?smooth(q.roll.t/3.4):0,s=m.stop?-SIDE:SIDE
    pose3(q,o.position.x-Math.sin(h)*q.f*.70,DECK,o.position.z-Math.cos(h)*q.f*.70+s*u,h+PI/2);continue
   }
   if(q.on[0]==='rack'){const [,n,lane]=q.on,[a,b]=spots[n];pose3(q,(a.x+b.x)/2+lane*.47,DECK,a.z+(n?-1:1)*(RACK+q.u*.98),n?PI:0);continue}
   const [,n,k]=q.on,c=spots[n][k],u=q.roll?1-smooth(q.roll.t/3.4):1,s=n?-SIDE:SIDE;pose3(q,slotX(c,q.slot),DECK,c.z-s*(1-u),n?0:PI)
  }
  for(const q of people){
   q.p.position.set(q.x,0,q.z);q.p.rotation.y=q.a;if((q.x-eye.x)**2+(q.z-eye.z)**2>60**2)continue
   const h=q.hold,l=q.lift??0;q.pose.life=t+q.n*2;q.pose.loose=1-smooth(h*1.6);q.pose.glance=q.phase==='warten'?.7:0;q.pose.under=0
   q.pose(0,-.52,DECK+.255+.10*(q.phase==='warten'||q.phase==='hin'||q.phase==='wechseln'?0:l),.352,q.step,q.stride,q.phase==='warten'?.3*Math.sin(t*.31+q.n):0)
  }
  if((m.x-eye.x)**2+(m.z-eye.z)**2>50**2)return
  m.look+=((m.state==='Halt'?(m.stop?1.05:-1.05)*(m.t<12?1:0):.12*Math.sin(t*.4))-m.look)*.05
  const bend=at(m.s+1)[2]-at(m.s-.3)[2],turn=Math.atan2(Math.sin(bend),Math.cos(bend))*1.4
  drive.life=t;wheel.rotation.y=turn;drive(0,-.406,.811,.144,0,0,m.look,turn)
 }
 const near=(x,z,d)=>{for(const k of [-.6,.2,1.6,2.4,3.2,4.6,5.4,6.2,6.9]){const q=at(m.s-k);if(Math.hypot(x-q[0],z-q[1])<d)return true}return false}
 step(0,null)
 return {m,totes,people,step,view,spots,at,blocked:(x,z)=>near(x,z,.80)||people.some(q=>Math.hypot(x-q.x,z-q.z)<.5)}
}
