import {lanes,mod,phase,arrival,rounds,serving,leaving,handover,transferIn,liftOpen,liftGone,liftZ,outWay,outPlaces,combIn,combOut,places,inletZ,insideTime,enterTime,outTime,cornerTime,backPlaces,storePlaces,storeLead} from './flow.js'
import {period,beats,pickUp,setDown} from './net.js'
import {Fleet,horizon,net} from './fleet.js'
import {along,latest,pitch} from './belts.js'

// The bots and the belts between which they run. A tote that is late because of its bot runs on its own: it closes up
// as far as the one ahead allows and catches up with the timetable there. Belts have their own drives, they keep running
// while the plant is held.
const slots=24,pull=2.5,ages=new Float64Array(beats*lanes)
// Shortest time from this place and speed to a standstill at the end, for a belt of this speed.
function runTime(d,v,top){
 d=Math.max(0,d);const need=(2*top*top-v*v)/(2*pull)
 if(need<=d)return (2*top-v)/pull+(d-need)/top
 return (2*Math.sqrt(pull*d+v*v/2)-v)/pull
}
// Brake in time for a point that moves at speed u itself.
const upTo=(d,u=0)=>Math.sqrt(u*u+2*pull*Math.max(0,d))
// Four kinds of belts. From a machine to the comb where a bot takes the tote: behind the retrieval lift of an aisle and
// back from a station. From the comb where a bot has set it down to a machine: to a station and to the storage lift.
// dir: sign of the way along z, all places are counted along the way. enter and leave: when a punctual tote is on it.
function belts(){
 const list=[],add=(kind,at,entries,rest)=>list.push({kind,at,leg:list.length%4,combed:true,list:entries.map(e=>({...e,base:12*e.r.m-3*e.r.j})).sort((a,b)=>mod(a.base+a.enter,period)-mod(b.base+b.enter,period)),...rest})
 for(let i=0;i<lanes;i++){
  add('out',i,rounds.filter(r=>r.i===i).map(r=>({r,way:outWay.map(([a,...d])=>[a-r.lead,...d]),enter:liftOpen-r.lead,take:transferIn-r.lead,off:r.wait-r.ahead,bot:'bot'})),{dir:1,from:liftZ,places:outPlaces,top:1.5,clear:-6.13,until:liftGone-liftOpen-.02,quick:true})
  add('in',i,rounds.filter(r=>r.storing&&rounds[r.tote].i===i).map(r=>({r,way:r.storing,enter:r.down,end:r.shelved-storeLead,bot:'escort'})),{dir:-1,from:combOut,to:storePlaces[0],top:1.5})
  const l=Array.from({length:beats},(_,m)=>serving(i,m))
  add('in',i,l.map(r=>({r,way:r.inbound,enter:r.combed,end:insideTime,bot:'bot'})),{dir:1,from:combIn,to:inletZ,top:1.8})
  add('out',i,l.filter(r=>r.outbound).map(r=>({r,way:r.outbound,enter:cornerTime,take:r.up,off:r.off,bot:'escort'})),{dir:-1,from:inletZ,places:backPlaces,top:1.5,clear:-18.9,until:outTime+11.9-cornerTime})
 }
 return list
}
export class Transit extends Fleet{
 constructor(t){
  super(t);this.belts=belts();this.reset(t)
 }
 reset(t){
  super.reset(t)
  // Place along the belt and speed of every tote that has fallen behind the timetable, NaN for all others.
  this.z=new Float64Array(4*lanes*slots).fill(NaN);this.v=new Float64Array(4*lanes*slots);this.loose=false
  for(const b of this.belts??[]){b.combed=true;b.busy=false}
 }
 // Each of the four belts on the way of a tote has its own entry: one bot may be so late that two of them expect it.
 key(j,n,leg){return 4*(j*slots+mod(n,slots))+leg}
 // The age at which a punctual tote of this order would be where it really is.
 age(o,t){
  const r=o.trip;if(!this.disturbed||t<=liftOpen-r.lead||t>=r.until)return t
  const from=this.key(o.i,o.n,0),place=leg=>this.z[from+leg]
  if(t<insideTime){
   // A waiting tote stays on the comb until its bot lifts it off.
   const c=this.vehicles[o.bot].clock-o.at,take=transferIn-r.lead
   if(c<take){const z=place(0);return Math.min(t,take,z===z?latest(outWay,z)-r.lead:t)}
   if(c<r.combed)return Math.min(t,c)
   const z=place(2);return z===z?Math.min(t,latest(r.inbound,z)):t
  }
  if(!r.outbound||t<cornerTime||t>=r.shelved-storeLead)return t
  const c=this.vehicles[o.escort].clock-o.at
  if(c<r.up){const z=place(3);return Math.min(t,r.up,z===z?latest(r.outbound,-z):t)}
  if(c<r.down)return Math.min(t,c)
  const z=place(1);return z===z?Math.min(t,latest(r.storing,-z)):t
 }
 // The deck rises only when the tote has come to rest on the comb.
 held(a){
  if(!this.loose)return Infinity
  const s=a.clock-a.begin,r=a.round
  if(r.brings&&s<r.turned-pickUp&&!this.belts[4*r.j+3].combed)return a.begin+r.turned-pickUp-1e-6
  if(s>r.turn&&s<r.long-pickUp&&!this.belts[4*net.rounds[r.next].i].combed)return a.begin+r.long-pickUp-1e-6
  return Infinity
 }
 tick(h,person){
  const ran=super.tick(h,person)
  if(!this.disturbed)return
  // Only belts where a late bot has missed something so far, and those with a tote off its timetable.
  for(const a of this.vehicles)if(this.time-a.clock>1e-6){
   const l=this.belts,mark=(k,from,to)=>{if(from<=this.time&&to>=a.clock)l[k].busy=true}
   for(let r=a.round,b=a.begin,k=0;k<2;k++){
    const to=net.rounds[r.next];mark(4*r.i,b-pickUp-.1,b+r.wait+6);mark(4*r.j+2,b+r.there,b+r.turned);mark(4*r.j+3,b+r.turned-pickUp-.1,b+r.left+6);mark(4*to.i+1,b+r.turn,b+r.long)
    b+=r.long;r=to}
  }
  this.loose=false;for(const b of this.belts)if(b.busy){const others=this.loose;this.loose=false;this.queue(b,h,ran);b.busy=this.loose;this.loose||=others}else b.combed=true
  this.disturbed=this.late||this.loose
 }
 // One step towards a goal, never closer than one place to the tote ahead.
 move(k,h,v,goal,ahead){
  const {z}=this,from=z[k]
  z[k]=Math.min(from+Math.max(0,v)*h,goal,Math.max(from,ahead-pitch));this.v[k]=(z[k]-from)/h
 }
 // Oldest tote first, so that each one knows where the one ahead has gone.
 queue(b,h,ran){
  const {z,v,time}=this,{list,dir,kind}=b,n=list.length
  let ahead=Infinity,pace=0,rank=0,first=0
  // Both remainders by hand: with many bots waiting this is where the time goes.
  for(let q=0;q<n;q++){const d=time-list[q].base-list[q].enter;ages[q]=d-period*Math.floor(d/period);if(ages[q]>ages[first])first=q}
  b.combed=true
  for(let q=0;q<n;q++){
   const id=first+q<n?first+q:first+q-n,e=list[id],{r,way}=e,since=ages[id];if(since>(e.end??e.off)-e.enter+horizon+4)continue
   const at=time-since-e.enter,t=time-at;if(kind==='in'&&t>=e.end){z[this.key(r.j,Math.round((at+3*r.j)/12),b.leg)]=NaN;continue}
   const k=this.key(r.j,Math.round((at+3*r.j)/12),b.leg),bot=this.driver(e.bot==='bot'?r.n:r.second.n,e.bot==='bot'?at-r.ahead:at+60-r.second.ahead),c=bot.clock-at
   const plan=dir*along(way,t),u=ran>0?(plan-dir*along(way,t-ran))/h:0
   if(kind==='in'){
    // Still on the bot. If that is late, the tote starts from the comb on its own.
    if(c<e.enter){z[k]=c-t> -1e-9?NaN:dir*b.from;v[k]=0;if(z[k]===z[k])this.loose=true;continue}
    if(z[k]!==z[k]){
     if(plan<=ahead-pitch+1e-9&&u<=upTo(ahead-pitch-plan,pace)+1e-6){ahead=plan;pace=u;continue}
     z[k]=dir*along(way,t-ran);v[k]=u
    }
    this.move(k,h,Math.min(v[k]+pull*h,b.top,upTo(plan-z[k],u),upTo(ahead-pitch-z[k],pace)),plan,ahead)
    this.limit=Math.min(this.limit,at+e.end-runTime(dir*b.to-z[k],v[k],b.top))
   }else{
    if(c>=e.take){
     // With the bot. Until that has driven off, the comb is taken, and then the next tote keeps its distance.
     z[k]=NaN;if(c<e.off)rank++;else{const d=dir*(bot.z-b.places[0]);ahead=c<e.off+6&&d<2.5?dir*bot.z:Infinity;pace=0}
     continue
    }
    const stop=dir*b.places[Math.min(rank++,b.places.length-1)],comb=dir*b.places[0]
    if(z[k]!==z[k]){
     // The quick transfer behind the lift cannot be interrupted, so the way has to be clear before it begins.
     if(b.quick?stop===comb&&ahead-pitch>=comb:plan<=stop+1e-9&&u<=upTo(stop-plan)+1e-6&&plan<=ahead-pitch+1e-9&&u<=upTo(ahead-pitch-plan,pace)+1e-6){ahead=plan;pace=u;continue}
     z[k]=dir*along(way,t-ran);v[k]=u
    }
    this.move(k,h,Math.min(v[k]+pull*h,b.top,upTo(stop-z[k]),upTo(plan-z[k],u),upTo(ahead-pitch-z[k],pace)),Math.min(stop,plan),ahead)
    if(rank===1&&z[k]<comb)b.combed=false
    // The platform or the corner has to be free before the next tote comes.
    if(z[k]<b.clear)this.limit=Math.min(this.limit,at+e.enter+b.until)
   }
   ahead=z[k];pace=v[k]
   if(z[k]>=plan)z[k]=NaN;else this.loose=true
  }
 }
}
