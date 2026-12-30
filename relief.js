// Two people who are never at one station for long. The relief goes along the twelve pick stations and takes over from
// one operator after the other, in the seconds of ease between two totes. Whoever is free then walks to the break area,
// has a coffee and comes back. The shift leader makes the round through both halls with a tablet: pick stations, sorter,
// AutoStore, packing line. Half an hour of break per shift at twelve places makes six hours, the work of about one person.
//
// Ways on foot are trails, see packline.js. Nobody walks into a vehicle: whoever has to cross its way waits beside it.
// Around a visitor who stays in the way they go where there is room.
import * as F from './flow.js'
import {badge,footfall,gait,mobilePose} from './crew.js'
import {Staff,trail,wrap} from './packline.js'
import {TICK} from './autostore.js'
const PI=Math.PI,north=0,west=PI/2,east=-PI/2,clamp=u=>Math.max(0,Math.min(1,u)),soft=u=>u*u*(3-2*u)
// The picking cycle as the hands see it, in seconds around the grip. Between two totes the operator stands at ease.
const cycle=F.arrival(0,1)-F.arrival(0,0),ease=F.grasp(F.pickTime-cycle/2,0)
const busy=u=>{const p=F.grasp(F.pickTime+u,0);return p.feet[0]+p.feet[1]>1e-3||Math.abs(p.x-ease.x)>1e-3}
const edge=d=>{let u=0;while(Math.abs(u)<cycle/2&&busy(u+d))u+=d;return u}
export const hands=[edge(-.05)-.1,edge(.05)+.3]
// Seconds of ease that are left at station i, none while the hands have to be there.
export const calm=(i,t)=>{const u=F.mod(F.lineTime(t,i)-F.pickTime,cycle);return u>hands[1]?Math.max(0,cycle+hands[0]-u):0}
// So much of it a change takes: one leaves to the west, the other steps in from the east.
export const change=4.7
// Every second station on the way out, the others on the way back: that way nobody waits longer than the others.
export const order=[5,7,9,11,10,8,6,4,2,0,1,3],pause=[240,90]
// Beside the operator on the platform, in the gap between two stations, on the lane in front of them. The shift
// leader keeps farther south, between the columns and the posts. In front of every second gap stands a column of the
// hall: the way out leads past it, to the side d.
const side=1.2,deckZ=21.85,gap=2.8,laneZ=24.1,outer=25.88,rim=2.33,rise=.155,platform=[21.156,22.6],door=(x,d)=>[[x,22.3],[x+.42*d,22.78],[x+.75*d,23.35]]
export const table=[26.5,-10.9],cupAt=[table[0]-.277,table[1]-.208]
const breakWay=[[24.3,laneZ],[24.3,2],[25,-4.4],[24.6,-6.1],[23.5,-7.4],[23.5,-9.7],[24.9,-11.4],[26.13,-11.56]],breakLook=Math.atan2(26.13-table[0],-11.56-table[1])
// The round through the annex: the way to every stop, where to look there and for how long. South of the AutoStore it
// keeps close to the columns: north of them the people of the ports walk, and further south trucks drive.
const walkZ=89
export const round=[
 {way:[[22.4,outer],[24.5,27.6],[24.5,46.6],[21.95,49.7],[21.95,52.2],[24.1,55.2],[24.1,60],[28.4,62.35],[30.1,63.6],[30.1,66.6],[31.3,69]],look:east,s:22},
 {way:[[30.2,71.6],[30.2,84.9],[28.4,86.75],[24,87.1],[20.4,88.8],[13.1,walkZ]],look:north,s:18},
 {way:[[-.4,walkZ],[-1.15,88.05]],look:east,s:30},
 {way:[[-1.7,walkZ],[-8.6,walkZ],[-9.9,88.75]],look:north,s:12},
 {way:[[-12.5,walkZ],[-26.2,walkZ],[-26.3,86.9],[-28.3,84.9],[-28.3,82.2],[-26.5,80.3]],look:east,s:24},
 {way:[[-29.2,78],[-29.2,67.2],[-31,65.3],[-54,65.2],[-57.6,65.6],[-59.7,65.5],[-60,64.1],[-59.3,60.5],[-59.3,45.6],[-56.5,42],[-49,36],[-46.5,33.8],[-46.1,30.6],[-45.9,26.9],[-44.5,outer]]}]
const spot=(way,x,z)=>{let best=0,least=1e9;for(let s=0;s<=way.long;s+=.05){const [a,b]=way.at(s),d=Math.hypot(a-x,b-z);if(d<least){least=d;best=s}}return best}
const eased=['work','cup','sip','tab','talk','step','stride']

export class Rounds extends Staff{
 // stations: their x. room: does a person fit there? traffic: everything that drives or walks, as [object with x and z,
 // radius]. Long vehicles that have an angle a: [object, half the length, half the width, how far its middle is ahead].
 constructor({stations,traffic=()=>[],room=()=>false,tick=TICK,seed=19}){
  super();Object.assign(this,{stations,traffic,room,tick,seed});this.now=0;this.over=0;this.eye=null;this.near=[];this.was=new WeakMap();this.stats={relieved:0,rounds:0,waited:0}
  const i=order[0],x=stations[i]
  this.spring=this.figure(0,x+ease.x,ease.z,north);Object.assign(this.spring,{at:i,to:order[1],work:1});this.post=i
  this.guest=this.figure(1,...breakWay.at(-1),breakLook);this.guest.at=i;this.guest.life=this.resting(this.guest,i,150)
  this.leader=this.figure(2,stations[2]+gap,outer,east);this.leader.stop=0
  this.spring.life=this.covering(this.spring);this.leader.life=this.leading(this.leader);for(const m of this.people)this.keep(m)
 }
 figure(rank,x,z,a){return {...this.person(['Springer','Pause','Schichtleitung'][rank],x,z,a),rank,s:0,at:null,work:0,cup:0,sip:0,tab:0,talk:0,tap:false,left:0,back:false,heed:null}}
 get people(){return this.guest?[this.spring,this.guest,this.leader]:[this.spring,this.leader]}
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 keep(m){m.x0=m.x;m.z0=m.z;m.a0=m.a;for(const k of eased)m[k+'0']=m[k]}

 // ---- Ways.
 across(i,j){const [a,b]=[i,j].map(k=>this.stations[k]),d=Math.sign(b-a);return trail([[a+ease.x,ease.z],[a+side,deckZ],[a+gap,deckZ],...door(a+gap,d),[a+gap+1.3*d,laneZ],[b+gap-1.3*d,laneZ],...door(b+gap,-d).reverse(),[b+gap,deckZ],[b+side,deckZ],[b+ease.x,ease.z]],.4)}
 toBreak(i){const x=this.stations[i];return trail([[x+ease.x,ease.z],[x-.95,deckZ],[x-gap,deckZ],...door(x-gap,1),[x-gap+1.3,laneZ],...breakWay],.4)}
 // How far the way is free. Whoever has to wait does it where nothing comes; whoever stands in the way already goes on,
 // unless that brings them closer. Among the three the one with the higher rank gives way.
 reach(m,way,to,top){
  // Whoever starts from a stand is a little later everywhere, and a bend may take a moment longer than thought.
  const d=Math.sign(to-m.s),long=Math.abs(to-m.s),n=12,u=.4,margin=.4,late=(top-Math.abs(m.v))**2/8/top,far=k=>Math.min(long,Math.max(0,top*(u*k-late))),at=[];m.heed=null;if(!d)return to
  for(let k=0;k<=n;k++)at.push(way.at(m.s+d*far(k)))
  let end=n
  const check=(q,r,vx,vz,side=r,ahead=0)=>{
   if((q.x-m.x)**2+(q.z-m.z)**2>400)return
   const s=Math.sin(q.a??0),c=Math.cos(q.a??0),gap=(p,k)=>{const x=p[0]-q.x-vx*u*k+s*ahead,z=p[1]-q.z-vz*u*k+c*ahead;return side<r?Math.max(Math.abs(x*s+z*c)-r,Math.abs(x*c-z*s)-side):Math.hypot(x,z)-r},least=f=>{let l=9;for(let k=0;k<=n;k++)l=Math.min(l,gap(f(k),k));return l},on=k=>Math.min(gap(at[k],k),gap(at[k],k+1))
   let k=1;while(k<=n&&on(k)>=margin)k++;if(k>n)return
   const here=least(()=>at[0]);if(here<margin&&here<=least(k=>at[k]))return
   let j=0;while(j+1<k&&least(()=>at[j+1])>=Math.min(margin,here))j++;if(j<end){end=j;m.heed=q}
  }
  for(const q of this.near)check(q.of,q.r,q.vx,q.vz,q.side,q.ahead)
  for(const p of this.people)if(p.rank<m.rank)check(p,.38,-Math.sin(p.a)*Math.abs(p.v),-Math.cos(p.a)*Math.abs(p.v))
  return end===n?to:m.s+d*Math.min(long,Math.max(far(end),m.v*m.v/8))
 }
 // Walks to s=to. For the first 'firm' metres not even a visitor stops anybody: during a change every second counts.
 // near: if a visitor stays at the very goal, the place in front of them will do.
 *along(m,way,to,look,top=1.25,firm=0,near=false){
  const from=m.s;let held=0
  for(;;){
   const e=this.eye,brisk=Math.abs(m.s-from)<firm;if(brisk)this.eye=null
   const end=this.reach(m,way,to,top),there=this.pace(m,way,end,end===to?look:m.a,top);this.eye=e
   if(end!==to&&!m.v)this.stats.waited+=this.tick
   if(end===to&&there)return
   if(!brisk&&end===to&&!m.v&&e?.low&&Math.abs(to-m.s)>.3&&Math.hypot(e.x-m.x,e.z-m.z)<1.4){m.heed=e;held+=this.tick}else held=0
   if(held>1.5){held=0;if(near&&this.behind(way,m.s,to,e)===null){m.heed=null;return}if(yield* this.around(m,way,to,top))continue}
   yield
  }
 }
 // A bow around whoever stays in the way, and another one if they step into it: nobody is left standing beside the way,
 // where vehicles may come. True once they are back on it.
 *around(m,way,to,top){
  const from=m.s,d=Math.sign(to-from);let by=null,goal,e,held=2
  for(;;){
   if(by&&m.s>=by.long){m.s=goal;m.v*=d;return true}
   const q=this.eye
   if(held>1.5&&q){held=0;const s=this.behind(way,from,to,q),next=s!==null&&this.past(m,way.at(s),q);if(next){by=next;goal=s;e=q;m.s=0}else if(!by)return false}
   if(q&&Math.hypot(q.x-e.x,q.z-e.z)<.25)this.eye=null
   const end=this.reach(m,by,by.long+2,top);this.pace(m,by,end,m.a,top);held=this.eye?.low&&!m.v&&end>by.long?held+this.tick:0;this.eye=q
   yield
  }
 }
 // Where the way goes on behind a visitor, and the way there: on the side they leave more room on.
 behind(way,s,to,e){const d=Math.sign(to-s);let was=9;for(;;){s+=d*.05;if((to-s)*d<0)return null;const [x,z]=way.at(s),l=Math.hypot(x-e.x,z-e.z);if(l>was&&l>1.2)return s;was=l}}
 past(m,[x,z],e){
  const l=Math.hypot(x-m.x,z-m.z)||1,nx=(m.z-z)/l,nz=(x-m.x)/l,k=(e.x-m.x)*nx+(e.z-m.z)*nz>0?-1:1
  for(const u of [k,-k]){const way=trail([[m.x,m.z],[e.x+nx*u,e.z+nz*u],[x,z]],.4);let free=true;for(let s=.2;free&&s<way.long;s+=.1){const [a,b]=way.at(s);free=this.room(a,b)}if(free)return way}
  return null
 }
 *leg(m,points,look,top=1.18){const way=trail([[m.x,m.z],...points]);m.s=0;yield* this.along(m,way,way.long,look,top,0,true)}
 *fade(m,k,to,s){const from=m[k];for(let t=this.tick;t<s+1e-9;t+=this.tick){m[k]=from+(to-from)*soft(Math.min(1,t/s));this.rest(m);yield}m[k]=to}

 // ---- The relief and whoever has the break.
 quiet(i){const e=this.eye;return calm(i,this.now)>change&&!(e?.low&&Math.hypot(e.x-this.stations[i]-ease.x,e.z-deckZ)<2.1)}
 gone(m,i){return Math.hypot(m.x-this.stations[i]-ease.x,m.z-ease.z)>.74}
 beside(i){return Math.hypot(this.leader.x-this.stations[i]-side,this.leader.z-deckZ)<1}
 *covering(m){
  for(let k=0;;k++){
   const i=order[k%order.length],j=m.to=order[(k+1)%order.length],way=this.across(i,j),last=way.long-Math.hypot(side-ease.x,deckZ-ease.z)
   // Works here until the other one stands beside the place again.
   while(!this.guest.back||!this.quiet(i)||this.beside(i)){this.rest(m);yield}
   yield* this.fade(m,'work',0,.35);this.post=null;m.s=0
   yield* this.along(m,way,last,west,1.3,side)
   m.at=j;yield* this.wait(m,3)
   while(this.guest||!this.quiet(j)){this.rest(m);yield}
   const g=this.guest=this.figure(1,this.stations[j]+ease.x,ease.z,north);Object.assign(g,{at:j,work:1});g.life=this.pausing(g,j);this.keep(g)
   while(!this.gone(g,j)){this.rest(m);yield}
   yield* this.along(m,way,way.long,north,1.3,9);this.post=j
   yield* this.fade(m,'work',1,.5);this.stats.relieved++
  }
 }
 *pausing(m,i){
  yield* this.fade(m,'work',0,.35);const way=this.toBreak(i);m.s=0
  yield* this.along(m,way,way.long,breakLook,1.3,side);yield* this.resting(m,i,pause[0]+pause[1]*this.rand())
 }
 *resting(m,i,s){
  const way=this.toBreak(i);m.s=way.long;m.left=s
  yield* this.wait(m,.8);yield* this.fade(m,'cup',1,.8)
  while(m.left>0){
   yield* this.fade(m,'sip',1,.9);yield* this.wait(m,1.1);yield* this.fade(m,'sip',0,.9);m.left-=2.9
   for(let t=9+12*this.rand();t>0&&m.left>0;t-=this.tick){m.left-=this.tick;this.rest(m);yield}
  }
  yield* this.fade(m,'cup',0,.7);m.left=0
  yield* this.along(m,way,spot(way,this.stations[i]-.9,deckZ),east,1.3);m.back=true
  while(this.post===i||!this.gone(this.spring,i)){this.rest(m);yield}
  yield* this.along(m,way,0,north,1.3,9);yield* this.fade(m,'work',1,.5);this.guest=null
 }

 // ---- The shift leader.
 *note(m,s){yield* this.wait(m,1.5+2*this.rand());yield* this.fade(m,'tab',1,.9);yield* this.wait(m,1.5);for(let t=0;t<s;t+=this.tick){m.tap=t%7<3.4;this.rest(m);yield}m.tap=false;yield* this.wait(m,.8);yield* this.fade(m,'tab',0,.9)}
 // The gaps in which the relief and the break come and go stay free.
 taken(i){const s=this.spring;return [s.at,s.to].some(k=>k===i||k-1===i)}
 *leading(m){
  for(let k=0;;k++){
   // Along the pick stations: a look at one or two of them and a word with the relief.
   const stops=[(5*k+1)%11,(5*k+7)%11].map(i=>({i})),i=this.post;m.stop=0
   if(i!==null&&this.guest?.left>60)stops.push({i,word:true})
   for(const q of stops.filter(q=>this.stations[q.i]+gap>m.x+2).sort((a,b)=>a.i-b.i)){
    const x=this.stations[q.i]+gap,talk=()=>q.word&&this.post===q.i&&this.guest?.left>12
    yield* this.leg(m,[[x-1.4,outer]],m.a)
    if(!talk()&&(q.word||this.taken(q.i)))continue
    yield* this.leg(m,[[x+.35,outer],[x+.78,25.2],[x+.75,23.35]],Math.atan2(gap+.15,2.5))
    if(talk()){
     yield* this.leg(m,[...door(x,1).reverse().slice(1),[x,deckZ],[x-gap+side+.08,deckZ]],Math.atan2(side+.08-ease.x,deckZ-ease.z));yield* this.fade(m,'talk',1,.6);yield* this.wait(m,19+6*this.rand());yield* this.fade(m,'talk',0,.6)
     yield* this.leg(m,[[x,deckZ],...door(x,1)],Math.PI)
    }else yield* this.note(m,9+6*this.rand())
    yield* this.leg(m,[[x+.78,25.2],[x+1.6,outer]],east)
   }
   for(const [n,q] of round.entries()){yield* this.leg(m,n||m.x<21?q.way:q.way.slice(1),q.look??m.a);m.stop=n+1;if(q.s)yield* this.note(m,q.s*(.8+.4*this.rand()))}
   this.stats.rounds++
  }
 }

 // ---- Clock. t: time of the picking cycle after the step.
 turn(){for(const m of this.people){this.keep(m);m.life.next()}}
 step(dt,eye,t){
  // After a jump of the hall's clock a change that is under way is over at once.
  if(Math.abs(t-this.now-dt)>.7){this.eye=null;for(let n=0;n<240&&this.changing;n++){this.now=this.free(this.spring.at);this.turn()}}
  this.eye=eye
  this.near=this.traffic().map(([o,r,side,ahead])=>{const p=this.was.get(o),vx=p&&dt>0?(o.x-p.x)/dt:0,vz=p&&dt>0?(o.z-p.z)/dt:0,real=Math.hypot(vx,vz)<8;if(p){p.x=o.x;p.z=o.z}else this.was.set(o,{x:o.x,z:o.z});return {of:o,r,side,ahead,vx:real?vx:0,vz:real?vz:0}})
  for(this.over+=dt;this.over>=this.tick-1e-9;this.over-=this.tick){this.now=t+this.tick-this.over;this.turn()}
  this.now=t
 }
 // Nobody has the hands on the work of the station where people change.
 get changing(){const g=this.guest;return !!g&&this.spring.at===g.at&&this.spring.work<1&&g.work<1&&g.s<9}
 free(i){let t=0;while(calm(i,t)<cycle+hands[0]-hands[1]-.1)t+=.05;return t}
}

// ---- Drawing
export function buildRelief(api){
 const {T,scene,operators,stations,traffic,room,workforce,employee,group,box,tube,shadow,solid,texture,plane,range,round:chamfer,K,D,S}=api,V=T.Vector3,Q=T.Quaternion,E=T.Euler
 const M=new Rounds({stations,traffic,room}),up=new V(0,1,0),turned=(x,y,z)=>new Q().setFromEuler(new E(x,y,z,'YXZ'))
 // Height of the ground: the operators stand on platforms.
 const beyond=(x,z)=>z>platform[0]&&z<platform[1]?Math.min(...stations.map(c=>Math.abs(x-c)))-rim:9
 const body=(worker,g,real=worker.pose)=>{const q={worker,g,real,arg:null,look:0,peek:0,seen:new V(1e9,0,0),feet:[-1,1].map(s=>({s,x:0,y:0,z:0,a:0,on:true,k:1,up:null,at:[0,0,0],from:[0,0,0]}))};q.pose=mobilePose(Object.assign(Object.create(worker),{pose:a=>{q.arg=a}}));return q}
 // Elbow or knee between two ends, bent towards the hint.
 const joint=(a,b,hint,l)=>{const v=b.clone().sub(a),mid=v.clone().multiplyScalar(.5).add(a),p=hint.clone().sub(mid);p.addScaledVector(v,-p.dot(v)/v.lengthSq()).normalize();return mid.addScaledVector(p,Math.sqrt(Math.max(4e-4,l*l-v.lengthSq()/4)))}
 // Leads a hand away from where the walk has it; not farther than the arm is long.
 function lead(arm,sign,wrist,tip,twist,curl,u){
  if(u<=0)return;arm.wrist.lerp(wrist,u);arm.tip.lerp(tip,u);arm.twist.slerp(twist,u);arm.curl+=(curl-arm.curl)*u
  const v=arm.wrist.clone().sub(arm.shoulder),over=v.length()-.556;if(over>0){v.setLength(-over);arm.wrist.add(v);arm.tip.add(v)}
  arm.elbow=joint(arm.shoulder,arm.wrist,arm.elbow.clone().lerp(new V(sign*.42,arm.shoulder.y-.36,.06),u),.284)
 }
 // The feet stay where they were put down, on the floor or on the platform, and the hip follows them.
 function tread(q,m,step,st,dt){
  const {x,y,z}=q.g.position,a=q.g.rotation.y,c=Math.cos(a),s=Math.sin(a),arg=q.arg,world=(u,v)=>[x+c*u+s*v,z-s*u+c*v],ground=(u,v)=>beyond(u,v)<0?rise:0,far=q.seen.distanceTo(q.g.position)>.9;q.seen.copy(q.g.position)
  const hip=arg.hip,on=clamp(Math.abs(m.v)/.4);let sum=Math.exp(-160*(hip.y-.9))
  const set=q.feet.map((f,j)=>{
   const phase=step+(j?0:PI),u=F.mod((phase-PI/2)/PI,2)-1,fall=footfall(phase),home=world(f.s*.122,0)
   if(far){[f.x,f.z]=home;f.y=ground(f.x,f.z);f.a=a;f.on=true;f.k=1}
   let yaw=wrap(f.a-a),lift=0
   if(st>.28){
    f.k=0
    const ahead=on*(PI/2/gait*st+(u<0?0:1-u)*PI/gait*Math.max(.35,st)),land=world(f.s*.122,-ahead)
    // Nobody treads on the edge of the platform: a little shorter or a little longer.
    const d=beyond(...land);if(d<.5&&Math.abs(s)>.6){const near=stations.reduce((p,k)=>Math.abs(k-land[0])<Math.abs(p-land[0])?k:p),out=Math.sign(land[0]-near),[lo,hi]=-s*out>0?[-.16,.09]:[-.08,.21];if(d>lo&&d<hi){f.up??=d<(lo+hi)/2;land[0]=near+out*(rim+(f.up?lo:hi))}else f.up=null}
    const level=ground(...land)
    if(u<0){if(!f.on)Object.assign(f,{x:land[0],z:land[1],y:level,a,on:true});f.at=[f.x,f.y,f.z];lift=st*fall.y}
    else{f.on=false;const e=u-Math.sin(2*PI*u)/(2*PI);f.at=[f.x+(land[0]-f.x)*e,f.y+(level-f.y)*(level>f.y?soft(clamp(u/.5)):soft(clamp(u*2-1))),f.z+(land[1]-f.z)*e];lift=st*fall.y;yaw*=1-e}
   }else{
    // Standing: one foot after the other comes home.
    if(!f.k){f.from=f.at;f.k=1e-6}
    f.k=Math.min(1,f.k+dt*2.2);const e=soft(clamp(f.k*1.8-(j?.8:0))),h=ground(...home);f.at=[f.from[0]+(home[0]-f.from[0])*e,Math.max(f.from[1],h)*(1-e)+h*e,f.from[2]+(home[1]-f.from[2])*e];lift=.12*Math.min(.25,Math.hypot(home[0]-f.from[0],home[1]-f.from[2]))*Math.sin(PI*e)*2;yaw*=1-e
    if(f.k===1){f.from=[home[0],h,home[1]];Object.assign(f,{x:home[0],z:home[1],y:h,a,on:true})}
   }
   const dx=f.at[0]-x,dz=f.at[2]-z,foot=new V(f.s*Math.max(.05,f.s*(c*dx-s*dz)),f.at[1]-y+.095+lift,s*dx+c*dz)
   sum+=Math.exp(-160*(foot.y+Math.sqrt(Math.max(.2,.836**2-(foot.x-hip.x-.098*f.s)**2-(foot.z-hip.z)**2))-.9))
   return {foot,pitch:st>.28?st*fall.pitch:0,yaw:Math.max(-.6,Math.min(.6,yaw))-f.s*.13}
  })
  const sink=.9-Math.log(sum)/160-hip.y;hip.y+=sink;for(const r of arg.arms)for(const p of [r.shoulder,r.elbow,r.wrist,r.tip])p.y+=sink
  arg.legs=set.map(({foot,pitch,yaw},j)=>{const thigh=hip.clone().add(new V(.098*(j?1:-1),0,0));return {foot,knee:joint(thigh,foot,thigh.clone().add(foot).multiplyScalar(.5).add(new V(.15*(j?1:-1)-.4*Math.sin(yaw),0,-1)),.421),ankle:turned(pitch,yaw,0)}})
 }
 // Between walking and working, which both know all joints of the body.
 function between(a,b,u){
  const l=(p,q)=>p.clone().lerp(q,u),s=(p,q)=>p.clone().slerp(q,u),hip=l(a.hip,b.hip)
  return {hip,spine:s(a.spine,b.spine),face:s(a.face,b.face),
   arms:a.arms.map((p,j)=>{const q=b.arms[j],shoulder=l(p.shoulder,q.shoulder),wrist=l(p.wrist,q.wrist);return {shoulder,wrist,tip:l(p.tip,q.tip),elbow:joint(shoulder,wrist,l(p.elbow,q.elbow),.284+.01*u),twist:s(p.twist,q.twist),curl:p.curl+(q.curl-p.curl)*u,press:q.press&&{...q.press,weight:q.press.weight*clamp(3*u-2)}}}),
   legs:a.legs.map((p,j)=>{const q=b.legs[j],foot=l(p.foot,q.foot),thigh=hip.clone().add(new V(.098*(j?1:-1),0,0));foot.y+=.02*Math.sin(PI*u);return {foot,knee:joint(thigh,foot,l(p.knee,q.knee),.421),ankle:s(p.ankle,q.ankle)}})}
 }
 // ---- Who works at a station: the pose for the picking cycle goes to whoever stands there.
 const posts=operators.map(g=>{const worker=g.userData.worker,{pose,size,palm}=worker;return {g,worker,pose,size,palm,entry:workforce.find(w=>w.model===worker),arg:null}}),out=group();out.visible=false
 let held=null,guest=null
 function take(i,t){
  if(held){Object.assign(held.worker,{pose:held.pose,size:held.size,palm:held.palm});held.g.add(held.worker.rig);held.entry.p=held.g;held.g.userData.update(t);held=guest=null}
  out.visible=i!==null;if(i===null)return
  held=posts[i];guest=body(held.worker,out,held.pose);held.worker.pose=a=>{held.arg=a};out.add(held.worker.rig);held.entry.p=out;held.g.userData.update(t)
 }
 // ---- The two themselves, their vests, the tablet; the high table of the break area with the cup of whoever is there.
 const [spring,leader]=[0,1].map(k=>{const g=group();return body(employee(g,12+k,!!k),g)})
 badge(spring.worker,'SPRINGER',0xff7a10);badge(leader.worker,'SCHICHTLEITUNG',0x1d58b0,0xffffff);for(const g of [spring.g,leader.g,out])shadow(0,0,.9,.8,g)
 const pad=group(0,0,0,leader.g),list=texture(290,200,()=>{});range(40);box(0,0,0,.255,.012,.185,K,pad,0,chamfer);range(300);{const f=group(0,.0072,0,pad);f.rotation.x=-PI/2;plane(list,0,0,0,.232,.160,f)}
 let told=-1
 function tell(){
  if(told===M.leader.stop)return;told=M.leader.stop
  const u=list.image.getContext('2d');u.fillStyle='#0f1f2b';u.fillRect(0,0,290,200);u.fillStyle='#ffdf00';u.fillRect(0,0,290,34);u.fillStyle='#14191f';u.font='bold 21px Arial';u.fillText('SCHICHTRUNDE',12,25)
  ;['Pick Stations','Quergurtsorter','AutoStore','Schichttafel','Put-to-Light','Packlinie'].forEach((n,k)=>{const y=60+k*25;u.fillStyle=k<told?'#35c79c':k===told?'#ffb84d':'#4a6474';u.fillRect(14,y-14,14,14);u.fillStyle=k===told?'#fff':'#b5c8d4';u.font=(k===told?'bold ':'')+'18px Arial';u.fillText(n,40,y)});list.needsUpdate=true
 }
 tell()
 const cup=group(cupAt[0],1.155,cupAt[1])
 {const [x,z]=table;tube(x,1.09,z,.80,.035,.80,0xd7c3a0);tube(x,.55,z,.07,1.06,.07,S);tube(x,.015,z,.52,.03,.52,D);solid(x,z,.62,.62);shadow(x,z,1.7,1.7)
  range(40);tube(0,0,0,.078,.095,.078,0xf1f0ea,cup);tube(0,.044,0,.062,.010,.062,0x2c1a10,cup);tube(x+.2,1.155,z+.14,.078,.095,.078,0x2f6b9b);tube(x+.2,1.199,z+.14,.062,.010,.062,0x2c1a10);box(x+.1,1.112,z-.02,.21,.008,.30,0xf4f3ee,undefined,.0,undefined,undefined,0,.4);range(300)}
 // Walking and standing, then what the hands do meanwhile, then the work at the station as far as it goes on.
 const flat=turned(0,0,0)
 function show(q,m,f,dt,t,gesture){
  const e=k=>m[k+'0']+(m[k]-m[k+'0'])*f,x=m.x0+(m.x-m.x0)*f,z=m.z0+(m.z-m.z0)*f,a=m.a0+wrap(m.a-m.a0)*f,work=e('work'),stand=1-clamp(Math.abs(m.v)/.3),tab=e('tab')
  if(work===1){q.g.position.copy(held.g.position);q.g.rotation.y=0;q.seen.set(1e9,0,0);const arg=held.arg;if(!arg)return;const w=M.leader.talk*soft(clamp((calm(m.at,t)-.5)/.8))*(q===spring?1:0);q.look+=(w-q.look)*Math.min(1,dt*5);q.real.call(q.worker,q.look>.01?{...arg,face:turned(0,-.95*q.look,0).multiply(arg.face)}:arg);return}
  q.g.position.set(x,rise*(1-soft(clamp((beyond(x,z)+.28)/.56))),z);q.g.rotation.y=a
  // Resting for one picture as well: nobody says then where the joints are.
  if(q.worker.asleep||q.worker.doze)return
  const h=m.heed,to=h&&!m.v?Math.max(-1,Math.min(1,wrap(Math.atan2(x-h.x,z-h.z)-a))):0;q.look+=(to-q.look)*Math.min(1,dt*4)
  q.pose.life=t+m.rank*11;q.pose.loose=1-tab;q.pose.glance=stand*(1-.7*tab)*(h?.2:1);q.pose(0,-.36,1.32-.30*tab,.135,e('step'),e('stride'),q.look)
  tread(q,m,e('step'),e('stride'),dt);gesture?.(q.arg,e)
  q.real.call(q.worker,work&&held.arg?between(q.arg,held.arg,work):q.arg)
 }
 // The tablet hangs from the left hand and comes up in front with it; the right one taps.
 const hang=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new V(0,0,-1),new V(1,0,0),new V(0,-1,0))),held2=turned(.6,0,0),open=turned(0,0,-.5)
 let tap=0
 function notes(arg,e,dt,t){
  const m=M.leader,tab=e('tab'),talk=e('talk'),[left,right]=arg.arms;pad.quaternion.copy(hang).slerp(held2,tab);pad.position.copy(left.tip).add(new V(.012,-.05,0).lerp(new V(.135,.035,.003),tab))
  tap+=((m.tap?1:0)-tap)*Math.min(1,dt*5);leader.peek+=((tab>.9&&!m.tap?1:0)-leader.peek)*Math.min(1,dt*2.5)
  arg.face.multiply(turned(.30*leader.peek,.35*leader.peek*Math.sin(t*.7),0))
  if(tap>.01){const k=Math.floor(t*1.6),at=new V(.07-.05*(k*5%4),0,-.045+.03*(k*3%4)),press=Math.max(0,Math.sin(t*1.6*2*PI));at.y=.012+.022*(1-press);const tip=at.applyQuaternion(pad.quaternion).add(pad.position);lead(right,1,tip.clone().add(new V(.040,.085,.130)),tip,turned(0,0,1.15),.5,tap)}
  if(talk>0){const w=talk*(.72+.28*Math.sin(t*1.1)*Math.sin(t*.43)),beat=.03*Math.sin(t*3.1)+.02*Math.sin(t*1.9);lead(right,1,new V(.235,1.10+beat,-.24),new V(.17+.03*Math.sin(t*1.4),1.17+1.4*beat,-.40),open,.42,w)}
 }
 // Coffee: to the cup from above the edge of the table, up to the mouth and back.
 function drink(arg,e){
  const at=e('cup'),sip=e('sip'),g=out.position,a=out.rotation.y,rest=new V(cupAt[0]-g.x,1.155-g.y,cupAt[1]-g.z).applyAxisAngle(up,-a)
  if(at>0){
   const c=rest.clone().lerp(new V(.012,arg.hip.y+.605,-.195),sip);c.z-=.05*Math.sin(PI*sip);const tilt=turned(.75*soft(clamp(sip*4-3)),0,0),hand=v=>v.applyQuaternion(tilt).add(c),lift=.13*Math.sin(PI*at)
   const [left,right]=arg.arms;lead(right,1,hand(new V(.058,-.004,.082)).setY(hand(new V(.058,-.004,.082)).y+lift),hand(new V(.030,.004,-.060)).setY(hand(new V(.030,.004,-.060)).y+lift),tilt.clone().multiply(turned(0,0,-.08)),1.05,at)
   lead(left,-1,new V(-.165,1.150+.3*lift,-.365),new V(-.125,1.128+.3*lift,-.465),turned(0,0,-1.45),.16,at);arg.face.multiply(turned(.16*sip,0,0))
   if(sip>0){cup.position.copy(c).applyAxisAngle(up,a).add(g);cup.quaternion.setFromAxisAngle(up,a).multiply(tilt);return}
  }
  cup.position.set(cupAt[0],1.155,cupAt[1]);cup.quaternion.copy(flat)
 }
 let last=0
 function view(t,eye){
  const f=clamp(M.over/M.tick),dt=Math.max(0,Math.min(.5,t-last)),g=M.guest;last=t
  if((g?posts[g.at]:null)!==held)take(g?g.at:null,t)
  if(held){const w=M.spring.at===g.at&&M.spring.work>g.work?spring.worker:held;if(held.worker.size!==w.size){held.worker.size=w.size;held.worker.palm=w.palm;held.g.userData.update(t)}}
  show(spring,M.spring,f,dt,t);if(g)show(guest,g,f,dt,t,drink)
  show(leader,M.leader,f,dt,t,(arg,e)=>notes(arg,e,dt,t));if(Math.hypot(eye.x-leader.g.position.x,eye.z-leader.g.position.z)<30)tell()
 }
 view(0,{x:0,z:0})
 return {rounds:M,view,spring,leader,out,pad,cup,step:(dt,eye,t)=>M.step(dt,eye,t),blocked:(x,z)=>M.people.some(m=>Math.hypot(x-m.x,z-m.z)<.42)}
}
