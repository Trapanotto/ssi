// The circuit of the totes from one pick to the next. A bot takes the tote from the retrieval lift of an aisle to a
// station. There it gives one article. A later bot of that station takes it along to the storage lift of another aisle,
// and the shuttle in front puts it into the rack. Only after eight picks a tote is empty. It leaves on the high line,
// gets filled at one of the gates and comes back to the rear of an aisle.
// All moments of a round are counted from its beat at the station, all of a turn of a shuttle from its beginning.
import {net} from './fleet.js'
import {beats,beat,period,later,stored,leaves,turnS,turnA,pickUp,setDown,aisleX,startOf,combOut,combIn} from './net.js'
import {drive,along,queue,pitch} from './belts.js'
const mod=(n,m)=>((n%m)+m)%m,clamp=t=>Math.min(1,Math.max(t,0)),ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u
export const speed=1.4,H=3.625,levels=[4,6,8,10],level=l=>.56+l*.65,shelf=1.394
// The bot drives off with the tote this long after the retrieval lift has accepted it.
export const takes=5.24
export const rounds=net.rounds,byAisle=new Map(rounds.map(r=>[r.i*beats+r.k,r])),leaving=(i,K)=>byAisle.get(i*beats+mod(K,beats)),serving=(j,n)=>net.serving.get(j*beats+mod(n,beats))
// Beat K of aisle i: the shuttle of level K modulo four hands a tote to the retrieval lift.
export const handover=(i,K)=>startOf(i,K)-takes
for(const r of rounds){
 const second=serving(r.j,r.m+later),start=beat*later-second.ahead,to=rounds[r.tote]
 // So many turns of the shuttle the tote has been in the rack before this round.
 r.lead=r.ahead+takes;r.turns=leaves[r.longer]/4
 // A second bot lifts the tote off the comb of the return line, drives off with it and sets it down at the aisle. At
 // 'shelved' the shuttle takes it, and after some of its turns the tote leaves for the next pick, 'gap' seconds later.
 Object.assign(r,{second,up:start+second.turned-pickUp,off:start+second.left,down:start+second.turn+setDown,shelved:start+second.long+beat*stored-takes})
 r.gap=r.shelved+beat*leaves[to.longer]+to.ahead+takes
}

// ---- At the aisles. The shuttles have a turn of four beats. A turn begins when one hands its tote to the lift: it takes
// the next one from the shelf in front, or a filled one from the rear lift, puts it into a free place, fetches the tote
// that is due from another one and waits with it in front.
export const front=-8.72,rear=-55.15,rearLift=-57.09,give=1.4,turnTime=4*beat
const grab=1.5,shuttle=(at,from,to)=>drive(at,from,to,3.6,1.8),turns=[]
// Two or three places on every level, one more than the turns a tote stays. A filled tote goes to the hindmost of two.
export const bay=(i,s)=>-21-2*(i%3)-2*s
export function turn(i,K){
 const id=i*24+mod(K,24);if(turns[id])return turns[id]
 const stay=leaves[leaving(i,K).longer]/4,full=k=>leaving(i,k+4*stay).taken===0,c=Math.floor(mod(K,24)/4),flip=stay===2&&full(mod(K,4))?1:0
 const place=c=>bay(i,mod(c+flip,stay)),now=full(K),to=place(c),of=place(c+1),far=shuttle(0,front,rear),got=now?far[1]+2:2*grab
 const go=shuttle(got,now?rear:front,to),put=got+go[1],over=shuttle(put+2*grab,to,of),fetch=over[0]+over[1],home=shuttle(fetch+2*grab,of,front)
 if(home[0]+home[1]>turnTime-give)throw Error('A shuttle is too slow')
 return turns[id]={full:now,to,of,take:far[1],got,put,fetch,way:now?[far,go,over,home]:[go,over,home],stay}
}
// Which turn a shuttle is in, and how far.
export function shuttleAt(i,l,time){const K=l+4*Math.floor((time-handover(i,l))/turnTime),w=time-handover(i,K),q=turn(i,K);return {q,w,z:along(q.way,w)}}
const reach=(w,at)=>ease(w,at,at+grab)-ease(w,at+grab,at+2*grab)
export const fork=(q,w)=>shelf*((q.full?0:reach(w,0))+reach(w,q.put)+reach(w,q.fetch))
// Where a tote is in the rack: beside the middle of the aisle and along it. K is the beat in which it was stored.
export function racked(i,K,w){
 const q=turn(i,K),last=w-turnTime*(q.stay-1)
 if(w<q.put+grab)return [shelf*(ease(w,q.put,q.put+grab)+(q.full?0:1-ease(w,grab,2*grab))),q.full&&w<q.got?mix(rearLift,rear,ease(w,q.take,q.got)):along(q.way,w)]
 const p=turn(i,K+4*(q.stay-1))
 if(last<p.fetch+grab)return [shelf,q.to]
 return [shelf*(1-ease(last,p.fetch+grab,p.fetch+2*grab)),mix(along(p.way,last),liftZ,ease(last,turnTime-give,turnTime))]
}
// Behind the comb of the storage lift the totes wait on a belt. The lift takes them up and pushes them onto the shelf
// just before the shuttle comes.
export const liftZ=-7.08,storePlaces=[-7.85,-7.0,-6.15,-5.3],storeX=2*turnA.r,storeLead=6.9,storeBelt=.7085
const climb=[1.3,4.5],push=[4.5,5.9],down=[5.9,9.4]
export const storeLift=(g,top)=>storeBelt+(top-storeBelt)*(ease(g,...climb)-ease(g,...down))
// g: seconds since the tote left its last waiting place.
export const lifted=(g,top)=>[storeX-(storeX-shelf)*ease(g,...push),storeLift(Math.min(g,push[1]),top),mix(storePlaces[0],front,ease(g,0,climb[0])),Math.PI/2*(1-ease(g,1.6,3.8))]

function shift(by){return ([at,...rest])=>[at-by,...rest]}
// ---- Timetables of the belts. At a station a tote stands on the comb of the infeed at 'combed' and goes through the
// gate at 'enter'. After the pick it leaves over the side.
export const places=[15.70,14.85,14.00],inletZ=19.68,enterTime=19.71,insideTime=23.14,outTime=29.9
export const backX=2*turnS.r,backPlaces=[combIn,12.60,13.45,14.30,15.15],sideways=drive(outTime,0,backX,1.5,2),cornerTime=outTime+sideways[1]+.15
for(let j=0;j<12;j++){
 const l=Array.from({length:beats},(_,m)=>serving(j,m)),still=l.filter(r=>r.taken<beats-1)
 queue(l.map(r=>({come:beat*r.m+r.combed,go:beat*r.m+enterTime})),combIn,places,period).forEach((way,m)=>l[m].inbound=[...way.map(shift(beat*m)),[enterTime,insideTime-enterTime,.228,places[0],inletZ]])
 queue(still.map(r=>({come:beat*r.m+cornerTime,go:beat*r.m+r.off})),inletZ,backPlaces,period,false).forEach((way,q)=>still[q].outbound=way.map(shift(beat*still[q].m)))
}
for(let i=0;i<12;i++){
 // In the order of the aisle, with the moments of the aisle.
 const l=rounds.filter(r=>r.taken<beats-1&&rounds[r.tote].i===i).map(r=>({r,at:handover(i,rounds[r.tote].k-4*rounds[r.tote].turns)-r.shelved})).map(({r,at})=>({r,at,come:at+r.down})).sort((a,b)=>mod(a.come,period)-mod(b.come,period))
 queue(l.map(({r,at,come})=>{const by=come-mod(come,period);return {come:come-by,go:at+r.shelved-storeLead-by}}),combOut,storePlaces,period).forEach((way,q)=>{const {r,at,come}=l[q];r.storing=way.map(shift(at-(come-mod(come,period))))})
}

// ---- Filling. The empty totes of all stations take the high line to the splitter. In the order in which they come it
// sends them to the three gates, where they wait in front of the gripper. It fills one every 24 seconds. Behind the gates
// the totes merge into one line to the rear lifts, and up there they wait for the shuttle.
export const splitX=-74.2,fillX=-69.4,rackFeed=-61.6,rackZ=-58.5,returnTime=34.5,fillBeat=24,halt=[-1.5,.5],fast=3.15
export const dockZ=i=>-35+10*mod(i,3),inlet=i=>dockZ(i)+1.64
export const splitAt=j=>returnTime+(20.79+5.6*j)/speed+23.3/fast+(rackFeed-splitX)/speed
export const feedOut=(rackFeed-fillX)/speed+.24,feedPlaces=Array.from({length:5},(_,k)=>fillX-pitch*k),rising=[1.25,5.75]
// Behind a tote that turns off to its gate the next one follows only a second later.
const aside=2.5
const beatTime=r=>beat*r.m-3*r.j,rest=turnTime
// From the filling to the corner in front of the rear lift.
export const toRear=(k,i)=>feedOut+(inlet(k)-rackZ)/fast+(aisleX(i)-rackFeed)/speed
const base=(()=>{
 const l=rounds.filter(r=>r.taken===beats-1).map(r=>({r,to:rounds[r.tote],at:beatTime(r)+splitAt(r.j)})).sort((a,b)=>mod(a.at,period)-mod(b.at,period))
 // All times of a gate for one phase of its gripper, undefined if a rear lift would still be busy.
 function gate(k,turnNo,b){
  const mine=l.filter((_,q)=>(q+turnNo)%3===k).map(({r,to,at})=>({r,to,come:mod(at,period)+(-5-inlet(k))/fast})),ready=mine.map(e=>e.come+drive(0,splitX,fillX,1.25,aside)[1]-halt[0])
  const first=Math.max(...ready.map((t,q)=>Math.ceil((t-b)/fillBeat-q-1e-9)));let cost=0
  for(const [q,e] of mine.entries()){
   e.fill=b+fillBeat*(first+q);const at=beatTime(e.to)-e.to.lead-turnTime*e.to.turns+turn(e.to.i,e.to.k-4*e.to.turns).take,there=e.fill+toRear(k,e.to.i)+rising[1]+.15
   e.wait=mod(at-there,period);if(e.wait>period-12)return;e.later=Math.round((there+e.wait-at)/period);cost+=e.fill-ready[q]+e.wait}
  return {k,b,mine,cost}
 }
 let best=null
 for(let o=0;o<3;o++){
  const [x,y,z]=[0,1,2].map(k=>Array.from({length:fillBeat*2},(_,b)=>gate(k,o,b/2)).filter(Boolean).sort((a,b)=>a.cost-b.cost)),merge=g=>g.b+feedOut+(inlet(g.k)-rackZ)/fast,between=(a,b,least)=>{const d=mod(a-b,fillBeat);return d>least&&d<fillBeat-least}
  // The totes find room between those of the other gates, and the grippers take turns.
  const apart=(a,b)=>between(merge(a),merge(b),1)&&between(a.b,b.b,5)
  for(const a of x)for(const b of y){if(best&&a.cost+b.cost>=best.cost)break;if(apart(a,b))for(const c of z){const cost=a.cost+b.cost+c.cost;if(best&&cost>=best.cost)break;if(apart(a,c)&&apart(b,c))best={cost,gates:[a,b,c]}}}
 }
 for(const {k,mine} of best.gates){
  queue(mine.map(e=>({come:e.come,go:e.fill+halt[1]})),splitX,feedPlaces,period,false,aside).forEach((way,q)=>{
   const {r,to,come,fill,later}=mine[q],mineAt=come-(-5-inlet(k))/fast-splitAt(r.j)
   to.gate=r.exit=k;to.filled=fill-beatTime(to)-period*later;r.gap=beatTime(to)+period*later-mineAt;r.shelved=r.gap-to.lead-turnTime*to.turns;r.feeding=way.map(shift(mineAt))})}
 return best.gates.map(g=>g.b)
})()
export const gatePhase=k=>base[k]
// A round has the tote from the moment it is filled, or from a moment at which it stands in the rack.
for(const r of rounds)r.from=r.taken?rest-r.lead-turnTime*r.turns:r.filled
for(const r of rounds)r.until=rounds[r.tote].from+r.gap

// ---- Numbers. The rounds of a tote close to rings, and on a ring of m periods m totes follow each other.
export const toteCount=(()=>{
 const seen=new Set();let count=0
 for(const first of rounds)if(!seen.has(first)){let r=first,at=0;const ring=[];do{seen.add(r);ring.push(r);r.number={first:count,after:at,start:beatTime(first)};at+=r.gap;r=rounds[r.tote]}while(r!==first)
  const m=Math.round(at/period);if(Math.abs(at/period-m)>1e-6)throw Error('Open ring of totes');for(const q of ring)q.number.many=m;count+=m}
 return count
})()
export const toteNumber=(j,n)=>{const {first,after,start,many}=serving(j,n).number;return first+mod(Math.round((beat*n-3*j-after-start)/period),many)}
// The round before and after this one, with its beat.
for(const r of rounds)rounds[r.tote].before=r
export const nextVisit=(j,n)=>{const r=serving(j,n),to=rounds[r.tote];return [to.j,Math.round((beat*n-3*j+r.gap+3*to.j)/beat)]}
export const lastVisit=(j,n)=>{const r=serving(j,n).before;return [r.j,Math.round((beat*n-3*j-r.gap+3*r.j)/beat)]}
