import {Net,beats,period,setDown,arrive} from './net.js'
import {table} from './net-table.js'
export const net=new Net(table)

// ---- Right of way. If a bot is late, the others keep the order of the plan: a place is free as soon as everybody who
// comes there before has gone. For every eighth of a second of a round the table says up to which moment of its plan
// another bot must have come. Nobody gets further ahead of a late bot than the horizon.
const fine=8,span=1.37,cell=.7,west=-57,north=-9,wide=Math.ceil(84/cell),deep=Math.ceil(28/cell),sight=12
export const horizon=43
let floor
// All of this is worked out in small pieces, see step. Whoever needs a table at once runs the pieces in one go.
const whole=pieces=>{for(const _ of pieces);}
// All ways on the floor: which round is on a square from when to when. Two visits of a round count separately.
function*ground(){
 if(floor)return
 const visits=Array.from({length:wide*deep},()=>[]),reach=Math.ceil(span/cell),around=new Map()
 const way=[];for(const r of net.rounds){const n=Math.ceil(r.long*fine),l=new Float64Array(2*n);for(let k=0;k<n;k++){const p=r.at(k/fine);l[2*k]=p[0];l[2*k+1]=p[1]}way.push(l);if(r.n%4===3)yield}
 const squares=way.map(l=>Int32Array.from({length:l.length/2},(_,k)=>Math.floor((l[2*k]-west)/cell)*deep+Math.floor((l[2*k+1]-north)/cell)))
 squares.forEach((l,v)=>{for(let k=0,e=null,was=-1;k<l.length;k++){if(l[k]!==was)visits[was=l[k]].push(e={v,first:k,to:k});else e.to=k}})
 const beside=c=>{let l=around.get(c);if(!l){l=[];for(let a=-reach;a<=reach;a++)for(let b=-reach;b<=reach;b++)l.push(...visits[c+a*deep+b]);around.set(c,l)}return l}
 floor={way,squares,beside}
}
const known=[]
export function rights(n){if(!known[n]){whole(ground());whole(order(n))}return known[n]}
function*order(n){
 if(known[n])return
 const {way,squares,beside}=floor,u=net.rounds[n],w=way[n],own=squares[n],open=new Map(),list=[]
 for(let k=0;k<own.length;k++){if(k%60===59)yield;const x=w[2*k],z=w[2*k+1]
  for(const {v,first,to} of beside(own[k])){
   let since=u.start+k/fine-net.rounds[v].start-first/fine;since-=period*Math.floor(since/period);if(since-(to-first)/fine>horizon)continue
   const p=way[v];let last=to;for(;last>=first;last--){const a=p[2*last]-x,b=p[2*last+1]-z;if(a*a+b*b<span*span)break}
   const age=since-(last-first)/fine;if(last<first||age<=0||age>horizon)continue
   // When that round began, seen from the start of this one. A bot never waits for itself.
   const from=Math.round((k-last)/fine-age),q=net.rounds[v];if(q.ring===u.ring&&Math.abs(((u.at0-q.at0+from+1)%u.ring.long+u.ring.long)%u.ring.long-1)<.5)continue
   const id=v*1000+from+500,need=from+(last+1)/fine,c=open.get(id)
   if(c&&c.to===k)c.need[k-c.k]=Math.max(c.need[k-c.k],need);else if(c&&c.to===k-1){c.to=k;c.need.push(need)}else{const e={v,from,k,to:k,need:[need]};open.set(id,e);list.push(e)}}}
 // Sorted into seconds, each holds everything that matters within the way to stop.
 const table=Array.from({length:Math.ceil(u.long)+1},()=>[]);for(const c of list)for(let t=Math.max(0,Math.floor((c.k-sight)/fine));t<=c.to/fine;t++)table[t].push(c)
 known[n]=table
}
const ahead=(function*(){yield*ground();for(const r of net.rounds)yield*order(r.n)})()

// ---- Every bot runs on its own local clock, which never gets ahead of the plant. A delay belongs to the bot, and no
// piece of a way is ever skipped.
const dtMax=1/50
// Seconds a tote may be late at the comb of a station, counted from the beat, and at the comb of an aisle.
export const inTime=17.8,homeSlack=38
export class Fleet{
 constructor(t=0){this.vehicles=net.bots.map(b=>({...b}));this.minute=[];this.reset(t)}
 reset(t){
  this.time=t;this.backpressure=false;this.limit=Infinity;this.pace=1;this.late=this.disturbed=false
  // Moment for which somebody on foot is expected at a door, Infinity as long as nobody is late.
  this.due=Infinity
  for(const a of this.vehicles){Object.assign(a,{clock:t,rate:1,hold:0,blocked:false,waiting:false,near:false,angle:0,now:-1,others:[]});this.find(a);[a.x,a.z,a.yaw]=a.round.at(t-a.begin);a.heading=a.yaw}
 }
 find(a){const {round,s}=net.task(a,a.clock);a.round=round;a.begin=a.clock-s}
 driver(n,begin){return this.vehicles[net.driver(n,begin)]}
 step(dt,person){
  // The right of way is worked out little by little after the start, before somebody walks into the field.
  if(!this.late)ahead.next()
  const from=this.time,asked=dt
  while(dt>1e-9){const h=Math.min(dtMax,dt);this.tick(h,person);dt-=h}
  this.note(asked,this.time-from)
  return this.time
 }
 // The last minute in parts of a second: how long the plant should have run and how long it has.
 note(asked,ran){
  const l=this.minute;if(l.length&&l.at(-1)[0]<1){l.at(-1)[0]+=asked;l.at(-1)[1]+=ran}else l.push([asked,ran])
  if(l.length>60)l.shift()
 }
 get share(){const sum=k=>this.minute.reduce((n,q)=>n+q[k],0);return sum(0)?sum(1)/sum(0):1}
 // Up to this moment the plant can run without this bot: then its next tote is needed, or the horizon is reached.
 bound(a){
  const s=a.clock-a.begin,r=a.round,n=net.rounds[r.next],at=s<r.there+setDown?r.ahead+inTime:r.brings&&s<r.turn+setDown?r.turn+setDown+homeSlack:r.long+n.ahead+inTime
  return Math.min(a.begin+at,a.clock+horizon-1)
 }
 // A bot has to wait here for the tote it shall take, see transit.js.
 held(){return Infinity}
 tick(h,person){
  let limit=Math.min(this.limit,this.due),late=false
  for(const a of this.vehicles){
   let stop=false
   if(person&&Math.abs(a.x-person.x)<5&&Math.abs(a.z-person.z)<5){
    const d2=(a.x-person.x)**2+(a.z-person.z)**2
    stop=d2<(a.hold>0?1.65:1.39)**2
    for(let j=1;j<=5&&!stop;j++){const [u,v]=net.pose(a,a.clock+.12*j),gap=(u-person.x)**2+(v-person.z)**2;stop=gap<1.32**2&&gap<d2}
    a.near=d2<1.03**2
   }else a.near=false
   a.hold=stop?.38:Math.max(0,a.hold-h)
   a.blocked=a.hold>0
   if(a.blocked||this.time-a.clock>1e-6){late=true;limit=Math.min(limit,this.bound(a))}
  }
  this.late=late;if(late)this.disturbed=true
  // The plant only waits when the last spare place is used up. Local clocks and release timers continue.
  this.backpressure=limit<=this.time+1e-7
  // It slows down before it has to wait and picks up again, it never freezes from one picture to the next.
  const spare=Math.max(0,limit-this.time)
  this.pace=Math.min(1,this.pace+2*h,Math.sqrt(3*spare))
  const target=this.time+Math.min(h*this.pace,spare)
  for(const a of this.vehicles){
   let brake=Infinity
   if(late){const s=(a.clock-a.begin)*fine,now=Math.max(0,Math.floor(s))
    // Who matters on the next stretch changes only with the eighths. Whoever is in time has left every place in time.
    if(a.now!==now||a.of!==a.begin){a.now=now;a.of=a.begin;a.others.length=0;for(const e of rights(a.round.n)[Math.floor(now/fine)])if(e.k<=now+sight&&e.to>=now)a.others.push(e,this.driver(e.v,a.begin+e.from))}
    for(let q=0;q<a.others.length;q+=2){const e=a.others[q],v=a.others[q+1];if(this.time-v.clock<1e-6)continue;const has=v.clock-a.begin
     for(let k=Math.max(now,e.k),end=Math.min(now+sight,e.to);k<=end;k++)if(has<e.need[k-e.k]){brake=Math.min(brake,Math.max(0,(k-1-s)/fine));break}}}
   const top=1+Math.min(.25,(this.time-a.clock)*1.7+.04),want=a.blocked?0:Math.min(top,Math.sqrt(9*h*h+6*brake)-3*h)   // comes to rest softly in steps of h
   a.waiting=want<.28&&!a.blocked
   a.rate=a.near?0:Math.max(0,Math.min(a.rate+1.65*h,Math.max(want,a.rate-3.1*h)))
   a.next=Math.max(a.clock,Math.min(target,a.clock+h*a.rate,a.clock+brake,this.held(a)))
  }
  for(const a of this.vehicles){
   if(a.next===a.clock)continue
   a.clock=a.next;if(a.clock-a.begin>=a.round.long-1e-9)this.find(a)
   const [x,z,yaw]=a.round.at(a.clock-a.begin);a.angle+=Math.hypot(x-a.x,z-a.z)/.097;a.x=x;a.z=z;a.heading+=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw));a.yaw=yaw
  }
  const ran=target-this.time
  this.time=target;this.limit=Infinity
  return ran
 }
}
