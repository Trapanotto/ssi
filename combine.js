// Orders from two stores in one carton. A pick station of the main hall begins the carton with articles from the Flexi. On
// its way to the packing lines it leaves the collecting line at crossX, runs overhead through the fire wall and comes down
// at the south end of the put-to-light wall. In wall 7 the pieces from the AutoStore wait for it. The packer behind the
// wall puts them in at F1 or F2 and closes the carton with a lid. From there on it is a parcel of packing line 5.
//
// The timetable of the hall says long before when a carton comes, so its other half is ordered in time. If there is no
// waiting place left, or no place in the wall, the carton stays on its normal way, and the pieces from the AutoStore leave
// in a parcel of their own: a partial delivery. Distances, speeds and handling times are assumptions for the demo.
import {crossX,crossOf,crossAt,speed,H,lanes,order} from './flow.js'
import {Transfer} from './transfer.js'
import {full,deckX,deckY,gap,wider,crossZ} from './packline.js'
import {tours} from './sorter.js'
import {fireWall,wallHatch} from './plan.js'
import {shutter} from './spur.js'
// Way of a carton: overhead to the lift, down, along the floor to F2 and F1, and on to the corner of the belt of line 5.
export const fromZ=27,upY=4.9,lowY=deckY,f1=87.52,f2=88.1,liftZ=f2,down=liftZ-fromZ,atF2=down+deckX-crossX,atF1=atF2+f2-f1,leave=atF1+f1-crossZ,joinS=full.corners[0]
// Cartons are still open here, so the belt climbs gently: about ten degrees.
export const climb=[1.2,8.6]
const soft=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
export const place=(s,y)=>s<down?[crossX,H+(upY-H)*Math.max(0,Math.min(1,(s-climb[0])/(climb[1]-climb[0]))),fromZ+s]:s<atF2?[crossX+s-down,y,liftZ]:[deckX,y,liftZ-(s-atF2)]
// Waiting places, the first one is F1. On the floor they reach to the lift, overhead only three wait in front of it. Nobody
// stops in the fire wall.
export const floor=[atF1,atF2,...Array.from({length:9},(_,k)=>atF2-.75*(k+1))],most=floor.length+1,above=.85
export const wallS=fireWall.z-fromZ
// Seconds ahead: the label reader in front of the outlet, and the order to the AutoStore.
export const notice=6,ahead=600,readX=crossX-notice*speed
// The lift goes down in six seconds and comes back a little faster.
export const drop=6,rise=4.5
// Lids lie in three piles on a shelf over the belt, within reach of whoever stands at F1. Hands hold them 'grip' above
// the base of the carton they belong to.
export const lidZ=[86.7,86.25,85.8],lidY=1.04,perPile=8,lidPitch=.053,standX=deckX+.64,grip=.30,lidBase=.2235
const total=tours.reduce((n,t)=>n+t.weight,0)
export function tourOf(o){let u=(Math.floor(o.n/8)*.6180339887%1+1)%1*total;for(const t of tours)if((u-=t.weight)<0)return t.k;return 0}
// The articles of the hall in a carton: its order and those before it.
export const partsOf=o=>Array.from({length:o.count},(_,k)=>k===o.count-1?o:order(o.i,o.first+k))

export class Combine{
 constructor(store,line,tick){
  this.store=store;this.line=line;this.tick=tick;this.time=NaN;this.cartons=[];this.lids=lidZ.length*perPile;this.age=0;this.gone=0
  // The two halves of an order find each other here: number of the carton, order in the wall. 'done' are those that have left.
  this.pairs=new Map();this.done=new Map();this.lift={y:upY,y0:upY,on:null,u:0}
  this.stats={come:0,joined:0,split:0,missed:0,back:0,wait:0,longest:0,most:0,pieces:0}
  this.transfer=new Transfer({lanes:Array.from({length:lanes},(_,i)=>i).filter(i=>[0,1,2,3].some(s=>crossOf(i,0,s)||crossOf(i,8,s))),passes:crossAt,takes:o=>crossOf(o.i,o.n,o.slot)})
 }
 // Once in every picture, as for the spur: t is the time of the hall, rest the part of the next step that has passed.
 feed(t,rest=0){
  const T=this.transfer,leap=!(t>=T.time&&t-T.time<=30);if(t<T.time)this.back(t)
  for(const o of T.step(t)){if(this.pairs.has(o.id))this.enter(o,t-o.due+this.tick-rest);else this.stats.missed++}
  if(leap)for(const [id,q] of this.pairs)if(!q.here&&q.due<=t){this.part(id,q);this.stats.missed++}
  for(const o of T.coming(ahead)){
   if(this.pairs.has(o.id))continue
   // Its parcel left before the clock was put back: this time the carton goes the other way.
   if(this.done.has(o.id)){T.refuse(o);continue}
   const w=this.store.half(o,leap?1-(o.due-t)/ahead:0);if(w)this.pairs.set(o.id,{due:o.due,order:w,here:false});else if(T.refuse(o))this.stats.split++
  }
  let n=this.cartons.length
  for(const o of T.coming(notice)){
   if(T.sure.has(o.id)){n++;continue}
   // Its twin from before the clock was put back is still being worked on.
   if(this.pairs.get(o.id).here){T.refuse(o);continue}
   if(n>=most&&T.refuse(o)){this.part(o.id,this.pairs.get(o.id));this.stats.split++;continue}
   T.accept(o);n++
  }
  this.stats.most=Math.max(this.stats.most,this.cartons.length)
  for(const [id,due] of this.done){if(due>t-7200)break;this.done.delete(id)}
 }
 // The order in the wall goes on alone.
 part(id,q){this.pairs.delete(id);if(q){q.order.both=null;q.order.alone=true}}
 back(t){
  // In the hall these cartons are still on their way. Those that somebody has worked on stay here.
  this.cartons=this.cartons.filter(c=>{if(c.due<=t||c.user||c.shut)return true;this.pairs.get(c.id).here=false;if(this.lift.on===c)this.lift.on=null;this.stats.back++;return false})
 }
 enter(o,late){
  const q=this.pairs.get(o.id);q.here=true
  const c={id:o.id,order:o.id,o,parts:partsOf(o),due:o.due,big:true,both:q.order,tour:tourOf(o),items:[],claim:null,weighed:0,shut:false,label:0,user:null,go:false,since:null,s:0,v:speed,y:upY},to=this.goal(this.cartons.length)
  const n=Math.floor(late/this.tick+1e-6);this.move(c,to,late-n*this.tick);c.s0=c.s-speed*this.tick;c.y0=c.y;for(let k=0;k<n;k++){c.s0=c.s;this.move(c,to,this.tick)}
  this.cartons.push(c);this.stats.come++
 }
 // As far as carton k may go: behind the one ahead, into the empty lift, out of it once it is down.
 goal(k){
  const c=this.cartons[k],L=this.lift,s=c?.s??0,p=this.cartons[k-1]
  if(s<=down&&!(c&&L.on===c&&L.u===1))return s===down||!L.on&&L.u===0&&!(p?.s<=down)?down:Math.min(down-above,p?.s<down?p.s-.75:Infinity)
  // Around the corner between F2 and F1 only one behind the other.
  return Math.min(floor[Math.min(k,floor.length-1)],!p?Infinity:s>=atF2?p.s-atF1+atF2:p.s>atF2+.42?atF2:Math.min(p.s,atF2)-.75)
 }
 // Open cartons start and stop gently. On the floor they are slow.
 move(c,to,dt){const d=to-c.s,top=c.s<down-1e-6?speed:.5;c.v=d<=0?0:Math.min(Math.max(top,c.v-1.2*dt),Math.sqrt(2.2*d),c.v+dt);c.s+=Math.min(Math.max(0,d),c.v*dt);if(d>0&&to-c.s<1e-4)c.s=to}
 lower(){
  const L=this.lift,dt=this.tick;L.y0=L.y;if(this.line.halt)return
  if(L.on?.s>down+.62)L.on=null
  if(!L.on){L.u=Math.max(0,L.u-dt/rise);if(L.u===0)L.on=this.cartons.find(c=>c.s===down)??null}
  else if(L.u<1)L.u=Math.min(1,L.u+dt/drop)
  L.y=upY+(lowY-upY)*soft(L.u);if(L.on)L.on.y=L.y
 }
 // Closed ones go on as soon as the corner of the belt is free, until then it is kept shut like for the packers. Whoever is
 // nearer than .66 when it shuts may already stand still there, see PackLine.belts: that is far enough.
 depart(){
  const c=this.cartons[0],L=this.line;if(!c?.shut||c.user||c.go||c.s!==atF1||L.halt)return
  L.gates.add(joinS);if(!L.parcels.some(q=>q.s>joinS-.655&&q.s<joinS+gap+2*wider))c.go=true
 }
 step(){
  if((this.lids===0||this.lids<8&&!this.seen())&&(this.age+=this.tick)>20){this.lids=lidZ.length*perPile;this.age=0}
  this.depart();this.lower()
  this.cartons.forEach((c,k)=>{c.s0=c.s;c.y0=c.y;if(this.lift.on===c)c.y0=this.lift.y0;if(this.line.halt&&c.s>=down)c.v=0;else this.move(c,c.go?leave:this.goal(k),this.tick);if(c.since===null&&c.v===0&&c.s>down+.7)c.since=this.store.time})
  const c=this.cartons[0],L=this.line;if(!c?.go||c.s<leave)return
  const k=L.parcels.findIndex(p=>p.s<joinS);this.cartons.shift();L.parcels.splice(k<0?L.parcels.length:k,0,Object.assign(c,{s:joinS,s0:joinS,v:0,go:false}));L.gates.delete(joinS)
  this.pairs.delete(c.id);this.done.set(c.id,c.due);this.gone++
 }
 seen(){const e=this.store.wall.eye;return !!e&&Math.hypot(e.x-deckX,e.z-lidZ[1])<30&&e.z>60}
 // ---- For the packer: a carton at F1 or F2 whose pieces are complete, and the two steps of the work.
 job(){return this.cartons.find((c,k)=>k<2&&!c.shut&&!c.user&&c.s===floor[k]&&!c.both.open&&!c.both.packer)??null}
 pileAt(){return lidZ[Math.floor((this.lids-1)/perPile)]}
 begin(c){const w=c.since===null?0:this.store.time-c.since;this.stats.wait+=w;this.stats.longest=Math.max(this.stats.longest,w)}
 end(c,items){c.items=items;const n=items.reduce((n,q)=>n+q.n,0);this.stats.joined++;this.stats.pieces+=n;return n}
 // Its carton stands at F1 or F2.
 waits(o){const k=this.cartons.findIndex(c=>c.both===o);return k>=0&&k<2&&this.cartons[k].s===floor[k]}
}

// ---- Drawing. The overhead belts and their transfer are laid in warehouse.js with all the other lines.
export function buildCombine(api){
 const {T,store,M,belt,bigs,tray,lid,box,tube,glow,group,sign,solid,shadow,range,round,cube,K,D,W,S,Y}=api,sides=[-1,1],PI=Math.PI,west=PI/2,grey=0x59636b,x=crossX,z=liftZ,blue='#2d6fb4'
 shutter(api,wallHatch,upY)
 sign('ZUR PUT-TO-LIGHT-WAND',x,wallHatch.y[1]+.95,fireWall.z-.172,1.9,.27,undefined,PI,'#274f78','#ffffff')
 // ---- Vertical conveyor, open to the east at the bottom. Behind the mesh nobody reaches the carriage.
 for(const [a,b] of [[-.535,0],[.535,.56],[-.535,-.44],[-.535,.44]])box(x+a,(upY+.5)/2,z+b,.084,upY+.5,.10,S)
 box(x+.535,(upY+.5)/2,z-.56,.084,upY+.5,.10,S);for(const e of sides)box(x,upY+.45,z+e*.5,1.15,.09,.09,S);for(const e of sides)box(x+e*.535,upY+.45,z,.09,.09,1.1,S)
 box(x-.30,upY+.62,z,.34,.26,.40,grey,undefined,0,round);tube(x+.02,upY+.62,z,.18,.30,.18,0x42617d,undefined,0,PI/2)
 for(const [a,b,w,d] of [[-.60,0,.02,1.16],[0,.60,1.2,.02],[0,-.60,1.2,.02]]){for(const h of [.10,1.2,2.3])box(x+a,h,z+b,w+.01,.035,d+.01,Y);for(let k=0;k<9;k++)box(x+a+(d<w?(k/8-.5)*w:0),1.2,z+b+(d<w?0:(k/8-.5)*d),.012,2.2,.012,Y)}
 for(const h of [1.35,2.3])box(x+.60,h,z,.03,.035,1.16,Y);for(let k=0;k<9;k++)box(x+.60,1.82,z+(k/8-.5)*1.16,.012,.95,.012,Y)
 solid(x,z,1.24,1.24);shadow(x,z,2,2);sign('SENKRECHTFÖRDERER',x-.625,1.72,z,1.0,.13,undefined,-PI/2,'#29323d','#ffffff');sign('SENKRECHTFÖRDERER',x,1.72,z+.625,1.0,.13,undefined,0,'#29323d','#ffffff')
 const car=group(x,lowY,z);box(0,-.075,0,.90,.09,.80,Y,car);box(-.46,.10,0,.05,.34,.30,D,car);for(let k=-3;k<=3;k++)tube(k*.124,-.028,0,.056,.72,.056,S,car,PI/2)
 // ---- Waiting places, the corner at F2, and F1 up to the belt of line 5.
 belt.run(false,z,x+.50,deckX-.35,lowY);belt.corner(deckX,z,lowY);belt.run(true,deckX,crossZ+.35,z-.35,lowY,{legs:false})
 for(const e of sides)box(deckX+e*.3,(lowY-.12)/2,z+.3,.05,lowY-.12,.05,S);box(deckX+.33,lowY+.06,z,.03,.10,.62,D);box(deckX,lowY+.06,z+.33,.62,.10,.03,D)
 solid((x+deckX)/2+.4,z,deckX-x-.5,.72);solid(deckX,(crossZ+z)/2+.35,.72,z-crossZ+.02);shadow((x+deckX)/2,z,deckX-x,1.7);shadow(deckX,87.7,1.7,1.6)
 // ---- Names of the places and the shelf with the lids. It stands behind the belt and reaches over it.
 for(const q of [87.52,88.5]){box(deckX-.46,1.06,q,.05,2.12,.05,grey);box(deckX-.46,.012,q,.14,.024,.14,D)}box(deckX-.46,2.04,87.85,.04,.30,1.34,grey)
 for(const [q,n] of [[f1,'F1'],[f2,'F2']]){sign(n,deckX-.435,2.09,q,.42,.17,undefined,west,blue,'#ffffff');glow(deckX-.434,1.93,q,.006,.035,.42,0x3f9cff)}sign('EIN PAKET AUS ZWEI LAGERN',deckX-.436,1.80,87.81,1.30,.12,undefined,west,'#ffffff','#1d3d5c');box(deckX-.455,1.80,87.81,.02,.14,1.32,grey)
 const front=lidZ[2]-.24,back=lidZ[0]+.24,l=back-front;for(const q of [front+.08,86.42]){box(deckX-.46,.62,q,.05,1.24,.05,grey);box(deckX-.46,.012,q,.14,.024,.14,D);box(deckX-.12,lidY-.045,q,.72,.045,.04,grey)}
 box(deckX-.02,lidY-.012,(front+back)/2,.60,.018,l,W);box(deckX-.31,lidY+.10,(front+back)/2,.015,.22,l,W);sign('DECKEL',deckX+.282,lidY-.035,86.25,.5,.07,undefined,west,blue,'#ffffff')
 // ---- What moves: open cartons, lids, and the pieces that have been put in. In the hall one sees the cartons overhead from
 // far away, also while the annex sleeps.
 const open=tray(24,new T.Sphere(new T.Vector3(-18.5,3,58),34)),lids=lid(perPile*3+1,new T.Sphere(new T.Vector3(-13.9,1.1,86.8),3)),slope=Math.atan2(upY-H,climb[1]-climb[0]),part=()=>Math.max(0,Math.min(1,store.real/M.tick))
 const at=c=>{const f=part(),s=c.s0+(c.s-c.s0)*f,[u,v,w]=place(s,c.y0+(c.y-c.y0)*f);return [u,v+.004,w,s>climb[0]&&s<climb[1]?-slope:0]}
 return {
  begin(){open.f.count=lids.f.count=0;for(const c of M.cartons)if(!c.shut){const [u,v,w,p]=at(c);open.put(u,v,w,west,-p)}},
  view(){
   const L=M.lift;car.position.y=L.y0+(L.y-L.y0)*part()
   for(let k=0;k<M.lids;k++)lids.put(deckX,lidY+k%perPile*lidPitch-lidBase,lidZ[Math.floor(k/perPile)],west)
   for(const c of M.cartons){
    const [u,v,w]=at(c);if(c.shut)bigs.live.put(c.o,u,v,w,west,0,0,0,false)
    // Around the articles from the Flexi, which lie in the middle.
    else belt.pieces(c.items).slice(0,12).forEach((t,k)=>belt.put(belt.loose,u+(k%2?-1:1)*.206,v+.072+Math.floor(k/6)*.105,w+[0,-.115,.115][(k>>1)%3],.10,.10,.108,t))
   }
  },
  lid:(u,v,w,a)=>lids.put(u,v,w,a),
  end(){open.f.instanceMatrix.needsUpdate=lids.f.instanceMatrix.needsUpdate=true},
  // The articles from the Flexi in the open cartons: 'show' gets each of them and its place, as in the hall.
  hold(show){for(const c of M.cartons)if(!c.shut){const [u,v,w,p]=at(c);for(const o of c.parts)show(o,[u,v,w,p])}},
  at,open:open.f,lids:lids.f
 }
}
