// Cross-belt sorter in the south annex. Parcels from packing line 5 wait in front of the ring, get
// a free carrier and travel round until they pass their chute. Two people stack them in roll cages,
// a third one takes full cages to the places in front of the docks and brings empty ones back. A fourth
// loads them at WA 14 and WA 15. The lorries bring as many empty cages as there are free places and leave
// when they are full or their time has come.
//
// Everything on the ring depends on the distance it has travelled: when it stops, the parcels that
// are just being taken on or thrown off stop as well. Speeds, dimensions, tours and the times of
// the people are assumptions for the demo.
import {gait,mobilePose} from './crew.js'
import {Staff,wrap,toward,merged,full as way,rest,bend,restY,ringY,highY,wallZ,lineX,riseS,topS,arcS,downS,lowS,heightAt} from './packline.js'
const PI=Math.PI,west=PI/2,east=-PI/2,north=0,south=PI
// ---- Ring: two straights and two half circles, s = 0 in the north-west, running east first.
export const ring={x0:36.5,x1:67.5,z:74,r:3.5},straight=ring.x1-ring.x0,half=PI*ring.r,lap=2*(straight+half)
export const carriers=120,pitch=lap/carriers,speed=1.4,brake=.7
export const around=s=>{
 s=((s%lap)+lap)%lap
 if(s<straight)return [ring.x0+s,ring.z-ring.r,west]
 if(s<straight+half){const a=(s-straight)/ring.r;return [ring.x1+ring.r*Math.sin(a),ring.z-ring.r*Math.cos(a),west-a]}
 if(s<2*straight+half)return [ring.x1-(s-straight-half),ring.z+ring.r,west-PI]
 const a=(s-2*straight-half)/ring.r;return [ring.x0-ring.r*Math.sin(a),ring.z+ring.r*Math.cos(a),west-PI-a]
}
// ---- Taking on: the carrier passes the trigger point one way of 'gain' before the merging point.
// The parcel starts from rest and has the speed and direction of the ring when it gets there.
export const mergeS=rest[0]+.7-ring.x0,gain=1.4,trigger=mergeS-gain
export const merging=u=>({x:rest[0]+.7*u*u,z:rest[1]+.7*(3*u*u-2*u**3),y:restY+(ringY-restY)*u,a:west-bend*(1-u*u*(3-2*u))})
// ---- Chutes: number, side, middle, place on the ring, tour. The parcel leaves 'drift' before the middle.
export const drift=.42,chuteW=1.2,reachTo=2.55,room=4,spacing=.40,edge=.62,out=.84
const names=[['Zürich Nord',3],['Zürich West',3],['Winterthur',2],['Schaffhausen',1],['Frauenfeld',1],['Kreuzlingen',1],['Wil',1],['St. Gallen',2],['Rorschach',1],['Herisau',1],['Buchs SG',1],['Chur',1],['Davos',1],['Glarus',1],['Rapperswil',1],['Uster',1],['Wetzikon',1],['Bülach',1],
 ['Baden',1],['Aarau',2],['Lenzburg',1],['Olten',1],['Basel',3],['Liestal',1],['Solothurn',1],['Biel',1],['Bern',3],['Thun',1],['Luzern',2],['Zug',1],['Schwyz',1],['Neuenburg',1],['Freiburg',1],['Lausanne',2],['Genf',2],['Sitten',1],['Lugano',1],['Bellinzona',1]]
export const chutes=names.map(([name,weight],k)=>{const side=k<18?-1:1,x=side<0?41.75+1.5*k:66.25-1.5*(k-18);return {k,side,x,name,weight,s:side<0?x-ring.x0:straight+half+ring.x1-x}})
// Slide and rollers, seen across the ring: distance from its centre line and height.
const profile=[[edge,1.54],[2.0,.98],[reachTo,.93]],slant=Math.hypot(profile[1][0]-edge,profile[1][1]-profile[0][1])
export const chuteLong=slant+Math.hypot(reachTo-2,.05),stopAt=chuteLong-.20
export const slide=s=>{const k=s<slant?0:1,[a,b]=[profile[k],profile[k+1]],l=k?chuteLong-slant:slant,u=(s-(k?slant:0))/l;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}
const landing=(out-edge)*slant/(profile[1][0]-edge)
export const tilt=s=>{const a=slide(Math.max(0,s-.17)),b=slide(Math.min(chuteLong,s+.17));return Math.atan2(b[1]-a[1],b[0]-a[0])}
// Where a parcel is that has left its carrier: forwards on the ring, sideways, height, slope.
const leaving=u=>{const w=out*(2.36*u*u-1.36*u**3),k=Math.max(0,Math.min(1,(w-.42)/(out-.42))),e=k*k*(3-2*k);return {on:2*drift*(u-u*u/2),w,y:ringY+(slide(landing)[1]-ringY)*e,t:tilt(landing)*e}}
// ---- People and cages. Distances count from the centre line of the straight, outwards.
export const lane=3.15,cageAt=4,grip=.78,aisle=5.65,perCage=24,layerH=.243
export const across=(side,d)=>ring.z+side*(ring.r+d)
// Where parcel n stands in a cage, seen by the person who pushes it: x to the right, d towards them. The row
// that is far from the open side comes first.
export const lies=n=>({x:(n%2?.166:-.166),d:(n%4<2?.188:-.188),y:.21+Math.floor(n/4)*layerH})
// Places in front of the docks: two rows on either side of the way into the lorry, the innermost place is
// filled first and emptied last. Empty cages stand between the docks. Both people come from the corridor
// in the west, only one of them at a time.
const xs=[77,76.1,75.2,74.3],grid=z=>xs.flatMap(x=>z.map(z=>({x,z,n:null})))
export const docks=[{name:'WA 14',z:75},{name:'WA 15',z:85}],corridor=72.6,gate=70.2,emptyZ=[78.3,79.2,80.1,81],homeAt=[gate,ring.z+ring.r+aisle],passX=77.95,loaderAt=[passX,80.6],doorX=79
export const rowsOf=z=>[z-.9,z+.9]
// Places in the lorry from the front wall to the rear, first left, then right, then the middle.
export const hold=24,berth=i=>({x:87.35-.86*Math.floor(i/3),z:[-.82,.82,0][i%3]}),reach=31.6,stay=1500,least=4
export const floorAt=x=>.09*Math.max(0,Math.min(1,(x-77.3)/2.4))

export class Sorter extends Staff{
 constructor(tick,line){
  super();this.tick=tick;this.line=line;this.time=0;this.eye=null;this.halt=false;this.v=speed;this.way=this.way0=0;this.version=0;this.seed=4711
  this.stats={taken:0,sorted:0,again:0,placed:0,pieces:0,cages:0,shipped:0,brought:0,sent:0,lorries:0}
  this.load=Array(carriers).fill(null)
  this.chutes=chutes.map(c=>({...c,queue:[],cage:{n:Math.floor(this.rand()*perCage)},user:null}));this.weight=chutes.reduce((n,c)=>n+c.weight,0)
  this.before=this.chutes.reduce((n,c)=>n+c.cage.n,0)
  this.docks=docks.map((d,k)=>({...d,places:grid(rowsOf(d.z)),cages:[],d:k,door:1-k,bridge:1-k,busy:false,since:k?0:-500,state:k?'Tor geschlossen':'Verladung'}));this.docks.forEach((d,k)=>d.places.slice(0,2+k).forEach(p=>p.n=perCage));for(let i=0;i<7;i++)this.docks[0].cages.push({n:perCage})
  this.empties=grid(emptyZ);this.empties.slice(0,11).forEach(p=>p.n=0);this.zone=null
  this.stackers=[-1,1].map((side,k)=>({...this.person(k,side<0?47.75:58.75,across(side,lane),side<0?south:north),side,box:null,chute:null}));for(const m of this.stackers)m.life=this.stacking(m)
  this.runner={...this.person(2,...homeAt,west),cage:null,box:null};this.runner.life=this.running(this.runner)
  this.loader={...this.person(3,...loaderAt,west),cage:null,box:null};this.loader.life=this.loading(this.loader);for(const q of this.docks)q.life=this.lorry(q)
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 // The tour of a parcel follows from its order, large towns get more.
 tour(){let u=this.rand()*this.weight;for(const c of this.chutes)if((u-=c.weight)<0)return c.k;return 0}
 at(k){return (k*pitch+this.way)%lap}

 // ---- Ring
 turn(){
  this.v=toward(this.v,this.halt?0:speed,brake*this.tick);const d=this.v*this.tick;this.way0=this.way;this.way+=d;if(d<=0)return
  // How far a carrier went past a point in this step, or -1.
  const past=(k,s)=>{const a=(this.at(k)-s+lap)%lap;return a<d?a:-1}
  for(let k=0;k<carriers;k++){
   const p=this.load[k]
   if(!p){const a=this.line.ready?past(k,trigger):-1;if(a>=0){const c=this.line.take();Object.assign(c,{tour:this.tour(),phase:'in',u:a/gain,u0:0,laps:0});this.load[k]=c;this.stats.taken++}continue}
   if(p.phase==='in'){p.u0=p.u;p.u=Math.min(1,p.u+d/gain);if(p.u===1)p.phase='ring';continue}
   const c=this.chutes[p.tour],a=past(k,c.s-drift)
   if(a>=0){
    if(c.queue.length<room){this.load[k]=null;Object.assign(p,{phase:'out',from:c.s-drift,u:1-Math.sqrt(1-a/drift),u0:0,fresh:true,s:0,s0:0,v:.9});c.queue.push(p);this.stats.sorted++}
    // No room: one more lap.
    else{p.laps++;this.stats.again++}
   }
  }
  // Leaving parcels lose the speed of the ring while the belt of their carrier throws them out.
  for(const c of this.chutes)for(const p of c.queue)if(p.phase==='out'){if(p.fresh){p.fresh=false;continue}p.u0=p.u;p.u=Math.min(1,p.u+d/(2*drift));if(p.u===1){p.phase='chute';p.s=p.s0=landing}}
 }
 // Gravity goes on when the ring stands.
 glide(){for(const c of this.chutes){let to=stopAt;for(const p of c.queue){if(p.phase==='out'){p.s0=p.s;continue}p.s0=p.s;p.v=Math.min(1.3,p.v+1.6*this.tick);const s=Math.min(to,p.s+p.v*this.tick);if(s<p.s+p.v*this.tick-1e-9)p.v=0;p.s=Math.max(p.s,s);to=p.s-spacing}}}

 // ---- Stacking: the fullest chute first, near ones before far ones.
 *stacking(m){
  const z=across(m.side,lane),inward=m.side<0?south:north,outward=m.side<0?north:south,own=this.chutes.filter(c=>c.side===m.side)
  for(;;){
   const ready=c=>c.cage&&c.cage.n<perCage&&(!c.user||c.user===m)&&c.queue[0]?.phase==='chute'&&c.queue[0].s>=stopAt-.01
   let best=null,high=-Infinity;for(const c of own)if(ready(c)){const w=c.queue.length*4-Math.abs(c.x-m.x)*.35;if(w>high){high=w;best=c}}
   if(!best){m.state='Bereit';if(this.walk(m,m.x,z,inward))this.rest(m);yield;continue}
   const c=best;c.user=m;m.chute=c;m.state='Rutsche '+(c.k+1)+' · '+c.name
   yield* this.go(m,c.x,z,inward);m.far=lane-slide(stopAt)[0];yield* this.stretch(m,1,slide(stopAt)[1]+.13,.45);yield* this.wait(m,.2)
   m.box=c.queue.shift();yield* this.stretch(m,.25,1.12,.45)
   const q=lies(c.cage.n);yield* this.go(m,c.x+m.side*q.x,z,outward);m.far=cageAt+q.d-lane;yield* this.stretch(m,1,q.y+.13,.55);yield* this.wait(m,.2)
   this.stats.placed++;this.stats.pieces+=m.box.items.reduce((n,i)=>n+i.n,0);c.cage.n++;m.box=null;this.version++;yield* this.stretch(m,0,1.1,.4);c.user=null;m.chute=null
  }
 }

 // ---- Moving cages. The person holds the cage at arm's length in front, pushes it or draws it back.
 blocked(m,dx,dz,far){const e=this.eye;if(!e?.low)return false;const f=(e.x-m.x)*dx+(e.z-m.z)*dz;return f>-.2&&f<far&&Math.abs((e.x-m.x)*dz-(e.z-m.z)*dx)<.75}
 *face(m,a){
  let w=0;const dt=this.tick,most=m.cage?1.5:3.6
  for(;;){
   const off=wrap(a-m.a);if(Math.abs(off)<1e-6)break
   w=Math.min(most,w+3*dt,Math.sqrt(6*Math.abs(off))+.05);m.a=Math.abs(off)<=w*dt?a:m.a+Math.sign(off)*w*dt
   m.stride=toward(m.stride,.35,4*dt);m.step+=dt*4.2;yield
  }
 }
 // Straight to a point without turning, backwards when it lies behind.
 *push(m,x,z){
  let v=0;const dt=this.tick,top=m.cage?1.05:1.3
  for(;;){
   const dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);if(d<1e-6)break
   const ahead=-dx*Math.sin(m.a)-dz*Math.cos(m.a)>0;v=this.blocked(m,dx/d,dz/d,ahead&&m.cage?2.1:1)?0:Math.min(top,v+1.2*dt,Math.sqrt(2*d)+.02)
   const s=Math.min(d,v*dt);m.x+=dx/d*s;m.z+=dz/d*s;m.stride=toward(m.stride,Math.min(1,v/1.05),4*dt);m.step+=(ahead?1:-1)*s*gait/Math.max(.35,m.stride);yield
  }
 }
 *to(m,x,z){const d=Math.hypot(x-m.x,z-m.z);if(d<1e-6)return;yield* this.face(m,Math.atan2(m.x-x,m.z-z));yield* this.push(m,x,z)}
 // All ways lead over the corridor beside the ring, except along the same aisle.
 // Into an aisle a cage is turned before the wall and pushed over to the middle of the aisle at an angle.
 *travel(m,x,z){
  if(Math.abs(m.z-z)>1e-6){
   const side=z<ring.z?-1:1,narrow=m.cage&&Math.abs(z-across(side,aisle))<1e-6;yield* this.to(m,corridor,m.z);yield* this.to(m,corridor,narrow?z-side*.65:z)
   if(narrow){yield* this.face(m,west);yield* this.push(m,corridor-1.5,z)}
  }
  yield* this.to(m,x,z)
 }
 // Corridor and places: whoever wants to go there waits until the other one has left.
 *enter(m){while(this.zone&&this.zone!==m){this.rest(m);yield}this.zone=m}
 leave(m){if(this.zone===m)this.zone=null}
 *aisleTo(m,x,z){if(Math.abs(m.z-z)>1e-6){yield* this.to(m,gate,m.z);yield* this.enter(m);yield* this.travel(m,gate,z);this.leave(m)}yield* this.to(m,x,z)}
 *running(m){
  for(;;){
   const full=this.chutes.filter(c=>c.cage?.n>=perCage&&this.docks[c.side<0?0:1].places.some(p=>p.n===null)).sort((a,b)=>b.queue.length-a.queue.length)[0]
   if(!full||!this.empties.some(p=>p.n!==null)){
    m.state=full?'Wartet auf leere Rollbehälter':'Bereit'
    if(Math.hypot(m.x-homeAt[0],m.z-homeAt[1])>1e-6)yield* this.aisleTo(m,...homeAt);else if(m.a!==west)yield* this.face(m,west);else{this.rest(m);yield}
    continue
   }
   const c=full,out_=across(c.side,aisle),hold=across(c.side,cageAt+grip),inward=c.side<0?south:north,dock=this.docks[c.side<0?0:1]
   m.state='Holt Rollbehälter '+c.name;yield* this.aisleTo(m,c.x,out_);while(c.user){this.rest(m);yield}c.user=m
   yield* this.face(m,inward);yield* this.push(m,c.x,hold);yield* this.wait(m,1.6);m.cage=c.cage;c.cage=null;this.version++;c.user=null;yield* this.push(m,c.x,out_)
   m.state='Bringt '+c.name+' zu '+dock.name;yield* this.to(m,gate,out_);yield* this.enter(m);const p=dock.places.find(p=>p.n===null);yield* this.travel(m,p.x-grip,p.z)
   p.n=m.cage.n;p.tag=m.cage.tag;m.cage=null;this.version++;this.stats.cages++;yield* this.wait(m,.8);yield* this.push(m,corridor,p.z)
   m.state='Holt leeren Rollbehälter';const e=this.empties.findLast(p=>p.n!==null)
   yield* this.travel(m,e.x-grip,e.z);yield* this.wait(m,.8);m.cage={n:0};e.n=null;this.version++;yield* this.push(m,corridor,e.z)
   m.state='Stellt leeren Rollbehälter an '+c.name;yield* this.travel(m,gate,out_);this.leave(m);yield* this.to(m,c.x,out_);while(c.user){this.rest(m);yield}c.user=m
   yield* this.face(m,inward);yield* this.push(m,c.x,hold);c.cage=m.cage;m.cage=null;this.version++;yield* this.wait(m,.8);yield* this.push(m,c.x,out_);c.user=null
  }
 }
 // ---- Loading. First the empty cages leave the lorry, then the full ones go in.
 *loading(m){
  let last=null
  for(;;){
   const open=this.docks.filter(q=>q.state==='Verladung'),work=q=>q.cages.at(-1)?.n===0?'leer':q.cages.length<hold&&q.places.some(p=>p.n!==null)?'voll':null
   const q=open.filter(work).sort((a,b)=>(b===last)-(a===last))[0];last=q
   if(!q){m.state='Bereit';if(Math.hypot(m.x-loaderAt[0],m.z-loaderAt[1])>1e-6){yield* this.to(m,passX,m.z);yield* this.to(m,...loaderAt)}else if(m.a!==west)yield* this.face(m,west);else{this.rest(m);yield}continue}
   q.busy=true;yield* this.to(m,passX,m.z);yield* this.to(m,passX,q.z)
   if(work(q)==='leer'){
    const b=berth(q.cages.length-1),x=b.x-grip;m.state='Lädt leere Rollbehälter aus, '+q.name
    yield* this.to(m,x-1.2,q.z);yield* this.face(m,east);yield* this.push(m,x,q.z+b.z);yield* this.wait(m,.8);m.cage=q.cages.pop();this.version++;yield* this.push(m,x-1.2,q.z);yield* this.push(m,doorX,q.z)
    yield* this.enter(m);yield* this.push(m,corridor,q.z);const p=this.empties.find(p=>p.n===null);yield* this.travel(m,p.x-grip,p.z);p.n=0;m.cage=null;this.version++;yield* this.wait(m,.8)
    yield* this.push(m,corridor,p.z);yield* this.to(m,corridor,q.z);yield* this.to(m,passX,q.z);this.leave(m)
   }else{
    m.state='Verlädt an '+q.name;yield* this.enter(m);const p=q.places.findLast(p=>p.n!==null),b=berth(q.cages.length),x=b.x-grip
    yield* this.to(m,p.x-grip,q.z);yield* this.face(m,east);yield* this.push(m,p.x-grip,p.z);yield* this.wait(m,.8);m.cage={n:p.n,tag:p.tag};p.n=null;p.tag=undefined;this.version++;yield* this.push(m,p.x-grip,q.z)
    yield* this.push(m,doorX,q.z);this.leave(m);yield* this.push(m,x-1.2,q.z);yield* this.push(m,x,q.z+b.z);q.cages.push(m.cage);m.cage=null;this.version++;yield* this.wait(m,.8);yield* this.push(m,x-1.2,q.z);yield* this.to(m,passX,q.z)
   }
   q.busy=false
  }
 }
 *over(s,f){for(let t=this.tick;t<s-1e-9;t+=this.tick){const u=t/s;f(u*u*(3-2*u));yield}f(1);yield}
 // Free places for empty cages, less those that are already on their way in a lorry. If many are free, the lorry at the
 // door leaves early, because the next one brings empty cages.
 free(q){return this.empties.filter(p=>p.n===null).length-this.docks.reduce((n,o)=>n+(o===q?0:o.cages.filter(c=>c.n===0).length),0)-(this.loader.cage?.n===0?1:0)}
 *lorry(q){
  for(;;){
   if(q.state!=='Verladung'){
    while(this.free(q)<4||!q.places.some(p=>p.n!==null))yield
    const n=Math.min(8,this.free(q));q.cages=Array.from({length:n},()=>({n:0}));this.stats.brought+=n;q.state='Lastwagen dockt an'
    yield* this.over(18,u=>{q.d=1-u});q.state='Tor öffnet';this.version++;yield* this.over(5,u=>{q.door=u});yield* this.over(3,u=>{q.bridge=u});q.state='Verladung';q.since=this.time
   }
   const done=()=>!q.busy&&q.cages.length>=least&&q.cages.at(-1).n>0&&(q.cages.length>=hold||this.time-q.since>stay&&!q.places.some(p=>p.n!==null)||q.cages.length>=8&&this.free(q)>=8)
   while(!done())yield
   q.state='Tor schliesst';yield* this.over(3,u=>{q.bridge=1-u});yield* this.over(5,u=>{q.door=1-u});q.state='Lastwagen fährt ab';this.version++;yield* this.wait_(2);yield* this.over(16,u=>{q.d=u})
   this.stats.shipped+=q.cages.length;this.stats.sent+=q.cages.reduce((n,c)=>n+c.n,0);this.stats.lorries++;q.cages=[];q.state='Tor geschlossen';yield* this.wait_(45)
  }
 }
 *wait_(s){for(let t=0;t<s-1e-9;t+=this.tick)yield}
 step(){
  this.time+=this.tick;for(const q of this.docks)q.d0=q.d;for(const m of this.people){m.x0=m.x;m.z0=m.z;m.a0=m.a}
  this.turn();this.glide();for(const m of this.people)m.life.next();for(const q of this.docks)q.life.next()
 }
 // Place of a parcel on the ring or a chute, f is the part of the step that has passed: x, y, z, turn, slope outwards, side.
 place(p,f=1,k=0){
  const u=p.u0+(p.u-p.u0)*f,run=this.way0+(this.way-this.way0)*f
  if(p.phase==='in'){const q=merging(u);return {...q,t:0,side:-1}}
  if(p.phase==='ring'){const [x,z,a]=around(k*pitch+run);return {x,y:ringY,z,a,t:0,side:-1}}
  const c=this.chutes[p.tour]
  if(p.phase==='out'){const q=leaving(u),[x,z,a]=around(p.from+q.on);return {x,y:q.y,z:z+c.side*q.w,a,t:q.t,side:c.side}}
  const s=p.s0+(p.s-p.s0)*f,[w,y]=slide(s);return {x:c.x,y,z:across(c.side,w),a:west,t:tilt(s),side:c.side}
 }
 // Every parcel the sorter is responsible for, and where it is.
 get parcels(){return [...this.load.filter(Boolean),...this.chutes.flatMap(c=>c.queue),...this.stackers.map(m=>m.box).filter(Boolean)]}
 get people(){return [...this.stackers,this.runner,this.loader]}
 // Every cage: at the chutes, on its way, in front of the docks and in the lorries.
 get cages(){return [...this.chutes.map(c=>c.cage),this.runner.cage,this.loader.cage,...[...this.docks.flatMap(d=>d.places),...this.empties].filter(p=>p.n!==null),...this.docks.flatMap(d=>d.cages)].filter(Boolean)}
 get full(){return this.chutes.filter(c=>c.queue.length>=room).length}
}

// ---- Drawing
export function buildSorter(api){
 const {T,scene,M,belt,rigs,box,tube,glow,group,sign,solid,shadow,line,range,round,cube,paint,emit,paperMat,employee,texture,plane,finish,K,D,W,S,Y,red}=api
 const sides=[-1,1],blue=0x2b63b0,grey=0x59636b,pale=0xd9dddd,rot='#2b63b0'
 // Box along a line from a to b (x, y, z of its middle), v to the right of it, h above it.
 const beam=(a,b,v,h,w,t,c,m,over=0)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],flat=Math.hypot(dx,dz),l=Math.hypot(flat,dy);box((a[0]+b[0])/2-dz/flat*v,(a[1]+b[1])/2+h,(a[2]+b[2])/2+dx/flat*v,l+over,t,w,c,undefined,Math.atan2(dy,flat),cube,m,0,Math.atan2(-dz,dx))}
 // ---- Belt over the hall, from the labeler of line 5 to the ring.
 {
  const at=s=>{const [x,z]=way.at(s);return [x,s<=riseS?heightAt(riseS-1):s>=lowS?restY:s>=topS&&s<=downS?highY:s<topS?heightAt(riseS-1)+(highY-heightAt(riseS-1))*(s-riseS)/(topS-riseS):highY+(restY-highY)*(s-downS)/(lowS-downS),z]}
  const corner=way.corners[2],bed=(s0,s1,o=0)=>{const a=at(s0),b=at(s1);beam(a,b,0,-.016,.56,.028,0x1d2023,undefined,o);beam(a,b,0,-.10,.60,.03,grey,undefined,o);for(const e of sides){beam(a,b,e*.315,-.045,.045,.15,S,undefined,o);beam(a,b,e*.315,.15,.02,.03,S,undefined,o)}}
  bed(riseS,topS);const n=8,from=corner+.35;for(let k=0;k<n;k++)bed(from+(arcS-from)*k/n,from+(arcS-from)*(k+1)/n);const e=downS-.1;for(let k=0;k<4;k++)bed(arcS+(e-arcS)*k/4,arcS+(e-arcS)*(k+1)/4,.03);bed(e,downS);bed(downS,lowS);bed(lowS,way.long);{const b=at(way.long),a=at(way.long-.1);bed(way.long-.01,way.long);beam(b,[b[0]+(b[0]-a[0])*2.2,b[1],b[2]+(b[2]-a[2])*2.2],0,-.016,.56,.028,0x1d2023)}
  // Posts of the guard rail, right-angled transfer above the foot way.
  range(90);for(let s=riseS+.3;s<way.long-.2;s+=1.6)if(Math.abs(s-corner)>.5){const [x,y,z]=at(s),[u,,w]=at(s+.05),l=Math.hypot(u-x,w-z),nx=-(w-z)/l,nz=(u-x)/l;for(const e of sides)box(x+nx*e*.315,y+.08,z+nz*e*.315,.025,.14,.025,S)}range(300)
  box(lineX,highY-.045,wallZ,.70,.15,.70,D);for(let k=-2;k<=2;k++)box(lineX+k*.12,highY+.012,wallZ,.035,.012,.62,k%2?K:S);box(lineX,highY+.10,wallZ-.36,.70,.16,.03,S);box(lineX-.36,highY+.10,wallZ,.03,.16,.70,S);box(lineX,highY-.13,wallZ+.33,.66,.03,.1,grey)
  // Brackets on the fire wall keep the foot way free of posts. None hangs over an exit.
  for(let k=0;k<13;k++){let x=lineX+.2+k*3.98;for(const d of [-24,0,24])if(Math.abs(x-d)<1.5)x=d+1.6*Math.sign(x-d||1);box(x,highY-.17,wallZ-.20,.08,.10,1.30,grey);beam([x,2.95,64.17],[x,highY-.24,64.95],0,0,.06,.06,grey);box(x,3.18,64.165,.16,.62,.03,grey)}
  // Portals on the floor.
  const portal=s=>{const [x,y,z]=at(s),[u,,w]=at(s+.05),l=Math.hypot(u-x,w-z),nx=-(w-z)/l,nz=(u-x)/l,h=y-.12;for(const e of sides){const p=x+nx*e*.42,q=z+nz*e*.42;box(p,h/2,q,.08,h,.08,grey);box(p,.012,q,.22,.024,.22,D);if(h>1.5){solid(p,q,.14,.14);range(60);for(let j=0;j<4;j++)box(p,.15+j*.22,q,.086,.11,.086,j%2?K:Y);range(300)}}beam([x-nx*.46,h-.03,z-nz*.46],[x+nx*.46,h-.03,z+nz*.46],0,0,.08,.08,grey)}
  for(const z of [73.2,71.5,69.8,68.1,66.35])portal(riseS+74.1-z);for(const s of [corner+52.15,downS+1.3,downS+3.6,way.long-.25])portal(s)
  solid(37.9,69.1,1.7,1.5);shadow(37.6,68.8,2.6,2.2);sign('PAKETE  ▸  QUERGURTSORTER',-2,highY-.045,wallZ+.342,3.2,.12,undefined,0,rot,'#ffffff');sign('PAKETE  ▸  QUERGURTSORTER',16,highY-.045,wallZ+.342,3.2,.12,undefined,0,rot,'#ffffff')
 }
 // ---- Ring: pan, rails, side panels, legs. Segments follow the curve.
 {
  const cut=[];for(let k=0;k<=5;k++)cut.push(straight*k/5);for(let k=1;k<=14;k++)cut.push(straight+half*k/14);for(let k=1;k<=5;k++)cut.push(straight+half+straight*k/5);for(let k=1;k<=14;k++)cut.push(2*straight+half+half*k/14)
  for(let i=1;i<cut.length;i++){
   const [x,z]=around(cut[i-1]),[u,w]=around(cut[i]),a=[x,0,z],b=[u,0,w],curve=cut[i]-cut[i-1]<2,o=curve?.12:0
   beam(a,b,0,1.16,1.10,.03,D,undefined,curve?.05:0);for(const e of sides){const l=curve?e>0?-.10:.13:0;beam(a,b,e*.60,1.40,.04,.36,blue,undefined,l);beam(a,b,e*.60,1.585,.07,.016,S,undefined,l);beam(a,b,e*.34,1.30,.05,.10,S,undefined,o*e*-.5)}
  }
  for(let s=0;s<lap-1;s+=lap/28){const [x,z,a]=around(s),c=Math.cos(a),n=Math.sin(a);for(const e of sides){const p=x+c*e*.5,q=z-n*e*.5;box(p,.58,q,.08,1.16,.08,grey);box(p,.012,q,.20,.024,.20,D)}box(x,1.08,z,1.08,.08,.08,grey,undefined,0,cube,undefined,0,a);box(x,.30,z,1.0,.05,.05,grey,undefined,0,cube,undefined,0,a)}
  // The inside of the ring is closed off, visitors walk around it.
  solid((ring.x0+ring.x1)/2,ring.z,straight,2*ring.r+1.24);for(const e of sides)for(const [o,w,d] of [[.8,1.6,8.0],[2.2,1.2,6.6],[3.2,.8,4.6],[3.85,.5,2.4]])solid((e<0?ring.x0:ring.x1)+e*o,ring.z,w,d)
  shadow((ring.x0+ring.x1)/2,ring.z-ring.r,straight+2,2.2);shadow((ring.x0+ring.x1)/2,ring.z+ring.r,straight+2,2.2);shadow(ring.x0-3,ring.z,2.4,7);shadow(ring.x1+3,ring.z,2.4,7)
  // Drives, cabinets and the name inside the ring.
  for(const x of [44,60]){box(x,1.05,ring.z,1.8,2.1,.6,pale,undefined,0,round);box(x,.05,ring.z,1.82,.10,.62,D);for(const e of sides){box(x,1.05,ring.z+e*.302,.012,1.9,.006,grey);sign('⚡',x-.5,1.6,ring.z+e*.306,.15,.15,undefined,e>0?0:PI,'#ffd400','#15191f')}shadow(x,ring.z,2.6,1.4)}
  for(const x of [49.2,54.8]){box(x,1.9,ring.z,.12,3.8,.12,grey);box(x,.02,ring.z,.34,.04,.34,D)}box(52,3.45,ring.z,6.4,.9,.10,blue,undefined,0,round);for(const e of sides)sign('QUERGURTSORTER',52,3.45,ring.z+e*.054,6.1,.72,undefined,e>0?0:PI,rot,'#ffffff')
 }
 // ---- Reading portal behind the merging point, screen and stop button for visitors.
 const px=40.3,pz=69.3
 {
  for(const z of [69.72,71.28]){box(px,1.25,z,.10,2.5,.10,S);box(px,.012,z,.26,.024,.22,D)}box(px,2.52,70.5,.12,.10,1.70,S);box(px,2.38,70.5,.30,.18,.36,K,undefined,0,round);glow(px,2.286,70.5,.22,.008,.12,0xff3021)
  for(const z of [69.80,71.20]){box(px,1.86,z,.22,.18,.06,K);glow(px,1.86,z+(z<70.5?.032:-.032),.12,.02,.004,0xff3021)}sign('SCANNER',px-.064,2.52,70.5,.7,.09,undefined,-PI/2,rot,'#ffffff')
  box(px,.85,pz+.06,.07,1.7,.07,S);box(px,1.16,pz,.10,.10,.10,S);box(px,.012,pz+.06,.26,.024,.26,D);box(px,1.78,pz,.78,.50,.05,K,undefined,0,round);box(px,1.16,pz-.05,.20,.26,.12,Y,undefined,0,round);tube(px,1.17,pz-.125,.075,.05,.075,red,undefined,0,PI/2);sign('SORTER',px,1.255,pz-.112,.15,.05,undefined,PI,'#29323d','#ffffff');solid(px,pz,.5,.3)
 }
 const screen=texture(512,320,()=>{});plane(screen,px,1.78,pz-.0265,.72,.45,undefined,PI)
 // ---- Chutes: sheet, side walls, rollers, end stop, legs. Names in one mesh.
 const slopeA=Math.atan2(profile[0][1]-profile[1][1],profile[1][0]-profile[0][0])
 for(const c of chutes){
  const {side:e,x}=c,z=d=>across(e,d),mid=(profile[0][0]+profile[1][0])/2,h=(profile[0][1]+profile[1][1])/2,w=chuteW-.06
  box(x,h-.008,z(mid),w,.012,slant,S,undefined,0,cube,undefined,e*slopeA);box(x,.935,z(2.27),w,.012,.54,D);for(const s of sides){box(x+s*(w/2+.012),h+.07,z(mid),.024,.20,slant,blue,undefined,0,cube,undefined,e*slopeA);box(x+s*(w/2+.012),1.02,z(2.275),.024,.20,.66,blue)}
  range(60);for(let k=0;k<6;k++)tube(x,.945,z(2.05+k*.09),.045,w-.02,.045,S,undefined,PI/2);range(300)
  box(x,1.0,z(2.60),w+.05,.16,.03,K);for(const s of sides){box(x+s*.54,.44,z(2.5),.05,.88,.05,grey);box(x+s*.54,.012,z(2.5),.14,.024,.14,D);box(x+s*.54,.60,z(1.35),.05,1.12,.05,grey);box(x+s*.54,.012,z(1.35),.14,.024,.14,D)}box(x,.30,z(2.5),1.08,.04,.04,grey);box(x,.76,z(2.60),w+.05,.24,.02,0x20272c)
  box(x+.62,1.28,z(2.56),.04,.52,.04,grey);solid(x,z(1.6),chuteW,2.05)
 }
 {
  const down=19,atlas=texture(1024,down*96,(u,a,b)=>{u.fillStyle='#20272c';u.fillRect(0,0,a,b);u.textBaseline='middle';for(const c of chutes){const x=c.k%2*512,y=Math.floor(c.k/2)*96+50;u.fillStyle='#ffd400';u.font='bold 62px Arial';u.fillText(String(c.k+1).padStart(2,'0'),x+16,y);u.fillStyle='#ffffff';u.font='bold 50px Arial';u.fillText(c.name,x+108,y,390)}})
  const pos=[],uv=[],nor=[],idx=[];for(const c of chutes){const o=pos.length/3,z=across(c.side,2.612),u=c.k%2/2,v=1-Math.floor(c.k/2)/down;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(c.x+c.side*a*.56,.76+b*.105,z);nor.push(0,0,c.side);uv.push(u+(a+1)/4,v-(1-b)/2/down)}idx.push(o,o+1,o+2,o,o+2,o+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);scene.add(new T.Mesh(g,finish(new T.MeshStandardMaterial({map:atlas,roughness:.5}))))
 }
 // ---- Floor: mats for the people, places of the cages, places in front of the docks.
 for(const e of sides){
  const own=chutes.filter(c=>c.side===e).map(c=>c.x),a=Math.min(...own)-.75,b=Math.max(...own)+.75,c=(a+b)/2;box(c,.010,across(e,lane+.02),b-a,.016,.62,0x2b2f33);shadow(c,across(e,1.9),b-a+1,2.6)
  for(const d of [cageAt-.46,cageAt+.46])line(c,across(e,d),b-a,.07);for(let x=a;x<b+.1;x+=1.5)line(x,across(e,cageAt),.07,.92)
  sign('ROLLBEHÄLTER  ·  '+docks[e<0?0:1].name,c,.012,across(e,cageAt+.95),5,.42,undefined,e<0?PI:0,'transparent','#ffd400',-PI/2)
 }
 for(const [z,rows,name] of [...docks.map(d=>[d.z,3,'VOLL  ·  '+d.name]),[(emptyZ[0]+emptyZ[3])/2,4,'LEER']]){const w=rows*.9,x0=73.85,x1=77.45;for(const e of sides)line((x0+x1)/2,z+e*w/2,x1-x0,.07);for(let k=1;k<rows;k++)line((x0+x1)/2,z-w/2+k*.9,x1-x0,.04,W);for(const x of [x0,x1])line(x,z,.07,w);sign(name,73.45,.012,z,1.9,.30,undefined,-PI/2,'transparent','#ffd400',-PI/2)}
 // ---- Moving things as instances. The contents of the standing cages are only written when they change.
 const ball=new T.Sphere(new T.Vector3(60,1.5,76),32),fields=[],field=(...q)=>{const f=belt.field(...q);f.boundingSphere.copy(ball);fields.push(f);return f},{put,closed}=belt
 const wire=merged(T,cube,(()=>{const p=[[0,.19,0,.72,.03,.80]];for(const e of sides){p.push([e*.35,1.87,0,.028,.028,.80]);for(const s of sides)p.push([e*.35,1.035,s*.39,.028,1.70,.028],[e*.30,.07,s*.34,.04,.14,.14]);for(let k=0;k<8;k++)p.push([e*.35,.30+k*.2,0,.009,.009,.78]);for(let k=-3;k<4;k++)p.push([e*.35,1.035,k*.098,.007,1.65,.007])}for(const h of [.75,1.05,1.35])p.push([0,h,.39,.70,.03,.012]);return p})())
 const zinc=finish(new T.MeshStandardMaterial({color:0xffffff,metalness:.55,roughness:.42})),frames=field(zinc,130,true,wire),still={shells:field(paperMat,2800,true),tapes:field(paperMat,2800,false),labels:field(paint,2800,false)},straps=field(paint,260,false)
 const pushed=field(zinc,2,true,wire),live={shells:field(paperMat,320,true),tapes:field(paperMat,320,false),labels:field(paint,320,false)},bodies=field(paint,carriers*2,true),belts=field(finish(new T.MeshStandardMaterial({roughness:.8})),carriers,false),lamps=field(emit,38,false),moving=[pushed,...Object.values(live),bodies,belts,lamps]
 const sent=f=>{f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=true}
 // A cage at (x,z), pushed in direction a; its open side points forwards.
 const cage=(F,G,x,z,a,n,id=0,strap=true,base=0)=>{
  const c=Math.cos(a),s=Math.sin(a);put(F,x,base,z,1,1,1,0xaab2b6,a);for(let k=0;k<n;k++){const q=lies(k);closed(G,x+c*q.x+s*q.d,base+q.y,z-s*q.x+c*q.d,a+PI/2+((k*29+id)%7-3)*.006,k+id,(k+id)%4<3)}
  if(strap&&n>=perCage)for(const h of [.62,1.22])put(straps,x-s*.405,base+h,z-c*.405,.71,.045,.006,0xe0662a,a)
 }
 let version=-1
 function fill(){
  if(version===M.version)return;version=M.version;for(const f of [frames,straps,...Object.values(still)])f.count=0
  for(const c of M.chutes)if(c.cage)cage(frames,still,c.x,across(c.side,cageAt),c.side<0?PI:0,c.cage.n,c.k);M.docks.forEach((d,i)=>d.places.forEach((p,k)=>{if(p.n!==null)cage(frames,still,p.x,p.z,east,p.n,k+i*5)}));for(const p of M.empties)if(p.n!==null)cage(frames,still,p.x,p.z,east,p.n)
  // Behind the closed rear doors nothing has to be drawn.
  for(const q of M.docks)if(q.d===0)q.cages.forEach((c,k)=>{const b=berth(k);cage(frames,still,b.x,q.z+b.z,east,c.n,k*3,true,.09)})
  for(const f of [frames,straps,...Object.values(still)])sent(f)
 }
 // ---- People
 const man=look=>{const g=group(),pose=mobilePose(employee(g,look,undefined,true),false);shadow(0,0,.9,.8,g);return {g,pose,busy:0}},crew=M.people.map((m,k)=>({m,k,...man([5,2,8,6][k])}))
 // ---- WA 14 and WA 15: door, lorry, a board beside each.
 const P=api.dockParts({box,tube,glow,group,rigs,range,round,K,D,S,Y,red}),bays=M.docks.map(q=>{const key='E'+q.z,face=texture(512,256,()=>{}),z=q.z-3.35;const rear=P.rear(key);box(78.62,2.9,z,.07,1.0,1.9,K);plane(face,78.58,2.9,z,1.84,.92,undefined,-PI/2);return {q,rear,door:P.shutter(1,q.z),move:P.drive(key,1,reach),face,key:''}})
 function notice(b){
  const {q}=b,full=q.cages.filter(c=>c.n).length,k=q.state+full;if(k===b.key)return;b.key=k;const u=b.face.image.getContext('2d');u.fillStyle='#10202b';u.fillRect(0,0,512,256);u.fillStyle=rot;u.fillRect(0,0,512,62);u.fillStyle='#fff';u.font='bold 38px Arial';u.fillText(q.name+'   Paketdienst',18,45);u.font='bold 62px Arial';u.fillText(full+' / '+hold,18,146);u.font='30px Arial';u.fillStyle='#a9c4d2';u.fillText('Rollbehälter',220,144);u.fillStyle='#ffd24a';u.font='32px Arial';u.fillText(q.state,18,214);b.face.needsUpdate=true
 }
 let key=''
 function write(){
  const s=M.stats,on=M.load.filter(Boolean).length,k=[s.sorted,s.again,on,M.halt,M.full,s.cages,M.line.ready?1:0].join();if(k===key)return;key=k
  const u=screen.image.getContext('2d');u.fillStyle='#0e202d';u.fillRect(0,0,512,320);u.fillStyle=M.halt?'#b3261e':rot;u.fillRect(0,0,512,56);u.fillStyle='#fff';u.font='bold 32px Arial';u.fillText(M.halt?'Sorter angehalten':'Quergurtsorter',18,39)
  ;[['Sortiert',s.sorted],['Auf dem Ring',on+' von '+carriers],['Volle Rutschen',M.full+' von 38'],['Zusatzrunden',s.again],['Getauschte Rollbehälter',s.cages]].forEach(([a,b],i)=>{const y=98+i*46;u.font='26px Arial';u.fillStyle='#a9c4d2';u.fillText(a,18,y);u.textAlign='right';u.font='bold 28px Arial';u.fillStyle=i===2&&M.full||i===3&&s.again?'#ffb63b':'#fff';u.fillText(String(b),494,y);u.textAlign='left'});screen.needsUpdate=true
 }
 function show(on){for(const f of fields)f.visible=on;for(const q of crew)q.g.visible=on}
 function view(t,dt,f,eye){
  for(const b of bays){const q=b.q;b.rear(q.door<.01);b.door({door:q.door,state:q.door>.99&&q.state==='Verladung'?'open':''});b.move((q.d0??q.d)+(q.d-(q.d0??q.d))*f);if(Math.hypot(eye.x-78,eye.z-q.z)<45)notice(b)}
  fill();for(const q of moving)q.count=0
  const run=M.way0+(M.way-M.way0)*f
  for(let k=0;k<carriers;k++){const [x,z,a]=around(k*pitch+run),n=Math.sin(a),c=Math.cos(a);put(bodies,x,1.50,z,1.06,.10,.64,0x3a434a,a);put(belts,x,1.577,z,.94,.046,.60,k%2?0x23272a:0x2c3135,a);put(bodies,x+n*.33,1.552,z+c*.33,1.02,.05,.03,k%10?0x8f999f:0xffd400,a)}
  const parcel=(p,k)=>{const q=M.place(p,f,k);closed(live,q.x,q.y+.003,q.z,q.a,p.id,true,0,q.side,q.t)}
  M.load.forEach((p,k)=>{if(p)parcel(p,k)});for(const c of M.chutes){for(const p of c.queue)parcel(p);put(lamps,c.x+.62,1.56,across(c.side,2.56),.06,.06,.06,c.queue.length>=room?(t%.8<.4?0xff3b21:0x3a0d08):!c.cage?0xffa21a:0x2dff7a)}
  for(const q of crew){
   const {m}=q,x=m.x0+(m.x-m.x0)*f,z=m.z0+(m.z-m.z0)*f,a=m.a0+wrap(m.a-m.a0)*f,box_=m.box;q.g.position.set(x,floorAt(x),z);q.g.rotation.y=a;q.busy=toward(q.busy,box_||m.cage||m.reach>.02?1:0,dt*5);q.pose.life=t+q.k*7+40;q.pose.loose=1-q.busy;q.pose.glance=1-.8*q.busy
   if(q.k>1){q.pose.bend=0;q.pose.grasp=!!m.cage;q.pose(0,-.41,1.06,.33,m.step,m.stride,0);if(m.cage){cage(pushed,live,x-Math.sin(a)*grip,z-Math.cos(a)*grip,a,m.cage.n,0,false,floorAt(x-Math.sin(a)*grip))}continue}
   const far=.40+(m.far-.40)*m.reach;q.pose.bend=Math.max(0,Math.min(1,(.95-m.y)*1.1))*m.reach;q.pose(0,-far,m.y,.17,m.step,m.stride,0);if(box_)closed(live,x-Math.sin(a)*far,m.y-.13,z-Math.cos(a)*far,a+PI/2,box_.id,true)
  }
  for(const q of moving)sent(q);if(Math.hypot(eye.x-px,eye.z-pz)<24)write()
 }
 const blocked=(x,z)=>crew.some(({m})=>Math.hypot(x-m.x,z-m.z)<.42||m.cage&&Math.hypot(x-m.x+Math.sin(m.a)*grip,z-m.z+Math.cos(m.a)*grip)<.62)||[...M.docks.flatMap(d=>d.places),...M.empties].some(p=>p.n!==null&&Math.abs(x-p.x)<.62&&Math.abs(z-p.z)<.58)||M.chutes.some(c=>c.cage&&Math.abs(x-c.x)<.58&&Math.abs(z-across(c.side,cageAt))<.62)
 return {sorter:M,view,show,blocked,panel:[px,pz-.15],at:[52,ring.z],live,still,frames,pushed,bodies,crew,bays}
}
