// Cube storage in the south annex: bins stand in stacks without aisles, robots drive on the
// grid above them, dig bins out and lower them to the ports. AutoStore is pure logic on a fixed
// clock of 50 ms and repeatable, buildAutoStore draws it. grundriss-anbau.svg shows the site.
//
// From published figures: cell 705 x 480 mm, 14 layers of 425 mm bins, travel 3.1 m/s, hoist
// 1.6 m/s, acceleration 0.8 m/s2 of the R5 plus 75 per cent for the B1. All other times,
// the energy use and the pick times are assumptions for the demo.
import {later} from './parcel.js'
import {PutWall,colours as colour,places,kept} from './putwall.js'
// In the last wall some places are kept for orders from two stores, see combine.js.
export const wallSlots=places-kept
export const nx=48,nz=40,layers=14,cell=[.705,.480],corner=[-7,66],binH=.425
export const robots=30,vmax=3.1,accel=1.4,hoist=1.6,hoistAccel=1.6,gripTime=.8,turnTime=.8,gapTime=.15
// Columns in front of the pick ports that belong to robots with a bin.
export const yard=10
export const TICK=.05,skus=4000,inbound=4,wave=900
// A robot covers the cell of its shaft and the one east of it. The last column carries no
// stacks: it is the overhang for the robots and holds the chargers.
export const at=(i,j)=>i+nx*j
export const centre=(i,j)=>[corner[0]+(i+.5)*cell[0],corner[1]+(j+.5)*cell[1]]
export const top=layers*binH
// A robot carries its bin above the rails and sets it down at a port on the height of a table.
export const carry=top+.10,deskH=.74
const depth=level=>carry-level*binH
// Where the person at a place for goods in stands.
const fillZ=corner[1]+nz*cell[1]+1.42
// Every port has one shaft for arriving and one for leaving bins, and three places: bin
// lowered, bin at the person, bin ready for collection.
export const portPlan=[
 {id:'P1',kind:'pick',into:[0,2],out:[0,4]},{id:'P2',kind:'pick',into:[0,8],out:[0,10]},
 {id:'P3',kind:'pick',into:[0,14],out:[0,16]},{id:'P4',kind:'pick',into:[0,20],out:[0,22]},
 {id:'P5',kind:'pick',into:[0,26],out:[0,28]},{id:'P6',kind:'pick',into:[0,32],out:[0,34]},
 {id:'E1',kind:'fill',into:[23,39],out:[25,39],helps:'P5'},{id:'E2',kind:'fill',into:[31,39],out:[33,39],helps:'P2'}]
// Which ports are staffed first: this way the ways along the put wall stay short. Four are enough on a normal day. The
// people for the fifth and the sixth come from goods in, which rests for so long.
export const staffing=['P3','P6','P1','P4','P5','P2'],usual=4
export const chargers=[28,30,32,34,36,38].map(j=>[46,j])

// Seconds for a run from rest to rest, and the distance covered after t seconds.
export function runTime(d,v=vmax,a=accel){return d>=v*v/a?d/v+v/a:2*Math.sqrt(d/a)}
export function runAt(d,t,v=vmax,a=accel){
 const T=runTime(d,v,a);if(t<=0)return 0;if(t>=T)return d
 const s=Math.min(v/a,T/2);if(t<s)return a*t*t/2
 return t>T-s?d-a*(T-t)**2/2:a*s*s/2+a*s*(t-s)
}
// Seconds until a distance is covered.
export function timeAt(d,s,v=vmax,a=accel){
 const T=runTime(d,v,a),t=Math.min(v/a,T/2),near=a*t*t/2
 return s<=0?0:s>=d?T:s<near?Math.sqrt(2*s/a):s>d-near?T-Math.sqrt(2*(d-s)/a):t+(s-near)/(a*t)
}

const PI=Math.PI,sides=[-1,1],smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
const hash=n=>{const s=Math.sin(n*91.7+5.3)*24634.6345;return s-Math.floor(s)}

export class AutoStore{
 // lines: order lines per hour, released in waves of a quarter of an hour, one for each tour.
 // Infinity keeps the put wall full. staff: ports with somebody at the start.
 constructor({lines=640,seed=20261,fleet=robots,staff=usual}={}){
  this.seed=seed;this.lines=lines;this.time=0;this.rest=0;this.real=0;this.clock=0;this.pace=1;this.halt=false
  this.stats={delivered:0,filled:0,stored:0,digs:0,orders:0,units:0,decanted:0,asides:0,charges:0,wait:0,lead:0}
  const n=nx*nz
  this.book=Array.from({length:n},()=>[]);this.lock=new Int16Array(n).fill(-1);this.pending=new Uint8Array(n)
  this.closed=new Uint8Array(n);for(let j=0;j<nz;j++)this.closed[at(nx-1,j)]=1
  for(const p of portPlan)for(const [i,j] of [p.into,p.out])this.closed[at(i,j)]=2
  for(const [i,j] of chargers)this.closed[at(i,j)]=3
  // No stacks where a robot would stand in the way of a shaft or a charger, or wait for it.
  for(const [i,j] of [...portPlan.flatMap(p=>[p.into,p.out]),...chargers])for(const k of [i-1,i+1])if(k>=0&&!this.closed[at(k,j)])this.closed[at(k,j)]=4
  this.stacks=Array.from({length:n},()=>[])
  this.fill()
  this.ports=portPlan.map(p=>({...p,open:p.kind==='fill'||staffing.indexOf(p.id)<staff,on:false,arrived:null,work:null,done:null,left:0,shift:[0,0],enter:null,leave:null,line:[],pickup:[],tasks:[],served:0,busy:0}))
  this.orders=[];this.waiting=[];this.number=0;this.due=0;this.late=0;this.nextWave=0;this.refills=[];this.look=0
  const [picks,fills]=['pick','fill'].map(k=>this.ports.filter(p=>p.kind===k));for(const p of picks)p.z=(centre(...p.into)[1]+centre(...p.out)[1])/2;for(const p of fills)Object.assign(p,{x:(centre(...p.into)[0]+centre(...p.out)[0])/2,z:fillZ})
  this.wall=new PutWall(this,picks,fills,TICK)
  if(lines!==Infinity)this.begin()
  this.robots=Array.from({length:fleet},(_,id)=>{
   const i=4+(id%6)*7,j=3+Math.floor(id/6)*Math.min(8,Math.floor(36/Math.max(1,Math.ceil(fleet/6)-1))),[x,z]=centre(i,j)
   const r={id,i,j,x,z,x0:x,z0:z,hook0:0,hook:0,bin:null,phase:'Bereit',job:null,battery:.32+.68*this.rand(),axis:0,still:true,shove:false,fault:false,metres:0,cycles:0}
   this.hold(i,j,id);r.life=this.live(r);return r
  })
 }
 rand(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}

 // ---- Stock
 fill(){
  this.bins=[];this.skus=Array.from({length:skus},(_,id)=>({id,bins:new Set(),free:0,coming:false}));this.empty=new Set()
  const cells=[];for(let c=0;c<nx*nz;c++)if(!this.closed[c])cells.push(c)
  let k=0
  for(const c of cells)for(let h=8+Math.floor(this.rand()*5);h>0;h--){
   const b={id:this.bins.length,sku:null,qty:0,taken:0,cell:c,task:null};this.bins.push(b);this.stacks[c].push(b)
   // Each article gets two bins, the fast movers share the rest. One bin in eight is empty.
   if(k<2*skus&&this.rand()<.7)this.load(b,this.skus[k++%skus],8+Math.floor(this.rand()*30))
   else if(this.rand()<.12)this.empty.add(b)
   else this.load(b,this.skus[this.popular()],8+Math.floor(this.rand()*30))
  }
  this.capacity=cells.length*layers
  // The shift starts with articles that are used up to different degrees.
  for(const s of this.skus)s.target=s.free+Math.floor(this.rand()*27)
 }
 popular(){return Math.floor(skus*this.rand()**3)}
 load(b,s,n){b.sku=s;b.qty=n;s.bins.add(b);s.free+=n;this.empty.delete(b)}
 level(b){return this.stacks[b.cell].indexOf(b)}
 // Bins to move before this one is free.
 above(b){return this.stacks[b.cell].length-1-this.level(b)}

 // ---- Orders. A line is a number of pieces of one article for one place in the put wall.
 order(both=null){
  const slot=this.wall.place(!!both);if(slot===null)return null
  const o={id:'AS-'+String(++this.number).padStart(5,'0'),start:this.time,slot,lines:[],items:[],open:0,clear:Infinity,packer:null,both}
  const n=1+Math.floor(this.rand()*(both?3:4))
  for(let k=0;k<n;k++)for(let trial=0;trial<20;trial++){
   const s=this.skus[this.popular()],qty=1+Math.floor(this.rand()**2*3)
   if(s.free<qty||o.lines.some(l=>l.sku===s))continue
   s.free-=qty;const l={order:o,sku:s,qty,left:qty};o.lines.push(l);o.open+=qty;this.waiting.push(l);this.refill(s);break
  }
  if(!o.lines.length)return null
  this.orders.push(o);return o
 }
 // The part of an order from two stores that lies here, for the carton 'both' of the hall. It has a date, so it goes first.
 // After a leap in time, 'gone' is the share of its time that has passed already.
 half(both,gone=0){
  const o=this.order(both.id);if(!o)return null
  o.start-=600*gone;this.due--;if(gone)for(const l of o.lines)if(gone>.6||this.rand()<gone){l.left=0;l.sku.free+=l.qty;this.wall.begin(o,l)}
  this.waiting=this.waiting.filter(l=>l.left>0);const first=this.waiting.filter(l=>l.order.both);this.waiting=[...first,...this.waiting.filter(l=>!l.order.both)];return o
 }
 // Orders a packer could take out of the wall now. One from two stores waits there until its carton stands at F1 or F2.
 get ready(){return this.orders.filter(o=>!o.open&&!o.packer&&(!o.both||this.wall.combine.waits(o)))}
 // Places taken by orders from this store alone.
 get single(){return this.orders.reduce((n,o)=>n+(!o.both),0)}
 // The shift is taken over in the middle of a wave: about half of the lines are in their places.
 begin(){
  for(let k=0;k<96;k++)this.order()
  for(const o of this.orders){
   o.start=-wave*.5
   for(const l of o.lines.slice(1))if(this.rand()<.8){l.left=0;l.sku.free+=l.qty;this.wall.begin(o,l)}
  }
  this.waiting=this.waiting.filter(l=>l.left>0);this.nextWave=wave*.6
 }
 // One bin's worth below the starting level calls for a new filling.
 refill(s){if(s.free<=s.target-27&&!s.coming){s.coming=true;this.refills.push(s)}}
 supply(){
  if(this.lines===Infinity)this.due=20
  else if(this.time>=this.nextWave){this.nextWave+=wave;this.due+=Math.round(this.lines/2.5*wave/3600*(.9+.2*this.rand()))}
  for(let k=0;k<20&&this.due>0&&this.single<wallSlots&&this.wall.room;k++){this.order();this.due--}
  // Only with a full wall orders really have to wait.
  this.late=this.due>0&&(this.single>=wallSlots||!this.wall.room)?this.due:0
 }
 // The next bin for a port, for orders in the wall in front of it. Lines for the same article
 // travel together.
 assign(p){
  if(p.kind==='fill'){
   const s=this.refills[0];if(!s)return
   const b=this.cheapest([...this.empty].filter(b=>!b.task&&b.cell!==null),p);if(!b)return
   this.refills.shift();this.empty.delete(b);b.sku=s;s.bins.add(b);b.task={bin:b,port:p,lines:[],robot:null};p.tasks.push(b.task);return
  }
  for(const l of this.waiting){
   if(!this.wall.serves(p,l.order.slot))continue
   const b=this.cheapest([...l.sku.bins].filter(b=>!b.task&&b.cell!==null&&b.qty>0),p);if(!b)continue
   const t={bin:b,port:p,lines:[],robot:null};b.task=t;p.tasks.push(t);this.join(t);return
  }
 }
 // A port that closes gives back what no robot has set out for.
 release(p){
  for(const t of p.tasks.filter(t=>!t.robot)){
   const b=t.bin;b.task=null;p.tasks.splice(p.tasks.indexOf(t),1)
   if(p.kind==='fill'){this.refills.unshift(b.sku);b.sku.bins.delete(b);b.sku=null;this.empty.add(b)}
   for(const {line:l,n} of t.lines){b.taken-=n;if(!l.left)this.waiting.unshift(l);l.left+=n}
  }
 }
 join(t){
  const b=t.bin
  for(const l of this.waiting)if(l.sku===b.sku&&b.qty>b.taken&&t.lines.length<6&&this.wall.serves(t.port,l.order.slot)){const n=Math.min(l.left,b.qty-b.taken);l.left-=n;b.taken+=n;t.lines.push({line:l,n})}
  this.waiting=this.waiting.filter(l=>l.left>0)
 }
 cheapest(list,p){
  let best=null,low=Infinity
  for(const b of list){
   const i=b.cell%nx,j=Math.floor(b.cell/nx),v=this.above(b)*14+(this.lock[b.cell]>=0?40:0)+(Math.abs(i-p.into[0])*cell[0]+Math.abs(j-p.into[1])*cell[1])/2
   if(v<low){low=v;best=b}
  }
  return best
 }

 // ---- Ports
 run(p,dt){
  // Roller track between the three places, two seconds each.
  if(p.arrived&&!p.work){p.shift[0]+=dt;if(p.shift[0]>=2){p.shift[0]=0;p.work=p.arrived;p.arrived=null;const t=p.work.task;if(p.kind==='pick')this.join(t);else t.n=18+Math.floor(this.rand()*20);p.left=p.kind==='pick'?2.2+1.6*t.lines.length:14}}
  if(!p.work)return
  if(p.left>0){
   // The person is still on the way back from the put wall.
   if(!this.wall.ready(p))return
   p.left-=dt;p.busy+=dt;if(p.left>0)return
   const b=p.work,t=b.task
   if(p.kind==='fill'){const {n}=t;b.qty=n;b.sku.free+=n;b.sku.coming=false;this.refill(b.sku);this.stats.decanted+=n;this.stats.filled++}
   else{for(const {n} of t.lines){b.qty-=n;b.taken-=n;this.stats.units+=n}this.wall.take(p,t.lines)}
   if(!b.qty){b.sku.bins.delete(b);this.refill(b.sku);b.sku=null}
   p.served++;p.tasks.splice(p.tasks.indexOf(t),1);b.task=null
  }
  if(!p.done){p.shift[1]+=dt;if(p.shift[1]>=2){p.shift[1]=0;p.done=p.work;p.work=null}}
 }

 // ---- Grid traffic. The motion of a run is known before it starts, so a robot books every
 // cell for the seconds it needs it. A resting robot books its two cells without an end.
 // Two bookings never overlap, therefore two robots can never meet.
 hold(i,j,id){for(const c of [at(i,j),at(i+1,j)])this.book[c].push({id,a:0,b:Infinity})}
 // Nobody rests here or is on the way to rest here or pass.
 free(i,j,id){return i>=0&&j>=0&&i<=nx-2&&j<nz&&[at(i,j),at(i+1,j)].every(c=>this.book[c].every(q=>q.id===id||q.b<=this.time))}
 // Legs with their times, and when each cell is taken and given back.
 // Null as soon as one of the cells is booked by somebody else.
 timetable(r,corners,delay){
  const legs=[],I=[],J=[],A=[],B=[];let [i,j]=corners[0],t=this.time+delay,axis=r.axis,n=1
  I[0]=i;J[0]=j;A[0]=this.time;B[0]=t
  for(const [a,b] of corners.slice(1)){
   if(a===i&&b===j)continue
   const turn=a!==i?0:1,many=Math.abs(turn?b-j:a-i),sign=Math.sign(turn?b-j:a-i),d=many*cell[turn],T=runTime(d)
   if(turn!==axis){t+=turnTime;axis=turn}
   B[n-1]=t;legs.push({t,T,d,axis,sign,i,j})
   for(let k=1;k<=many;k++,n++){if(turn)j+=sign;else i+=sign;I[n]=i;J[n]=j;A[n]=B[n]=t+timeAt(d,k*cell[turn])}
   t+=T
  }
  // On the way from one position to the next both are taken.
  const from=k=>k?B[k-1]:this.time,to=k=>k<n-1?A[k+1]:Infinity
  for(let k=0;k<n;k++)for(let e=0;e<2;e++)if(!this.vacant(at(I[k]+e,J[k]),r.id,from(k),to(k)))return null
  const cells=new Map()
  for(let k=0;k<n;k++)for(let e=0;e<2;e++){const c=at(I[k]+e,J[k]),q=cells.get(c);if(q){q.a=Math.min(q.a,from(k));q.b=Math.max(q.b,to(k))}else cells.set(c,{id:r.id,a:from(k),b:to(k)})}
  // Who comes past a cell twice keeps it in between.
  for(const [c,q] of cells)if(!this.vacant(c,r.id,q.a,q.b))return null
  return {legs,cells,end:t,goal:[i,j]}
 }
 vacant(c,id,a,b){for(const o of this.book[c])if(o.id!==id&&o.a<b+gapTime&&a<o.b+gapTime)return false;return true}
 arrival(r,corners,delay){
  let [i,j]=corners[0],t=this.time+delay,axis=r.axis
  for(const [a,b] of corners.slice(1)){
   if(a===i&&b===j)continue
   const turn=a!==i?0:1;if(turn!==axis){t+=turnTime;axis=turn}
   t+=runTime(Math.abs(turn?b-j:a-i)*cell[turn]);i=a;j=b
  }
  return t
 }
 // The quickest of some routes with up to three legs, if need be with a later start.
 route(r,i,j){
  if(!this.free(i,j,r.id))return null
  const s=[r.i,r.j],g=[i,j],list=[[s,[i,r.j],g],[s,[r.i,j],g]],columns=new Set(),rows=new Set()
  for(const k of [-7,-3,3,7]){for(const c of [r.i+k,i+k])columns.add(c);for(const c of [r.j+k,j+k])rows.add(c)}
  columns.add((r.i+i)>>1);rows.add((r.j+j)>>1)
  for(const c of columns)if(c>=0&&c<=nx-2)list.push([s,[c,r.j],[c,j],g])
  for(const c of rows)if(c>=0&&c<nz)list.push([s,[r.i,c],[i,c],g])
  // The time of arrival is quickly said. Which cells are taken when is worked out for one after the other, until one is clear.
  const plans=[];for(const way of list)for(const delay of [0,1.2,2.8])plans.push({way,delay,end:this.arrival(r,way,delay)})
  for(const {way,delay} of plans.sort((a,b)=>a.end-b.end)){const p=this.timetable(r,way,delay);if(p)return p}
  return null
 }

 // ---- Robots. Every yield is one tick of the clock.
 *pause(s){for(let t=0;t<s;t+=TICK)yield}
 *drive(r,plan){
  for(const c of [at(r.i,r.j),at(r.i+1,r.j)])this.book[c]=this.book[c].filter(q=>q.id!==r.id)
  for(const [c,q] of plan.cells){this.book[c]=this.book[c].filter(o=>o.b>this.time);this.book[c].push(q)}
  r.still=false
  for(const l of plan.legs){
   const [x,z]=centre(l.i,l.j)
   while(this.time<l.t+l.T){
    const s=runAt(l.d,this.time-l.t);if(s>0)r.axis=l.axis
    if(l.axis)r.z=z+l.sign*s;else r.x=x+l.sign*s
    r.battery-=TICK*5e-5;yield
   }
   r.metres+=l.d;if(l.axis)r.z=z+l.sign*l.d;else r.x=x+l.sign*l.d
  }
  [r.i,r.j]=plan.goal;[r.x,r.z]=centre(r.i,r.j);r.still=true;yield
 }
 *go(r,i,j,phase){
  r.phase=phase;let waited=0
  while(r.i!==i||r.j!==j){
   const way=this.route(r,i,j)
   if(way){yield* this.drive(r,way);continue}
   // Somebody who only waits there makes room. Two robots that want to swap both step aside.
   for(const c of [at(i,j),at(i+1,j)])for(const o of this.book[c]){const q=this.robots[o.id];if(o.b===Infinity&&q!==r&&q.still)q.shove=true}
   yield* this.pause(.2);waited+=.2;this.stats.wait+=.2
   // Robots without a job can shut it in where they stand: those around it make room too.
   if(waited>5)for(const q of this.robots)if(!q.job&&q.still&&Math.abs(q.i-r.i)<6&&Math.abs(q.j-r.j)<5)q.shove=true
   if(r.shove&&waited>1||waited>5){yield* this.aside(r);waited=0}
  }
  r.shove=false
 }
 // A short move out of the way.
 *aside(r){
  r.shove=false
  for(let k=0;k<14;k++){
   const w=3+k/2,i=Math.round(r.i+(this.rand()*2-1)*w),j=Math.round(r.j+(this.rand()*2-1)*w)
   if(Math.abs(i-r.i)<2&&i-r.i+j-r.j===0||!this.free(i,j,r.id)||this.closed[at(i,j)]||i<3||j>nz-3)continue
   const way=this.route(r,i,j);if(!way)continue
   this.stats.asides++;yield* this.drive(r,way);return
  }
 }
 // Without a job nobody stands in front of the ports: there the others queue.
 *park(r){
  for(let k=0;k<12;k++){
   const i=yard+Math.floor(this.rand()*16),j=Math.max(2,Math.min(nz-5,Math.round(r.j+(this.rand()*2-1)*(5+k))))
   if(!this.free(i,j,r.id)||this.closed[at(i,j)]||this.lock[at(i,j)]>=0||this.lock[at(i+1,j)]>=0)continue
   const way=this.route(r,i,j);if(way){yield* this.drive(r,way);return}
  }
 }
 *lower(r,d,act){
  const T=runTime(d,hoist,hoistAccel);r.still=false
  for(let t=TICK;t<T;t+=TICK){r.hook=runAt(d,t,hoist,hoistAccel);yield}
  r.hook=d;yield* this.pause(gripTime);act();r.battery-=3e-4
  for(let t=TICK;t<T;t+=TICK){r.hook=d-runAt(d,t,hoist,hoistAccel);yield}
  r.hook=0;r.still=true;yield
 }
 *lift(r,phase){
  r.phase=phase;const c=at(r.i,r.j),s=this.stacks[c]
  yield* this.lower(r,depth(s.length-1),()=>{r.bin=s.pop();r.bin.cell=null})
 }
 *drop(r,phase){
  r.phase=phase;const c=at(r.i,r.j),s=this.stacks[c]
  yield* this.lower(r,depth(s.length),()=>{r.bin.cell=c;s.push(r.bin);r.bin=null;this.pending[c]--})
 }
 // A stack with room, close by and without bins that somebody waits for.
 spot(i,j,reach){
  let best=null,low=Infinity
  for(let k=0;k<60;k++){
   const w=reach+k/6,a=Math.round(i+(this.rand()*2-1)*w),b=Math.round(j+(this.rand()*2-1)*w*1.4)
   if(a<0||b<0||a>nx-2||b>=nz)continue
   const c=at(a,b),h=this.stacks[c].length+this.pending[c];if(this.closed[c]||this.lock[c]>=0||h>=layers)continue
   const v=(Math.abs(a-i)*cell[0]+Math.abs(b-j)*cell[1])+(layers-h)*.25+(this.stacks[c].some(q=>q.task)?9:0)+(this.book[c].length?3:0)
   if(v<low){low=v;best=[a,b]}
  }
  if(best)this.pending[at(...best)]++
  return best
 }
 *place(r,reach,phase){
  let s;while(!(s=this.spot(r.i,r.j,reach))){reach+=4;yield* this.pause(.5)}
  yield* this.go(r,...s,phase);yield* this.drop(r,phase)
 }
 // Dig a bin out and carry it to its port.
 *bring(r,t){
  const b=t.bin;let c
  for(;;){c=b.cell;if(c!==null&&this.lock[c]<0)break;r.phase='Wartet auf Stapel';if(r.shove)yield* this.aside(r);yield* this.pause(.3)}
  this.lock[c]=r.id;const i=c%nx,j=Math.floor(c/nx)
  yield* this.go(r,i,j,'Fahrt zum Stapel')
  while(this.stacks[c].at(-1)!==b){yield* this.lift(r,'Gräbt');this.stats.digs++;yield* this.place(r,3,'Stapelt um');yield* this.go(r,i,j,'Zurück zum Stapel')}
  yield* this.lift(r,'Hebt Behälter');this.lock[c]=-1
  const p=t.port;p.line.push(r)
  // Wait beside the port until it is this robot's turn.
  while(p.enter||p.line[0]!==r){
   yield* this.queue(r,p,p.into)
  }
  p.enter=r;p.line.shift();yield* this.go(r,...p.into,'Fahrt zum Port')
  r.phase='Wartet am Port';while(p.arrived)yield
  r.phase='Senkt zum Port';yield* this.lower(r,carry-deskH,()=>{p.arrived=r.bin;r.bin=null;this.stats.delivered++});p.enter=null
 }
 *queue(r,p,[i,j]){
  if(Math.abs(r.i-i)+Math.abs(r.j-j)*.7>6){const s=this.berth(r,p,i,j);if(s){r.phase='Fahrt zum Port';const w=this.route(r,...s);if(w)yield* this.drive(r,w)}}
  r.phase='Wartet am Port';if(r.shove)yield* this.aside(r);yield* this.pause(.15)
 }
 berth(r,p,i,j){
  const side=p.kind==='pick'
  for(let k=0;k<20;k++){
   const a=side?2+Math.floor(this.rand()*4):i-3+Math.floor(this.rand()*7),b=side?j-2+Math.floor(this.rand()*5):nz-2-Math.floor(this.rand()*4)
   if(this.free(a,b,r.id)&&this.lock[at(a,b)]<0&&this.lock[at(a+1,b)]<0)return [a,b]
  }
  return null
 }
 // Take a finished bin from a port back into the grid.
 *collect(r,p){
  while(p.leave||p.pickup[0]!==r)yield* this.queue(r,p,p.out)
  p.leave=r;yield* this.go(r,...p.out,'Fahrt zur Abholung')
  r.phase='Wartet auf Behälter';while(!p.done)yield
  r.phase='Holt vom Port';yield* this.lower(r,carry-deskH,()=>{r.bin=p.done;p.done=null});p.leave=null;p.pickup.shift()
  if(!r.bin.sku)this.empty.add(r.bin)
  yield* this.place(r,7,'Lagert ein');this.stats.stored++
 }
 *charge(r,s){
  yield* this.go(r,...s,'Fahrt zum Laden');r.phase='Lädt';this.stats.charges++
  while(r.battery<.9){r.battery+=TICK/4000;yield}
 }
 *live(r){
  for(;;){
   const job=r.job
   if(job){yield* (job.task?this.bring(r,job.task):job.port?this.collect(r,job.port):this.charge(r,job.charger));r.job=null;r.cycles++}
   else{
    r.phase='Bereit'
    if(r.shove||this.closed[at(r.i,r.j)]||r.i<3||r.j>nz-3)yield* this.aside(r)
    else if(r.i<yard)yield* this.park(r)
    yield* this.pause(.1)
   }
  }
 }
 // ---- Dispatcher
 dispatch(){
  let idle=this.robots.filter(r=>!r.job&&!r.fault)
  const take=(i,j,job)=>{
   let best=null,low=Infinity;for(const r of idle){const d=Math.abs(r.i-i)*cell[0]+Math.abs(r.j-j)*cell[1];if(d<low){low=d;best=r}}
   if(best){best.job=job;idle=idle.filter(r=>r!==best)};return best
  }
  // Low batteries first, in a gap also half full ones.
  const plugs=chargers.filter(c=>!this.robots.some(r=>r.job?.charger===c))
  for(const r of idle.slice().sort((a,b)=>a.battery-b.battery))if(plugs.length&&(r.battery<.25||r.battery<.55&&idle.length>8)){r.job={charger:plugs.shift()};idle=idle.filter(q=>q!==r)}
  // Then finished bins, otherwise the port comes to a stop.
  for(const p of this.ports)while(p.pickup.length<!!p.done+!!p.work+!!p.arrived){const r=take(...p.out,{port:p});if(!r)break;p.pickup.push(r)}
  for(const p of this.ports)if(!p.on)this.release(p)
  // New bins go to the port with the least work. If it finds nothing that fits, the next one gets its turn.
  for(const kind of ['pick','fill'])for(;;){
   const list=this.ports.filter(p=>p.kind===kind&&p.on&&p.tasks.length<(kind==='pick'?7:3)).sort((a,b)=>a.tasks.length-b.tasks.length||a.served-b.served)
   if(!list.some(p=>{const n=p.tasks.length;this.assign(p);return p.tasks.length>n}))break
  }
  const open=this.ports.map(p=>({p,todo:p.tasks.filter(t=>!t.robot),run:p.tasks.filter(t=>t.robot).length}))
  while(idle.length){
   const q=open.filter(q=>q.todo.length&&q.run<(q.p.kind==='pick'?inbound:2)).sort((a,b)=>a.run-b.run)[0];if(!q)break
   const t=q.todo.shift(),c=t.bin.cell??at(...q.p.into);t.robot=take(c%nx,Math.floor(c/nx),{task:t});q.run++
  }
 }
 tick(){
  this.time+=TICK;this.supply();for(const r of this.robots){r.x0=r.x;r.z0=r.z;r.hook0=r.hook}
  for(const p of this.ports)this.run(p,TICK)
  if((this.look-=TICK)<=0){this.look=.25;this.dispatch()}
  // A robot with a fault comes to rest at the end of its move and stays there until it is repaired.
  for(const r of this.robots)if(!r.fault||!r.still)r.life.next()
 }
 // Somebody on the grid stops all robots and ports. People still finish what they carry.
 step(dt,eye=null){
  this.wall.eye=eye;this.real+=dt
  while(this.real>=TICK-1e-9){
   this.real-=TICK;this.clock+=TICK;this.pace=Math.max(0,Math.min(1,this.pace+(this.halt?-2:1)*TICK));this.rest+=TICK*this.pace
   while(this.rest>=TICK-1e-9){this.rest-=TICK;this.tick()}
   this.wall.step()
  }
 }
 // Part of the next step that has already passed, for the picture.
 get part(){return Math.max(0,Math.min(1,(this.rest+this.real*this.pace)/TICK))}
}

// ---- Drawing. Bins stand by the thousand, so only those that can be seen are drawn: every
// bin beside a lower stack or an open side, and the uppermost of each stack.
export function buildAutoStore(api){
 const {T,scene,box,tube,glow,group,sign,line,solid,shadow,pallet,range,round,cube,crate,binMat,paperMat,labelMat,texture,plane,K,D,W,S,Y}=api
 const A=new AutoStore(),rot=0xd2232a,alu=0xc3c9cc,pale=0xe3e6e6,grey=0x59636b,tint=[0x8b9398,0x959da1,0x81898e,0x9aa1a4]
 const [X0,Z0]=corner,X1=X0+nx*cell[0],Z1=Z0+nz*cell[1],cx=(X0+X1)/2,cz=(Z0+Z1)/2,wide=cell[0]-.056,deep=cell[1]-.034,high=binH-.012
 // The shift is under way when the visitor arrives. See cockpit.start().
 for(let k=0;k<150;k+=10)later(()=>{for(let i=0;i<10;i++)A.step(1)})

 // ---- Grid: uprights along the four sides, tracks on top, feet and a rail around the edge.
 for(let i=0;i<=nx;i++)for(const z of [Z0,Z1]){box(X0+i*cell[0],top/2,z,.046,top,.046,alu);if(i%2===0)box(X0+i*cell[0],.02,z,.11,.04,.11,D)}
 for(let j=1;j<nz;j++)for(const x of [X0,X1]){box(x,top/2,Z0+j*cell[1],.046,top,.046,alu);if(j%2===0)box(x,.02,Z0+j*cell[1],.11,.04,.11,D)}
 for(let i=0;i<=nx;i++)box(X0+i*cell[0],top+.045,cz,.044,.07,Z1-Z0,alu)
 for(let j=0;j<=nz;j++)box(cx,top+.040,Z0+j*cell[1],X1-X0,.07,.028,0xb4bbbf)
 for(const s of sides){box(cx,top-.03,cz+s*(Z1-Z0)/2,X1-X0+.06,.13,.07,rot);box(cx+s*(X1-X0)/2,top-.03,cz,.07,.13,Z1-Z0+.06,rot)}
 for(const s of sides)for(let k=0;k<4;k++){const q=X0+(k+.5)*(X1-X0)/4;for(const y of [1.5,3.0,4.5])box(q,y,cz+s*(Z1-Z0)/2,(X1-X0)/4,.028,.052,alu)}
 for(const y of [1.5,3.0,4.5])box(X1,y,cz,.052,.028,Z1-Z0,alu)
 solid(cx,cz,X1-X0,Z1-Z0);shadow(cx,cz,X1-X0+1.6,Z1-Z0+1.6)
 // Corner panels in the colour of the brand, the name above the ports and on the long sides.
 for(const [x,z] of [[X0,Z0],[X0,Z1],[X1,Z0],[X1,Z1]]){const a=x<cx?-1:1,b=z<cz?-1:1;box(x+a*.035,top/2+.05,z-b*.42,.03,top+.5,.86,rot);box(x-a*.42,top/2+.05,z+b*.035,.86,top+.5,.03,rot)}
 for(const s of sides){const z=cz+s*((Z1-Z0)/2+.055);box(cx,top-.62,z-s*.012,9.2,1.24,.03,rot);sign('AUTOSTORE',cx,top-.62,z+s*.006,8.6,1.05,undefined,s>0?0:PI,'#d2232a','#ffffff')}
 box(X0-.055,top-.62,cz,.03,1.24,9.2,rot);sign('AUTOSTORE',X0-.073,top-.62,cz,8.6,1.05,undefined,-PI/2,'#d2232a','#ffffff')
 // Charging posts in the last column, cable tray, cabinets on the floor.
 const plugs=chargers.map(([i,j])=>{
  const [x,z]=centre(i+1,j),q=x+.19;box(q,top+.34,z,.12,.52,.26,D);box(q-.064,top+.40,z,.012,.30,.20,0x2b3238);box(q-.075,top+.24,z,.05,.05,.14,0xb9793c)
  const g=group(q-.072,top+.50,z);glow(0,0,0,.006,.05,.16,0x35ff8a,g);return g})
 box(X1+.10,top-.20,Z0+33.5*cell[1],.10,.05,11*cell[1],S)
 const kx=X1-1.5,kz=Z1+.42
 for(const k of [0,1,2]){box(kx-k*.82,1.02,kz,.80,2.0,.5,k?pale:0xd9dddf,undefined,0,round);box(kx-k*.82,.05,kz,.76,.10,.46,K);box(kx-k*.82+.28,1.05,kz+.256,.03,.16,.014,K)}
 solid(kx-.82,kz,2.5,.55);shadow(kx-.82,kz,3.2,1.3);sign('RASTERSTEUERUNG',kx-.82,1.86,kz+.258,1.5,.14,undefined,0,'#274f78','#ffffff')
 box(kx-.12,1.30,kz+.262,.34,.42,.03,0x3a4248,undefined,0,round);box(kx-.12,1.20,kz+.279,.16,.16,.006,Y);tube(kx-.12,1.20,kz+.30,.10,.05,.10,0xc01818,undefined,0,PI/2);tube(kx-.12,1.40,kz+.29,.05,.03,.05,0x2f5fb5,undefined,0,PI/2)
 const lamp=[0x35ff8a,0xff5a2a].map((c,i)=>{const g=group(kx-1.64,2.14+i*.12,kz);glow(0,0,0,.09,.10,.09,c,g);return g});tube(kx-1.64,2.05,kz,.07,.10,.07,K)
 sign('RASTER NUR BEI STILLSTAND BETRETEN',X1+.075,2.1,cz,3.2,.24,undefined,PI/2,'#ffd400','#15191f')

 // ---- Bins as instances. slot: which instance shows a level of a stack, or -1.
 const n=nx*nz,most=9000,slot=new Int32Array(n*layers).fill(-1),owner=new Int32Array(most),shown=new Int16Array(n).fill(-1),mark=new Uint8Array(n),m=new T.Matrix4(),c=new T.Color(),gone=new T.Matrix4().makeScale(0,0,0)
 const ball=new T.Sphere(new T.Vector3(cx,top/2,cz),22)
 const field=(geometry,material,count,cast=false)=>{const q=new T.InstancedMesh(geometry,material,count);q.instanceMatrix.setUsage(T.DynamicDrawUsage);for(let k=0;k<count;k++)q.setMatrixAt(k,gone);q.setColorAt(0,c.set(0xffffff));q.boundingSphere=ball.clone();q.castShadow=cast;q.receiveShadow=true;scene.add(q);return q}
 const walls=field(crate,binMat,most,true);walls.count=0
 const cells=[];for(let k=0;k<n;k++)if(!A.closed[k])cells.push(k)
 const place=new Int32Array(n).fill(-1);cells.forEach((k,i)=>place[k]=i)
 // An open bin: floor and four walls in one geometry of unit size.
 const tub=(()=>{
  const out={position:[],normal:[],uv:[]},index=[]
  for(const [w,h,d,x,y,z] of [[1,.05,1,0,-.475,0],[.03,1,1,-.485,0,0],[.03,1,1,.485,0,0],[1,1,.04,0,0,-.48],[1,1,.04,0,0,.48]]){
   const g=new T.BoxGeometry(w,h,d).translate(x,y,z),o=out.position.length/3
   for(const k in out)out[k].push(...g.attributes[k].array);index.push(...[...g.index.array].map(v=>v+o))
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(out.normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));g.setIndex(index);return g
 })()
 const tops=field(tub,api.paint,cells.length),goods=field(cube,paperMat,cells.length)
 const height=(i,j)=>i<0||j<0||i>=nx||j>=nz?0:shown[at(i,j)]
 function show(k,h){
  const s=walls.count++,[x,z]=centre(k%nx,Math.floor(k/nx)),last=h===shown[k]-1
  // The uppermost bin is open: inside its walls the block only fills the lower part.
  if(last)m.makeScale(wide*.95,high*.30,deep*.93).setPosition(x,h*binH+high*.17,z);else m.makeScale(wide,high,deep).setPosition(x,h*binH+high/2,z)
  walls.setMatrixAt(s,m);walls.setColorAt(s,c.setHex(tint[Math.floor(hash(k*17+h)*4)]));slot[k*layers+h]=s;owner[s]=k*layers+h
 }
 function hide(k,h){
  const s=slot[k*layers+h],e=--walls.count;slot[k*layers+h]=-1;if(s===e)return
  walls.getMatrixAt(e,m);walls.setMatrixAt(s,m);walls.getColorAt(e,c);walls.setColorAt(s,c);owner[s]=owner[e];slot[owner[s]]=s
 }
 function lid(k){
  const i=place[k],h=shown[k]-1,b=A.stacks[k][h],[x,z]=centre(k%nx,Math.floor(k/nx))
  tops.setMatrixAt(i,h<0?gone:m.makeScale(wide,high,deep).setPosition(x,h*binH+high/2,z));tops.setColorAt(i,c.setHex(tint[Math.floor(hash(k*17+h)*4)]))
  const f=b?.qty?.18+.62*Math.min(1,b.qty/37):0
  goods.setMatrixAt(i,f?m.makeScale(wide*.88,high*f,deep*.84).setPosition(x,h*binH+high*(.05+f/2),z):gone);goods.setColorAt(i,c.setHex(colour[(b?.sku?.id??0)%8]))
 }
 function stacks(){
  let any=false
  for(const k of cells)if(A.stacks[k].length!==shown[k]){any=true;const i=k%nx,j=Math.floor(k/nx);for(const [a,b] of [[i,j],[i-1,j],[i+1,j],[i,j-1],[i,j+1]])if(a>=0&&b>=0&&a<nx&&b<nz)mark[at(a,b)]||=1;mark[k]=2}
  if(!any)return
  for(const k of cells)if(mark[k]===2)shown[k]=A.stacks[k].length
  for(const k of cells)if(mark[k]){
   const i=k%nx,j=Math.floor(k/nx),h=shown[k],low=Math.min(height(i-1,j),height(i+1,j),height(i,j-1),height(i,j+1))
   for(let q=0;q<layers;q++){const is=slot[k*layers+q]>=0,want=q<h&&q>=low;if(is&&(!want||mark[k]===2))hide(k,q);if(want&&(!is||mark[k]===2)&&walls.count<most)show(k,q)}
   if(mark[k]===2)lid(k)
  }
  mark.fill(0);for(const q of [walls,tops,goods])q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true
 }
 for(let k=0;k<n;k++)if(A.closed[k])shown[k]=0

 // ---- A bin that is on its way: at a robot or at a port.
 const crateOf=p=>{
  const g=group(0,0,0,p),w=wide,h=high,d=deep;range(60)
  box(0,.012,0,w,.024,d,0x7e868b,g);for(const s of sides){box(s*(w/2-.010),h/2,0,.020,h,d,0x8b9398,g,0,cube,binMat);box(0,h/2,s*(d/2-.010),w,h,.020,0x8b9398,g,0,cube,binMat);box(0,h-.015,s*(d/2-.012),w,.032,.026,0x9aa1a4,g);box(s*(w/2-.012),h-.015,0,.026,.032,d,0x9aa1a4,g)}
  const stuff=colour.slice(0,4).map((_,k)=>{const q=group(0,0,0,g);for(let i=0;i<6;i++)box((i%3-1)*w*.29,.03+h*.26,(i<3?-1:1)*d*.21,w*.26,h*(.44+.12*hash(k*7+i)),d*.36,colour[(k*2+i%2)%8],q,0,cube,paperMat);return q})
  range(300);return {g,show(b){g.visible=!!b;if(b)stuff.forEach((q,k)=>{q.visible=b.qty>0&&(b.sku?.id??0)%4===k;q.scale.y=.35+.65*Math.min(1,b.qty/30)})}}
 }
 // ---- Robots: body over the east cell, the hoist reaches over the shaft beside it.
 const fleet=A.robots.map(r=>{
  const g=group(r.x,top+.08,r.z),u=cell[0];range(90)
  box(u+.02,.33,0,.62,.50,.42,rot,g,0,round);box(u+.02,.60,0,.58,.05,.40,0x2a2f33,g,0,round);box(u,.09,0,.60,.10,.44,0x23282c,g);box(-.343,.09,0,.014,.10,.46,0x23282c,g)
  // Open frame around the shaft: the bin passes between the two side beams.
  for(const s of sides)box(.35,.09,s*.2305,1.39,.10,.008,0x23282c,g)
  box(.03,.62,0,.80,.15,.43,rot,g,0,round);box(-.02,.535,0,.62,.03,.40,D,g)
  for(const s of sides){box(-.343,.34,s*.205,.014,.50,.05,D,g);for(const x of [-.24,.24,.52,.92]){tube(x,.055,s*.2365,.11,.004,.11,K,g,0,PI/2);tube(x,.055,s*.2390,.05,.002,.05,S,g,0,PI/2)}box(u+.02,.34,s*.213,.40,.12,.008,W,g)}
  box(u+.335,.34,0,.012,.22,.30,0x2a2f33,g)
  range(300);sign('R '+String(r.id+1).padStart(2,'0'),.42,.703,0,.34,.17,g,0,'#ffffff','#15191f',-PI/2)
  const on=group(u+.02,.63,0,g);glow(0,0,0,.30,.014,.05,0x59d8ff,on);const off=group(u+.02,.63,0,g);glow(0,0,0,.30,.014,.05,0xff3a1a,off)
  // Gripper with four bands. The group hangs from the hoist, the bands grow with the depth.
  const grab=group(0,0,0,g);range(70);box(0,.02,0,.60,.035,.40,D,grab);for(const a of sides)for(const b of sides)box(a*.27,-.02,b*.17,.035,.07,.05,S,grab)
  const bands=group(0,0,0,g);range(120);for(const a of sides)for(const b of sides)box(a*.25,-.5,b*.17,.022,1,.004,0x2a2f33,bands);range(300)
  return {r,g,on,off,grab,bands,bin:crateOf(grab)}
 })

 // ---- Ports. In the frame of a port +z leads away from the grid; the person looks to -z.
 const stands=A.ports.map((p,q)=>{
  const pick=p.kind==='pick',a=centre(...p.into),b=centre(...p.out),half=pick?cell[0]/2:cell[1]/2,gap=pick?(b[1]-a[1])/2:(b[0]-a[0])/2
  const g=group(pick?X0:(a[0]+b[0])/2,0,pick?(a[1]+b[1])/2:Z1);g.rotation.y=pick?-PI/2:0
  const w=pick?deep:wide,d=pick?wide:deep,L=gap+w/2+.12,front=pick?.72:.62,edge=front+d/2+.10,mid=(edge-half*2)/2,len=edge+half*2
  // Base, roller deck, cheeks and the hood with the screen.
  box(0,.33,edge/2+.02,2*L,.62,edge-.02,pale,g,0,round);box(0,.05,edge/2,2*L-.1,.10,edge-.12,K,g);box(0,.665,mid,2*L-.05,.05,len,0x3a4248,g)
  range(60);for(let k=0;k<Math.floor(len/.09);k++)tube(0,.70,-half*2+.06+k*.09,.05,2*L-.12,.05,S,g,PI/2);range(300)
  for(const s of sides){box(s*(L+.02),.98,edge/2,.05,.62,edge,pale,g);box(s*(L+.02),1.30,edge/2,.07,.03,edge,rot,g)}
  // Cover between the shafts and the place of work: the bin in front stays open.
  for(const s of sides)box(s*(gap/2+w/4+.10),1.205,front,L-w/2-.05,.035,d+.18,pale,g);box(0,.93,edge+.005,2*L,.40,.03,pale,g);box(0,.93,edge+.022,2*L-.3,.05,.012,rot,g)
  box(0,1.72,.07,2*L+.1,1.10,.10,pale,g,0,round);box(0,2.31,.07,2*L+.1,.10,.12,rot,g)
  sign(p.id,-L+.26,2.05,.125,.36,.26,g,0,'#d2232a','#ffffff');sign(pick?'PICK-PORT':'EINLAGERUNG',.20,2.05,.125,2*L-.72,.17,g,0,'#e3e6e6','#1c2328')
  // Screen of its own, drawn again when something changes.
  const screen=texture(384,216,()=>{});box(0,1.60,.15,.70,.42,.045,K,g,0,round);plane(screen,0,1.60,.1745,.64,.36,g)
  const lights=[0x35ff8a,0xff5a2a].map((k,i)=>{const o=group(L-.08,2.42+i*.09,.07,g);glow(0,0,0,.07,.07,.07,k,o);return o})
  const boxes=[0,1,2].map(()=>crateOf(g))
  // Panel to close the port.
  box(L+.07,1.12,edge-.12,.05,.20,.16,0x3a4248,g,0,round);tube(L+.10,1.15,edge-.12,.05,.02,.05,0x2f5fb5,g,PI/2)
  // Beside the person: cartons to decant. The people belong to the put wall, and so does the open carton on top.
  const far=edge+.42,tx=.98
  if(!pick){box(tx,.38,far,.56,.34,.40,0xcfa877,g,0,cube,paperMat);box(tx,.10,far,.80,.20,.62,0x9a704d,g)}
  box(0,.012,far+.05,1.3,.022,.72,0x2b2f33,g)
  // Roller cover over the bin, drawn from the hood to its bar at the front while nobody is there.
  const y=1.232,cover=group(0,y,.12,g);box(0,0,.5,w+.12,.014,1,0xb4bbbf,cover);for(let k=0;k<12;k++)box(0,.008,(k+.5)/12,w+.10,.004,.012,0x8b9398,cover)
  const bar=group(0,y,0,g);box(0,0,0,w+.14,.05,.04,rot,bar);for(const s of sides)box(s*(w/2+.07),y-.006,(edge+.12)/2,.02,.03,edge-.12,S,g);box(0,y+.03,.155,w+.16,.09,.09,pale,g,0,round)
  // Site coordinates of the parts that stand in the way.
  const put=(x,z,sx,sz)=>pick?solid(X0-z,g.position.z+x,sz,sx):solid(g.position.x+x,Z1+z,sx,sz);put(0,edge/2,2*L+.1,edge);if(!pick)put(tx,far,.62,.45)
  shadow(pick?X0-edge/2:g.position.x,pick?g.position.z:Z1+edge/2,pick?edge+1.0:2*L+1,pick?2*L+1:edge+1.0)
  const board=pick?[X0-edge,g.position.z+L]:[g.position.x+L,Z1+edge]
  return {p,q,g,pick,gap,half,front,screen,lights,boxes,cover,bar,long:edge-.14,lid:p.open?0:1,key:'',board}
 })
 // Cartons that wait at the two places for goods in.
 for(const s of stands)if(!s.pick)pallet(s.g.position.x+2.15,Z1+1.35,3)
 line(X0-2.55,cz,.10,Z1-Z0-1.2,Y)
 for(const s of stands)if(s.pick)sign(s.p.id,X0-2.95,.012,s.g.position.z,.6,.5,undefined,0,'transparent','#ffd400',-PI/2)

 function write(s){
  const p=s.p,b=p.work,t=b?.task,pick=s.pick,lent=!pick&&A.wall.at(p).at!==1,shut=!p.on&&!p.tasks.length&&!b,key=[p.open,p.on,shut,lent,b?.id,p.left>0,t?.lines.length,p.served].join();if(key===s.key)return;s.key=key
  const u=s.screen.image.getContext('2d');u.fillStyle=shut?'#0a1217':'#0e202d';u.fillRect(0,0,384,216);u.fillStyle=shut?'#39434a':p.on?'#d2232a':'#6b7378';u.fillRect(0,0,384,40);u.fillStyle=shut?'#aab5bb':'#fff';u.font='bold 24px Arial';u.fillText(p.id+(p.open?pick?'  ·  Kommissionieren':'  ·  Einlagern':'  ·  Geschlossen'),14,28)
  if(b&&p.left>0){
   u.font='18px Arial';u.fillStyle='#a9c4d2';u.fillText('Artikel',14,72);u.fillText(pick?'Menge':'Behälter',250,72)
   u.font='bold 34px Arial';u.fillStyle='#fff';u.fillText('A-'+String(b.sku?.id??0).padStart(4,'0'),14,108);u.fillStyle='#ffdf00';u.fillText(pick?String(t.lines.reduce((n,l)=>n+l.n,0)):'B-'+b.id,250,108)
   u.font='18px Arial';u.fillStyle='#d7e4ea';if(pick)t.lines.slice(0,3).forEach((l,i)=>u.fillText(l.n+' ×  Fach '+(l.line.order.slot+1)+'   '+l.line.order.id,14,140+i*22));else u.fillText('Kartoninhalt umfüllen, dann quittieren',14,144)
  }else{u.font='22px Arial';u.fillStyle='#a9c4d2';u.fillText(p.on?'Nächster Behälter kommt':lent?'Person hilft an Port '+p.helps:p.open?'Personal ist unterwegs':'Port nicht besetzt',14,104)}
  u.font='16px Arial';u.fillStyle='#61e8c9';u.fillText('Behälter seit Schichtbeginn  '+p.served,14,206);s.screen.needsUpdate=true
 }
 // On the rollers first across, then along: u from 0 to 1.
 const track=(s,u,out)=>{const x=(out?1:-1)*s.gap,z=-s.half,l1=s.front-z,l2=s.gap,q=(out?1-u:u)*(l1+l2),zz=Math.min(q,l1),xx=Math.max(0,q-l1);return [x*(1-xx/l2),z+zz]}
 let awake=true,clock=0
 function view(t,eye){
  // Behind the fire wall it can only be seen through the gates.
  const near=eye.z>56||eye.z>8&&Math.abs(eye.x-30)<26||Math.hypot(eye.x-cx,eye.z-cz)<40,dt=Math.max(0,Math.min(.1,t-clock));clock=t
  if(near!==awake){awake=near;for(const q of [walls,tops,goods])q.visible=near;for(const f of fleet)f.g.visible=near;for(const s of stands)s.g.visible=near}
  if(!near)return
  stacks();tops.visible=goods.visible=eye.y>4
  const f=A.part,mix=(a,b)=>a+(b-a)*f,rail=top+.08
  for(const o of fleet){
   const r=o.r,h=mix(r.hook0,r.hook);o.g.position.set(mix(r.x0,r.x),rail,mix(r.z0,r.z))
   // The plate rests on the bin. Without one it goes down to the same height.
   const y=carry-h+high+.02-rail;o.grab.position.y=y;o.bands.position.y=.53;o.bands.scale.y=Math.max(.01,.53-y);o.bin.show(r.bin);o.bin.g.position.y=-high-.02
   o.on.visible=!r.fault&&!A.halt;o.off.visible=r.fault||A.halt&&t%1<.5
  }
  chargers.forEach((q,k)=>plugs[k].visible=A.robots.some(r=>r.phase==='Lädt'&&r.i===q[0]&&r.j===q[1]))
  lamp[0].visible=!A.halt;lamp[1].visible=A.halt&&t%1<.6
  for(const s of stands){
   const p=s.p,d=Math.hypot(eye.x-s.g.position.x,eye.z-s.g.position.z);if(d>70)continue
   const [a,w,o]=s.boxes,set=(q,b,u,out)=>{q.show(b);if(b){const [x,z]=track(s,smooth(u),out);q.g.position.set(x,deskH-.015,z);q.g.rotation.y=s.pick?PI/2:0}}
   // The cover opens for the first bin and closes behind the last one.
   const lid=p.on||p.tasks.length||p.work?0:1;s.lid+=Math.max(-dt/1.4,Math.min(dt/1.4,lid-s.lid));s.cover.visible=s.lid>.01;s.cover.scale.z=Math.max(.01,s.lid*s.long);s.bar.position.z=.14+s.lid*s.long
   set(a,p.arrived,(p.shift[0]+(p.arrived&&!p.work?A.part*TICK:0))/2,false)
   const leaving=p.work&&p.left<=0&&!p.done;set(w,!s.pick&&p.work&&p.left>0?{sku:p.work.sku,qty:p.work.task.n*(1-p.left/14)}:p.work,leaving?(p.shift[1]+A.part*TICK)/2:p.work&&p.left<=0?0:0,true);if(p.work&&!leaving)w.g.position.set(0,deskH-.015,s.front)
   set(o,p.done,1,true)
   // Green while somebody works here, blinking while the port opens or closes, dark once it is closed.
   const idle=!p.on&&!p.open&&!p.tasks.length&&!p.work;s.lights[0].visible=p.on;s.lights[1].visible=!p.on&&!idle&&(!s.pick||t%1<.55);if(d<34)write(s)
  }
 }
 view(0,{x:cx,y:7,z:cz})
 return {store:A,step:(dt,eye)=>A.step(dt,eye),view,at:[cx,cz],panel:[kx-.12,kz+.3],stands,fleet,drawn:{slot,owner,shown,walls}}
}
