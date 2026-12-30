// Empties come home at WE 20: the lorries of the tours bring back pallets with 16 empty totes each. A driver on the
// ride-on stacker of WA 16 unloads them, a pusher shifts the stacks off the wood, a machine takes them apart from
// below, and every tote runs on to the robots of the case picking (depal.js). The colour of a tote is its tour, so
// the colours that come in decide for which tour the next pallet is picked.
//
// The wood is used again: stacks of 15 go to the palletising robot at the other end of the line, and what the case
// picking has emptied leaves with the empty lorry as exchange pallets. Per hour 32 pallets with empties and 21 full
// ones from the suppliers come in, 32 go to the shops and 21 back to the suppliers.
// Dimensions, speeds and times are assumptions for the demo.
import {beltZ} from './channel.js'
import {base,deck,layer,magazineX,mid,tote,wayD,wood} from './totes.js'
import {ahead,berth as inLorry,floorY,full,HIGH,LOW,reach,rideOn,TOUCH} from './tours.js'
import {merged} from './packline.js'
const PI=Math.PI,ease=u=>u*u*u*(u*(u*6-15)+10)
// ---- Site. Pallets lie across their conveyor, 1.2 m along z, so that the totes already stand as on the belts. The
// conveyor is as high as the wood is lower than the belt: the stacks slide over without a step.
export const gateZ=95,lowY=deck-wood,packZ=97.9,feedX=-73,close=.95,waits=8,pushX=-65.3,pileX=-64.1,readyX=-62.95,startX=-61.6,per=15
// Exchange pallets behind the case picking, and the magazine of the palletising robot with a place in front of it.
export const emptyX=-58.7,stackMax=17,woodX=6.55,dropZ=91.62,partZ=92.65
// ---- Ways of the truck: around the west end of the conveyor, south of the case picking, below the raised tote way,
// along the aisle in the north. Nobody who stands at a viewpoint is in the way.
export const wallX=-75.6,southZ=99.6,screenZ=101.25,underX=-33.4,northZ=90.45,round=2,wide=2.2
// An S-curve that shifts the way sideways by d, two arcs of radius r.
const shift=(d,r)=>{const t=Math.acos(1-d/2/r);return {t,l:r*t,x:2*r*Math.sin(t)}}
export const S1=shift(screenZ-southZ,7),S2=shift(dropZ-northZ,4),bendX=-60,backX=7.75+S2.x
export const berth=i=>{const b=inLorry(i);return {x:-b.x,z:b.z}}
// Stacks on a pallet in the order in which they leave it: near row first. Along and across the pallet.
export const spots=[[-.3,-.2],[-.3,.2],[.3,-.2],[.3,.2]]

export class Empties{
 constructor(pick){
  this.pick=pick;this.line=pick.line;this.time=0;this.number=0;this.tour=0
  this.stats={came:0,pallets:0,totes:0,lorries:0,stacks:0,used:0,swapped:0}
  this.feed=[];this.work=null;this.gone=null;this.stacks=[];this.unit=null;this.ready=null;this.plan=[]
  this.plate={z:packZ+.65,state:'Bereit'};this.grip={y:deck+layer,shut:0,state:'Bereit'}
  // Three places where empty pallets are piled up or taken apart.
  const pile=(n,x,y,z,a)=>({list:Array.from({length:n},()=>++this.number),x,y,z,a});this.pile=pile
  this.mag={x:pileX,y:lowY,z:packZ,pile:pile(4,pileX,lowY+.16,packZ,PI/2),under:null};this.swap={x:emptyX,y:base,z:beltZ,pile:pile(5,emptyX,base+.16,beltZ,0),under:null,busy:false};this.out=null
  this.drop=null;this.store=pile(11,woodX,base,partZ,0);this.chain=[]
  this.dock={d:0,door:1,bridge:1,list:[],swap:null,done:false,state:'Entladung'}
  this.truck={x:feedX,z:gateZ,a:0,y:0,lift:.2,held:null,pace:0,v:0,bend:0,spin:0,state:'Bereit'}
  this.start();for(const s of this.line.sides)s.n=1;this.line.wood=this
  this.lives=[this.taking(this.grip),this.pushing(this.plate),this.piling(this.mag),this.piling(this.swap),this.clearing(),this.parting(),...[0,1].map(j=>this.supplying(j)),this.driving(this.truck),this.shipping()]
  this.keep()
 }
 get dt(){return this.line.dt}
 *wait(s){for(let t=0;t<s-1e-9;t+=this.dt)yield}
 *over(s,f){for(let t=this.dt;t<s-1e-9;t+=this.dt){f(ease(t/s));yield}f(1);yield}
 *slide(p,x,z,v){const a=p.x,b=p.z,d=Math.hypot(x-a,z-b);yield* this.over(Math.max(.3,1.75*d/v),u=>{p.x=a+(x-a)*u;p.z=b+(z-b)*u})}
 *rise(p,y,v=.12){const a=p.y;yield* this.over(Math.max(.3,1.75*Math.abs(y-a)/v),u=>{p.y=a+(y-a)*u})}
 // ---- Pallets with empties: 16 totes of one tour, four stacks of four.
 load(tours){return {id:'E'+(++this.number),tour:tours.every(t=>t===tours[0])?tours[0]:null,stacks:[0,1,2,3].filter(k=>tours.length>k*4).map(k=>({k,totes:tours.slice(k*4,k*4+4).map(tour=>({id:'L'+(++this.number),tour}))})),x:0,y:lowY,z:0,a:-PI/2,s:0,v:0}}
 fresh(){const t=this.tour;this.plan.push(t);this.tour=(t+1)%4;return this.load(Array(16).fill(t))}
 // The last pallet stands at the door and is the first to leave the lorry.
 fill(n){const q=this.dock;q.list=Array(n);this.stats.came+=n;for(let i=n-1;i>=0;i--){const p=q.list[i]=this.fresh();Object.assign(p,{y:floorY,z:berth(i).z,a:-PI})}this.ride()}
 ride(){const q=this.dock;q.list.forEach((p,i)=>{p.x=berth(i).x-reach*q.d});if(q.swap)q.swap.x=berth(2).x-reach*q.d}
 // What is on its way when the visitor comes belongs to the pallets that have been begun behind: first the totes
 // they still lack, in several colours, then whole pallets.
 start(){
  const l=this.line,jobs=[...new Set([...l.open,...l.waiting].map(g=>g.job))].sort((a,b)=>a.n-b.n),left=j=>j.groups.reduce((n,g)=>n+g.ranks.length,0),k=jobs.findLastIndex(j=>left(j)<16)+1
  const list=jobs.slice(0,k).flatMap(j=>Array(left(j)).fill(j.tour)),stack=(n,x)=>this.stacks.push({x,y:deck,z:mid,s:x,v:0,totes:list.splice(0,n).map(tour=>({id:'L'+(++this.number),tour}))})
  const queue=[];if(list.length)stack(list.length%4||4,startX);let n=Math.min(4,list.length/4);if((list.length/4-n)%2)n--;for(let i=1;i<=n;i++)stack(4,startX-.6*i)
  while(list.length)queue.push(this.load(list.splice(0,list.length%16||16)));for(const j of jobs.slice(k))queue.push(this.load(Array(16).fill(j.tour)))
  this.tour=jobs.length?(jobs.at(-1).tour+1)%4:l.next;while(queue.length<7)queue.push(this.fresh())
  queue.forEach((p,i)=>{p.s=i?pushX-feedX-1.05-close*(i-1):pushX-feedX;p.x=feedX+p.s;p.z=packZ;this.feed.push(p)});this.fill(11)
 }
 // ---- Conveyors. The first of a list is the one furthest ahead.
 run(list,v,end,gap,acc=.8){let front=null;for(const p of list){let to=end(p);if(front)to=Math.min(to,front.s-gap);const d=to-p.s;p.v=d<=0?0:Math.min(v,Math.sqrt(2*d),p.v+acc*this.dt);p.s+=Math.min(Math.max(0,d),p.v*this.dt);if(d>0&&to-p.s<2e-4)p.s=to;front=p}}
 belts(){
  const last=pushX-feedX,g=this.gone;this.run(this.feed,.3,p=>p.hold?p.s:this.work?last-1.05:g?Math.min(last,g.x-feedX-1.05):last,close);for(const p of this.feed)p.x=feedX+p.s
  this.run(this.stacks,.35,()=>this.unit?startX-.6:startX,.6);for(const s of this.stacks)s.x=s.s
  // Wood for the robot: a branch in the north, one in the south. Nobody comes near a pallet that turns off.
  const off=this.chain.filter(p=>p.off);this.run(this.chain.filter(p=>!p.off),.3,p=>{let to=p.to;for(const o of off)if(o.z>p.z)to=Math.min(to,o.z-close);return to},close);for(const p of this.chain)if(!p.off)p.z=p.s
 }
 // ---- Pusher: two stacks at a time from the wood onto the belt, as soon as there is room.
 *pushing(m){
  const rest=packZ+.65,edge=tote.d/2
  for(;;){
   const p=this.feed[0];if(!p||p.s<pushX-feedX-1e-6||this.gone){m.state='Bereit';yield;continue}
   this.feed.shift();this.work=p;p.x=pushX
   while(p.stacks.length){
    const near=p.stacks[0].k>>1,row=p.stacks.filter(s=>s.k>>1===near);for(const s of p.stacks)if(s.x===undefined)Object.assign(s,{x:pushX-spots[s.k][1],y:deck,z:packZ+spots[s.k][0]},this.at(pushX-spots[s.k][1],deck,packZ+spots[s.k][0]))
    m.state='Wartet auf Platz';while(this.stacks.length&&this.stacks.at(-1).s<pushX+.62)yield
    m.state='Schiebt ab';const back=p.stacks.at(-1),from=m.z;yield* this.over(.5+Math.abs(from-back.z-edge)*1.2,u=>{m.z=from+(back.z+edge-from)*u})
    const z=m.z,d=row[0].z-mid,all=p.stacks.map(s=>[s,s.z]);yield* this.over(2.4,u=>{m.z=z-d*u;for(const [s,a] of all)s.z=a-d*u})
    for(const s of row.sort((a,b)=>b.x-a.x)){s.s=s.x;s.v=0;this.stacks.push(s)}p.stacks=p.stacks.filter(s=>!row.includes(s))
   }
   m.state='Fährt zurück';const z=m.z;yield* this.over(2.2,u=>{m.z=z+(rest-z)*u})
   // The bare pallet moves on to the pile, the next one follows.
   m.state='Palette leer';while(this.mag.under||this.mag.busy||this.mag.pile?.list.length>=stackMax)yield;this.stats.pallets++;p.tour=null;this.gone=p;this.work=null;yield* this.slide(p,pileX,packZ,.35);this.gone=null;this.mag.under=p
  }
 }
 at(x,y,z){return {x0:x,y0:y,z0:z}}
 // ---- Destacker: grips the second tote and lifts it with all above it, the lowest one drives out.
 *taking(g){
  const to=(y,v=.55)=>{const a=g.y;return this.over(Math.max(.25,1.75*Math.abs(y-a)/v),u=>{g.y=a+(y-a)*u;if(g.held)g.held.forEach((t,k)=>{t.y=g.y+k*layer})})},hand=(to,s)=>{const a=g.shut;return this.over(s,u=>{g.shut=a+(to-a)*u})}
  for(;;){
   const s=this.stacks[0];if(!s||s.s<startX-1e-6){g.state='Wartet auf Behälter';yield;continue}
   this.stacks.shift();const l=(this.unit=s).totes;l.forEach((t,k)=>Object.assign(t,{x:startX,y:deck+k*layer,z:mid,a:0},this.at(startX,deck+k*layer,mid)))
   while(l.length){
    if(l.length>1){g.state='Hebt den Stapel an';yield* to(deck+layer,.7);yield* hand(1,.3);g.held=l.slice(1);yield* to(deck+layer+.10)}
    const t=this.ready=l[0];while(this.ready===t){g.state='Behälter bereit';yield}
    l.shift();g.state='Vereinzelt';while(t.s<.46)yield
    if(l.length){yield* to(deck);yield* hand(0,.25);g.held=null}
   }
   this.unit=null
  }
 }
 // ---- Piles of empty pallets grow from below: the new one is lifted under the others.
 *piling(o){
  for(;;){
   const p=o.under;if(!p||o.busy){yield;continue}
   o.busy=true;const q=o.pile,a=q?.y;yield* this.over(1.8,u=>{p.y=o.y+.16*u;if(q)q.y=Math.max(a,p.y+wood)})
   if(q){q.list.unshift(p.id);q.y-=wood;q.y0-=wood}else o.pile={list:[p.id],x:o.x,y:o.y+.16,z:o.z,a:p.a,...this.at(o.x,p.y0,o.z),a0:p.a}
   o.under=null;o.busy=false
  }
 }
 // A full pile runs out of the magazine and waits for the truck.
 *clearing(){
  const o=this.mag
  for(;;){
   const p=o.pile;if(!p||p.list.length<per||this.out||o.busy||o.under||this.gone){yield;continue}
   o.busy=true;yield* this.rise(p,lowY);o.pile=null;this.out=p;yield* this.slide(p,readyX,packZ,.3);p.there=true;o.busy=false
  }
 }
 // ---- Magazine of the palletising robot, the other way round: all but the lowest are lifted, that one drives out.
 *parting(){
  for(;;){
   if(!this.store){const p=this.drop;if(!p?.there){yield;continue}p.there=false;yield* this.slide(p,woodX,partZ,.3);this.store=p;this.drop=null}
   const q=this.store,low=this.low={id:q.list.shift(),x:woodX,y:base,z:partZ,a:0,s:partZ,v:0,...this.at(woodX,q.y0??base,partZ),a0:0};q.y+=wood;q.y0+=wood
   if(q.list.length)yield* this.rise(q,base+wood+.10);else this.store=null
   low.there=true;while(this.low===low)yield;while(low.s<partZ+.86&&this.chain.includes(low))yield
   if(this.store)yield* this.rise(q,base,.2)
  }
 }
 // One pallet per side of the robot waits in front of its places (totes.js), the next one starts when it is used.
 *supplying(j){
  const s=this.line.sides[j]
  for(;;){
   const p=this.low;if(s.n||!p?.there||this.chain.some(o=>o.s<partZ+close)){yield;continue}
   this.low=null;p.to=mid+s.side*wayD;this.chain.push(p);while(p.s<p.to-1e-6)yield
   p.off=true;yield* this.wait(.8);yield* this.slide(p,magazineX,p.to,.4);this.chain.splice(this.chain.indexOf(p),1);s.n++;this.stats.used++
  }
 }

 // ---- Truck. The pivot is the axle of its load wheels: it rolls along lines and arcs, the heading is always the
 // tangent of the way. A way is a list of [length, angle it turns by], negative lengths go with the body ahead.
 *drive(m,way,top=2.2){
  const dir=way.find(([d])=>Math.abs(d)>1e-6)?.[0]<0?-1:1,legs=[];let x=m.x,z=m.z,a=m.a,all=0,s=0,v=0
  const pose=(l,s)=>{const b=l.a+(l.w?l.w*s/l.l:0),r=l.w?l.l/l.w:0;return [l.x+dir*(l.w?r*(Math.cos(l.a)-Math.cos(b)):s*Math.sin(l.a)),l.z+dir*(l.w?r*(Math.sin(b)-Math.sin(l.a)):s*Math.cos(l.a)),b]}
  for(const [d,w=0] of way){const l={at:all,l:Math.abs(d),w,x,z,a,v:w?Math.min(top,Math.sqrt(.55*Math.abs(d/w))):top};if(l.l<1e-6)continue;legs.push(l);[x,z,a]=pose(l,l.l);all+=l.l}
  while(s<all-1e-6){
   let i=legs.length-1;while(legs[i].at>s+1e-9)i--;const l=legs[i],stop=this.inWay(m,dir,v,l.w/l.l)
   let to=Math.min(l.v,Math.sqrt(1.4*(all-s))+.01);for(const n of legs.slice(i+1))to=Math.min(to,Math.sqrt(n.v*n.v+1.4*(n.at-s)))
   v=stop?Math.max(0,v-2.4*this.dt):v>to?Math.max(to,v-2.4*this.dt):Math.min(to,v+.7*this.dt);s=Math.min(all,s+v*this.dt)
   while(i<legs.length-1&&legs[i+1].at<=s)i++;[m.x,m.z,m.a]=pose(legs[i],s-legs[i].at);m.v=dir*v;m.bend=legs[i].w/legs[i].l*dir;this.carry(m)
   m.state=stop?'Person erkannt':m.held?.list?'Fahrt mit Leerpaletten':m.held?'Fahrt mit Leergut':'Leerfahrt';yield
  }
  m.v=m.bend=0
 }
 // Turn on the spot and lift.
 *go(m,key,to,speed){
  const from=m[key],time=Math.max(.05,Math.abs(to-from)/speed*1.35);let t=0;if(Math.abs(to-from)<1e-6)return;if(key==='a'&&this.inWay(m,0,0,0))m.pace=0
  while(t<time-1e-9){
   const stop=key==='a'&&this.inWay(m,0,0,0);m.pace=Math.max(0,Math.min(1,m.pace+(stop?-2.4:1.6)*this.dt));m.state=stop?'Person erkannt':key==='a'?'Dreht':'Hub'
   const old=m[key];t+=this.dt*m.pace;m[key]=t>=time?to:from+(to-from)*ease(t/time);this.carry(m);m.spin=key==='a'&&this.dt?(m.a-old)/this.dt:0;yield
  }
  m.spin=0
 }
 *turn(m,to){yield* this.go(m,'a',to,.7);if(Math.abs(m.a)>PI+1e-6)m.a=m.a0=m.a-Math.sign(m.a)*2*PI;this.carry(m)}
 // The floor of the trailer lies 9 cm higher, the leveller is the ramp.
 carry(m){m.y=floorY*Math.max(0,Math.min(1,(-m.x-77.6)/2.4));const p=m.held;if(p){p.x=m.x-Math.sin(m.a)*ahead;p.z=m.z-Math.cos(m.a)*ahead;p.y=m.y+m.lift-TOUCH;p.a=m.a-PI/2}}
 // Nobody is run over: the truck looks as far ahead as it needs to stop, in a curve along its way.
 inWay(m,dir,v,bend){
  const e=this.line.eye;if(!e||e.away)return false;if(!dir)return Math.hypot(e.x-m.x,e.z-m.z)<2.8
  const far=.55+v*v/4.8;for(const q of [0,.5,1]){const l=far*q,a=m.a+bend*l,x=m.x+dir*l*Math.sin(m.a+bend*l/2),z=m.z+dir*l*Math.cos(m.a+bend*l/2),s=Math.sin(a),c=Math.cos(a),dx=e.x-x,dz=e.z-z,u=dx*s+dz*c;if(Math.abs(dx*c-dz*s)<.9&&(dir>0?u>-1&&u<1.1:u<0&&u>-2.95))return true}return false
 }
 // Take a pallet or a pile from the height y, set it down there.
 *grab(m,p,y){yield* this.go(m,'lift',y+TOUCH,.05);m.held=p;yield* this.go(m,'lift',y+HIGH,.12)}
 *leave(m,y,done){yield* this.go(m,'lift',y+TOUCH,.10);const p=m.held;m.held=null;p.y=m.y+y;done(p);yield* this.go(m,'lift',y+LOW,.05)}
 // In front of the gate, forks towards the lorry.
 *face(m,z){
  if(Math.abs(m.a+PI/2)<1e-6){if(Math.abs(m.z-z)<1e-6)return;yield* this.turn(m,0)}
  yield* this.drive(m,[[(z-m.z)*Math.cos(m.a)]],1.2);if(Math.cos(m.a)<0)m.a=m.a0=-PI;yield* this.turn(m,-PI/2)
 }
 *driving(m){
  for(;;){
   const q=this.dock,open=q.state==='Entladung'
   if(open&&!q.list.length&&!q.done){if(this.swap.pile)yield* this.exchange(m);q.done=true}
   else if(this.out?.there&&!this.drop&&(this.feed.length>4||!open))yield* this.bring(m)
   else if(open&&q.list.length&&this.feed.length<waits)yield* this.unload(m)
   else{m.state='Bereit';yield}
  }
 }
 *unload(m){
  const q=this.dock,i=q.list.length-1,p=q.list[i],b=berth(i);yield* this.face(m,b.z);yield* this.go(m,'lift',LOW,.3)
  yield* this.drive(m,[[m.x-b.x+ahead]],1.6);yield* this.go(m,'lift',TOUCH,.05);q.list.pop();m.held=p;yield* this.go(m,'lift',HIGH,.12);yield* this.drive(m,[[m.x-feedX]],1.4)
  yield* this.turn(m,0);yield* this.go(m,'lift',lowY+HIGH,.3);while(this.feed.length&&this.feed.at(-1).s<close-1e-6){m.state='Wartet auf freien Platz';yield}
  yield* this.drive(m,[[packZ+ahead-m.z]],1);yield* this.leave(m,lowY,p=>this.feed.push(Object.assign(p,{x:feedX,z:packZ,a:-PI/2,s:0,v:0,hold:true})))
  // Out of the pallet first, then it may move on.
  yield* this.drive(m,[[-1.35]],.9);p.hold=false;yield* this.go(m,'lift',.2,.3)
 }
 // The empty lorry takes the pallets of the suppliers along, one pile at its front wall.
 *exchange(m){
  const g=this.swap,h=g.y+.16
  if(Math.abs(m.a+PI/2)<1e-6)yield* this.turn(m,m.x<feedX-1?-PI:0);yield* this.drive(m,[[(beltZ-m.z)*Math.cos(m.a)]],1.4);yield* this.turn(m,Math.cos(m.a)<0?-1.5*PI:PI/2)
  yield* this.go(m,'lift',h+LOW,.3);yield* this.drive(m,[[emptyX+ahead-m.x]],1.8);while(g.busy||g.under)yield
  g.busy=true;const p=g.pile;yield* this.go(m,'lift',h+TOUCH,.05);g.pile=null;yield* this.grab(m,p,h);yield* this.drive(m,[[feedX-m.x]],1.6);g.busy=false
  yield* this.go(m,'lift',.24,.3);yield* this.turn(m,0);yield* this.drive(m,[[gateZ-m.z]],1);yield* this.turn(m,-PI/2)
  yield* this.drive(m,[[m.x-berth(2).x+ahead]],1.3);yield* this.leave(m,0,p=>this.dock.swap=p);yield* this.drive(m,[[m.x-feedX]],1.6)
 }
 // A pile of empty pallets to the palletising robot and back.
 *bring(m){
  const p=this.out,x=wallX+round;yield* this.face(m,gateZ);yield* this.go(m,'lift',.2,.3);if(m.x<x-1e-6)yield* this.drive(m,[[m.x-x]],1.2)
  yield* this.drive(m,[[m.x-x],[round*PI/2,PI/2],[southZ-gateZ-2*round],[round*PI/2,PI/2],[readyX-x]],2);yield* this.turn(m,PI)
  yield* this.go(m,'lift',lowY+LOW,.3);yield* this.drive(m,[[southZ-packZ+ahead]],.9);yield* this.grab(m,p,lowY);yield* this.drive(m,[[packZ-ahead-southZ]],.9);this.out=null
  yield* this.go(m,'lift',.24,.3);yield* this.turn(m,1.5*PI)
  yield* this.drive(m,[[readyX-bendX],[-S1.l,-S1.t],[-S1.l,S1.t],[bendX+S1.x-underX+wide],[-wide*PI/2,PI/2],[northZ+2*wide-screenZ],[-wide*PI/2,-PI/2],[underX+wide-backX+S2.x],[-S2.l,-S2.t],[-S2.l,S2.t]])
  yield* this.go(m,'lift',base+HIGH,.3);yield* this.drive(m,[[m.x-woodX+ahead]],1);yield* this.leave(m,base,p=>this.drop=p);yield* this.drive(m,[[m.x-backX]],1.4);p.there=true;this.stats.stacks++
  yield* this.go(m,'lift',.2,.3)
  yield* this.drive(m,[[S2.l,-S2.t],[S2.l,S2.t],[backX-S2.x-underX-wide],[wide*PI/2,PI/2],[screenZ-northZ-2*wide],[wide*PI/2,-PI/2],[underX-wide-bendX-S1.x],[S1.l,-S1.t],[S1.l,S1.t],[bendX-x],[round*PI/2,-PI/2],[southZ-round-gateZ]],2.4)
 }

 // ---- Lorry, door and leveller of WE 20. The next one is called from the yard when half of the places are free.
 *shipping(){
  const q=this.dock
  for(;;){
   while(!q.done)yield
   q.state='Tor schliesst';yield* this.over(3,u=>{q.bridge=1-u});yield* this.over(5,u=>{q.door=1-u});q.state='Lastwagen fährt ab';yield* this.wait(2);yield* this.over(16,u=>{q.d=u;this.ride()})
   this.stats.swapped+=q.swap?.list.length??0;q.swap=null;q.done=false;this.stats.lorries++;q.state='Tor geschlossen';yield* this.wait(20);while(this.feed.length>waits/2)yield
   this.fill(full);q.state='Lastwagen dockt an';yield* this.over(18,u=>{q.d=1-u;this.ride()});q.state='Tor öffnet';yield* this.over(5,u=>{q.door=u});yield* this.over(3,u=>{q.bridge=u});q.state='Entladung'
  }
 }

 // ---- Everything that moves, for the drawing and the tests.
 get pallets(){return [...this.dock.list,this.truck.held?.stacks&&this.truck.held,...this.feed,this.work,this.gone,this.mag.under,this.swap.under,this.low,...this.chain].filter(Boolean)}
 get piles(){return [this.mag.pile,this.swap.pile,this.out,this.truck.held?.list&&this.truck.held,this.dock.swap,this.drop,this.store].filter((p,i,l)=>p&&l.indexOf(p)===i)}
 get loose(){return [...this.stacks,...(this.work?.stacks??[]).filter(s=>s.x!==undefined)]}
 keep(){
  for(const p of [...this.pallets,...this.piles,...this.loose]){p.x0=p.x;p.y0=p.y;p.z0=p.z;p.a0=p.a}if(this.unit)for(const t of this.unit.totes){t.x0=t.x;t.y0=t.y;t.z0=t.z}
  for(const k of ['x','y','z','a','lift'])this.truck[k+'0']=this.truck[k];this.plate.z0=this.plate.z;this.grip.y0=this.grip.y;this.grip.shut0=this.grip.shut;this.dock.d0=this.dock.d
 }
 // Called by the case picking within each of its steps.
 step(){this.time+=this.dt;this.keep();if(this.dt<1e-9)return;this.belts();this.lives.forEach((l,k)=>{if(k||!this.grip.fault)l.next();else this.grip.state='Störung'})}
}

// ---- Drawing. The rollers behind the destacker belong to the case picking (depal.js), the two branches in front of
// the palletising robot join its own conveyors (totes.js).
export function buildEmpties(api){
 const {T,station:M,boards,crates,colours,belt,box,tube,glow,group,sign,solid,shadow,floorLine,fence,glass,range,round:soft,cube,paint,palletWood,texture,plane,rigs,dockParts,K,D,S,Y,red}=api
 const line=M.line,{put}=belt,sides=[-1,1],grey=0x59636b,pale=0xd9dddd,green=0x2f6b4a,label='#2f6b4a',oak=0xd9b182
 // Chain conveyor for pallets that lie across. No leg stands where the support arms of the truck reach.
 const chains=(along,at,a,b,y,legs)=>{
  const l=b-a,c=(a+b)/2,bar=(u,h,v,p,q,w,col)=>along?box(at+v,h,u,w,q,p,col):box(u,h,at+v,p,q,w,col)
  for(const e of [-.45,0,.45]){bar(c,y-.075,e,l,.13,.08,grey);bar(c,y-.004,e,l-.04,.010,.036,K);range(60);for(const q of [a+.06,b-.06])along?tube(at+e,y-.06,q,.10,.11,.10,D,undefined,PI/2):tube(q,y-.06,at+e,.10,.11,.10,D,undefined,0,PI/2);range(300)}
  for(const u of legs){for(const e of [-.45,0,.45]){bar(u,(y-.14)/2,e,.07,y-.14,.07,grey);bar(u,.012,e,.17,.024,.17,D)}bar(u,y-.18,0,.06,.07,.92,grey)}
 }
 const gate=(x,z,u,w,h,c)=>{for(const e of sides){for(const f of sides){box(x+e*u,h/2,z+f*w,.09,h,.09,c);box(x+e*u,.012,z+f*w,.22,.024,.22,D)}box(x+e*u,h-.05,z,.09,.10,2*w,c);box(x,h-.05,z+e*w,2*u,.10,.09,c)}}
 // ---- Pallets with empties: eight places, pusher, pile.
 {
  const a=feedX-.45,b=readyX+.55,c=(a+b)/2;chains(false,packZ,a,b,lowY,[-72.5,-70.3,-68.1,-66,-64.65,-63.5,-62.46]);box(b+.03,lowY+.06,packZ,.04,.20,1.0,Y);box(feedX,lowY+.08,packZ+.63,.86,.20,.04,Y)
  for(const x of [-69.2,-64.9]){box(x,lowY-.27,packZ+.22,.36,.20,.26,0x2c3338,undefined,0,soft);tube(x+.26,lowY-.27,packZ+.22,.15,.20,.15,D,undefined,PI/2)}
  solid(c,packZ,b-a,1.25);shadow(c,packZ,b-a+.8,2)
 }
 // The belt that takes over the stacks. Its rails end below it, so that they slide on from the side.
 {
  const a=pushX-.62,b=startX-.35,c=(a+b)/2,l=b-a;box(c,deck-.012,mid,l,.024,.62,0x22282c);for(const e of sides){box(c,deck-.105,mid+e*.32,l,.15,.045,grey);tube(e<0?a:b,deck-.05,mid,.09,.62,.09,S,undefined,0,PI/2);for(const x of [a+.2,c,b-.2]){box(x,(deck-.18)/2,mid+e*.30,.05,deck-.18,.05,grey);box(x,.012,mid+e*.30,.13,.024,.13,D)}}
  box(pushX,deck-.006,mid+.361,.86,.012,.098,S);box(pushX+.1,deck+.09,mid-.318,1.3,.06,.02,S);for(const x of [pushX-.45,pushX+.65])box(x,deck-.02,mid-.345,.04,.26,.03,S)
  solid(c,mid,l,.8);shadow(c,mid,l+.6,1.5)
 }
 // Pusher: a portal across conveyor and belt, the plate hangs from its carriage.
 gate(pushX,(96.42+98.80)/2,.58,1.19,2.50,green);for(const e of sides)box(pushX+e*.505,2.36,97.61,.03,.06,2.28,S)
 const cart=group(pushX,0,packZ);box(0,2.36,.15,.94,.10,.24,grey,cart);box(0,2.49,.15,.34,.18,.24,0x2c3338,cart,0,soft);for(const e of sides){box(e*.26,1.62,.10,.06,1.40,.06,grey,cart);tube(e*.485,2.40,.15,.05,.03,.05,K,cart,PI/2)}box(0,1.36,.022,.80,1.12,.044,pale,cart);for(const y of [.95,1.75])box(0,y,.058,.76,.05,.03,grey,cart)
 // Piles of empty pallets: claws in the pockets of the lowest one, a table that lifts the next one below it.
 gate(pileX,packZ,.50,.68,3.36,Y);const table=group(pileX,0,packZ);for(const e of sides)box(0,-.02,e*.225,.60,.04,.12,D,table);box(0,-.06,0,.12,.05,.56,D,table)
 // Destacker: jaws below the rim of the second tote.
 {const x=startX;gate(x,mid,.62,.62,2.66,green);for(const f of sides){box(x,1.62,mid+f*.665,1.14,1.76,.008,0xa9c2cc,undefined,0,cube,glass);tube(x,1.60,mid+f*.50,.045,1.9,.045,S);sign('ENTSTAPLER',x,2.44,mid+f*.70,1.1,.19,undefined,f>0?0:PI,label,'#ffffff')}solid(x,mid,1.4,1.4);shadow(x,mid,2.3,2.3)}
 const jaws=sides.map(f=>{const g=group(startX,0,mid);box(0,.262,f*.026,.34,.026,.05,S,g);box(0,.31,f*.058,.30,.15,.03,grey,g);box(0,.31,f*.13,.12,.12,.13,0x2c3338,g,0,soft);return g})
 // Guarding on both sides, light curtains where pallets and piles pass.
 {
  const a=-66.12,b=-63.52,c=(a+b)/2;for(const [z,f] of [[96.20,-1],[98.97,1]]){fence(c,z,b-a,2.2);box(c,2.62,z,2.7,.42,.06,green,undefined,0,soft);for(const e of sides){box(c+e*1.1,2.32,z,.05,.46,.04,grey);box(e<0?a:b,1.12,z,.09,2.24,.09,Y)}sign('LEERGUT  ·  ENTSTAPLER',c,2.62,z+f*.034,2.55,.30,undefined,f>0?0:PI,label,'#ffffff');sign('⚠  AUTOMATIKBEREICH',c-.7,1.72,z+f*.05,.90,.22,undefined,f>0?0:PI,'#ffd400','#15191f')}
  const g=group(a,0,96.68);g.rotation.y=PI/2;fence(0,0,.86,2.2,g);for(const [x,z] of [[a,97.13],[a,98.72],[b,96.40],[b,98.72]]){box(x,.95,z,.05,1.5,.05,K);box(x,.10,z,.12,.20,.12,D);glow(x,1.74,z,.05,.05,.05,0xffb52a)}
  solid(c,(96.2+98.97)/2,b-a+.1,2.86);box(-60.35,.05,98.35,.90,.10,.47,D);box(-60.35,1.09,98.35,.88,1.98,.45,pale);box(-60.35,1.5,98.58,.30,.22,.012,K);sign('LEERGUT',-60.35,1.82,98.582,.6,.11,undefined,0,label,'#ffffff');solid(-60.35,98.35,.95,.55);shadow(-60.35,98.35,1.6,1.2)
 }
 sign('LEERPALETTEN',readyX,.013,packZ+.86,.8,.13,undefined,0,'transparent','#ffd400',-PI/2)
 // ---- In front of the palletising robot: a place for a pile, its magazine, a chain under the belt for the stacks of
 // totes, a branch to each side.
 {
  const x=woodX,a=dropZ-.45,b=mid+wayD+.45;chains(true,x,a,b,base,[92.22,94.45,96.05,97.75,99.3,100.45]);box(x,base+.06,b+.03,1.0,.20,.04,Y);box(x-.64,base+.05,dropZ,.03,.20,.8,Y);gate(x,partZ,.70,.47,3.0,Y)
  for(const f of sides)sign('LEERPALETTEN',x,2.72,partZ+f*.52,1.2,.18,undefined,f>0?0:PI,'#ffd400','#15191f')
  for(const s of sides){const z=mid+s*wayD,p=woodX+.62,q=magazineX-.72,m=(p+q)/2;for(const e of sides){box(m,base-.09,z+e*.44,q-p,.16,.05,grey);box(p+.2,(base-.17)/2,z+e*.44,.06,base-.17,.06,grey);box(p+.2,.012,z+e*.44,.16,.024,.16,D)}range(50);for(let u=p+.08;u<q;u+=.16)tube(u,base-.037,z,.07,.84,.07,S,undefined,0,PI/2);for(const u of [-.225,.225])tube(x+u,base-.037,z,.07,.80,.07,S,undefined,0,PI/2);range(300);solid(m,z,q-p+.1,1.0)}
  box(x+.72,base-.2,95.2,.26,.20,.36,0x2c3338,undefined,0,soft);solid(x,(a+b)/2,1.1,b-a);shadow(x,(a+b)/2,2,b-a+.8)
 }
 // ---- Ways of the truck. Outside of them nobody comes near it.
 floorLine(-55,101.94,40,.08);for(const z of [89.84,91.06])floorLine(-11.6,z,39,.08);for(const x of [-34.05,-32.75])floorLine(x,95.8,.08,7.4);for(const z of [91.25,92.45])floorLine(-66,z,12.4,.08)
 for(const [x,z,a] of [[-46,101.25,0],[-19,90.45,PI],[-66,91.85,PI]])sign('⚠  STAPLERFAHRWEG',x,.012,z,2.6,.28,undefined,a,'transparent','#ffd400',-PI/2);sign('WE 20',-76.4,.013,gateZ,1.6,.6,undefined,PI/2,'transparent','#ffffff',-PI/2)
 for(const [x,z,f] of [[-69.3,90.7,-1],[-56.4,101.99,1]]){box(x,1.0,z,.06,2.0,.06,S);box(x,.012,z,.24,.024,.24,D);box(x,1.75,z+f*.05,.72,.42,.03,Y);sign('⚠',x,1.80,z+f*.068,.26,.24,undefined,f>0?0:PI,'#ffd400','#15191f');sign('Achtung: Staplerverkehr',x,1.61,z+f*.068,.66,.08,undefined,f>0?0:PI,'#ffd400','#15191f');solid(x,z,.2,.2)}
 // Along the aisle on two columns of the hall, so that the way beside the lane stays free.
 for(const x of [-28,0]){box(x,1.82,87.714,.50,.56,.03,Y);sign('⚠',x,1.90,87.696,.32,.30,undefined,PI,'#ffd400','#15191f');sign('Achtung: Staplerverkehr',x,1.63,87.696,.46,.06,undefined,PI,'#ffd400','#15191f')}
 // ---- WE 20: door, lorry, board. Screen and stop button beside the guarding.
 const parts=dockParts({box,tube,glow,group,rigs,range,round:soft,K,D,S,Y,red}),door=parts.shutter(-1,gateZ),move=parts.drive('S20',-1,reach),rear=parts.rear('S20'),board=texture(512,256,()=>{}),screen=texture(512,320,()=>{}),[px,pz]=[-63.1,95.72]
 box(-78.62,2.9,gateZ-3.35,.07,1.0,1.9,K);plane(board,-78.58,2.9,gateZ-3.35,1.84,.92,undefined,PI/2)
 box(px,.85,pz+.06,.07,1.7,.07,S);box(px,.012,pz+.06,.28,.024,.28,D);box(px,1.16,pz+.02,.10,.10,.10,S);box(px,1.72,pz,.78,.50,.05,K,undefined,0,soft);plane(screen,px,1.72,pz-.0265,.72,.45,undefined,PI);box(px,1.16,pz-.05,.20,.26,.12,Y,undefined,0,soft);tube(px,1.17,pz-.125,.075,.05,.075,red,undefined,0,PI/2);sign('LEERGUT',px,1.255,pz-.112,.17,.04,undefined,PI,'#29323d','#ffffff');solid(px,pz,.5,.3)
 const truck=rideOn(api,2)

 // ---- Moving things as instances. A full pallet is one piece: four stacks, of which only the top totes are open.
 const fields=[],field=(x,r,...q)=>{const f=belt.field(...q);f.boundingSphere.set(new T.Vector3(x,1.5,96),r);fields.push(f);return f}
 const packed=merged(T,cube,spots.flatMap(([u,v])=>[0,1,2].flatMap(k=>{const {w,h,d}=tote,y=k*layer;return [[u,y+h/2-.01,v,d-.03,h-.03,w-.016],[u,y+h/2-.01,v,d-.016,h-.03,w-.03],[u,y+h-.03,v,d,.03,w],[u,y+h*.52,v,d-.004,.018,w-.004]]})))
 const shells=field(-76,17,crates.material,190,true,crates.geometry),loads=field(-76,17,crates.material,30,true,packed),woods=[field(-75,49,palletWood,110,true,boards),field(-8,22,palletWood,45,true,boards)],irons=field(-30,45,paint,24,true)
 const lay=(x,y,z,a)=>put(woods[x<-30?0:1],x,y,z,1,1,1,oak,a)
 let key='',boardKey=''
 function write(){
  const s=M.stats,q=M.dock,b=q.state+q.list.length+(q.swap?1:0);if(b!==boardKey){boardKey=b;const u=board.image.getContext('2d');u.fillStyle='#10202b';u.fillRect(0,0,512,256);u.fillStyle=label;u.fillRect(0,0,512,62);u.fillStyle='#fff';u.font='bold 38px Arial';u.fillText('WE 20   Leergut',18,45);u.font='bold 62px Arial';u.fillText(q.list.length+' / '+full,18,146);u.font='30px Arial';u.fillStyle='#a9c4d2';u.fillText('Paletten',220,144);u.fillStyle='#ffd24a';u.font='32px Arial';u.fillText(q.state,18,214);board.needsUpdate=true}
  const k=[s.totes,M.feed.length,s.stacks,line.halt,M.plate.state,M.grip.state,M.truck.state].join();if(k===key)return;key=k
  const u=screen.image.getContext('2d');u.fillStyle='#12241b';u.fillRect(0,0,512,320);u.fillStyle=line.halt?'#b3261e':label;u.fillRect(0,0,512,56);u.fillStyle='#fff';u.font='bold 32px Arial';u.fillText(line.halt?'Anlage angehalten':'Leergut',18,39)
  ;[['Behälter vereinzelt',s.totes],['Paletten in Reserve',M.feed.length+' von '+waits],['Stapel zum Palettierer',s.stacks]].forEach(([a,b],i)=>{const y=98+i*42;u.font='26px Arial';u.fillStyle='#a9d2bb';u.fillText(a,18,y);u.textAlign='right';u.font='bold 28px Arial';u.fillStyle='#fff';u.fillText(String(b),494,y);u.textAlign='left'})
  u.font='21px Arial';u.fillStyle='#bfe8cf';u.fillText('Abschieber: '+M.plate.state,18,242);u.fillText('Entstapler: '+M.grip.state,18,272);u.fillText('Hochhubwagen: '+M.truck.state,18,302);screen.needsUpdate=true
 }
 let awake=true,low=lowY-.05;const open=[0,0,0],bodies=[truck.p,cart,table,...jaws]
 function view(t,eye){
  // From the yard only the lorry is to be seen: its doors are shut before the door of the hall opens.
  const near=eye.x>-80.2&&(eye.z>54||Math.hypot(eye.x+64,eye.z-95)<48);if(near!==awake){awake=near;for(const o of [...fields,...bodies])o.visible=near}
  const q=M.dock;door({door:q.door,state:q.door>.99?'open':''});rear(q.door<.01);const f=Math.max(0,Math.min(1,line.real/line.tick)),mix=(o,k)=>o[k+'0']+(o[k]-o[k+'0'])*f;move(mix(q,'d'));if(!near)return
  for(const f of fields)f.count=0
  const crate=(x,y,z,tour,a=0)=>put(shells,x,y,z,1,1,1,colours[tour],a),hidden=q.door<.01?new Set(q.list):null
  for(const p of M.pallets){
   if(hidden?.has(p))continue
   const x=mix(p,'x'),y=mix(p,'y'),z=mix(p,'z'),a=mix(p,'a'),c=Math.cos(a),s=Math.sin(a);lay(x,y,z,a);if(!p.stacks?.length||p.stacks[0].x!==undefined)continue
   const whole=p.tour!==null&&p.stacks.length===4;if(whole)put(loads,x,y+wood,z,1,1,1,colours[p.tour],a)
   for(const {k,totes} of p.stacks){const [u,v]=spots[k];for(let j=whole?3:0;j<totes.length;j++)crate(x+c*u+s*v,y+wood+j*layer,z-s*u+c*v,totes[j].tour,a+PI/2)}
  }
  for(const s of M.loose){const x=mix(s,'x'),z=mix(s,'z');s.totes.forEach((t,k)=>crate(x,s.y+k*layer,z,t.tour))}
  // The lowest tote belongs to the case picking as soon as it has an order.
  if(M.unit)for(const t of M.unit.totes)if(!t.group)crate(mix(t,'x'),mix(t,'y'),mix(t,'z'),t.tour)
  for(const p of M.piles){if(p===q.swap&&q.door<.01)continue;const x=mix(p,'x'),y=mix(p,'y'),z=mix(p,'z'),a=mix(p,'a');for(let k=0;k<p.list.length;k++)lay(x,y+k*wood,z,a)}
  // Claws: they let go as soon as a pile is lifted from below or driven on.
  ;[[M.mag.pile&&!M.mag.busy,pileX,lowY+.16,packZ,.19,.615],[M.swap.pile&&!M.swap.busy,emptyX,base+.16,beltZ,.26,.415],[!!M.store,woodX,M.store?mix(M.store,'y'):base+wood,partZ,.615,.19]].forEach(([shut,x,y,z,u,v],i)=>{open[i]+=((shut?0:1)-open[i])*.25;const o=.085*open[i];for(const e of sides)for(const g of sides)put(irons,x+e*(u+(i===2?o:0)),y+.065,z+g*(v+(i===2?0:o)),i===2?.10:.12,.045,i===2?.12:.10,D)})
  {const m=M.mag,y=m.under?mix(m.under,'y'):m.busy&&m.pile?mix(m.pile,'y'):null;low=y??low+(lowY-.05-low)*.15;table.position.y=low}
  cart.position.z=mix(M.plate,'z');{const y=mix(M.grip,'y'),s=mix(M.grip,'shut');jaws.forEach((g,i)=>{g.position.y=y;g.position.z=mid+sides[i]*(.291+.045*(1-s))})}
  for(const f of fields)f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=true
  {const m=M.truck,x=mix(m,'x'),z=mix(m,'z'),p=truck.p;p.position.set(x,mix(m,'y'),z);p.rotation.y=mix(m,'a');truck.fork.position.y=mix(m,'lift');const spin=Math.abs(m.spin)>.02?Math.sign(m.spin):0;truck.look+=((m.v<-.05?2.0:.7*spin)*.62-truck.look)*.06;truck.steer+=((spin?.5*spin:Math.max(-.5,Math.min(.5,m.bend)))-truck.steer)*.08
   if(Math.hypot(eye.x-x,eye.z-z)<50){truck.pose.life=t;truck.pose(0,-.395,.955,.19,0,0,truck.look,truck.steer)}}
  if(Math.hypot(eye.x+70,eye.z-95)<30)write()
 }
 view(0,{x:-66,y:2,z:94})
 // Nobody walks through the truck.
 const blocked=(x,z)=>{const m=M.truck,s=Math.sin(m.a),c=Math.cos(m.a),dx=x-m.x,dz=z-m.z,l=dx*s+dz*c,b=Math.abs(dx*c-dz*s);return b<.66&&l>-2.53&&l<.78}
 return {station:M,view,blocked,panel:[px,pz-.12],at:[-65.5,96.5],truck,shells,loads,woods}
}
