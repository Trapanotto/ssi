// Tote conveyor in the south annex: totes come down a lift onto the middle one of three parallel lanes.
// Belts between the rollers push them aside onto the outer lanes, ten places each. A tote whose turn it
// is runs forward on its outer lane when nothing stands in front of it, otherwise the belts push it back
// to the middle. At the very front the three lanes join into one again, now in the right order. Behind
// the buffer the same line distributes them to 20 destinations, a machine builds stacks of four and a
// robot sets the stacks on pallets. South of the AutoStore, see grundriss-anbau.svg.
//
// Order: a stack belongs to one store, its heaviest tote is at the bottom. Totes of up to six
// stacks arrive mixed up. At most three totes of a stack wait for a heavier one, so 18 of the
// 20 places are enough and the buffer never locks up. Four stacks for four stores of one tour make a
// pallet, they are called when all of them are complete, the last stop of the tour first.
//
// The building blocks (stacking machine, roller conveyors, pallet magazine) follow what Schwingshandl
// shows on its website. The buffer with its belts, the sorter, the robot and all speeds, dimensions,
// weights and times are assumptions for the demo.
import {tintOf} from './channel.js'
import {wrap,toward,merged} from './packline.js'
import {palletizer} from './palletizer.js'
const PI=Math.PI
// ---- Site. A tote lies across the belts that run along x and along those that run in z: it never turns.
export const mid=96.9,deck=.75,tote={w:.39,h:.32,d:.59},layer=.30,high=4
export const inX=-26.6,readX=-21.1,gapX=.50,gapZ=.68,corner=1.1
// Ten stations with a place on each outer lane, 'shove' is the time a tote takes from one lane to the next.
export const bufferD=.76,shove=1.1,joinX=-12.45
export const buffer=Array.from({length:20},(_,k)=>({k,side:k<10?-1:1,x:-20.05+.76*(k%10),z:mid+(k<10?-1:1)*bufferD}))
export const across=3.9,laneStop=across-.75,laneX=i=>-10.9+1.08*i
export const names=['Aarau','Baden','Brugg','Lenzburg','Zofingen','Bern Ost','Bern West','Thun','Burgdorf','Langenthal','Luzern','Emmen','Sursee','Zug','Cham','Zürich','Uster','Bülach','Dietikon','Horgen']
// Destinations 1 to 10 north of the line, 11 to 20 south. Five neighbours make a tour.
export const goals=names.map((name,k)=>({k,name,tour:Math.floor(k/5),side:k<10?-1:1,x:laneX(k%10)}))
export const collectX=-11.4,crossX=2.6,crossS=crossX-collectX,collectS=crossS+across,enterX=3.95,stackX=5.05,pickX=9.75,stackGap=.60
export const robot={x:11.8,z:mid},carry=1.5
// Height of the tool plate above the tines of the fork.
export const rise=1.65
// ---- Pallets: two places on each side of the robot, a conveyor behind them, the magazine in front.
// Colours of the four tours.
export const colours=[0x2f5f8c,0x3f8a5c,0xc7cdd0,0xd9a514]
export const base=.40,wood=.144,top=base+wood,placeD=2.3,wayD=3.25,placeX=[robot.x-.72,robot.x+.72],magazineX=robot.x-2.22,exitX=21.9,exitGap=1.35,exits=5,stock=12
// Far row first, seen from the robot: sideways, away from the middle of the pallet.
export const spots=[[-.3,.2],[.3,.2],[-.3,-.2],[.3,-.2]]
const smooth=u=>u*u*(3-2*u),time=(d,v,a)=>Math.max(1.5*d/v,Math.sqrt(6*d/a),.05)

export class ToteLine{
 constructor(tick,ahead=0){
  this.tick=tick;this.dt=tick;this.time=0;this.clock=0;this.real=0;this.rate=1;this.halt=false;this.eye=null;this.seed=2027;this.number=0
  this.stats={in:0,stored:0,direct:0,front:0,back:0,sorted:0,stacks:0,placed:0,pallets:0,shipped:0}
  this.totes=new Set();this.line=[];this.moves=[];this.ways=[[],[]];this.lanes=goals.map(()=>[]);this.collect=[[],[]];this.feed=[];this.stacks=[];this.due=0
  this.held=[];this.jobs=[];this.jobNo=0;this.tours=[null,null,null,null];this.next=0;this.waiting=[];this.open=[];this.calls=[];this.merge=[];this.leaving=[null,null];this.crossed=0
  this.buffer=buffer.map(b=>({...b,tote:null,taken:false}));this.gates=[-1,1].map(side=>({k:-1,side,x:joinX,z:mid+side*bufferD,tote:null}))
  this.passing=null;this.grip={x:enterX,y:1.35,shut:0,x0:enterX,y0:1.35,shut0:0,state:'Bereit'};this.stack=null
  this.arm={x:-carry,z:0,h:deck+.1,a:PI,strip:0,state:'Bereit',load:null};Object.assign(this.arm,{x0:-carry,z0:0,h0:deck+.1,a0:PI,strip0:0})
  this.places=[-1,1].flatMap((side,j)=>placeX.map((x,i)=>({k:j*2+i,side,x,z:mid+side*placeD,pallet:this.pallet(x,mid+side*placeD),state:'leer',job:null})))
  this.sides=[-1,1].map((side,j)=>({side,z:mid+side*wayD,n:stock,age:0,exit:[],moving:null,places:this.places.filter(p=>p.side===side)}))
  this.lives=[this.stacking(this.grip),this.placing(this.arm),...this.sides.map(s=>this.shunting(s))]
  for(let t=0;t<ahead;t+=tick)this.step()
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 pallet(x,z){return {id:++this.number,x,z,x0:x,z0:z,v:0,totes:[],tour:null}}
 *wait(s){for(let t=0;t<s-1e-9;t+=this.dt)yield}
 *ease(s,f){for(let t=this.dt;t<s-1e-9;t+=this.dt){f(smooth(t/s));yield}f(1);yield}

 // ---- Orders: pallets one after the other, tours in turn, four of the five stores each.
 order(){
  const t=this.next;if(this.tours[t])return
  const list=goals.filter(g=>g.tour===t).map(g=>g.k),skip=Math.floor(this.rand()*5);list.splice(skip,1)
  const job={n:++this.jobNo,tour:t,left:0};job.groups=list.reverse().map((goal,k)=>{
   const kg=Array.from({length:high},()=>Math.round(40+this.rand()*140)/10).sort((a,b)=>b-a)
   return {id:job.n*10+k,job,goal,k,sent:0,arrived:0,left:0,last:null,ranks:kg.map((kg,rank)=>({kg,rank}))}})
  this.tours[t]=job;this.jobs.push(job);this.waiting.push(...job.groups);this.next=(t+1)%4
 }
 source(){
  // With the robots in front of it (depal.js) the totes come from there, already with an order.
  if(this.upstream)return
  this.due-=this.dt;if(this.waiting.length<2)this.order()
  this.open=this.open.filter(g=>g.arrived<high);while(this.open.length<6&&this.waiting.length)this.open.push(this.waiting.shift())
  const list=this.open.filter(g=>g.ranks.length),last=this.line.at(-1);if(this.due>0||!list.length||last&&last.s<gapX)return
  const g=list[Math.floor(this.rand()*list.length)],[r]=g.ranks.splice(Math.floor(this.rand()*g.ranks.length),1)
  const t={id:++this.number,group:g,goal:g.goal,rank:r.rank,kg:r.kg,s:0,v:0,x:inX,z:mid,y:deck,a:0};Object.assign(t,{x0:t.x,z0:t.z,y0:t.y,a0:0});this.totes.add(t);this.line.push(t);this.stats.in++;this.due=5.6+3*this.rand()
 }

 receive({group,rank,kg,goods}){
  const last=this.line.at(-1);if(last&&last.s<gapX)return false
  const t={id:++this.number,group,goal:group.goal,rank,kg,goods,s:0,v:.8,x:inX,z:mid,y:deck,a:0};Object.assign(t,{x0:t.x,z0:t.z,y0:t.y,a0:0});this.totes.add(t);this.line.push(t);this.stats.in++;return true
 }
 // ---- Belts. The first of a list is the one furthest ahead.
 run(list,v,end,gap=gapX){let ahead=null;for(const c of list){let to=end(c);if(ahead)to=Math.min(to,ahead.s-(typeof gap==='number'?gap:gap(c,ahead)));const d=to-c.s,dt=this.dt;c.v=d<=0?0:Math.min(v,Math.sqrt(3*d),c.v+1.6*dt);c.s+=Math.min(Math.max(0,d),c.v*dt);if(d>0&&to-c.s<2e-4)c.s=to;ahead=c}}
 belts(){
  // One line from the lift to the last destination. Nobody runs into a tote that is being moved aside or in,
  // and nobody enters a station that waits to put a tote on the line.
  const aside=[...this.moves.map(m=>m.b.x),...this.lanes.flat().filter(t=>t.s<.66).map(t=>goals[t.goal].x)],held=this.held.map(b=>b.x)
  this.run(this.line,.8,t=>{
   let to=t.aim?t.aim.x:t.free?goals[t.goal].x:readX;for(const x of aside)if(x>t.x-1e-6)to=Math.min(to,x-gapX);for(const x of held)if(t.x<=x-gapX+1e-6)to=Math.min(to,x-gapX)
   return Math.max(t.s,to-inX)})
  for(const t of this.line)t.x=inX+t.s
  for(const t of [...this.line])if(t.free){const g=goals[t.goal],l=this.lanes[g.k],last=l.at(-1);if(t.x>=g.x-1e-6&&(!last||last.group===t.group&&last.s>=gapZ+.05)){this.line.splice(this.line.indexOf(t),1);t.s=0;t.v=0;l.push(t);this.stats.sorted++}}
  // Destinations: totes wait at the end until their stack is called.
  this.lanes.forEach((l,k)=>{
   if(!l.length)return;const g=goals[k],j=g.side<0?0:1,s=g.x-collectX,free=this.leaving[j]===l[0].group&&!this.collect[j].some(t=>t.s<s+gapX)
   this.run(l,.6,t=>t===l[0]&&(free||t.s>laneStop)&&this.leaving[j]===t.group?across:laneStop,gapZ);for(const t of l)t.z=mid+g.side*t.s
   const t=l[0];if(t.s>=across-1e-6){l.shift();t.s=s;this.collect[j].push(t);const q=t.group;if(++q.left===high){this.leaving[j]=null;if(++q.job.left===high&&this.tours[q.job.tour]===q.job)this.tours[q.job.tour]=null}}
  })
  // Collecting belts meet on the axis, stacks cross in the order in which they were called.
  this.collect.forEach((l,j)=>{
   const side=j?1:-1,clear=!this.feed.some(t=>t.s<gapX)
   this.run(l,.7,t=>t===l[0]&&t.group===this.merge[0]&&(clear||t.s>collectS-.7)?collectS:collectS-.75,(c,q)=>c.s<crossS&&q.s>crossS+1e-6?corner:c.s<crossS?gapX:gapZ)
   for(const t of l){t.x=collectX+Math.min(t.s,crossS);t.z=mid+side*(across-Math.max(0,t.s-crossS))}
   if(l[0]?.s>=collectS-1e-6){const t=l.shift();t.s=0;this.feed.push(t);if(++this.crossed===high){this.crossed=0;this.merge.shift()}}
  })
  const q=this.passing,shut=q&&q.x<enterX+gapX&&q.y<deck+tote.h+.02;this.run(this.feed,.7,()=>enterX-crossX-(shut?gapX:0));for(const t of this.feed){t.x=crossX+t.s;t.z=mid}
  this.run(this.stacks,.35,()=>pickX-stackX,stackGap);for(const s of this.stacks)for(const t of s.totes)t.x=stackX+s.s
  for(const s of this.sides){const o=this.onward?.start,end=o&&Math.abs(o.z-s.z)<.9?Math.min(exitX,o.x-exitGap):exitX;this.run(s.exit,.35,p=>Math.max(p.s,end),exitGap);for(const p of s.exit)this.shift(p,p.s,p.z)}
 }
 // A pallet is called when its four stacks are complete and an empty pallet is ready.
 call(){
  for(const job of [...this.jobs]){const p=this.places[job.tour];if(p.state!=='leer'||!job.groups.every(g=>this.lanes[g.goal].length===high&&this.lanes[g.goal][0].group===g))continue;p.state='belegt';p.job=job;p.pallet.tour=job.tour;
   // The totes from the case picking are on their way for a minute and a half: the next pallet is ordered
   // as soon as the stacks of this one are complete.
   if(this.upstream)this.tours[job.tour]=null
   this.calls.push(...job.groups);this.jobs.splice(this.jobs.indexOf(job),1)}
  const g=this.calls[0];if(!g)return;const q=goals[g.goal],j=q.side<0?0:1
  if(!this.leaving[j]&&!this.collect[j].some(t=>t.s<q.x-collectX+gapX)){this.leaving[j]=g;this.merge.push(g);this.calls.shift()}
 }

 // ---- Buffer. A tote may go on when all heavier ones of its stack are on the line in front of it.
 due_(t){return t&&t.rank===t.group.sent}
 send(t){t.group.sent++;t.group.last=t;t.free=true}
 // The heavier tote before this one is downstream of x, or has left the line already.
 ahead(t,x){const q=t.group.last;return !q||t.rank===0||!this.moves.some(m=>m.t===q)&&(!this.line.includes(q)||q.x>x+gapX)}
 // How much a tote t would be in the way at place b, or others in its way: who has fewer heavier ones to wait for goes first.
 trouble(t,b){const n=t=>t.rank-t.group.sent;let c=0;for(const o of this.buffer)if(o.side===b.side&&o.tote&&(o.x>b.x)===(n(o.tote)>n(t)))c++;return c}
 sequence(){
  // At the reader: straight on if it is due, otherwise into a free place no tote on the outer lane still has to pass.
  const t=this.line.find(t=>!t.free&&!t.aim);if(t&&t.x>readX-.45){
   if(this.due_(t)){t.group.arrived++;this.send(t);this.stats.direct++}
   else{
    let best=null,least=1e9;for(const b of this.buffer)if(!b.taken&&!this.ways[b.side<0?0:1].some(q=>q.x<b.x+gapX)){const c=this.trouble(t,b)+this.rand()*.9;if(c<least){least=c;best=b}}
    if(best){best.taken=true;t.aim=best;t.group.arrived++}
   }
  }
  for(const t of [...this.line])if(t.aim&&t.x>=t.aim.x-1e-6){this.line.splice(this.line.indexOf(t),1);this.moves.push({t,b:t.aim,from:mid,to:t.aim.z,u:0});t.aim=null;this.stats.stored++}
  // Forward on the outer lane, up to the join.
  this.ways.forEach((l,j)=>{
   const side=j?1:-1,gate=this.gates[j]
   for(const b of this.buffer)if(b.side===side&&this.due_(b.tote)&&!this.buffer.some(o=>o.side===side&&o.x>b.x&&o.taken)){const t=b.tote;b.tote=null;b.taken=false;t.s=b.x;t.v=0;l.push(t);this.stats.front++}
   this.run(l,.8,()=>joinX-(this.moves.some(m=>m.b===gate)?gapX:0));for(const t of l)t.x=t.s;gate.tote=l[0]?.x>=joinX-1e-6?l[0]:null
  })
  // Onto the middle lane, the oldest stack first, one tote per station at a time. At a place this is the way round
  // a tote in front, at the join the end of the outer lane.
  this.held=[];for(const b of [...this.gates,...this.buffer].filter(b=>this.due_(b.tote)&&this.ahead(b.tote,b.x)).sort((a,b)=>a.tote.group.id-b.tote.group.id)){
   if(this.moves.some(m=>m.b.x===b.x)||this.held.some(h=>h.x===b.x))continue
   if(this.line.some(t=>Math.abs(t.x-b.x)<gapX-1e-6)){this.held.push(b);continue}
   const t=b.tote;b.tote=null;if(b.k<0)this.ways[b.side<0?0:1].shift();else this.stats.back++;this.send(t);this.moves.push({t,b,from:b.z,to:mid,u:0})
  }
  for(const m of [...this.moves]){
   const {t,b}=m;m.u=Math.min(1,m.u+this.dt/shove);t.z=m.from+(m.to-m.from)*smooth(m.u);t.y=deck+.02*Math.sin(PI*m.u);if(m.u<1)continue
   t.y=deck;t.x=b.x;t.v=0;this.moves.splice(this.moves.indexOf(m),1);if(!t.free){b.tote=t;continue}
   if(b.k>=0)b.taken=false;t.s=b.x-inX;const k=this.line.findIndex(q=>q.s<t.s);this.line.splice(k<0?this.line.length:k,0,t)
  }
 }
 // What the belts are doing, for the screen.
 get belt(){const m=this.moves.at(-1),n=m&&String(m.b.k+1).padStart(2,'0');return !m?this.ways[0].length+this.ways[1].length?'Aussenbahn fährt':'bereit':!m.t.free?'auf Platz '+n:m.b.k<0?'Zusammenführung':'Platz '+n+' zurück'}

 // ---- Stacking machine: the first tote runs through, the others are lifted on top of it.
 *stacking(g){
  const to=(x,y,v=.9)=>{const a=g.x,b=g.y,t=g.tote;return this.ease(time(Math.hypot(x-a,y-b),v,2.4),u=>{g.x=a+(x-a)*u;g.y=b+(y-b)*u;if(t){t.x=g.x;t.y=g.y-tote.h}})},hand=(to,s)=>{const a=g.shut;return this.ease(s,u=>{g.shut=a+(to-a)*u})}
  for(;;){
   const t=this.feed[0];if(!t||t.s<enterX-crossX-1e-6||!this.stack&&this.stacks.at(-1)?.s<stackGap){g.state='Bereit';yield;continue}
   if(!this.stack){g.state='Erster Behälter';this.passing=this.feed.shift();yield* this.ease(1.5,u=>{t.x=enterX+(stackX-enterX)*u});this.passing=null;this.stack={group:t.group,totes:[t],s:0,v:0};continue}
   const n=this.stack.totes.length,y=deck+n*layer+tote.h;g.state='Stapelt Lage '+(n+1)
   yield* to(enterX,deck+tote.h);yield* hand(1,.3);this.feed.shift();g.tote=this.passing=t;yield* to(enterX,y+.08);yield* to(stackX,y+.08);yield* to(stackX,y,.5);g.tote=this.passing=null;t.y=deck+n*layer;this.stack.totes[n-1].covered=true;this.stack.totes.push(t);yield* hand(0,.3)
   if(n+1===high){yield* to(stackX,y+.12);this.stacks.push(this.stack);this.stack=null;this.stats.stacks++}
   yield* to(g.x,Math.max(g.y,y+.10));yield* to(enterX,Math.max(g.y,1.35));
  }
 }

 // ---- Robot: the fork goes under the stack, a plate holds it back while the fork is drawn out again.
 // x, z from the axis of the robot to the middle of the stack, h height of the fork, a direction of the tines.
 hold(m){if(!m.load)return;const c=Math.cos(m.a-PI),s=Math.sin(m.a-PI);m.load.totes.forEach((t,i)=>{t.x=robot.x+m.x;t.z=robot.z+m.z;t.y=m.h+i*layer;t.a=wrap(m.a-PI)})}
 *move(m,x,z,h,v=1.1){const a=m.x,b=m.z,c=m.h;yield* this.ease(time(Math.hypot(x-a,z-b,h-c),v,1.8),u=>{m.x=a+(x-a)*u;m.z=b+(z-b)*u;m.h=c+(h-c)*u;this.hold(m)})}
 *swing(m,to,h){const a=m.a,c=m.h;yield* this.ease(time(Math.abs(to-a)*carry,2.4,2.6),u=>{m.a=a+(to-a)*u;m.x=carry*Math.cos(m.a);m.z=-carry*Math.sin(m.a);m.h=c+(h-c)*u;this.hold(m)})}
 *placing(m){
  const reach=pickX-robot.x
  for(;;){
   const s=this.stacks[0];if(!s||s.s<pickX-stackX-1e-6){m.state='Bereit';yield;continue}
   const p=this.places[s.group.job.tour],[u,w]=spots[s.group.k],tx=p.x+u-robot.x,tz=p.side*(placeD+w),face=p.side<0?PI/2:3*PI/2
   m.state='Nimmt Stapel '+goals[s.group.goal].name;yield* this.move(m,-carry,0,deck-.03,.8);yield* this.move(m,reach,0,deck-.03,.7);yield* this.wait(.2)
   this.stacks.shift();m.load=s;m.h=deck;yield* this.move(m,reach,0,deck+.12,.5);yield* this.move(m,-carry,0,deck+.12)
   m.state='Setzt auf Palette '+(p.k+1);yield* this.swing(m,face,deck+.12);yield* this.move(m,tx,p.side*carry,top+.10);yield* this.move(m,tx,tz,top+.10,.9);yield* this.move(m,tx,tz,top,.35)
   m.load=null;p.pallet.totes.push(...s.totes);this.stats.placed+=high
   {const z=m.z,to=p.side*carry;yield* this.ease(time(Math.abs(to-z),.8,1.8),u=>{m.z=z+(to-z)*u;m.strip=Math.min(.42,Math.abs(m.z-z))})}
   if(p.pallet.totes.length===high*4){p.state='voll';p.job=null;this.stats.pallets++}
   m.state='Fährt zurück';yield* this.ease(.35,u=>{m.strip=.42*(1-u)});yield* this.move(m,0,p.side*carry,top+.10);yield* this.swing(m,PI,deck+.10)
  }
 }

 // ---- Pallets
 shift(p,x,z){const dx=x-p.x,dz=z-p.z;p.x=x;p.z=z;if(dx||dz)for(const t of p.totes){t.x+=dx;t.z+=dz}}
 *slide(p,x,z,v){const a=p.x,b=p.z;yield* this.ease(time(Math.hypot(x-a,z-b),v,.8),u=>this.shift(p,a+(x-a)*u,b+(z-b)*u))}
 *shunting(s){
  for(;;){
   const clear=!s.exit.length||s.exit.at(-1).x>placeX[1]+exitGap,none=s.places.find(p=>p.state==='fehlt'),full=s.places.find(p=>p.state==='voll')
   if(clear&&none&&s.n>0){s.n--;const p=s.moving=this.pallet(magazineX,s.z);none.state='kommt';yield* this.wait(1.2);yield* this.slide(p,none.x,s.z,.4);yield* this.slide(p,none.x,none.z,.3);none.pallet=p;s.moving=null;none.state='leer'}
   else if(clear&&full&&s.exit.length<exits){const p=s.moving=full.pallet;full.state='geht';full.pallet=null;yield* this.slide(p,full.x,s.z,.3);p.s=p.x;p.v=0;s.exit.push(p);s.moving=null;full.state='fehlt'}
   else yield
  }
 }
 // Nobody looks at this place: only then pallets leave the hall or come into it.
 seen(x,z,reach=70){const e=this.eye;if(!e||e.z<62)return false;const a=x-e.x,b=z-e.z,d=Math.hypot(a,b);return d<reach&&(d<7||a*e.dx+b*e.dz>0)}
 clearing(){
  for(const s of this.sides){
   // With the tours behind it (tours.js) nothing vanishes here, they fetch every pallet.
   const still=!this.onward&&s.exit.length>=3&&s.exit.every(p=>p.v===0);s.age=still||s.n<3?s.age+this.dt:0;if(s.age<15)continue
   if(still&&!this.seen(19,s.z)){for(const p of s.exit){for(const t of p.totes)this.totes.delete(t);this.stats.shipped++}s.exit.length=0;s.age=0}
   if(s.n<3&&(!s.n||!this.seen(magazineX,s.z,35))){s.n=stock;s.age=0}
  }
 }
 step(){
  this.clock+=this.tick;this.rate=toward(this.rate,this.halt?0:1,this.tick*1.2);this.dt=this.tick*this.rate;this.time+=this.dt
  for(const t of this.totes){t.x0=t.x;t.z0=t.z;t.y0=t.y;t.a0=t.a}for(const p of this.pallets){p.x0=p.x;p.z0=p.z}
  const g=this.grip,m=this.arm;g.x0=g.x;g.y0=g.y;g.shut0=g.shut;for(const k of ['x','z','h','a','strip'])m[k+'0']=m[k]
  if(this.dt<1e-9){this.upstream?.step();this.onward?.step();return}
  this.upstream?.step();this.source();this.sequence();this.belts();this.call();for(const l of this.lives)l.next();this.clearing();this.onward?.step()
 }
 advance(dt,eye=null){this.eye=eye;this.real+=dt;while(this.real>=this.tick-1e-9){this.real-=this.tick;this.step()}}
 get pallets(){return [...this.places.map(p=>p.pallet),...this.sides.flatMap(s=>[...s.exit,s.moving])].filter((p,i,l)=>p&&l.indexOf(p)===i)}
 get stored(){return this.buffer.filter(b=>b.taken).length}
 get complete(){return this.lanes.filter(l=>l.length===high).length}
 get blocked(){return this.places.filter(p=>p.state==='voll').length>2}
}

// ---- Drawing
export function buildTotes(api){
 const {T,scene,belt,box,tube,glow,group,sign,solid,shadow,line,fence,range,round,cube,paint,emit,paperMat,palletWood,texture,plane,finish,daylight,K,D,W,S,Y,red}=api
 const M=new ToteLine(.05,1150),sides=[-1,1],grey=0x59636b,pale=0xd9dddd,rust=0xb0561a,rot='#b0561a',{put}=belt,clamp=u=>Math.max(0,Math.min(1,u))
 // A roller conveyor along x or z. Its rails end below the rollers, so totes can leave it sideways.
 const run=(along,at,from,to,half,y,o={})=>{
  const l=to-from,c=(from+to)/2,b=(u,h,v,a,e,w,col)=>along?box(at+v,h,u,w,e,a,col):box(u,h,at+v,a,e,w,col)
  for(const s of sides)b(c,y-.085,s*half,l,.15,.045,o.tone??grey);b(c,y-.13,0,l,.012,2*half-.05,D)
  range(o.near??36);const step=o.step??.085;for(let j=step/2;j<l;j+=step)tube(along?at:from+j,y-.026,along?from+j:at,.05,2*half-.05,.05,S,undefined,along?PI/2:0,along?0:PI/2);range(300)
  if(o.guide)for(const s of sides)b(c,y+.10,s*(half+.01),l,.035,.02,S)
  if(o.legs!==false){const n=Math.max(1,Math.ceil((l-.4)/2));for(let k=0;k<=n;k++){const j=from+.2+(l-.4)*k/n;for(const s of sides){b(j,(y-.16)/2,s*half,.05,y-.16,.05,grey);b(j,.012,s*half,.13,.024,.13,D)}b(j,.24,0,.04,.04,2*half,grey)}}
 }
 // Two belts that rise between the rollers and move a tote sideways.
 const transfer=(x,z,along)=>{for(const s of sides)along?box(x+s*.10,deck-.006,z,.03,.014,.58,K):box(x,deck-.006,z+s*.15,.40,.014,.03,K)}
 const A=.335,Z=.235

 // ---- Lift and infeed.
 {
  const x=inX,w=1.5;for(const s of sides){box(x,2.8,mid+s*w/2,1.4,5.6,.05,pale);box(x,3.6,mid+s*(w/2+.028),1.0,3.4,.012,0x9fb4c0);for(const e of sides)box(x+e*.70,2.8,mid+s*w/2,.09,5.6,.09,rust)}
  for(const [y,h] of [[1.62,3.24],[4.76,1.68]])box(x-.70,y,mid,.05,h,w,pale);for(const s of sides)box(x-.70,3.58,mid+s*.56,.05,.70,.38,pale);box(x,5.62,mid,1.5,.10,w+.1,rust);box(x+.70,3.45,mid,.05,4.3,w,pale);box(x+.70,.30,mid,.05,.60,w,pale);for(const s of sides)box(x+.70,.95,mid+s*.56,.05,.72,.38,pale)
  box(x+.02,1.0,mid,1.2,.012,1.3,K);range(60);for(let k=-3;k<=3;k++)box(x+.735,1.02,mid+k*.098,.008,.52,.088,0x20262a);range(300)
  sign('BEHÄLTERLIFT',x+.73,2.35,mid,1.3,.24,undefined,PI/2,rot,'#ffffff');for(const s of sides)sign('BEHÄLTERLIFT',x,2.0,mid+s*(w/2+.034),1.1,.20,undefined,s>0?0:PI,rot,'#ffffff');sign('Zulauf aus der Depalettierung',x+.73,2.08,mid,1.3,.12,undefined,PI/2,'#f4f5f2','#29323d')
  solid(x,mid,1.5,1.6);shadow(x,mid,2.4,2.5);run(false,mid,x+.72,-20.48,A,deck,{guide:true});solid((x+.72-20.48)/2,mid,-20.48-x-.72,.8);shadow(-23.4,mid,5,1.5)
 }
 // ---- Buffer: three lanes, ten places on each outer one. Belts cross all three at every station and at the join.
 for(const b of buffer){
  const {x,z,side:s}=b;box(x,deck+.05,z+s*.375,.50,.10,.02,rust);sign(String(b.k+1).padStart(2,'0'),x,deck-.085,z+s*.362,.20,.11,undefined,s>0?0:PI,'#20272c','#ffffff')
 }
 {
  const a=-20.48,b=joinX+.35,c=(a+b)/2,l=b-a;for(const s of sides){run(false,mid+s*bufferD,a,b,A,deck);box(b+.03,deck+.04,mid+s*bufferD,.04,.22,.68,Y);box(a-.03,deck+.04,mid+s*bufferD,.04,.22,.68,Y)}
  for(const x of [...buffer.slice(0,10).map(b=>b.x),joinX]){for(const e of sides)box(x+e*.10,deck-.006,mid,.03,.014,2*bufferD+.56,K);range(40);box(x,deck-.215,mid,.30,.10,1.5,0x2c3338);tube(x,deck-.215,mid+.86,.11,.22,.11,Y,undefined,PI/2);range(300)}
  solid(c,mid,l,2.4);shadow(c,mid,l+1,3)
  for(const x of [a+.1,b-.1])for(const s of sides){box(x,1.35,mid+s*1.30,.08,2.7,.08,grey);box(x,.012,mid+s*1.30,.24,.024,.24,D);solid(x,mid+s*1.30,.16,.16)}for(const s of sides){box(c,2.62,mid+s*1.30,l,.42,.06,rust,undefined,0,round);sign('SEQUENZPUFFER  ·  20 PLÄTZE',c,2.62,mid+s*1.334,4.4,.34,undefined,s>0?0:PI,rot,'#ffffff')}
 }
 // ---- Main line with a reader, transfers and 20 destinations.
 {
  const from=-20.48,to=laneX(9)+.42;run(false,mid,from,to,A,deck);solid((joinX+to)/2,mid,to-joinX,.8);box(to+.03,deck+.04,mid,.04,.22,.70,Y)
  const x=-11.72;for(const s of sides){box(x,.95,mid+s*.46,.07,1.9,.07,S);box(x,.012,mid+s*.46,.2,.024,.2,D)}box(x,1.86,mid,.10,.10,1.0,S);box(x,1.72,mid,.24,.16,.30,K,undefined,0,round);glow(x,1.636,mid,.16,.008,.10,0xff3021)
  for(let i=0;i<10;i++){const x=laneX(i);transfer(x,mid,true)}
  for(const g of goals){
   const {x,side:s}=g,a=mid+s*(A+.03),b=mid+s*(across-A-.03);run(true,x,Math.min(a,b),Math.max(a,b),Z,deck,{guide:true,legs:false});transfer(x,mid+s*across,true)
   for(const d of [.75,1.95,3.15])for(const e of sides){box(x+e*Z,(deck-.16)/2,mid+s*d,.045,deck-.16,.045,grey);if(d>1)box(x+e*Z,.012,mid+s*d,.12,.024,.12,D)}box(x,.24,mid+s*1.95,2*Z,.035,.035,grey)
   box(x,deck+.02,mid+s*(across-.42),.30,.035,.03,Y);sign(String(g.k+1).padStart(2,'0'),x,deck-.11,mid+s*(across+.362),.26,.12,undefined,s>0?0:PI,'#20272c','#ffffff')
  }
  // Names above the ends, in the colour of the tour, readable from the aisle and from the line.
  for(const s of sides){
   const z=mid+s*3.42,a=laneX(0)-.55,b=laneX(9)+.55;for(const x of [a,(a+b)/2,b]){box(x,1.0,z,.06,2.0,.06,grey);box(x,.012,z,.2,.024,.2,D)}box((a+b)/2,2.02,z,b-a+.06,.05,.06,grey)
   for(const g of goals)if(g.side===s){box(g.x,1.80,z,1.0,.30,.035,colours[g.tour]);for(const f of sides){const txt=g.tour===2||g.tour===3?'#15191f':'#ffffff';sign(String(g.k+1).padStart(2,'0')+'  '+g.name,g.x,1.83,z+f*.020,.94,.17,undefined,f>0?0:PI,'#'+colours[g.tour].toString(16).padStart(6,'0'),txt)}}
   box((a+b)/2,2.36,z,4.2,.46,.06,rust,undefined,0,round);for(const f of sides)sign('SORTER  ·  ZIELE '+(s<0?'1–10':'11–20'),(a+b)/2,2.36,z+f*.034,4.0,.34,undefined,f>0?0:PI,rot,'#ffffff')
  }
  solid((laneX(0)+laneX(9))/2,mid,laneX(9)-laneX(0)+.7,2*across+.7);shadow((laneX(0)+laneX(9))/2,mid,11,8)
 }
 // ---- Collecting belts, the crossing and the way to the stacking machine.
 for(const s of sides){
  const z=mid+s*across,a=mid+s*(across-A-.03),b=mid+s*(A+.03);run(false,z,collectX-.1,crossX+Z+.1,A,deck);transfer(crossX,z,true);run(true,crossX,Math.min(a,b),Math.max(a,b),Z,deck,{guide:true});box(collectX-.13,deck+.04,z,.04,.2,.68,Y);box(crossX+Z+.13,deck+.04,z,.04,.2,.68,Y)
  solid((laneX(9)+crossX+.5)/2,z,crossX-laneX(9)+.4,.8);solid(crossX,mid+s*across/2,.6,across);shadow(1,z,5,1.6);shadow(crossX,mid+s*2,1.4,4)
 }
 run(false,mid,crossX-A,enterX+.24,A,deck);transfer(crossX,mid,true);run(false,mid,enterX+.30,stackX+.35,A,deck,{tone:rust});box(crossX-A-.03,deck+.04,mid,.04,.2,.68,Y)
 // ---- Stacking machine: portal, carriage and gripper.
 {
  const a=3.52,b=5.52,c=(a+b)/2;for(const x of [a,b])for(const s of sides){box(x,1.55,mid+s*.62,.10,3.1,.10,rust);box(x,.015,mid+s*.62,.26,.03,.26,D)}for(const s of sides){box(c,3.05,mid+s*.62,b-a,.14,.10,rust);box(c,.30,mid+s*.62,b-a,.08,.06,rust);box(c,1.65,mid+s*.67,b-a-.1,2.6,.008,0xa9c2cc,undefined,0,cube,api.glass)}for(const x of [a,b])box(x,3.05,mid,.10,.14,1.24,rust)
  box(c,2.98,mid,b-a,.06,.08,S);for(const s of sides)sign('STAPELMASCHINE',c,2.76,mid+s*.682,1.5,.22,undefined,s>0?0:PI,rot,'#ffffff');solid(c,mid,b-a+.2,1.5);shadow(c,mid,3,2.4)
 }
 const head=group(0,0,mid),mast=group(0,0,0,head),jaws=sides.map(s=>{const g=group(0,0,0,mast);box(0,-.045,s*.02,.30,.31,.025,S,g);box(0,-.12,s*.003,.24,.10,.012,K,g);return g});box(0,2.88,0,.30,.16,.34,0x2c3338,head,0,round);box(0,.92,0,.09,1.6,.09,S,mast);box(0,.13,0,.34,.07,.68,grey,mast,0,round)
 // ---- Stacks to the robot. At the pick the fork passes between the bars.
 run(false,mid,stackX+.40,pickX-.30,A,deck);for(const z of [-.28,-.14,0,.14,.28])box(pickX,deck-.03,mid+z,.56,.055,.05,S);for(const s of sides){box(pickX,deck-.13,mid+s*.30,.60,.12,.05,grey);for(const e of sides)box(pickX+e*.24,(deck-.18)/2,mid+s*.30,.05,deck-.18,.05,grey)}box(pickX-.28,deck-.13,mid,.05,.12,.60,grey)
 solid(6.9,mid,2.8,.8);shadow(7.6,mid,5,1.5)
 // ---- Robot with a fork of its own.
 const arm=palletizer(T,daylight,group,tube,box,K,robot.x,mid),fork=arm.tool,low=.15-rise
 fork.remove(fork.children[0]);box(0,-.03,0,.34,.06,.34,D,fork,0,round);tube(0,-.075,0,.26,.05,.26,S,fork);box(-.10,-.115,0,.40,.05,.40,rust,fork,0,round)
 for(const s of sides){box(-.285,low/2-.06,s*.20,.05,-low-.10,.06,rust,fork);box(-.25,low/2-.06,s*.20,.012,-low-.2,.03,S,fork)}box(-.285,low+.10,0,.05,.16,.50,rust,fork);box(-.285,low/2,0,.04,.08,.44,rust,fork)
 for(const z of [-.21,-.07,.07,.21])box(-.03,low-.012,z,.46,.022,.055,S,fork)
 const plate=group(-.235,0,0,fork);box(0,low+.52,0,.014,.86,.40,0xc7cdd0,plate);for(const z of [-.1,.1])tube(-.16,low+.6,z,.03,.34,.03,S,plate,PI/2)
 shadow(robot.x,mid,2.2,2.2);
 // ---- Pallet places, the conveyors behind them and the magazines.
 for(const s of sides){
  const z=mid+s*wayD,a=magazineX-.72,b=exitX+.72;for(const e of sides)box((a+b)/2,base-.09,z+e*.44,b-a,.16,.05,grey);range(50);for(let x=a+.08;x<b;x+=.16)tube(x,base-.037,z,.07,.84,.07,S,undefined,0,PI/2);range(300);for(let x=a+.3;x<b;x+=1.72)for(const e of sides){box(x,(base-.17)/2,z+e*.44,.06,base-.17,.06,grey);box(x,.012,z+e*.44,.16,.024,.16,D)}
  shadow((a+b)/2,z,b-a+.6,1.7);solid((14.9+b)/2,z,b-14.9+.1,1.0)
  placeX.forEach((x,i)=>{const p=mid+s*placeD;for(const e of [-.42,0,.42]){box(x+e,base-.05,p,.06,.10,.92,grey);box(x+e,base-.005,p,.035,.012,.90,K);box(x+e,base+.004-.009,z,.035,.012,.80,K);box(x+e,(base-.1)/2,p-s*.36,.06,base-.1,.06,grey)}
   sign('PALETTE '+(M.places.findIndex(q=>q.side===s&&q.x===x)+1),x,.012,p-s*.62,.8,.14,undefined,s>0?PI:0,'transparent','#ffd400',-PI/2)})
  // Magazine: four corner posts with the forks that hold the upper pallets.
  for(const e of sides)for(const f of sides){box(magazineX+e*.66,1.25,z+f*.50,.08,2.5,.08,Y);box(magazineX+e*.66,.012,z+f*.50,.2,.024,.2,D);box(magazineX+e*.42,base+.21,z+f*.47,.12,.05,.10,K)}for(const f of sides)box(magazineX,2.46,z+f*.50,1.4,.08,.08,Y);for(const e of sides)box(magazineX+e*.66,2.46,z,.08,.08,1.08,Y)
  sign('LEERPALETTEN',magazineX,2.26,z+s*.545,1.2,.18,undefined,s>0?0:PI,'#ffd400','#15191f')
 }
 // ---- Fence around the robot with openings for the stacks and the pallets.
 const F={x0:8.3,x1:14.75,z:4.05};{
  const c=(F.x0+F.x1)/2,w=F.x1-F.x0;for(const s of sides)fence(c,mid+s*F.z,w,2.2)
  const across_=(x,a,b)=>{const g=group(x,0,mid+(a+b)/2);g.rotation.y=PI/2;fence(0,0,b-a,2.2,g)};across_(F.x0,-F.z,-.55);across_(F.x0,.55,F.z);across_(F.x1,-2.65,2.65)
  for(const x of [F.x0,F.x1])for(const s of sides){box(x,1.12,mid+s*F.z,.10,2.24,.10,Y);const o=x===F.x0?.55:2.65;box(x,1.12,mid+s*o,.10,2.24,.10,Y);box(x+(x===F.x0?-.09:.09),.90,mid+s*(o===.55?.55:2.65),.05,1.5,.05,K);if(x===F.x1){box(x+.09,.90,mid+s*3.85,.05,1.5,.05,K);glow(x+.09,1.70,mid+s*3.85,.05,.05,.05,0xffb52a)}box(x,2.2,mid+s*(x===F.x0?0:3.35),.07,.07,x===F.x0?1.1/2:1.4,Y)}
  sign('⚠  ROBOTERBEREICH',F.x1+.05,.55,mid-1.6,.90,.25,undefined,PI/2,'#ffd400','#15191f');for(const [x,z,a] of [[F.x0+1.6,mid+F.z+.05,0],[F.x0+1.6,mid-F.z-.05,PI]])sign('⚠  ROBOTERBEREICH',x,1.72,z,.90,.25,undefined,a,'#ffd400','#15191f')
  box(F.x1+.05,1.1,mid+2.0,.04,2.0,.95,0xc9ced1);box(F.x1+.10,1.10,mid+1.62,.05,.24,.08,K);box(F.x1+.10,1.12,mid+1.32,.10,.34,.20,pale,undefined,0,round);tube(F.x1+.17,1.18,mid+1.32,.08,.05,.08,red,undefined,PI/2)
  solid(c,mid,w+.1,2*F.z+.1);for(const s of sides){box(c-.3,2.62,mid+s*F.z,3.6,.46,.06,rust,undefined,0,round);for(const e of [-1.5,1.5])box(c-.3+e,2.3,mid+s*F.z,.05,.5,.05,grey);sign('PALETTIERROBOTER',c-.3,2.62,mid+s*(F.z+.034),3.4,.34,undefined,s>0?0:PI,rot,'#ffffff')}
 }
 // ---- Screen and stop button, on both long sides.
 const screen=texture(512,320,()=>{}),panels=[[-21.9,mid-1.75,PI],[1.0,mid+5.0,0]]
 for(const [x,z,a] of panels){const f=a?-1:1;box(x,.85,z-f*.06,.07,1.7,.07,S);box(x,.012,z-f*.06,.28,.024,.28,D);box(x,1.16,z-f*.02,.10,.10,.10,S);box(x,1.72,z,.78,.50,.05,K,undefined,0,round);plane(screen,x,1.72,z+f*.0265,.72,.45,undefined,a);box(x,1.16,z+f*.05,.20,.26,.12,Y,undefined,0,round);tube(x,1.17,z+f*.125,.075,.05,.075,red,undefined,0,PI/2);sign('FÖRDERTECHNIK',x,1.255,z+f*.112,.17,.04,undefined,a,'#29323d','#ffffff');solid(x,z,.5,.3)}
 // ---- Moving things as instances.
 const ball=new T.Sphere(new T.Vector3(-2,1.4,mid),26),fields=[],field=(...q)=>{const f=belt.field(...q);f.boundingSphere.copy(ball);fields.push(f);return f}
 const shell=merged(T,cube,(()=>{const {w,h,d}=tote,p=[[0,.012,0,w-.03,.024,d-.03]];for(const s of sides){p.push([s*(w/2-.014),h/2-.01,0,.012,h-.03,d-.03],[0,h/2-.01,s*(d/2-.014),w-.03,h-.03,.012],[s*(w/2-.011),h-.03,0,.022,.030,d],[0,h-.03,s*(d/2-.011),w,.030,.022],[s*(w/2-.007),h*.52,0,.010,.018,d-.02],[0,h*.52,s*(d/2-.007),w-.02,.018,.010])}return p})())
 const boards=merged(T,cube,(()=>{const p=[];for(const b of [-.35,0,.35])p.push([0,.0125,b,1.2,.025,.10],[0,.064,b,1.2,.02,.02]);for(const j of [-.527,0,.527]){p.push([j,.107,0,.145,.018,.8]);for(const b of [-.35,0,.35])p.push([j,.061,b,.145,.074,.10])}for(let j=-2;j<=2;j++)p.push([0,.130,j*.165,1.2,.026,.14]);return p})())
 const plastic=finish(new T.MeshStandardMaterial({roughness:.52})),crates=field(plastic,520,true,shell),goods=field(paperMat,520,false),labels=field(paint,1040,false),woods=field(palletWood,60,true,boards),lamps=field(emit,24,false),slots=field(emit,24,false),lifts=field(paint,60,false)
 const tones=[0xc9a274,0xe6e2d6,0x9a6b4a,0x6f8896,0xd8b98a]
 let key=''
 function write(){
  const s=M.stats,k=[s.sorted,s.stacks,s.pallets,M.stored,M.complete,M.halt,M.belt,M.arm.state].join();if(k===key)return;key=k
  const u=screen.image.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,512,320);u.fillStyle=M.halt?'#b3261e':rot;u.fillRect(0,0,512,56);u.fillStyle='#fff';u.font='bold 32px Arial';u.fillText(M.halt?'Anlage angehalten':'Behältertechnik',18,39)
  ;[['Behälter sortiert',s.sorted],['Im Sequenzpuffer',M.stored+' von 20'],['Vollständige Stapel',M.complete+' von 20'],['Paletten fertig',s.pallets]].forEach(([a,b],i)=>{const y=98+i*42;u.font='26px Arial';u.fillStyle='#a9c4d2';u.fillText(a,18,y);u.textAlign='right';u.font='bold 28px Arial';u.fillStyle='#fff';u.fillText(String(b),494,y);u.textAlign='left'})
  u.font='21px Arial';u.fillStyle='#ffb98a';u.fillText('Riemen: '+M.belt,18,272);u.fillText('Roboter: '+M.arm.state,18,302);screen.needsUpdate=true
 }
 let awake=true;const bodies=[head]
 function view(t,eye){
  const near=eye.z>56||Math.hypot(eye.x,eye.z-mid)<40;if(near!==awake){awake=near;for(const f of fields)f.visible=near;for(const g of bodies)g.visible=near}if(!near)return
  for(const f of fields)f.count=0;const f=clamp(M.real/M.tick),mix=(o,k)=>o[k+'0']+(o[k]-o[k+'0'])*f
  for(const q of M.totes){
   const x=mix(q,'x'),y=mix(q,'y'),z=mix(q,'z'),a=q.a0+wrap(q.a-q.a0)*f,c=Math.cos(a),s=Math.sin(a);if(x<inX+.3)continue
   put(crates,x,y,z,1,1,1,colours[goals[q.goal].tour],a);if(!q.covered&&q.goods){const {h,article}=q.goods;for(const e of sides)put(goods,x+s*e*.135,y+.025+h/2,z+c*e*.135,.345,h,.262,tintOf(article),a)}else if(!q.covered){const h=.10+.09*((q.id*37%11)/11),e=.10+.12*((q.id*53%13)/13);put(goods,x+s*.13,y+.03+h/2,z+c*.13,.33,h,.25,tones[q.id%5],a);put(goods,x-s*.13,y+.03+e/2,z-c*.13,.33,e,.25,tones[(q.id*3+1)%5],a)}
   for(const e of sides)put(labels,x+s*e*.2915,y+.115,z+c*e*.2915,.15,.075,.003,0xf4f4f0,a)
  }
  for(const p of M.pallets)put(woods,mix(p,'x'),base,mix(p,'z'),1,1,1,0xd9b182);for(const s of M.sides)for(let k=0;k<s.n;k++)put(woods,magazineX,base+.24+k*wood,s.z,1,1,1,k%2?0xd2a873:0xdcb788)
  // Lamps: green when the stack of a destination is complete, white while it grows. Amber at buffer places in use.
  for(const g of goals){const l=M.lanes[g.k],full=l.length===high;put(lamps,g.x+.40,2.10,mid+g.side*3.42,.06,.06,.06,full?0x2dff7a:l.length?0xdfe8ea:0x1c2a22)}for(const b of M.buffer)put(slots,b.x+.17,deck-.085,mid+b.side*1.126,.045,.045,.012,b.tote?M.due_(b.tote)?0x2dff7a:0xffa21a:0x26302b)
  for(const m of M.moves)for(const e of sides)put(lifts,m.b.x+e*.10,mix(m.t,'y')-.008,mid+m.b.side*bufferD/2,.032,.016,bufferD+.56,0x15191d);
   head.position.x=mix(M.grip,'x');mast.position.y=mix(M.grip,'y');jaws.forEach((g,i)=>g.position.z=(i?1:-1)*(tote.d/2+.012+.045*(1-mix(M.grip,'shut'))))
  {const m=M.arm,x=mix(m,'x'),z=mix(m,'z'),h=mix(m,'h'),a=mix(m,'a'),turn=Math.atan2(-z,x);arm.pose(turn,Math.hypot(x,z),h+rise,a-turn);plate.position.x=-.235+mix(m,'strip')}
  for(const q of fields)q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;if(panels.some(([x,z])=>Math.hypot(eye.x-x,eye.z-z)<24))write()
 }
 view(0,{x:0,y:2,z:mid})
 return {line:M,view,step:(dt,eye)=>M.advance(dt,eye),panels:panels.map(([x,z,a])=>[x,z+(a?-.12:.12)]),at:[-4,mid],crates,woods,goods,labels,arm,fork}
}
