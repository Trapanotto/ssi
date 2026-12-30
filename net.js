// The field of the FastBots between the shuttle aisles and the pick stations. Every bot reaches every aisle and every
// station, and carries a tote both ways: a full one to a station, a part-used one back to an aisle.
//
// A cyclic timetable of 96 seconds (plan-net.cjs finds it, net-table.js holds it) fixes who takes what, on which
// lane and when. So the place of every bot stays a function of its clock. No two bots come closer than 1.6 m in the
// plan. If somebody stands in the way, a bot falls behind its plan. The order in which the bots pass a place never
// changes, so the others wait in front of it and nobody can block anybody for good.
export const period=96,beats=8,beat=12,aisles=12,count=aisles*beats
const PI=Math.PI,mod=(n,m)=>n-m*Math.floor(n/m),clamp=u=>Math.max(0,Math.min(1,u)),ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const aisleX=i=>-53.2+5.6*i,stationX=j=>-42+5.6*j,combOut=-3.52,combIn=11.42
// The bot turns below the belts: at the station from the infeed comb onto the one of the return line, at the aisle from
// the comb of the storage lift onto the one of the retrieval lift. In between lie the forks of the shuttle, so this turn
// is wider. time: from the arrival at the one comb until the tote on the other is lifted.
export const turnS={r:1.1,recess:1.22,time:7.25},turnA={r:1.4,recess:.95,time:7.5}
export const setDown=.67,pickUp=.46
export const limits={v:2.4,a:1.2,q:1.4,r:1.3}
// One-way lanes across the field, direction +1 is east. The last one keeps clear of the columns of the gallery.
export const lanes=[-1.65,.1,1.85,3.6,5.35,7.1,8.85].map((z,l)=>[z,l%2?-1:1])

// ---- One drive across the field: straight, quarter turn, lane, quarter turn, straight. dir +1 runs south.
export function route(x0,z0,x1,z1,lane,dir){
 const r=limits.r,side=Math.sign(x1-x0),base=dir>0?0:PI;if(!side)return {long:Math.abs(z1-z0),bent:()=>false,at:s=>[x0,z0+dir*s,base]}
 const q=r*PI/2,a=dir*(lane-z0)-r,b=Math.abs(x1-x0)-2*r,c=dir*(z1-lane)-r;if(a<.3||c<.3||b<0)return null
 const S=[a,a+q,a+q+b,a+2*q+b,a+2*q+b+c],yaw=w=>base+dir*side*w
 return {long:S[4],bent:s=>s>S[0]&&s<S[1]||s>S[2]&&s<S[3],at(s){
  if(s<S[0])return [x0,z0+dir*s,base]
  if(s<S[1]){const w=(s-S[0])/r;return [x0+side*r*(1-Math.cos(w)),z0+dir*(a+r*Math.sin(w)),yaw(w)]}
  if(s<S[2])return [x0+side*(r+s-S[1]),lane,yaw(PI/2)]
  if(s<S[3]){const w=(s-S[2])/r;return [x1-side*r*(1-Math.sin(w)),lane+dir*r*(1-Math.cos(w)),yaw(PI/2-w)]}
  return [x1,lane+dir*(r+s-S[3]),base]}}
}
// The fastest run from rest to rest within the limits: distance after t seconds.
export function profile(way,top=limits.v){
 const n=Math.ceil(way.long/.1),ds=way.long/n,V=Array.from({length:n+1},(_,k)=>way.bent((k-1)*ds)||way.bent((k+1)*ds)?Math.min(top,Math.sqrt(limits.q*limits.r)):top);V[0]=V[n]=0
 for(let k=1;k<=n;k++)V[k]=Math.min(V[k],Math.sqrt(V[k-1]**2+2*limits.a*ds));for(let k=n-1;k>=0;k--)V[k]=Math.min(V[k],Math.sqrt(V[k+1]**2+2*limits.a*ds))
 const T=[0];for(let k=1;k<=n;k++)T.push(T[k-1]+2*ds/(V[k]+V[k-1]))
 // The timetable counts in quarters of a second, so the run takes a little longer than it could.
 const time=Math.ceil(T[n]*4-1e-9)/4,f=T[n]/time
 return {time,at(t){t*=f;if(t<=0)return 0;if(t>=T[n])return way.long;let a=0,b=n;while(b-a>1){const m=(a+b)>>1;T[m]<=t?a=m:b=m}
  const h=t-T[a],e=T[b]-T[a],v=V[a]+(V[b]-V[a])*h/e;return a*ds+(V[a]+v)/2*h}}
}
// Set down, turn below the belt, stop at the other comb and pick up. u in seconds from the arrival.
const swing=(L,t,h=.2)=>{const u=clamp(t);return L*(u<h?u*u/(2*h):u>1-h?1-h-(1-u)**2/(2*h):u-h/2)/(1-h)}
export function turning(x,z,dir,{r,recess,time},u){
 const s=swing(2*recess+PI*r,(u-setDown)/(time-setDown-pickUp)),base=dir>0?0:PI
 if(s<recess)return [x,z+dir*s,base]
 if(s<recess+PI*r){const w=(s-recess)/r;return [x+dir*r*(1-Math.cos(w)),z+dir*(recess+r*Math.sin(w)),base+w]}
 return [x+dir*2*r,z+dir*(2*recess+PI*r-s),base+PI]
}
const known=new Map()
export function leg(x0,z0,x1,z1,lane,dir,v=limits.v){
 const key=[x0,x1,dir,lane,v].join();if(!known.has(key)){const way=route(x0,z0,x1,z1,lanes[lane][0],dir);known.set(key,way&&{way,run:profile(way,v)})}
 return known.get(key)
}
// Beat k of aisle i begins when a bot drives off with a tote. The station needs that tote at its own beat m, where the
// tote has to lie on the comb within this window, in seconds before the station takes it off its last waiting place.
export const startOf=(i,k)=>beat*k-3*i-29.5,beatOf=(j,m)=>beat*m-3*j,arrive=[-24.1,-7.1]
// The bot that brings a tote 'later' beats after this one takes it along from the station. At its next aisle the tote is
// stored 'stored' beats after the start of that round, and it leaves after one of these numbers of beats more.
export const later=5,stored=4,leaves=[8,12]
// ---- A round of a bot: from the retrieval lift of aisle i to station j and back to the storage lift of the next aisle.
const deckLow=.55,deckUp=.72,ride=.637
export class Round{
 constructor(n,row,rows){
  const [i,k,j,m,lane,fast,wait,next,back,speed,rest,tote,longer,taken]=row,to=rows[next];Object.assign(this,{n,i,k,j,m,next,wait,rest,tote,longer,taken,start:mod(startOf(i,k),period)})
  const x=aisleX(i),sx=stationX(j),ex=aisleX(to[0])+2*turnA.r
  this.out=leg(x,combOut,sx,combIn,lane,1,fast);this.home=leg(sx+2*turnS.r,combIn,ex,combOut,back,-1,speed);this.x=[sx,ex]
  // Seconds since the start: at the station, at its other comb, off again, at the storage comb of the next aisle, below the
  // belts there, and at the end with the next tote on board.
  this.there=wait+this.out.run.time;this.turned=this.there+turnS.time;this.left=this.turned+rest;this.back=this.left+this.home.run.time
  let long=mod(startOf(to[0],to[1])-this.start,period);while(long<this.back+turnA.time-1e-6)long+=period;this.long=long;this.turn=long-turnA.time
  // The beat of the station begins so long after the start, and the tote lies on the comb at this moment of the beat.
  this.ahead=mod(beatOf(j,m)-this.start-this.there-setDown+arrive[1],period)+this.there+setDown-arrive[1];this.combed=this.there+setDown-this.ahead
 }
 at(s){
  if(s<this.there)return this.out.way.at(this.out.run.at(s-this.wait))
  if(s<this.turned)return turning(this.x[0],combIn,1,turnS,s-this.there)
  if(s<this.turn)return this.home.way.at(this.home.run.at(s-this.left))
  return turning(this.x[1],combOut,-1,turnA,s-this.turn)
 }
 // Height of the load deck. It lifts a tote off the fingers of the comb, carries it a little lower and passes below the
 // belts at the lowest. On the way back it stays down if there was no tote to take along.
 deck(s){
  const {there,turned,left,turn,long}=this,lift=(at,set)=>(deckUp-deckLow)*(ease(s,at-pickUp-.5,at)-ease(s,set,set+setDown+.4)),carry=(from,to)=>(deckUp-ride)*(ease(s,from+1.05,from+1.8)-ease(s,to-1.9,to-1.1))
  return deckLow+lift(0,there)-carry(this.wait,there)+(this.brings?lift(turned,turn)-carry(left,this.back):0)+(deckUp-deckLow)*ease(s,long-pickUp-.5,long)
 }
}
export class Net{
 constructor(rows){
  this.rounds=rows.map((r,n)=>new Round(n,r,rows))
  // What the bot takes along from the station: the tote of an earlier beat, unless that one is empty.
  this.serving=new Map(this.rounds.map(r=>[r.j*beats+r.m,r]));for(const r of this.rounds){r.load=this.serving.get(r.j*beats+mod(r.m-later,beats));r.brings=r.load.taken<beats-1}
  // The rounds close to rings. On a ring of m periods m bots follow each other.
  this.rings=[];const seen=new Set();let bots=0
  for(const r of this.rounds)if(!seen.has(r.n)){
   const ring={list:[],first:r.start,from:bots};let q=r,at=0;do{seen.add(q.n);q.ring=ring;q.at0=at;ring.list.push(q);at+=q.long;q=this.rounds[q.next]}while(q!==r)
   ring.long=at;ring.m=Math.round(at/period);if(Math.abs(at/period-ring.m)>1e-6)throw Error('Open ring');bots+=ring.m;this.rings.push(ring)
  }
  this.bots=this.rings.flatMap(ring=>Array.from({length:ring.m},(_,k)=>({ring,shift:k*period}))).map((b,id)=>({id,...b}))
 }
 // Round of a bot at plan time t and the seconds since its start.
 task({ring,shift},t){const u=mod(t-ring.first+shift,ring.long),l=ring.list;let a=0,b=l.length;while(b-a>1){const m=(a+b)>>1;l[m].at0<=u+1e-9?a=m:b=m}return {round:l[a],s:u-l[a].at0}}
 pose(bot,t){const {round,s}=this.task(bot,t);return round.at(s)}
 // The bot that drives round n beginning at this moment of the plan.
 driver(n,begin){const {ring,at0}=this.rounds[n];return ring.from+mod(Math.round((at0-begin+ring.first)/period),ring.m)}
}
