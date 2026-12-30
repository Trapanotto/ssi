// Behind the palletising robot: two chain transfers bring the pallets of both sides onto one line, a ring
// wraps them in film, a driverless stacker sorts them into six roller lanes. A lane belongs to one tour
// and holds 18 pallets, exactly what fits into a city trailer with 7.4 m of loading length, three abreast.
// When a lane is full the lorry docks at WA 16 and a person on a ride-on stacker loads it. The pallets come in the
// order of the stops, the last one first, so the first shop finds its pallets at the rear doors.
//
// The driverless stacker is the AMADEUS of the quality control (0.95 m wide). It would not fit beside the
// wall of a trailer with three pallets abreast, so loading is done with a truck of 0.78 m.
// Dimensions, speeds and times are assumptions for the demo.
import {base,colours,exitX,full,layer,lot,mid,names,plates,regions,share,shopOf,top,wayD,wood} from './totes.js'
import {merged,wrap} from './packline.js'
import {mobilePose} from './crew.js'
import {panes,tags} from './tags.js'
const PI=Math.PI
// ---- Site
export const crossX=23.25,wrapX=25.45,pickX=27.4,turnA=30.1,laneIn=34.35,laneOut=59.3,slot=1.32,turnB=62.7
export {full,regions}
export const laneZ=k=>91.15+1.7*k,dockZ=95,floorY=.09,reach=31.6
// Place in the trailer: rows of three, the first row at the front wall, the middle one last.
export const berth=i=>({x:87.2-1.215*Math.floor(i/3),z:dockZ+.815*[-1,1,0][i%3]})
// The pivot of a stacker is the axle of its load wheels, ahead of the middle of the load. Fork heights
// above the floor of the pallet: entering, touching, carrying.
export const ahead=.21,LOW=.088,TOUCH=.1035,HIGH=.22
export const height=1.22
const ease=u=>u*u*u*(u*(u*6-15)+10)

export class Tours{
 constructor(line){
  this.line=line;line.onward=this;this.time=0;this.number=0
  this.stats={wrapped:0,stored:0,loaded:0,lorries:0}
  this.lanes=Array.from({length:6},(_,k)=>({k,z:laneZ(k),tour:null,pallets:[],booked:0,fetched:false,state:'frei',since:0}))
  this.sides=line.sides.map(s=>({s,ready:null,moving:null}));this.start=null;this.wrapper={pallet:null,u:0,a:0,u0:0,a0:0,state:'Bereit'};this.ready=null;this.moving=[];this.turn=0
  this.dock={d:1,door:0,bridge:0,lane:null,loaded:[],state:'Tor geschlossen',sent:0}
  const car=(n,x,z,a)=>({n,x,z,a,y:0,lift:.2,held:null,pace:0,v:0,spin:0,key:'',now:null,steps:[],halt:false,state:'Bereit',x0:x,z0:z,a0:a,lift0:.2,y0:0})
  this.cars=[car(2,turnA,mid,-PI/2),car(0,turnB,laneZ(0),-PI/2)]
  this.fill([[0,full],...[1,2,3,0].map(t=>[t,line.coming(t)]).filter(q=>q[1])],5)
  this.lives=[this.crossing(),this.wrapping(),this.storing(this.cars[0]),this.shipping(),this.loading(this.cars[1])]
 }
 // Before the visitor comes: the first tour is being loaded, the other lanes hold what has come so far. They end
 // where the next pallet of the line goes on, so every lane is in the order of the stops from the start.
 fill(list,gone){
  const make=(tour,at,x,y,z)=>{const p=this.wrapped({id:'T'+(++this.number),tour,at,totes:[]});Object.assign(p,{x,y,z,x0:x,y0:y,z0:z});return p}
  list.forEach(([tour,n],k)=>{const l=this.lanes[k];l.tour=tour;l.state=n===full?'voll':'füllt';for(let i=0;i<n;i++){const p=make(tour,i,laneOut-slot*i,base,l.z);p.s=p.x;p.v=0;l.pallets.push(p)}})
  const l=this.lanes[0];l.state='lädt';this.dock={...this.dock,d:0,door:1,bridge:1,lane:l,state:'Verladung'}
  for(let i=0;i<gone;i++){const p=l.pallets.shift(),b=berth(i);Object.assign(p,{x:b.x,z:b.z,y:floorY,x0:b.x,z0:b.z,y0:floorY});this.dock.loaded.push(p)}
  l.pallets.forEach((p,i)=>{p.s=p.x=p.x0=laneOut-slot*i})
 }
 wrapped(p){p.film=height;p.sheet=1;p.wrapped=true;p.a=p.a0=0;return p}
 // ---- Time. 'dt' runs with the tote line, so its stop button stops all of this too.
 get dt(){return this.line.dt}
 *wait(s){for(let t=0;t<s-1e-9;t+=this.dt)yield}
 *over(s,f){for(let t=this.dt;t<s-1e-9;t+=this.dt){f(ease(t/s));yield}f(1);yield}
 *slide(p,x,z,v){const a=p.x,b=p.z,d=Math.hypot(x-a,z-b);yield* this.over(Math.max(.3,1.9*d/v*.9),u=>this.line.shift(p,a+(x-a)*u,b+(z-b)*u))}

 // ---- Both conveyors onto the axis, in turns.
 *crossing(){
  for(;;){
   let q=null;for(let i=0;i<2&&!q;i++){const c=this.sides[(this.turn+i)%2],p=c.s.exit[0];if(p&&p.s>=exitX-1e-6)q=c}
   if(!q||this.start){yield;continue}
   const p=q.s.exit.shift();this.turn=(this.sides.indexOf(q)+1)%2;p.y=p.y0=base;p.a=p.a0=0;p.film=0;p.sheet=0;this.start=p
   yield* this.slide(p,crossX,q.s.z,.45);yield* this.slide(p,crossX,mid,.45);p.there=true
  }
 }
 // ---- Ring wrapper: a sheet on top, up and down with the film, then the pallet gets its label.
 *wrapping(){
  const w=this.wrapper
  for(;;){
   const p=this.start;if(!p?.there){w.state='Bereit';yield;continue}
   w.pallet=p;w.state='Einlauf';yield* this.slide(p,wrapX,mid,.4);this.start=null
   w.state='Deckblatt';yield* this.over(2.4,u=>{p.sheet=u})
   w.state='Wickelt';const h=top-base+height
   yield* this.over(17,u=>{w.u=u*h;w.a+=this.dt*9*Math.min(1,8*u,8*(1-u)+.15);p.film=Math.max(p.film,u*height)})
   yield* this.over(9,u=>{w.u=(1-u)*h;w.a+=this.dt*9*Math.min(1,8*u+.15,8*(1-u))})
   for(const t of p.totes)this.line.totes.delete(t);this.line.stats.shipped++;p.totes=[];this.wrapped(p);this.stats.wrapped++
   w.state='Etikett';yield* this.wait(1.5);while(this.ready){w.state='Wartet auf Fahrzeug';yield}
   this.ready=p;p.there=false;w.pallet=null;w.state='Auslauf';yield* this.slide(p,pickX,mid,.4);p.there=true
  }
 }

 // ---- Lanes. The first pallet of a lane is the one furthest ahead.
 lane(tour){return this.lanes.find(l=>l.tour===tour&&l.state==='füllt'&&l.pallets.length+l.booked<full)||this.lanes.find(l=>l.state==='frei')}
 roll(){
  for(const l of this.lanes){
   this.line.run(l.pallets,.35,p=>p.hold||l.fetched&&l.pallets[0]===p?p.s:laneOut,slot);for(const p of l.pallets){p.x=p.s;p.z=l.z}
   if(l.state==='füllt'&&l.pallets.length===full&&!l.pallets.at(-1).hold){l.state='voll';l.since=this.time}
  }
 }

 // ---- Stackers. One movement after the other: along x, along z, turn on the spot, lift.
 *go(m,key,to,speed){
  const from=m[key],time=Math.max(.05,Math.abs(to-from)/speed*1.35);let t=0;if(Math.abs(to-from)<1e-6)return
  m.now=m.key=key
  while(t<time-1e-9){
   const stop=m.halt||key!=='lift'&&this.inWay(m,key,to);m.pace=Math.max(0,Math.min(1,m.pace+(stop?-2.4:1.6)*this.dt))
   m.state=m.halt?'Angehalten':stop?'Person erkannt':key==='lift'?'Hub':key==='a'?'Dreht':m.held?'Fahrt mit Palette':'Leerfahrt'
   const old=m[key];t+=this.dt*m.pace;m[key]=t>=time?to:from+(to-from)*ease(t/time);this.carry(m)
   const d=this.dt?(m[key]-old)/this.dt:0;m.spin=key==='a'?d:0;m.v=key==='x'?d*Math.sin(m.a):key==='z'?d*Math.cos(m.a):0;yield
  }
  m.now=null;m.v=m.spin=0
 }
 // The floor of the trailer lies 9 cm higher, the leveller is the ramp.
 carry(m){m.y=floorY*Math.max(0,Math.min(1,(m.x-77.6)/2.4));const p=m.held;if(p){p.x=m.x-Math.sin(m.a)*ahead;p.z=m.z-Math.cos(m.a)*ahead;p.y=m.y+m.lift-TOUCH;p.a=m.a-PI/2}}
 // Nobody is run over: the truck brakes for the visitor in its way. When it turns, its rear end sweeps 2.4 m around it.
 inWay(m,key,to){
  const e=this.line.eye;if(!e||e.away)return false
  const s=Math.sin(m.a),c=Math.cos(m.a),dx=e.x-m.x,dz=e.z-m.z,l=dx*s+dz*c,b=Math.abs(dx*c-dz*s);if(key==='a')return Math.hypot(dx,dz)<2.8
  return b<.9&&((key==='x'?(to-m.x)*s:(to-m.z)*c)>0?l>-1&&l<2.3:l<0&&l>-3.9)
 }
 // From one heading along x to another, over a way in z.
 *across(m,z,heading,speed){
  m.a=m.a0=Math.sin(m.a)>0?PI/2:-PI/2;const from=m.a,d=z-m.z
  if(Math.abs(d)>1e-6){const s=d>0?0:from>0?PI:-PI;yield* this.go(m,'a',s,.62);yield* this.go(m,'z',z,speed);yield* this.go(m,'a',s===0?heading:Math.sign(s)*(Math.sign(s)===Math.sign(heading)?PI/2:1.5*PI),.62)}
  else if(from!==heading)yield* this.go(m,'a',heading,.62)
  m.a=m.a0=heading;this.carry(m)
 }
 *storing(m){
  for(;;){
   const p=this.ready,l=p?.there&&this.lane(p.tour);if(!l){m.state=p?.there?'Wartet auf freie Bahn':'Bereit';yield;continue}
   if(l.state==='frei'){l.state='füllt';l.tour=p.tour}l.booked++
   yield* this.go(m,'lift',base+LOW,.24);yield* this.go(m,'x',pickX-ahead,.6);yield* this.go(m,'lift',base+TOUCH,.05);m.held=p;p.there=false;yield* this.go(m,'lift',base+HIGH,.10)
   yield* this.go(m,'x',turnA,.7);this.ready=null;yield* this.go(m,'lift',.26,.24);yield* this.across(m,l.z,PI/2,.9)
   yield* this.go(m,'lift',base+HIGH,.24);while(l.pallets.length&&l.pallets.at(-1).x<laneIn+slot){m.state='Wartet vor Bahn '+(l.k+1);yield}
   yield* this.go(m,'x',laneIn+ahead,.7);yield* this.go(m,'lift',base+TOUCH,.08)
   m.held=null;p.a=p.a0=0;p.s=p.x=laneIn;p.z=l.z;p.y=base;p.v=0;p.hold=true;l.pallets.push(p);l.booked--;this.stats.stored++
   yield* this.go(m,'lift',base+LOW,.05);yield* this.go(m,'x',turnA,.7);p.hold=false;yield* this.go(m,'lift',.2,.24);yield* this.across(m,mid,-PI/2,.9)
  }
 }

 // ---- Lorry, door and leveller of WA 16.
 *shipping(){
  const q=this.dock
  for(;;){
   if(q.lane){
    while(q.loaded.length<full||q.busy)yield
    q.state='Tor schliesst';yield* this.over(3,u=>{q.bridge=1-u});yield* this.over(5,u=>{q.door=1-u});q.state='Lastwagen fährt ab';yield* this.wait(2);yield* this.over(16,u=>{q.d=u;this.ride()})
    q.loaded=[];q.sent++;this.stats.lorries++;q.lane=null;q.state='Tor geschlossen';yield* this.wait(20)
   }
   const l=this.lanes.filter(l=>l.state==='voll').sort((a,b)=>a.since-b.since)[0];if(!l){yield;continue}
   l.state='lädt';q.state='Lastwagen dockt an';yield* this.over(18,u=>{q.d=1-u});q.state='Tor öffnet';yield* this.over(5,u=>{q.door=u});yield* this.over(3,u=>{q.bridge=u});q.state='Verladung';q.lane=l
  }
 }
 ride(){const q=this.dock;q.loaded.forEach((p,i)=>{p.x=berth(i).x+reach*q.d})}
 *loading(m){
  for(;;){
   const q=this.dock,l=q.lane,p=l?.pallets[0];if(q.state!=='Verladung'||q.loaded.length===full||!p||p.s<laneOut-1e-6){m.state='Bereit';yield;continue}
   const i=q.loaded.length,b=berth(i);q.busy=true
   yield* this.across(m,l.z,-PI/2,1.1);yield* this.go(m,'lift',base+LOW,.24);yield* this.go(m,'x',laneOut-ahead,.7);yield* this.go(m,'lift',base+TOUCH,.05);l.fetched=true;m.held=l.pallets.shift();yield* this.go(m,'lift',base+HIGH,.12)
   yield* this.go(m,'x',turnB,.8);l.fetched=false;yield* this.go(m,'lift',.24,.26);yield* this.across(m,b.z,PI/2,1.1)
   yield* this.go(m,'x',b.x+ahead,1.5);yield* this.go(m,'lift',TOUCH,.08);m.held=null;p.a=p.a0=0;p.x=b.x;p.z=b.z;p.y=floorY;q.loaded.push(p);this.stats.loaded++
   if(!l.pallets.length&&q.loaded.length===full){l.state='frei';l.tour=null}
   yield* this.go(m,'lift',LOW,.05);yield* this.go(m,'x',turnB,1.7);q.busy=false
  }
 }

 // Called by the tote line within each of its steps.
 step(){
  this.time+=this.dt;for(const p of this.pallets){p.x0=p.x;p.z0=p.z;p.y0=p.y;p.a0=p.a}for(const m of this.cars)for(const k of ['x','z','a','lift','y'])m[k+'0']=m[k]
  this.wrapper.u0=this.wrapper.u;this.wrapper.a0=this.wrapper.a
  if(this.dt<1e-9)return;this.roll();this.lives.forEach((l,k)=>{if(k!==1||!this.wrapper.fault)l.next()})
 }
 get pallets(){return [...new Set([this.start,this.wrapper.pallet,this.ready,...this.cars.map(m=>m.held),...this.lanes.flatMap(l=>l.pallets),...this.dock.loaded])].filter(Boolean)}
 get waiting(){return this.lanes.reduce((a,l)=>a+l.pallets.length,0)}
}

// Ride-on stacker with its driver. The empties at WE 20 use a second one (empties.js).
export function rideOn({box,tube,group,sign,shadow,round,cube,glass,employee,K,S,Y,red},who){
 const p=group(0,0,0),sides=[-1,1],dark=0x2b3137,grey=0x59636b,H=-.84
 box(0,.30,-1.42,.76,.44,.68,Y,p,0,round);box(0,.70,-1.40,.74,.40,.60,Y,p,0,round);box(0,.915,-1.40,.72,.04,.58,dark,p,0,round);box(0,1.02,-1.62,.56,.20,.16,dark,p,0,round)
 for(const s of sides){sign('EXV  16',s*.383,.66,-1.40,.34,.11,p,s*PI/2,'#2b3137','#f3f3f0');box(s*.355,.62,-2.00,.05,.90,.44,dark,p,0,round);tube(s*.355,1.08,-2.00,.045,.46,.045,Y,p,0,PI/2);box(s*.315,1.02,H-.10,.075,1.86,.13,dark,p);box(s*.25,1.03,H-.08,.05,1.82,.08,grey,p)}
 for(const y of [.18,1.92])box(0,y,H-.12,.68,.08,.08,dark,p);tube(0,.98,H-.16,.06,1.7,.06,S,p);for(const s of sides)tube(s*.08,1.1,H-.06,.014,1.5,.014,K,p);box(0,1.18,H-.17,.58,1.36,.006,0x8fa3ab,p,0,cube,glass)
 box(0,.13,-2.03,.66,.07,.52,dark,p,0,round);box(0,.17,-2.03,.58,.014,.44,K,p);tube(-.20,.12,-1.45,.24,.09,.24,K,p,PI/2);for(const s of sides)tube(s*.30,.075,-1.66,.15,.06,.15,K,p,PI/2)
 tube(0,1.13,-1.655,.035,.42,.035,K,p,PI/2);for(const s of sides)tube(s*.19,1.13,-1.655,.048,.11,.048,red,p,PI/2);box(0,1.10,-1.60,.16,.09,.12,dark,p,0,round);box(.20,1.16,-1.56,.15,.10,.02,K,p,0,round,undefined,.5);tube(-.26,1.13,-1.54,.05,.05,.05,red,p)
 const fork=group(0,0,0,p);box(0,.28,H-.03,.62,.36,.05,dark,fork);box(0,.62,H-.03,.60,.04,.03,dark,fork);for(const x of [-.28,-.1,.1,.28])box(x,.50,H-.03,.03,.24,.03,dark,fork)
 for(const s of sides){box(s*.21,.10,H-.005,.16,.24,.045,dark,fork);box(s*.21,-.018,H+.58,.16,.034,1.18,dark,fork);box(s*.21,.045,H+.37,.11,.034,.74,dark,p);tube(s*.21,.041,0,.08,.09,.08,0xb5642f,p,PI/2)}
 shadow(0,-1.5,1.3,1.7,p);shadow(0,-.2,.9,1.6,p)
 const beacon=group(.24,2.02,H-.12,p);tube(0,0,0,.08,.09,.08,0xff9a1e,beacon)
 const man=group(0,.175,-2.05,p);man.rotation.y=PI;return {p,fork,pose:mobilePose(employee(man,who,undefined,true),false),look:0,steer:0}
}

export function buildTours(api){
 const {T,scene,line:tote,belt,box,tube,glow,group,sign,solid,shadow,floorLine,fence,range,round,cube,paperMat,palletWood,texture,plane,finish,employee,rigs,K,D,W,S,Y,red}=api
 const M=new Tours(tote),sides=[-1,1],grey=0x59636b,rust=0xb0561a,rot='#b0561a',{put}=belt,css=c=>'#'+c.toString(16).padStart(6,'0')
 const from=laneIn-.68,to=laneOut+.68,zs=M.lanes.map(l=>l.z),z0=zs[0]-.55,z1=zs[5]+.55
 // ---- Conveyors behind the robot: chains across to the axis, rollers through the wrapper.
 const legs=(x,z,along)=>{for(const e of sides){const [a,b]=along?[x+e*.44,z]:[x,z+e*.44];box(a,(base-.17)/2,b,.06,base-.17,.06,grey);box(a,.012,b,.16,.024,.16,D)}}
 const rollers=(a,b,z,step,near)=>{for(const e of sides)box((a+b)/2,base-.09,z+e*.44,b-a,.16,.05,grey);range(near);for(let x=a+step/2;x<b;x+=step)tube(x,base-.037,z,.07,.84,.07,S,undefined,0,PI/2);range(300)}
 for(const s of sides){
  const z=mid+s*wayD,a=mid+s*.46,b=mid+s*(wayD-.46),c=(a+b)/2,l=Math.abs(b-a);rollers(exitX+.72,crossX+.66,z,.16,50);legs(crossX-.5,z);legs(crossX+.5,z)
  for(const e of [-.42,0,.42]){box(crossX+e,base-.07,c,.07,.12,l,grey);box(crossX+e,base-.005,c,.035,.012,l,K);for(const q of [z,mid])box(crossX+e,base-.005,q,.035,.014,.80,K)}
  for(const q of [a+s*.3,c,b-s*.3])legs(crossX,q,true);box(crossX+.71,base+.06,z,.05,.34,.90,Y);tube(crossX+.56,base-.10,c,.13,.30,.13,Y,undefined,PI/2)
 }
 rollers(crossX-.66,pickX+.62,mid,.16,50);for(const x of [crossX-.5,wrapX-1.4,wrapX+1.35,pickX-.3])legs(x,mid);box(crossX-.71,base+.06,mid,.05,.34,.90,Y)
 for(const e of sides)box(pickX+.65,base+.06,mid+e*.37,.05,.26,.10,Y);shadow((exitX+pickX)/2,mid,6.4,2);for(const s of sides)shadow(crossX,mid+s*2,2,4)
 solid(crossX,mid,1.4,2*wayD+1);solid((crossX+pickX)/2+.3,mid,pickX-crossX+.7,1)

 // ---- Ring wrapper: portal, ring with the film carriage, guarding on both sides.
 const ring=group(wrapX,1,mid),carriage=group(0,0,0,ring),hoop=(r,t,c,h)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,8,56),finish(new T.MeshStandardMaterial({color:c,roughness:.45})));o.rotation.x=PI/2;o.position.y=h;o.castShadow=o.receiveShadow=true;ring.add(o)}
 hoop(1.02,.045,rust,0);hoop(1.02,.03,S,.09)
 for(const e of sides)for(const f of sides){box(wrapX+e*1.18,1.45,mid+f*1.18,.11,2.9,.11,rust);box(wrapX+e*1.18,.015,mid+f*1.18,.28,.03,.28,D);box(e*1.12,.045,f*1.12,.20,.16,.20,D,ring);box(e*.93,.045,f*.93,.26,.05,.05,D,ring,0,undefined,undefined,0,e*f*PI/4)}
 for(const e of sides){box(wrapX,2.94,mid+e*1.18,2.47,.14,.12,rust);box(wrapX+e*1.18,2.94,mid,.12,.14,2.25,rust);tube(wrapX+e*1.06,1.45,mid+1.18,.03,2.8,.03,S)}
 box(wrapX-.3,3.08,mid,.7,.16,.5,D,undefined,0,round);tube(wrapX+.45,3.09,mid,.18,.5,.18,Y,undefined,0,PI/2)
 box(1.02,.02,0,.16,.10,.34,D,carriage,0,round);tube(.93,-.28,.05,.17,.52,.17,0xdfe9ec,carriage);tube(.93,-.28,.05,.05,.60,.05,K,carriage);tube(.86,-.28,-.12,.05,.52,.05,S,carriage)
 for(const f of sides){sign('FOLIENWICKLER',wrapX,2.62,mid+f*1.20,1.8,.24,undefined,f>0?0:PI,rot,'#ffffff');fence(wrapX,mid+f*1.62,3.0,2.2);for(const e of sides){box(wrapX+e*1.5,1.12,mid+f*1.62,.08,2.24,.08,Y);box(wrapX+e*1.5,.90,mid+f*.62,.05,1.2,.05,K);box(wrapX+e*1.5,.02,mid+f*.62,.16,.04,.16,D)}}
 // Label applicator at the exit and the control cabinet beside the guarding.
 box(wrapX+1.32,.95,mid-.92,.20,1.9,.16,grey);box(wrapX+1.32,1.25,mid-.72,.24,.30,.34,D,undefined,0,round);box(wrapX-.4,1.05,mid-1.95,1.0,2.1,.42,0xd9dddd);box(wrapX-.4,1.45,mid-2.165,.34,.24,.012,K);tube(wrapX-.05,1.4,mid-2.175,.07,.04,.07,red,undefined,0,PI/2);solid(wrapX-.4,mid-1.95,1.05,.5)
 solid(wrapX,mid,3.1,3.3);shadow(wrapX,mid,3.2,3.4)

 // ---- Tour lanes: driven rollers, end stops between the forks, posts, boards.
 for(const z of zs){
  rollers(from,to,z,.24,34);for(let x=from+.4;x<to;x+=2.55)legs(x,z);range(60);for(let x=from+.4;x<to-.5;x+=2.55)box(x+.6,base-.15,z,.9,.05,.30,D);range(300)
  box(to-.02,base+.05,z,.05,.18,.20,Y);for(const e of sides)box(from+.05,base+.03,z+e*.47,.5,.16,.05,Y,undefined,0,undefined,undefined,0,-e*.18)
  solid((from+to)/2,z,to-from+.1,1.0)
 }
 solid((from+to)/2,(z0+z1)/2,to-from-1.6,z1-z0);shadow((from+to)/2,(z0+z1)/2,to-from+.8,z1-z0+.8)
 const boards=M.lanes.map(()=>texture(384,128,()=>{}))
 for(const [x,f] of [[from-.12,-1],[to+.12,1]]){
  for(let k=0;k<=6;k++){const z=zs[0]-.85+k*1.7;box(x,1.6,z,.09,3.2,.09,k%6?grey:rust);box(x,.012,z,.22,.024,.22,D);tube(x+f*.16,.35,z,.14,.7,.14,Y);tube(x+f*.16,.52,z,.145,.09,.145,K)}
  box(x,3.24,(z0+z1)/2,.10,.12,z1-z0+.3,rust);box(x,3.72,(z0+z1)/2,.08,.56,5.4,rust,undefined,0,round);for(const e of sides)sign('TOURENPUFFER  ·  6 × 18 PALETTEN',x+e*.046,3.72,(z0+z1)/2,5.1,.36,undefined,e*PI/2,rot,'#ffffff')
  zs.forEach((z,k)=>{box(x,2.86,z,.06,.50,1.42,K);for(const e of sides)plane(boards[k],x+e*.034,2.86,z,1.36,.453,undefined,e*PI/2)})
 }
 // Marked ways of the vehicles, no foot traffic inside.
 floorLine(turnA+1.95,(z0+z1)/2,.10,z1-z0+2.2);for(const [a,b] of [[z0-1.1,mid-1.75],[mid+1.75,z1+.92]])floorLine(turnA-1.95,(a+b)/2,.10,b-a);for(const z of [zs[0]-1.6,zs[5]+1.42]){floorLine((turnA-1.95+from)/2,z,from-turnA+1.95,.10);floorLine((to+turnB+2.6)/2,z,turnB+2.6-to,.10)}
 floorLine(turnB+2.6,(z0+z1)/2,.10,z1-z0+2.2);for(const [x,z,a] of [[turnA,93.2,PI/2],[turnA,100.2,PI/2]])sign('⚠  FTF-FAHRWEG',x,.012,z,2.0,.26,undefined,a-PI/2,'transparent','#ffd400',-PI/2)
 for(const e of sides)floorLine((turnB+2.6+77)/2,dockZ+e*1.25,77-turnB-2.6,.10,W);sign('WA 16',74.6,.013,dockZ,1.6,.6,undefined,PI/2,'transparent','#ffffff',-PI/2)
 for(const [x,z,a,t] of [[31.95,101.35,-PI/2,'Achtung: fahrerloses Fahrzeug'],[66.2,101.35,-PI/2,'Achtung: Staplerverkehr']]){box(x,1.0,z,.06,2.0,.06,S);box(x,.012,z,.26,.024,.26,D);box(x,1.75,z+.05,.72,.42,.03,Y);sign('⚠',x,1.80,z+.068,.26,.24,undefined,0,'#ffd400','#15191f');sign(t,x,1.61,z+.068,.66,.08,undefined,0,'#ffd400','#15191f');solid(x,z,.2,.2)}

 // ---- Vehicles: the driverless stacker and the ride-on stacker with its driver.
 const robotCar=api.stackers([M.cars[0]]),truck=rideOn(api,6)

 // ---- WA 16: door, lorry, board.
 const parts=api.dockParts({box,tube,glow,group,rigs,range,round,K,D,S,Y,red}),door=parts.shutter(1,dockZ),move=parts.drive('E95',1,reach),gate=texture(512,256,()=>{})
 // Rear doors of the lorry, closed as soon as the door of the hall is down.
 const rear=parts.rear('E95')
 box(78.62,2.9,dockZ-3.35,.07,1.0,1.9,K);plane(gate,78.58,2.9,dockZ-3.35,1.84,.92,undefined,-PI/2)

 // ---- Stop button beside the wrapper.
 const [px,pz]=[27.6,mid+2.0];box(px,.62,pz-.06,.07,1.24,.07,S);box(px,.012,pz-.06,.28,.024,.28,D);box(px,1.16,pz+.02,.20,.26,.12,Y,undefined,0,round);tube(px,1.17,pz+.095,.075,.05,.075,red,undefined,0,PI/2);sign('FOLIENWICKLER',px,1.255,pz+.082,.17,.04,undefined,0,'#29323d','#ffffff');solid(px,pz,.4,.3)

 // ---- Pallets as instances: wood, wrapped load, film, labels.
 const ball=new T.Sphere(new T.Vector3(56,1.5,mid-1),40),fields=[],field=(...q)=>{const f=belt.field(...q);f.boundingSphere.copy(ball);fields.push(f);return f}
 const boardsGeo=merged(T,cube,(()=>{const p=[];for(const b of [-.35,0,.35])p.push([0,.0125,b,1.2,.025,.10],[0,.064,b,1.2,.02,.02]);for(const j of [-.527,0,.527]){p.push([j,.107,0,.145,.018,.8]);for(const b of [-.35,0,.35])p.push([j,.061,b,.145,.074,.10])}for(let j=-2;j<=2;j++)p.push([0,.130,j*.165,1.2,.026,.14]);return p})())
 const loadGeo=merged(T,cube,(()=>{const p=[];for(const e of sides)for(const f of sides)for(let k=0;k<4;k++)p.push([e*.30,k*layer+.145,f*.20,.565,.27,.365],[e*.30,k*layer+.285,f*.20,.590,.030,.390],[e*.30,k*layer+.17,f*.20,.577,.016,.377]);return p})())
 const streaks=texture(256,256,(u,w,h)=>{u.clearRect(0,0,w,h);u.fillStyle='rgba(255,255,255,.16)';u.fillRect(0,0,w,h);for(let i=0;i<46;i++){const y=(i*61)%h;u.strokeStyle=`rgba(255,255,255,${.10+.32*((i*37%19)/19)})`;u.lineWidth=1+(i*13%7);u.beginPath();u.moveTo(0,y);u.lineTo(w,y-14-(i%4)*5);u.stroke()}})
 const film=finish(new T.MeshStandardMaterial({map:streaks,transparent:true,depthWrite:false,roughness:.22,metalness:0}))
 const plastic=finish(new T.MeshStandardMaterial({roughness:.52})),woods=field(palletWood,140,true,boardsGeo),stacks=field(plastic,140,true,loadGeo),films=field(film,300,false)
 // What can be seen of the labels of 16 totes through the film, and one label for each of the 18 pallets of every
 // tour: store, stop, which pallet of the store it is.
 const outer=field(plates(api),140,false,panes(T,sides.flatMap(f=>sides.flatMap(e=>[0,1,2,3].map(k=>[e*.20,k*layer+.10,f*.593,.30,.10,f,0,0,1,1])))).rotateY(PI/2))
 const labels=field(tags(api,4*full,9,128,90,(u,k)=>{const t=Math.floor(k/full),q=lot(k%full);u.fillStyle=css(colours[t]);u.fillRect(0,0,128,14);u.fillStyle='#15191f';u.font='bold 25px Arial';u.fillText(names[shopOf(t,k%full)],6,39,116);u.font='bold 17px Arial';u.fillText('Stopp '+q.stop,6,59,72);u.textAlign='right';u.fillText(q.n+' / '+q.of,122,59);for(let i=0;i<30;i++)u.fillRect(7+i*3.9,66,i*7%5>2?2.6:1.3,17)}),560,false)
 // The 18 places of a lorry on a board, in the order of loading, one group for each stop.
 const row=(u,x,y,w,h,on,stops)=>{let i=0;share.forEach((n,g)=>{const from=x+g*w*.7+i*w;if(stops){u.fillStyle='#a9c4d2';u.font='bold 15px Arial';u.textAlign='center';u.fillText(String(5-g),from+n*w/2,y-4);u.textAlign='left'}for(let k=0;k<n;k++,i++){u.fillStyle=on(i)?'#ffffff':'#2f434e';u.fillRect(from+k*w,y,w-2.5,h)}})}
 let key='',gateKey=''
 function write(){
  const k=M.lanes.map(l=>l.tour+l.state+l.pallets.length).join();if(k!==key){key=k;M.lanes.forEach((l,i)=>{
   const id=l.tour+l.state+l.pallets.length,t=boards[i];if(t.shown===id)return;t.shown=id;const u=t.image.getContext('2d');u.fillStyle='#10202b';u.fillRect(0,0,384,128);u.fillStyle=l.tour===null?'#38464f':css(colours[l.tour]);u.fillRect(0,0,74,128)
   u.fillStyle=l.tour>=2?'#15191f':'#fff';u.textAlign='center';u.font='bold 74px Arial';u.fillText(String(i+1),37,90);u.textAlign='left';u.fillStyle='#fff';u.font='bold 38px Arial';u.fillText(l.tour===null?'frei':regions[l.tour],90,42);u.font='26px Arial';u.fillStyle={'voll':'#7dffa9','lädt':'#ffd24a','füllt':'#a9c4d2','frei':'#6f838f'}[l.state];u.fillText(l.pallets.length+' / 18   '+{'voll':'bereit','lädt':'Verladung','füllt':'füllt','frei':''}[l.state],90,74);if(l.tour!==null)row(u,90,103,13.6,17,i=>l.pallets.some(p=>p.at===i),true);t.needsUpdate=true})}
  const q=M.dock,g=q.state+q.loaded.length+(q.lane?.tour??'');if(g!==gateKey){gateKey=g;const u=gate.image.getContext('2d'),n=q.loaded[0]?.tour??q.lane?.tour;u.fillStyle='#10202b';u.fillRect(0,0,512,256);u.fillStyle=n==null?'#38464f':css(colours[n]);u.fillRect(0,0,512,62);u.fillStyle=n>=2?'#15191f':'#fff';u.font='bold 38px Arial';u.fillText('WA 16   '+(n==null?'':'Tour '+regions[n]),18,45);u.fillStyle='#fff';u.font='bold 56px Arial';u.fillText(q.loaded.length+' / 18',18,120);u.font='30px Arial';u.fillStyle='#a9c4d2';u.fillText('Paletten',205,118)
   if(n!=null){const i=Math.min(full-1,q.loaded.length);u.fillStyle='#fff';u.font='30px Arial';u.fillText('Stopp '+lot(i).stop,18,162);u.fillText(names[shopOf(n,i)],140,162);row(u,18,218,21,24,i=>i<q.loaded.length)}
   u.fillStyle='#ffd24a';u.font='30px Arial';u.fillText(q.state,18,202);gate.needsUpdate=true}
 }
 let awake=true
 function view(t,eye){
  const near=Math.abs(eye.x)>76||eye.z>52;if(near!==awake){awake=near;for(const f of [...fields,truck.p,robotCar.cars[0].p,ring])f.visible=near}
  door({door:M.dock.door,state:M.dock.door>.99?'open':''});move(M.dock.d);rear(M.dock.door<.01);if(!near)return
  const f=Math.max(0,Math.min(1,tote.real/tote.tick)),mix=(o,k)=>o[k+'0']+(o[k]-o[k+'0'])*f;for(const q of fields)q.count=0
  for(const p of M.pallets){
   const x=mix(p,'x'),y=mix(p,'y'),z=mix(p,'z'),a=(p.a0||0)+wrap((p.a||0)-(p.a0||0))*f,h=y+wood;put(woods,x,y,z,1,1,1,0xd9b182,a)
   if(p.wrapped){put(stacks,x,h,z,1,1,1,colours[p.tour],a);put(outer,x,h,z,1,1,1,shopOf(p.tour,p.at),a);const c=Math.cos(a),s=Math.sin(a);for(const e of sides){const k=p.tour*full+p.at;put(labels,x+s*e*.413+c*.30,h+.85,z+c*e*.413-s*.30,.297,.21,.003,k,a);put(labels,x+c*e*.613,h+.85,z-s*e*.613,.297,.21,.003,k,a+PI/2)}}
   if(p.film>.01)put(films,x,h+p.film/2-.03,z,1.215,p.film+.06,.815,0xffffff,a);if(p.sheet>.01)put(films,x-.6*(1-p.sheet),h+height+.012,z,1.22*p.sheet,.012,.82,0xffffff,a)
  }
  const w=M.wrapper,u=mix(w,'u'),a=mix(w,'a');ring.position.y=base+.12+u;carriage.rotation.y=a
  if(w.state==='Wickelt'){const c=Math.cos(a-.42),s=Math.sin(a-.42);put(films,wrapX+.72*c,base+u-.13,mid-.72*s,.42,.46,.004,0xffffff,a-1.15)}
  for(const q of fields)q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true
  const pos=m=>({...m,x:mix(m,'x'),y:mix(m,'y'),z:mix(m,'z'),a:mix(m,'a'),lift:mix(m,'lift')}),[auto,man]=M.cars
  robotCar.show({...robotCar.cars[0],m:pos(auto)},t,(x,z)=>x<from-.5&&(Math.abs(z-mid)>.9||x>pickX+1))
  {const m=pos(man),p=truck.p;p.position.set(m.x,m.y,m.z);p.rotation.y=m.a;truck.fork.position.y=m.lift;const want=m.v<-.05?2.0:m.key==='a'&&m.now?.7*Math.sign(m.spin||1):0;truck.look+=(want*.62-truck.look)*.06;truck.steer+=((m.key==='a'&&m.now?.5*Math.sign(m.spin||1):0)-truck.steer)*.08
   if(Math.hypot(eye.x-m.x,eye.z-m.z)<50){truck.pose.life=t;truck.pose(0,-.395,.955,.19,0,0,truck.look,truck.steer)}}
  if(Math.hypot(eye.x-56,eye.z-mid)<48)write()
 }
 view(0,{x:50,y:2,z:mid})
 const near=(m,x,z,r)=>{const s=Math.sin(m.a),c=Math.cos(m.a),dx=x-m.x,dz=z-m.z,l=dx*s+dz*c,b=Math.abs(dx*c-dz*s);return b<.48+r&&l>-2.35-r&&l<.6+r}
 return {tours:M,view,blocked:(x,z)=>M.cars.some(m=>near(m,x,z,.18)),panel:[px,pz+.12],at:[47,mid-1],wrapAt:[wrapX,mid],woods,stacks,films,labels,outer,truck}
}
