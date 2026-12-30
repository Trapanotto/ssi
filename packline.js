// Packing line 5 behind the put-to-light wall. A carton erector folds flat blanks into open
// cartons, which wait on the upper deck behind the wall. The packers fill them from the green
// places and put them on the lower deck. The line weighs, closes and labels them. Behind the
// labeler the belt climbs to 3.6 m, follows the fire wall and comes down at the cross-belt sorter,
// see sorter.js. One person looks after the line and fills the magazine of the erector.
//
// Every carton is a point on a path with its distance s from the start. Belt speeds, cycle
// times and the distances between cartons are assumptions for the demo.
import {gait,mobilePose} from './crew.js'
const PI=Math.PI,west=PI/2,east=-PI/2
export const wrap=a=>a-2*PI*Math.round(a/(2*PI)),toward=(v,to,d)=>v+Math.max(-d,Math.min(d,to-v))
// Path of straight legs. At right angles the cartons are transferred and never turn, 'corners' counts those.
const path=(points,right=points.length-2)=>{
 const legs=points.slice(1).map((q,i)=>({a:points[i],b:q,l:Math.hypot(q[0]-points[i][0],q[1]-points[i][1])}));let n=0;for(const g of legs){g.from=n;n+=g.l}
 return {points,long:n,corners:legs.slice(1,right+1).map(g=>g.from),at(s){let g=legs[0];for(const q of legs)if(s>=q.from)g=q;const u=(s-g.from)/g.l;return [g.a[0]+(g.b[0]-g.a[0])*u,g.a[1]+(g.b[1]-g.a[1])*u]}}
}
// A way on foot with rounded corners: s is the distance from its start, a the direction in which it goes on.
export const trail=(points,r=.5)=>{
 const l=[points[0]];for(let i=1;i<points.length-1;i++){const [a,b,c]=[points[i-1],points[i],points[i+1]],cut=q=>{const d=Math.hypot(q[0]-b[0],q[1]-b[1]),u=Math.min(r,d/2)/d;return [b[0]+(q[0]-b[0])*u,b[1]+(q[1]-b[1])*u]},[p,q]=[cut(a),cut(c)];for(let k=0;k<=6;k++){const u=k/6;l.push([0,1].map(j=>p[j]*(1-u)**2+2*b[j]*u*(1-u)+q[j]*u*u))}}
 l.push(points.at(-1));const from=[0];for(let i=1;i<l.length;i++)from.push(from[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]))
 return {points,long:from.at(-1),at(s){let i=1;while(i<l.length-1&&(from[i]<s||from[i]===from[i-1]))i++;const [a,b]=[l[i-1],l[i]],u=Math.max(0,Math.min(1,(s-from[i-1])/(from[i]-from[i-1]||1)));return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(a[0]-b[0],a[1]-b[1])]}}
}
// Two decks behind the wall: filled cartons run south below, empty ones north above them.
export const deckX=-14.2,lineX=-20,deckY=.70,upperY=1.30,outY=.80,startZ=66.45,crossZ=86.95,emptyZ=84,emptyEnd=66.95,outX=-23
// The way to the sorter: up behind the labeler, along the fire wall, in an arc of 45 degrees to the
// waiting place in front of the ring. 'rest' is that place, bendX the corner the arc rounds off.
export const riseZ=74.1,topZ=65.65,wallZ=65,highY=3.6,ringY=1.60,restY=1.63,rest=[38.6,69.8],bendX=rest[0]-(rest[1]-wallZ),bendR=1.1,bend=PI/4
const cut=bendR*Math.tan(bend/2),arc=Array.from({length:7},(_,k)=>[bendX-cut+bendR*Math.sin(bend*k/6),wallZ+bendR*(1-Math.cos(bend*k/6))])
export const full=path([[deckX,startZ],[deckX,crossZ],[lineX,crossZ],[lineX,wallZ],...arc,rest],3),empty=path([[outX,emptyZ],[deckX,emptyZ],[deckX,emptyEnd]])
export const riseFrom=.35,riseTo=2.15,upperAt=s=>outY+(upperY-outY)*Math.max(0,Math.min(1,(s-riseFrom)/(riseTo-riseFrom)))
const onLine=z=>full.corners[1]+crossZ-z
export const riseS=onLine(riseZ),topS=onLine(topZ),arcS=full.corners[2]+bendX-cut-lineX,downS=arcS+bendR*bend+.1,lowS=full.long-.55
// Height of the belt, and height and slope of a carton that lies on it with both ends.
const belt=s=>s<=riseS?deckY:s<topS?deckY+(highY-deckY)*(s-riseS)/(topS-riseS):s<=downS?highY:s<lowS?highY+(restY-highY)*(s-downS)/(lowS-downS):restY
export const heightAt=s=>s<riseS-.2?deckY:(belt(s-.17)+belt(s+.17))/2,slopeAt=s=>s<riseS-.2?0:Math.atan2(belt(s+.17)-belt(s-.17),.34),turnAt=s=>-bend*Math.max(0,Math.min(1,(s-arcS)/(bendR*bend)))
export const scaleZ=82.2,closerZ=78.6,labelZ=75.2,scaleS=onLine(scaleZ),closerS=onLine(closerZ),labelS=onLine(labelZ)
export const gap=.64,cornerGap=1,speed=.5,fast=.9,cycle=6,weighing=1.2,labelling=1.1
// Cartons from the main hall ('big') are longer, each one takes this much more on the belt. They come over the spur, see spur.js.
export const wider=.06
// West side: pallets with blanks, erector with its magazine, place of the person at the screen of the line.
export const palletX=-22.8,blankZ=[74.6,76.1,77.6],bundle=30,perStore=300,magazine=100
export const stackX=-21.92,loadAt=[-24.85,81.45],postAt=[-21.5,81.5]

// People who walk, reach and wait, one step of the clock at a time.
export class Staff{
 person(id,x,z,a){return {id,x,z,a,x0:x,z0:z,a0:a,v:0,step:0,stride:0,reach:0,far:.64,y:1.1,state:'Bereit'}}
 walk(m,x,z,look){
  const dt=this.tick,dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz),far=d>.006,to=far&&d>.35?Math.atan2(-dx,-dz):look,off=wrap(to-m.a)
  // A visitor in the way is not pushed aside.
  const e=this.eye,near=e?.low&&far&&(([a,b])=>{const f=(a*dx+b*dz)/d;return f>-.2&&f<1.1&&Math.abs(a*dz-b*dx)/d<.6})([e.x-m.x,e.z-m.z])
  const v=!far||near||Math.abs(off)>1.0?0:Math.min(1.35,Math.sqrt(3.2*d));m.v+=Math.max(-5*dt,Math.min(3*dt,v-m.v))
  const s=Math.min(d,m.v*dt);if(d>1e-9){m.x+=dx/d*s;m.z+=dz/d*s}
  const r=Math.sign(off)*Math.min(4.2,Math.sqrt(14*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt
  m.stride=toward(m.stride,Math.max(Math.min(1,s/dt/1.05),Math.abs(off)>.05?.3:0),4*dt);m.step+=s*gait/Math.max(.35,m.stride)+(Math.abs(off)>.05?dt*4.2:0)
  return !far&&Math.abs(off)<.03
 }
 // One step along a trail to the place s=to, forwards or backwards. v has the sign of the direction. True on arrival.
 pace(m,way,to,look=m.a,top=1.35){
  const dt=this.tick,d=to-m.s,far=Math.abs(d)>.004,on=Math.abs(m.v)>.12?Math.sign(m.v):Math.sign(d),[,,h]=way.at(m.s+on*.2),face=far&&Math.abs(d)>.3?on>0?h:h+PI:look,off=wrap(face-m.a)
  const e=this.eye,near=e?.low&&far&&(([a,b])=>{const f=-a*Math.sin(m.a)-b*Math.cos(m.a);return f>-.2&&f<1.1&&Math.abs(a*Math.cos(m.a)-b*Math.sin(m.a))<.6})([e.x-m.x,e.z-m.z])
  const v=!far||near||Math.abs(off)>1?0:Math.sign(d)*Math.min(top,Math.sqrt(3.2*Math.abs(d)));m.v+=Math.max(-4*dt,Math.min(4*dt,v-m.v));if(Math.abs(m.v)<1e-6)m.v=0
  const s=m.v*d>0&&Math.abs(d)<=Math.abs(m.v*dt)?d:m.v*dt;m.s+=s;if(!far){m.s=to;m.v=0};[m.x,m.z]=way.at(m.s)
  const r=Math.sign(off)*Math.min(4.2,Math.sqrt(14*Math.abs(off)));m.a+=Math.abs(off)<=Math.abs(r*dt)?off:r*dt
  m.stride=toward(m.stride,Math.max(Math.min(1,Math.abs(s)/dt/1.05),Math.abs(off)>.05?.3:0),4*dt);m.step+=Math.abs(s)*gait/Math.max(.35,m.stride)+(Math.abs(off)>.05?dt*4.2:0)
  return m.s===to&&Math.abs(off)<.03
 }
 rest(m){m.stride=toward(m.stride,0,4*this.tick)}
 *go(m,x,z,look){while(!this.walk(m,x,z,look))yield;m.v=0}
 *wait(m,s){for(let t=0;t<s-1e-9;t+=this.tick){this.rest(m);yield}}
 *stretch(m,to,y,s){const from=m.reach,h=m.y;for(let t=this.tick;t<s+1e-9;t+=this.tick){const u=Math.min(1,t/s),e=u*u*(3-2*u);m.reach=from+(to-from)*e;m.y=h+(y-h)*e;this.rest(m);yield}m.reach=to;m.y=y}
}

export class PackLine extends Staff{
 constructor(tick){
  super();this.tick=tick;this.time=0;this.eye=null;this.halt=false;this.number=0;this.gates=new Set()
  this.stats={erected:0,parcels:0,pieces:0,blanks:0,labels:0,before:0}
  // First in the list is the one furthest ahead.
  this.empties=[];this.parcels=[]
  for(let s=empty.long;s>empty.corners[0]+.5;s-=gap)this.empties.push(this.carton(s))
  // The shift has been running for a while: some parcels are already on their way to the sorter.
  for(let s=full.long,k=0;s>topS;s-=6.2+4*(k%3),k++)this.parcels.push(Object.assign(this.carton(s,[{sku:{id:k*37%101},n:1+k%4}],'AS-'+String(99990-k)),{weighed:weighing,shut:true,label:labelling}))
  this.before=new Map(this.parcels.map(c=>[c.id,c.items[0].n]));this.stats.before=this.before.size
  this.magazine=70;this.forming=null
  this.stores=blankZ.map((z,k)=>({x:palletX,z,n:k?perStore:210,age:0}))
  this.operator={...this.person(0,...postAt,east),bundle:0};this.operator.life=this.working(this.operator)
 }
 carton(s,items=[],order=null){return {id:++this.number,s,s0:s,v:0,items,order,claim:null,weighed:0,shut:false,label:0}}
 // Nobody looks at this place: only then things are exchanged.
 seen(c){const e=this.eye;if(!e||e.z<62)return false;const x=c.x-e.x,z=c.z-e.z,d=Math.hypot(x,z);return d<45&&(d<6||x*e.dx+z*e.dz>0)}

 // ---- Belts: everybody keeps the distance to the one ahead, more of it around a corner.
 run(list,way,stop){
  const dt=this.tick;let ahead=null
  for(const c of list){
   c.s0=c.s;let to=way.long
   if(ahead)to=Math.min(to,ahead.s-(way.corners.some(k=>k>c.s&&k<=ahead.s)?cornerGap:gap)-wider*(!!c.big+!!ahead.big))
   to=Math.min(to,stop(c));const d=this.halt?0:to-c.s,top=way!==full?speed:Math.abs(c.s-closerS)<.75?.3:c.s>labelS+.4?fast:speed
   c.v=d<=0?0:Math.min(top,Math.sqrt(3*d),c.v+1.5*dt);c.s+=Math.min(Math.max(0,d),c.v*dt);if(d>0&&to-c.s<1e-4)c.s=to
   ahead=c
  }
 }
 belts(){
  const dt=this.tick
  this.run(this.empties,empty,c=>c.claim?c.s:Infinity)
  this.run(this.parcels,full,c=>{
   let to=Infinity;for(const g of this.gates)if(c.s<g-gap-.02)to=Math.min(to,Math.max(c.s,g-.85))
   if(c.weighed<weighing&&c.s<=scaleS)to=Math.min(to,scaleS);if(c.label<labelling&&c.s<=labelS)to=Math.min(to,labelS);return to})
  if(this.halt)return
  for(const c of this.parcels){
   if(c.s===scaleS&&c.weighed<weighing)c.weighed+=dt
   if(c.s>=closerS)c.shut=true
   if(c.s===labelS&&c.label<labelling&&(c.label+=dt)>=labelling)this.stats.labels++
  }
  // The erector works as long as there are blanks and room behind it.
  if(!this.forming&&this.magazine>0){this.magazine--;this.forming={u:0,u0:0}}
  const f=this.forming;if(f){f.u0=f.u;f.u=Math.min(1,f.u+dt/cycle);const last=this.empties.at(-1);if(f.u===1&&(!last||last.s>=gap)){this.empties.push(this.carton(0));this.forming=null;this.stats.erected++}}
 }
 // ---- For the packers.
 claim(m,z,lo,hi){let best=null,low=Infinity;for(const c of this.empties){if(c.claim||c.s<empty.corners[0]+.4)continue;const q=empty.at(c.s)[1],d=Math.abs(q-z);if(q>=lo&&q<=hi&&d<low){low=d;best=c}}if(best)best.claim=m;return best}
 emptyAt(c){return empty.at(c.s)}
 lift(c){this.empties.splice(this.empties.indexOf(c),1)}
 *room(m,z){const s=z-startZ;this.gates.add(s);while(this.parcels.some(c=>Math.abs(c.s-s)<gap+.02)){this.rest(m);yield}}
 lay(z,box){const s=z-startZ,c=this.carton(s,box.items,box.order),k=this.parcels.findIndex(q=>q.s<s);this.parcels.splice(k<0?this.parcels.length:k,0,c);this.gates.delete(s);return c}

 // ---- For the sorter: the parcel that waits at the end of the belt.
 get ready(){const c=this.parcels[0];return c&&c.s>=full.long-1e-6?c:null}
 take(){const c=this.parcels.shift();if(c.big&&!c.both)return c;this.stats.parcels++;this.stats.pieces+=c.items.reduce((n,i)=>n+i.n,0);return c}

 // ---- The person at the line watches the scale and fills the magazine.
 *working(m){
  for(;;){
   const store=this.stores.filter(s=>s.n>0).sort((a,b)=>a.n-b.n||a.z-b.z)[0]
   if(store&&this.magazine<=magazine-2*bundle)yield* this.refill(m,store)
   else{m.state='Überwacht die Linie';if(this.walk(m,...postAt,east))this.rest(m);yield}
  }
 }
 *refill(m,s){
  m.state='Holt Zuschnitte';yield* this.go(m,stackX,s.z,west);m.far=.72;const h=.146+Math.max(0,Math.ceil(s.n/2/bundle)-1)*.24+.12;yield* this.stretch(m,1,h,.6);yield* this.wait(m,.5)
  const n=Math.min(bundle,s.n);s.n-=n;m.bundle=n;yield* this.stretch(m,.2,1.08,.6)
  m.state='Füllt das Magazin';yield* this.go(m,-21.7,80.4,PI);yield* this.go(m,...loadAt,PI);m.far=.66;yield* this.stretch(m,1,1.16,.5);yield* this.wait(m,.8)
  this.magazine+=m.bundle;this.stats.blanks+=m.bundle;m.bundle=0;yield* this.stretch(m,0,1.1,.4);yield* this.go(m,-21.7,80.4,0)
 }
 step(){
  this.time+=this.tick;this.belts();const m=this.operator;m.x0=m.x;m.z0=m.z;m.a0=m.a;m.life.next()
  for(const p of this.stores)if(p.n<=0&&(p.age+=this.tick)>20&&!this.seen(p)){p.n=perStore;p.age=0}
 }
}

// ---- Drawing
export const colours=[0xc9a274,0xe6e2d6,0x6f8896,0xb0483a,0x4f7f63,0xd8b98a,0x3f6f9c,0xd9b13b]
export const boxW=.37,boxH=.24,boxD=.33,bigH=.272
// Boxes [x,y,z,w,h,d,rx,rz] as one geometry, for things that are drawn many times.
export const merged=(T,cube,part)=>{
 const pos=[],nor=[],uv=[],idx=[],v=new T.Vector3(),o=new T.Object3D()
 const P=cube.attributes.position,N=cube.attributes.normal,U=cube.attributes.uv
 for(const [x,y,z,w,h,d,rx=0,rz=0] of part){const at=pos.length/3;o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.scale.set(w,h,d);o.updateMatrix();for(let i=0;i<P.count;i++){v.set(P.getX(i),P.getY(i),P.getZ(i)).applyMatrix4(o.matrix);pos.push(v.x,v.y,v.z);v.set(N.getX(i),N.getY(i),N.getZ(i)).applyQuaternion(o.quaternion);nor.push(v.x,v.y,v.z);uv.push(U.getX(i),U.getY(i))}for(let i=0;i<cube.index.count;i++)idx.push(at+cube.index.getX(i))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g
}
export function buildPackLine(api){
 const {T,scene,store,M,bigs,box,tube,glow,group,sign,solid,shadow,line,range,round,cube,paint,emit,paperMat,palletWood,employee,texture,plane,finish,K,D,W,S,Y,red}=api
 const sides=[-1,1],teal=0x148577,grey=0x59636b,pale=0xd9dddd,blue=0x285f94,clamp=u=>Math.max(0,Math.min(1,u)),ease=u=>{u=clamp(u);return u*u*(3-2*u)}
 // ---- Belts. A run along z or x with side rails, rollers and legs.
 const run=(along,at,from,to,y,o={})=>{
  const l=to-from,c=(from+to)/2,put=(u,h,v,a,b,w,col,geo,mat)=>along?box(at+v,h,u,w,b,a,col,undefined,0,geo,mat):box(u,h,at+v,a,b,w,col,undefined,0,geo,mat)
  for(const s of sides){put(c,y-.045,s*.315,l,.15,.045,o.tone??S);put(c,y+.036,s*.315,l,.012,.05,D)}
  put(c,y-.10,0,l,.012,.58,D);range(33);for(let j=.05;j<l;j+=.082)tube(along?at:from+j,y-.03,along?from+j:at,.056,.58,.056,S,undefined,along?PI/2:0,along?0:PI/2);range(300)
  if(o.legs!==false)for(let j=.25;j<l;j+=Math.max(1.2,(l-.5)/Math.ceil((l-.5)/1.9)))for(const s of sides){put(from+j,(y-.12)/2,s*.315,.05,y-.12,.05,S);put(from+j,.012,s*.315,.12,.024,.12,D);if(s>0)put(from+j,.26,0,.04,.04,.60,S)}
 }
 // Right-angled transfer: narrow belts between the rollers.
 const corner=(x,z,y)=>{box(x,y-.045,z,.70,.15,.70,D);for(let k=-2;k<=2;k++)box(x+k*.12,y+.032,z,.035,.012,.62,k%2?K:S)}
 const a=startZ-.30,b=crossZ-.35
 run(true,deckX,a,b,deckY,{legs:false});corner(deckX,crossZ,deckY);run(false,crossZ,lineX+.35,deckX-.35,deckY);corner(lineX,crossZ,deckY)
 for(const [z,x] of [[crossZ,deckX],[crossZ,lineX]])for(const s of sides)for(const e of sides)box(x+s*.3,(deckY-.12)/2,z+e*.3,.05,deckY-.12,.05,S)
 run(true,deckX,emptyEnd-.30,emptyZ-.35,upperY,{legs:false,tone:0x9fb3ad});corner(deckX,emptyZ,upperY)
 // Common posts of both decks, a rail that keeps the cartons on the upper one, the end stop.
 for(let k=0;k<=11;k++){const z=a+.12+k*(b-a-.24)/11,h=z<emptyZ+.4?upperY+.02:deckY;for(const s of sides){box(deckX+s*.365,h/2,z,.05,h,.06,grey);box(deckX+s*.365,.012,z,.13,.024,.13,D)}box(deckX,.24,z,.70,.045,.045,grey)}
 box(deckX-.345,upperY+.17,(emptyEnd+emptyZ)/2-.05,.03,.05,emptyZ-emptyEnd+.6,S);for(let z=emptyEnd-.2;z<emptyZ+.3;z+=1.9)box(deckX-.345,upperY+.09,z,.03,.14,.03,S)
 box(deckX,upperY+.09,emptyEnd-.29,.62,.14,.03,K);box(deckX,deckY+.09,a+.01,.62,.12,.03,K)
 for(const z of [70.6,79.4]){sign('LEERKARTONS  ↑',deckX+.342,upperY-.045,z,1.3,.12,undefined,PI/2,'#9fb3ad','#15302b');sign('VOLLE KARTONS  ↓',deckX+.342,deckY-.045,z,1.3,.12,undefined,PI/2,'#cfd5d8','#15302b')}
 solid(deckX,(a+crossZ+.35)/2,.80,crossZ+.35-a);solid((deckX+lineX)/2,crossZ,deckX-lineX+.7,.72);shadow(deckX,(a+crossZ)/2,1.8,crossZ-a+1.6);shadow((deckX+lineX)/2,crossZ,deckX-lineX+1.6,1.8)
 // Empty cartons climb from the erector and cross the line.
 {
  const x0=outX+riseFrom,x1=outX+riseTo,dy=upperY-outY,tilt=Math.atan2(dy,x1-x0),l=Math.hypot(dy,x1-x0)
  run(false,emptyZ,outX-.45,x0,outY,{legs:false});for(const s of sides){box((x0+x1)/2,(outY+upperY)/2-.045,emptyZ+s*.315,l,.15,.045,0x9fb3ad,undefined,tilt);box((x0+x1)/2,(outY+upperY)/2+.036,emptyZ+s*.315,l,.012,.05,D,undefined,tilt)}
  box((x0+x1)/2,(outY+upperY)/2-.02,emptyZ,l,.04,.56,K,undefined,tilt);run(false,emptyZ,x1,deckX-.35,upperY,{legs:false,tone:0x9fb3ad})
  for(const [x,h] of [[x0+.05,outY],[x1,upperY],[lineX+1.1,upperY],[-16.6,upperY]])for(const s of sides){box(x,(h-.1)/2,emptyZ+s*.36,.05,h-.1,.05,grey);box(x,.012,emptyZ+s*.36,.13,.024,.13,D)}
  for(const s of sides)box((x1+deckX)/2,upperY+.13,emptyZ+s*.34,deckX-x1-.8,.04,.025,S)
  solid((outX+lineX)/2-.1,emptyZ,lineX-outX+.2,.80);solid((lineX+deckX)/2,emptyZ,deckX-lineX,.80);shadow((outX+deckX)/2,emptyZ,deckX-outX,1.7)
 }
 // ---- The line itself.
 // Where the climbing belt is high enough one can walk through below it.
 const low=69.4;run(true,lineX,riseZ,crossZ-.35,deckY);solid(lineX,(low+crossZ+.35)/2,.80,crossZ+.35-low);shadow(lineX,(low+crossZ)/2,1.9,crossZ-low+1.6)
 // Scale with a reading portal.
 {
  const z=scaleZ;box(lineX,deckY+.012,z,.56,.05,.62,K);box(lineX,deckY-.26,z,.66,.26,.70,pale,undefined,0,round)
  for(const s of sides){box(lineX+s*.44,.90,z,.06,1.80,.10,S);box(lineX+s*.44,.015,z,.16,.03,.22,D)}
  box(lineX,1.80,z,.98,.07,.12,S);box(lineX,1.70,z,.26,.13,.20,K,undefined,0,round);glow(lineX,1.63,z,.20,.008,.10,0xff3021);for(const s of sides){box(lineX+s*.395,1.0,z,.05,.16,.09,K);glow(lineX+s*.368,1.0,z,.004,.10,.02,0xff3021)}
  sign('WAAGE',lineX,1.92,z+.02,.62,.15,undefined,0,'#148577','#ffffff');sign('WAAGE',lineX,1.92,z-.02,.62,.15,undefined,PI,'#148577','#ffffff')
 }
 // Carton closer: folds the four flaps while the carton passes, tape from above and below.
 const glass=finish(new T.MeshStandardMaterial({color:0xbedbec,transparent:true,opacity:.10,depthWrite:false,roughness:.2,metalness:.15})),closer=group(lineX,1.02,closerZ)
 {
  const z=closerZ,L=2.0,w=1.16
  for(const s of sides){
   box(lineX+s*(w/2-.05),.31,z,.10,.58,L,pale,undefined,0,round);for(const e of sides)box(lineX+s*(w/2-.04),.98,z+e*(L/2-.04),.08,1.72,.08,grey)
   box(lineX+s*(w/2-.02),1.22,z,.012,1.20,L-.16,W,undefined,0,cube,glass);box(lineX+s*(w/2-.02),1.0,z,.03,.05,.05,K)
   // Side belts that pull the carton through.
   box(lineX+s*.308,deckY+.12,z,.055,.09,L-.3,K,undefined,0,round);for(const e of sides)tube(lineX+s*.333,deckY+.20,z+e*(L/2-.24),.10,.07,.10,S)
   for(const e of sides){box(lineX+s*.40,1.52,z+e*(L/2-.04),.36,.62,.03,pale);box(lineX+s*.50,.98,z+e*(L/2-.04),.16,.50,.03,pale)}
  }
  box(lineX,1.90,z,w,.14,L,pale,undefined,0,round);for(const e of sides){box(lineX,1.52,z+e*(L/2-.04),.60,.62,.03,pale);for(let k=-4;k<=4;k++)box(lineX+k*.088,1.235,z+e*(L/2-.022),.05,.05,.006,k%2?K:Y)}
  glow(lineX,1.815,z,.70,.012,L-.4,0xfff6df)
  sign('KARTONVERSCHLIESSER',lineX+w/2+.004,.46,z,1.5,.13,undefined,PI/2,'#29323d','#ffffff');sign('KARTONVERSCHLIESSER',lineX-w/2-.004,.46,z,1.5,.13,undefined,-PI/2,'#29323d','#ffffff')
  sign('PACKLINIE 5',lineX-w/2-.004,1.90,z,1.2,.12,undefined,-PI/2,'#148577','#ffffff');sign('PACKLINIE 5',lineX+w/2+.004,1.90,z,1.2,.12,undefined,PI/2,'#148577','#ffffff')
  solid(lineX,z,w+.04,L);shadow(lineX,z,w+1,L+1)
  // Tape head with its roll, rides on the carton.
  box(0,.10,0,.10,.20,.52,blue,closer,0,round);tube(0,.36,-.10,.30,.055,.30,0xd9b98a,closer,PI/2);tube(0,.36,-.10,.09,.07,.09,K,closer,PI/2);tube(0,.02,.17,.06,.09,.06,K,closer,PI/2);tube(0,.02,-.19,.06,.09,.06,K,closer,PI/2)
 }
 // Label printer on the east side, its pad comes down on the carton.
 const pad=group(lineX,1.30,labelZ)
 {
  const x=lineX+.62,z=labelZ;box(x,.86,z,.12,1.72,.12,S);box(x,.02,z,.42,.04,.46,D);box(x-.03,1.52,z,.42,.44,.46,0x3a4248,undefined,0,round);tube(x+.02,1.90,z-.12,.30,.10,.30,W,undefined,0,PI/2);tube(x+.02,1.90,z-.12,.08,.12,.08,K,undefined,0,PI/2)
  box(lineX+.20,1.64,z,.46,.08,.12,S);box(x-.245,1.56,z,.012,.14,.22,K);glow(x-.253,1.60,z+.05,.004,.02,.05,0x37e08a);sign('ETIKETTIERER',x+.19,1.50,z,.42,.09,undefined,PI/2,'#29323d','#ffffff')
  tube(0,.36,0,.035,.72,.035,S,pad);box(0,0,0,.14,.03,.11,K,pad,0,round);solid(x,z,.46,.5);shadow(x,z,1.1,1.1)
 }
 // Switch cabinet and the stop button for visitors.
 box(-18.2,1.0,80.6,.45,2.0,1.2,pale,undefined,0,round);box(-18.2,.05,80.6,.47,.10,1.22,D);sign('⚡',-18.43,1.55,80.4,.15,.15,undefined,-PI/2,'#ffd400','#15191f');solid(-18.2,80.6,.5,1.25);shadow(-18.2,80.6,1.1,2)
 const px=lineX-.44,pz=73.2;box(px,.62,pz,.06,1.24,.06,S);box(px,.012,pz,.2,.024,.2,D);box(px-.03,1.24,pz,.12,.26,.20,Y,undefined,0,round);tube(px-.105,1.25,pz,.075,.05,.075,red,undefined,PI/2);sign('LINIE 5',px-.095,1.335,pz,.15,.05,undefined,-PI/2,'#29323d','#ffffff')
 const beacon=[[0x37e08a,0],[0xffa21a,1]].map(([c,k])=>{const g=group(lineX-.5,2.06+k*.09,closerZ+.85);glow(0,0,0,.07,.075,.07,c,g);return g});tube(lineX-.5,1.99,closerZ+.85,.03,.06,.03,S)
 // ---- Erector: magazine in the north, folding station behind glass, cartons leave to the east.
 const ex=loadAt[0],ez=emptyZ,west_=-26.35,east_=outX-.18,mid=(west_+east_)/2,span=east_-west_
 {
  const n=ez-1.12,s=ez+1.12
  for(const x of [west_+.05,ex-.62,ex+.62,east_-.05])for(const z of [n,s]){box(x,1.06,z,.08,2.08,.08,grey);box(x,.02,z,.15,.04,.15,D)}
  for(const z of [n,s]){box(mid,.06,z,span,.10,.06,D);box(mid,2.02,z,span,.10,.08,grey)}
  for(const x of [west_+.05,east_-.05]){box(x,2.02,ez,.08,.10,2.24,grey);box(x,.06,ez,.06,.10,2.24,D)}
  box(mid,2.16,ez,span+.06,.18,2.34,pale,undefined,0,round);glow(mid,2.06,ez,span-.5,.012,.12,0xfff6df)
  for(const [q,z] of [[mid,s]]){box(q,.36,z,span-.1,.56,.04,pale);box(q,1.32,z,span-.1,1.34,.012,W,undefined,0,cube,glass)}
  box(west_+.03,.36,ez,.04,.56,2.12,pale);box(west_+.03,1.32,ez,.012,1.34,2.12,W,undefined,0,cube,glass)
  for(const e of sides){const w=(span-1.3)/2,x=e<0?west_+w/2+.05:east_-w/2-.05;box(x,.36,n,w,.56,.04,pale);box(x,1.32,n,w,1.34,.012,W,undefined,0,cube,glass)}
  box(ex,1.72,n,1.2,.52,.012,W,undefined,0,cube,glass)
  for(const e of sides){box(east_-.03,1.32,ez+e*.76,.012,1.34,.62,W,undefined,0,cube,glass);box(east_-.03,.36,ez+e*.76,.04,.56,.62,pale)}
  box(east_-.03,1.62,ez,.012,.72,.9,W,undefined,0,cube,glass);box(east_-.03,.30,ez,.04,.44,.9,pale)
  // Bed of the folding station and the rails to the outlet.
  box((ex+east_)/2-.2,.70,ez,east_-ex+.5,.06,.62,S);for(const e of sides)box((ex+east_)/2,.79,ez+e*.24,east_-ex-.1,.05,.03,D);box(ex,.36,ez,.8,.62,.8,grey,undefined,0,round)
  // Magazine: two rails, side guides, pusher.
  const m0=loadAt[1]+.42;for(const e of sides){box(ex+e*.22,.60,(m0+n)/2+.05,.05,.05,n-m0+.2,S);box(ex+e*.375,.92,(m0+n)/2+.05,.02,.24,n-m0+.2,S);box(ex+e*.30,.30,m0+.05,.05,.60,.05,S);box(ex+e*.30,.012,m0+.05,.12,.024,.12,D)}
  sign('KARTONAUFRICHTER',mid,2.16,s+.055,2.0,.14,undefined,0,'#148577','#ffffff');sign('KARTONAUFRICHTER',mid,2.16,n-.055,2.0,.14,undefined,PI,'#148577','#ffffff');sign('KARTONAUFRICHTER',west_-.034,2.16,ez,1.8,.13,undefined,-PI/2,'#148577','#ffffff')
  solid(mid,ez,span,2.36);solid(ex,(m0+n)/2,.82,n-m0+.1);shadow(mid,ez,span+1.2,3.6)
 }
 // Inside: drive cabinet, gantry of the suction arm, folding rails, pusher, tape unit below the bed.
 box(west_+.38,.95,ez,.46,1.70,1.3,0xb9c2c6,undefined,0,round);for(let k=0;k<5;k++)box(west_+.615,.45+k*.05,ez,.006,.018,.6,D);glow(west_+.616,1.45,ez-.3,.004,.04,.16,0x37e08a)
 for(const e of sides){box(ex+e*.52,1.70,ez-.15,.07,.09,1.8,S);tube(ex+e*.30,.86,ez-.06,.05,.62,.05,S,undefined,0,PI/2)}box(ex+.02,1.70,ez+.72,1.1,.09,.07,S);box(ex-.42,.92,ez,.30,.10,.10,blue,undefined,0,round);box(ex-.26,.92,ez,.03,.22,.30,D)
 box(ex+.95,.60,ez,.62,.12,.20,blue,undefined,0,round);tube(ex+.95,.44,ez,.24,.055,.24,0xd9b98a,undefined,0,PI/2);for(const e of sides)box(ex+.95,.90,ez+e*.225,.9,.10,.03,K)
 box(east_+.02,1.36,ez-.92,.10,.34,.30,K,undefined,0,round);glow(east_+.075,1.40,ez-.92,.004,.18,.22,0x1d6fae);tube(east_+.07,1.22,ez-.92,.05,.03,.05,red,undefined,PI/2)
 const arm=group(ex,1.12,ez-1);box(0,0,.20,.30,.30,.03,D,arm);for(const e of sides)for(const h of sides)tube(e*.11,h*.10,.05,.05,.05,.05,K,arm,0,PI/2);box(0,.30,.20,.06,.50,.05,blue,arm);box(ex,1.72,ez-.35,.10,.08,1.5,S)
 // ---- Pallets with blanks beside the way to the magazine, outline on the floor.
 const wood=(x,z)=>{for(const c of [-1,0,1]){box(x+c*.34,.0125,z,.12,.025,1.2,0x9a704d,undefined,0,cube,palletWood);for(const e of [-1,0,1])box(x+c*.34,.064,z+e*.527,.12,.079,.145,0xb48962,undefined,0,cube,palletWood);box(x,.114,z+c*.527,.80,.021,.145,0xbf9468,undefined,0,cube,palletWood)}for(let j=-2;j<=2;j++)box(x+j*.158,.135,z,.135,.022,1.2,0xe6c18e,undefined,0,cube,palletWood)}
 for(const [list,name,c] of [[blankZ,'ZUSCHNITTE',W]]){
  const z0=list[0]-.72,z1=list.at(-1)+.72;for(const z of list){wood(palletX,z);solid(palletX,z,.80,1.2);shadow(palletX,z,1.7,2.1)}
  for(const x of [palletX-.52,palletX+.52])line(x,(z0+z1)/2,.07,z1-z0,c);for(const z of [z0,...list.slice(1).map(z=>z-.75),z1])line(palletX,z,1.11,.07,c)
  sign(name,palletX-.95,.012,(z0+z1)/2,2.4,.34,undefined,PI/2,'transparent','#ffffff',-PI/2)
 }
 box(postAt[0],.012,postAt[1],.66,.022,1.2,0x2b2f33)

 // ---- Moving goods as instances. The open carton is one geometry: floor, walls, four flaps.
 const m4=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),p3=new T.Vector3(),s3=new T.Vector3(),tone=new T.Color(),ball=new T.Sphere(new T.Vector3(-18,1.2,76.5),17),tip=new T.Quaternion(),lean=new T.Vector3()
 const open=merged(T,cube,(()=>{
  const t=.007,part=[[0,.005,0,boxW,.01,boxD]]
  for(const e of sides)part.push([e*(boxW/2-t/2),boxH/2,0,t,boxH,boxD],[0,boxH/2,e*(boxD/2-t/2),boxW,boxH,t],[e*(boxW/2+.045),boxH+.030,0,.11,t,boxD-.01,0,e*.6],[0,boxH+.045,e*(boxD/2+.040),boxW-.01,t,.11,-e*.75,0])
  return part
 })())
 const all=[],field=(material,count,cast,geo=cube)=>{const q=new T.InstancedMesh(geo,material,count);q.instanceMatrix.setUsage(T.DynamicDrawUsage);q.setColorAt(0,tone.set(0xffffff));q.count=0;q.boundingSphere=ball.clone();q.castShadow=cast;q.receiveShadow=true;scene.add(q);all.push(q);return q}
 const opens=field(paperMat,90,true,open),shells=field(paperMat,230,true),tapes=field(paperMat,230,false),labels=field(paint,230,false),loose=field(paperMat,520,true),flats=field(finish(new T.MeshStandardMaterial({roughness:.88})),330,true)
 const put=(f,x,y,z,w,h,d,c,a=0)=>{if(f.count>=f.instanceMatrix.count)return;m4.compose(p3.set(x,y,z),q4.setFromAxisAngle(up,a),s3.set(w,h,d));f.setMatrixAt(f.count,m4);f.setColorAt(f.count++,tone.setHex(c))}
 // Closed parcels are seen all the way to the sorter.
 for(const f of [shells,tapes,labels])f.boundingSphere.set(new T.Vector3(8,2,76),36)
 // Flat blanks lie in packs of five, a little uneven.
 const hash=k=>{const v=Math.sin(k*12.9898+4.1)*43758.5453;return (v-Math.floor(v))*2-1},board=[0xc79a66,0xbd9060,0xcda270,0xb98b5a]
 const pieces=list=>list.flatMap(q=>Array(q.n).fill(colours[(q.sku?.id??0)%8]))
 // Pieces in a hand or in a carton: up to twelve around a point, turned with it.
 const cluster=(list,x,y,z,a,inside)=>pieces(list).slice(0,12).forEach((c,k)=>{
  const u=inside?(k%3-1)*.112:(k%2-.5)*.112*(list.length>1||list[0].n>1?1:0),v=inside?(Math.floor(k/3)%2-.5)*.145:-Math.floor(k/4)*.11,h=inside?.012+Math.floor(k/6)*.105+.05:.05+Math.floor(k/2)%2*.105,C=Math.cos(a),N=Math.sin(a)
  put(loose,x+C*u+N*v,y+h,z-N*u+C*v,.104,.10,inside?.135:.10,c,a)})
 // A closed parcel with tape and label in the fields F, turned by a. On a slope p its base follows the direction (dx,dz).
 const shades=[0xcc9f6a,0xc79966,0xd1a570],closed=(F,x,y,z,a,id,label,dx=0,dz=0,p=0)=>{
  q4.setFromAxisAngle(up,a);if(p)q4.premultiply(tip.setFromAxisAngle(lean.set(-dz,0,dx),p))
  const at=(f,u,h,v,w,t,d,c)=>{if(f.count>=f.instanceMatrix.count)return;p3.set(u,h,v).applyQuaternion(q4);p3.x+=x;p3.y+=y;p3.z+=z;m4.compose(p3,q4,s3.set(w,t,d));f.setMatrixAt(f.count,m4);f.setColorAt(f.count++,tone.setHex(c))}
  at(F.shells,0,boxH/2,0,boxW,boxH,boxD,shades[id%3]);at(F.tapes,0,boxH+.001,0,boxW-.004,.002,.05,0xe6cfa2);if(label)at(F.labels,.09,boxH+.002,.085,.13,.0015,.10,0xf4f4f1)
 }
 const carton=(x,y,z,a,c,id=0)=>{
  const shade=shades[id%3]
  if(!c?.shut){put(opens,x,y,z,1,1,1,shade,a);if(c?.items.length)cluster(c.items,x,y,z,a,true);return}
  closed({shells,tapes,labels},x,y,z,a,id,c.label>=labelling)
 }
 // ---- The person at the line, the screens.
 const man=group(),pose=mobilePose(employee(man,7,undefined,true),false);shadow(0,0,.9,.8,man);let busy=0
 const screen=texture(384,216,()=>{});box(lineX-.62,1.50,scaleZ-.55,.05,.36,.60,K,undefined,0,round);box(lineX-.60,.68,scaleZ-.55,.05,1.36,.05,S);plane(screen,lineX-.6465,1.50,scaleZ-.55,.55,.31,undefined,-PI/2);let key='',last=null
 function write(){
  const c=M.parcels.find(c=>Math.abs(c.s-scaleS)<.25);if(c)last=c;const queue=M.parcels.filter(c=>c.s>riseS).length,k=[last?.id,last?.weighed>=weighing,M.halt,M.magazine,M.empties.length,queue].join();if(k===key)return;key=k
  const u=screen.image.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,384,216);u.fillStyle=M.halt?'#b3261e':'#148577';u.fillRect(0,0,384,40);u.fillStyle='#fff';u.font='bold 24px Arial';u.fillText(M.halt?'Packlinie 5 angehalten':'Packlinie 5',14,28)
  u.font='18px Arial';u.fillStyle='#a9c4d2';u.fillText('Waage',14,68);u.font='bold 32px Arial';u.fillStyle='#fff';u.fillText(last?.order??'bereit',14,102);if(last?.weighed>=weighing){u.fillStyle='#7dffb0';u.fillText((.28+.42*last.items.reduce((n,q)=>n+q.n,last.o?.count??0)).toFixed(1).replace('.',',')+' kg',250,102)}
  u.font='20px Arial';u.fillStyle='#d7e4ea';u.fillText('Leerkartons bereit  '+M.empties.length,14,142);u.fillText('Zuschnitte im Magazin  '+M.magazine,14,170);u.fillStyle=queue>60?'#ffb63b':'#61e8c9';u.fillText('Unterwegs zum Sorter  '+queue,14,200);screen.needsUpdate=true
 }
 function begin(){for(const f of all)f.count=0}
 function show(on){for(const f of all)f.visible=on;man.visible=closer.visible=pad.visible=arm.visible=on;for(const g of beacon)g.visible=on}
 function view(t,dt,f,eye){
  for(const c of M.empties){const s=c.s0+(c.s-c.s0)*f,[x,z]=empty.at(s);carton(x,upperAt(s)+.004,z,west,c,c.id)}
  let under=0,label=0,high=boxH
  for(const c of M.parcels){const s=c.s0+(c.s-c.s0)*f,[x,z]=full.at(s);if(c.big)bigs.live.put(c.o,x,heightAt(s)+.004,z,west+turnAt(s),Math.SQRT1_2,Math.SQRT1_2,slopeAt(s),!c.both||c.label>=labelling);else if(s<riseS-.2)carton(x,deckY+.004,z,west,c,c.id);else{const d=s<arcS?[0,-1]:[Math.SQRT1_2,Math.SQRT1_2];closed({shells,tapes,labels},x,heightAt(s)+.004,z,west+turnAt(s),c.id,true,...d,slopeAt(s))}if(Math.abs(s-closerS)<.45)under=c.big?bigH:boxH;if(c.s===labelS&&c.label<labelling){label=Math.sin(PI*clamp(c.label/labelling));high=c.big?bigH:boxH}}
  closer.position.y+=((under?deckY+under+.03:1.06)-closer.position.y)*Math.min(1,dt*9);pad.position.y=1.30-(1.30-.02-deckY-high)*ease(label*1.25)
  beacon[0].visible=!M.halt;beacon[1].visible=M.halt?t%1<.5:M.magazine<6
  // Blanks: on their pallets, in the magazine, in the hand, in the machine.
  const thin=1.2/(perStore/2);for(const p of M.stores){const n=Math.ceil(p.n/bundle);[[Math.ceil(n/2),-.292],[Math.floor(n/2),.292]].forEach(([k,z],i)=>{for(let j=0;j<k*6;j++)put(flats,p.x+hash(j+i*7)*.012,.146+(j+.5)*5*thin,p.z+z+hash(j*3+i)*.010,.70,5*thin-.003,.57,board[(j*5+i)%4],hash(j*7+i)*.012)})}
  const front=ez-1.10;for(let j=0;j*3<M.magazine;j++)put(flats,ex+hash(j)*.006,.92+hash(j*5)*.006,front-(j+.5)*3*thin,.70,.57,3*thin-.004,board[j%4])
  const g=M.forming;arm.position.z=front+.02
  if(g){
   const u=g.u0+(g.u-g.u0)*f,z=front+(ez-front)*ease(u/.25),o=ease((u-.28)/.24),out=ease((u-.74)/.26),home=ease((u-.8)/.2)
   if(u<.28)put(flats,ex,.92,z,.70,.57,.009,board[0]);else put(opens,ex+(outX-ex)*out,outY+.004,ez,.05+.95*o,1,1+.95*(1-o),0xcc9f6a,west)
   // The arm pulls the blank, gives way to the side that folds up and goes back once the carton has left.
   arm.position.z+=(z-front)*(1-home)+.18*(o-home)
  }
  const m=M.operator,x=m.x0+(m.x-m.x0)*f,z=m.z0+(m.z-m.z0)*f,a=m.a0+wrap(m.a-m.a0)*f,far=.40+(m.far-.40)*m.reach;man.position.set(x,0,z);man.rotation.y=a
  busy=toward(busy,m.bundle||m.reach>.02?1:0,dt*5);pose.life=t+31;pose.loose=1-busy;pose.glance=1-.8*busy;pose.bend=clamp((.95-m.y)*1.1)*m.reach;pose(0,-far,m.y,.24,m.step,m.stride,0)
  const X=x-Math.sin(a)*far,Z=z-Math.cos(a)*far;  if(m.bundle){const up_=m.state==='Füllt das Magazin'?clamp(m.reach*1.2):0;put(flats,X,m.y-.12-.12*up_,Z,.57+.13*up_,m.bundle*thin+(.57-m.bundle*thin)*up_,.70+(m.bundle*thin-.70)*up_,0xc99c66,a)}
  if(Math.hypot(eye.x-lineX,eye.z-scaleZ)<30)write()
 }
 const end=()=>{for(const f of all)f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=true}
 return {begin,view,end,show,run,corner,carton,closed,cluster,pieces,put,field:(...q)=>{const f=field(...q);all.pop();return f},opens,shells,labels,loose,flats,panel:[px-.1,pz],at:[lineX,closerZ],man,arm}
}
