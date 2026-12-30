// The ends of the material flow in the trailers of hall A. Everything is a function of
// time, so tracking, tests and time jumps always see the same cartons and pallets.
//   WA 09, WA 11: cartons over the telescopic belt, a loader builds one wall after another.
//   WA 10, WE 07-09: shuttle trailers with a powered roller floor for pallets.
import {exchange,walk,times,opening,grip,stairs,climb} from './changeover.js'
const mod=(n,m)=>((n%m)+m)%m
const clamp=u=>Math.min(1,Math.max(0,u))
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
// Vehicle change: shutter down, lorry leaves, the next one backs in, shutter up.
export const shut=6,roll=30,wait=2
export const swapTime=2*shut+2*roll+wait
const travel=u=>{u=clamp(u);return u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8}
// q counts from the moment the last load is in. far marks the exchange itself.
export function swap(q){
 if(q<0||q>swapTime)return {door:1,bridge:1,d:0,away:false,state:'open'}
 if(q<shut)return {door:1-smooth((q-2.7)/3.3),bridge:1-smooth(q/2.8),d:0,away:false,state:'closing'}
 q-=shut
 if(q<roll)return {door:0,bridge:0,d:travel(q/roll),away:false,state:'leaving'}
 if(q<roll+wait)return {door:0,bridge:0,d:1,away:q>roll+wait/2,state:'away'}
 q-=roll+wait
 if(q<roll)return {door:0,bridge:0,d:1-travel(q/roll),away:true,state:'arriving'}
 return {door:smooth((q-roll)/3.3),bridge:smooth((q-roll-3.2)/2.8),d:0,away:true,state:'opening'}
}
// The pallet door has minutes for it. Chocks and papers take their time before and after each drive, and in
// between the berth is empty.
const pauses=[[shut,40],[shut+roll+wait/2,100],[shut+2*roll+wait,40]]
export const changeTime=swapTime+pauses.reduce((a,[,s])=>a+s,0)
export function change(q){
 for(const [at,s] of pauses)if(q>at)q=Math.max(at,q-s)
 return swap(q)
}
// ---- Cartons
export const size=[.55,.264,.379],perRow=6,rows=7,perWall=perRow*rows
const rowPitch=.386,wallPitch=.556,firstWall=93.07,ground=.092
// One lorry in 58 patterns of 96 seconds. The timetable fills 87 percent of it, so there is room for every carton that
// the annex turns away. The last of those come 'spare' seconds before the others, so the lorry still leaves in time.
// During the last 'pause' seconds all cartons go to the other door, where both loaders work together. The first ones
// come back a little before the belt reaches into the new trailer and wait on it: this keeps the queue next door short.
export const boxPeriod=58*96,pause=512,cycle=3.8,placed=2.55
export const beltHome=78.1,beltGap=.62,spare=20
// Two people at one belt take turns. They get in each other's way: together they are 1.35 times as fast as one.
export const shared=2.82
// Resting place of carton c in the trailer: rows from the floor up, in turns from both sides.
export function berth(c){
 const w=Math.floor(c/perWall),k=c%perWall,r=Math.floor(k/perRow),j=k%perRow,col=r%2?perRow-1-j:j
 return [firstWall-w*wallPitch,ground+r*size[1]+r*.002,(col-(perRow-1)/2)*rowPitch]
}
export const early=40
const standAt=w=>firstWall-w*wallPitch-.84
const pickAt=w=>standAt(w)-.80
// With two the belt ends a little earlier: both take the carton at an angle. aside: free lane beside the belt.
const aside=.92,pickTwo=w=>standAt(w)-.92
const turned=(a,b)=>a-2*Math.PI*Math.round((a-b)/(2*Math.PI))
export class BoxDoor{
 // events: {key,s} with s = time at which the carton leaves the sorter, seconds after opening.
 // help: {from,to,side}, the loader of the other door is here in between and stacks on that side of the belt.
 // done: the end of loading, if it is already fixed.
 constructor(z,opened,events,speed,from,help=null,ready=-Infinity,done=null){
  this.z=z;this.opened=opened;this.speed=speed;this.from=from;this.help=help
  events.sort((a,b)=>a.s-b.s);this.events=events=events.map(e=>({...e}));this.index=new Map();this.duo=[]
  let p=ready,two=false
  events.forEach((e,c)=>{
   const w=Math.floor(c/perWall),k=c%perWall,j=c%perRow,fresh=k===0&&c>0,[x,y,v]=berth(c);let gap=c?cycle:0
   // The second person joins and leaves between two rows, and only after the last carton of a row went to the other side.
   // The first row they take leaves them a few seconds, in case somebody stood in their way.
   if(help&&!j){
    const at=Math.max(e.s+(pickTwo(w)-from)/speed,p+shared),last=(k/perRow+rows-1)%rows%2?-1:1
    if(two?at+perRow*shared+2>help.to:!this.duo.length&&at>help.from+12&&last!==help.side){two=!two;this.duo.push(c)}else if(two)gap=shared
   }else if(two)gap=shared
   // Alone from one side to the other, together both from the side wall to the middle.
   e.side=two?j%2?-help.side:help.side:0;e.by=two&&j%2===0?1:0
   e.place=two?[x,y,e.side*(perRow/2-.5-(j>>1))*rowPitch]:[x,y,v]
   e.w=w;e.stop=two?pickTwo(w):pickAt(w)
   e.ready=Math.max(e.s+(e.stop-from)/speed,p+beltGap/speed,fresh?p+2.9:0)
   e.p=p=Math.max(e.ready+.1,p+gap);this.index.set(e.key,c)
  })
  this.count=events.length;this.done=done??p+cycle;this.start=ready
  this.mine=[0,1].map(by=>events.flatMap((e,c)=>e.by===by?[c]:[]))
  const last=events[this.count-1]
  this.back=this.done+(last.stop+.3-beltHome)/.6
  this.out=(pickAt(0)+.3-beltHome)/.6
  // Opened again: the belt starts into the new trailer.
  this.open=this.done+opening.belt
  if(this.done+times.lip[0]<this.back||this.done<p+cycle-1e-6)throw Error('Trailer change too long '+z)
  if(berth(this.count-1)[0]<80.6)throw Error('Trailer too full '+z)
 }
 // Belt fully extended in the next trailer, counted from its first second.
 get ready(){return this.open+this.out+.5-boxPeriod}
 rel(t){return mod(t-this.opened+early,boxPeriod)-early}
 // Number of the lorry in the dock or on its way there.
 lorry(t){const q=this.rel(t);return Math.floor((t-this.opened+early)/boxPeriod)+(q>=this.done&&this.gate(q).next?1:0)}
 // Seconds since the last carton of the present or the previous trailer.
 since(q){return q>=this.done?q-this.done:q-this.done+boxPeriod}
 // Number of cartons already taken off the belt.
 taken(q){let a=0,b=this.count;while(a<b){const m=a+b>>1;if(this.events[m].p<=q)a=m+1;else b=m}return a}
 tip(q){
  const u=this.since(q),{open,out,done,back}=this
  if(u<back-done)return mix(this.events[this.count-1].stop+.3,beltHome,smooth(u/(back-done)))
  if(u<open-done)return beltHome
  if(u<open-done+out)return mix(beltHome,pickAt(0)+.3,smooth((u-open+done)/out))
  const n=this.taken(q);if(!n||q>=done)return pickAt(0)+.3
  const last=this.events[n-1],next=this.events[Math.min(n,this.count-1)]
  return mix(last.stop,next.stop,smooth((q-last.p-.5)/2))+.3
 }
 // Place on the belt. A carton waits behind the one in front of it.
 at(c,q,tip=this.tip(q)-.3){
  const e=this.events[c],{speed,from}=this
  if(q>=e.p)return e.stop+speed*(q-e.p)
  let x=Math.min(from+speed*(q-e.s),tip)
  if(x>from-3&&c&&this.events[c-1].p+beltGap/speed>q)x=Math.min(x,this.at(c-1,q,tip)-beltGap)
  return x
 }
 // Seconds from leaving the sorter until the loader takes the carton.
 stay(key){const e=this.events[this.index.get(key)];return e.p-e.s}
 gate(q){return exchange(this.z,this.since(q))}
 // Where somebody stands to take carton c, and waits for it.
 take(c){
  const e=this.events[c],x=standAt(e.w),s=e.side
  return s?{x:x-.30,z:s*.50,yaw:Math.atan2(-s*.50,-.62),reach:Math.hypot(.62,.50),wait:s*.60,span:.245}:{x,z:0,yaw:-Math.PI,reach:.80,wait:0,span:.20}
 }
 // Feet, arms and carton, s seconds after it was taken: round the body to the free place, there straight in.
 // Half a step back while turning gives room for its length.
 carry(c,s){
  const e=this.events[c],from=this.take(c),stand=standAt(e.w),[a,h,v]=e.place,two=e.side,turn=smooth((s-.30)/1.4),push=smooth((s-1.78)/.62),out=smooth((s-.05)/.65)
  const x=two?stand+mix(mix(-.30,-.20,out),0,push):stand-.22*smooth((s-.45)/.65)*(1-push),z=two?mix(mix(from.z,two*.64,out),two*(.50+.15*Math.abs(v)),smooth((s-1.0)/.8)):v*.58*smooth((s-.35)/1.3)
  // Alone towards the side of the place, together through the middle, which belongs to one at a time.
  const way=two?mix(from.yaw,0,turn):-Math.PI+(v<0?Math.PI:-Math.PI)*turn,arm=Math.max(from.reach*(1-smooth(s/(two?.6:.42))),.47),go=smooth((s-1.1)/.6)
  const X=mix(x+arm*Math.cos(way),mix(a-.572,a,push),go),Z=mix(z+arm*Math.sin(way),v,go),yaw=turned(Math.atan2(Z-z,X-x),way),reach=Math.hypot(X-x,Z-z)
  // Up early, down only beside the belt, and the last centimetres when it is in line.
  const top=h+.04*(1-smooth((s-2.33)/.2)),y=mix(mix(.94,1.0,smooth(s/.4)),top,smooth(h>.95?(s-.35)/1.0:(s-.8)/.95))
  // Taken at an angle, it turns with the arms and stands straight in the wall.
  const half=two?two*Math.PI:v<0?Math.PI:-Math.PI,spin=two?mix((way+half)*smooth(s/.5),half,smooth((s-1.1)/.6)):half*turn
  return {x,z,yaw,reach,y,span:Math.max(two?mix(from.span,0,smooth(s/.6)):0,Math.min(.265,.19/Math.max(.7,Math.abs(Math.cos(yaw-spin)))+.01)),box:[X,y,Z,spin],turn}
 }
 // One person at work, 0 is the loader of this door and 1 the one from the other: feet, heading, hands, and the carton between them.
 work(q,by){
  const mine=this.mine[by],pose=(x,z,yaw,more={})=>({x,z,yaw,walk:0,s:0,reach:.42,y:1.02,busy:0,span:.20,box:null,...more})
  let a=0,b=mine.length;while(a<b){const m=a+b>>1;if(this.events[mine[m]].p<=q)a=m+1;else b=m}
  const c=a?mine[a-1]:-1,next=a<mine.length?this.take(mine[a]):null,to=next?this.events[mine[a]].p-q:9
  const grab=next?smooth((.7-to)/.6):0,ahead=next?smooth((1.3-to)/.6):0
  // While waiting the loader faces the end of the belt, hands ready.
  if(c<0){
   if(!by)return pose(next.x,next.z,next.yaw,{reach:mix(.36,.8,grab),y:mix(1.02,.98,grab),busy:smooth((1.2-to)/.6)})
   // The second person has waited beside the belt and steps in front of the wall when the row is complete.
   const u=clamp((2.7-to)/1.7),tip=this.tip(q),x=tip-.45,back=(tip-this.tip(q-.1))/.1,in1=smooth(u*1.25),in2=smooth(u*1.7-.7)
   return pose(mix(x,next.x+.05*(1-grab),in1),mix(this.help.side*aside,mix(next.wait,next.z,grab),in2),mix(0,next.yaw,smooth(u*1.4-.4)),{reach:mix(.36,next.reach,grab),y:mix(1.02,.98,grab),busy:ahead,span:next.span,walk:Math.max(Math.min(1,Math.abs(back)*2),Math.sin(Math.PI*u)),s:x+u*1.1})
  }
  const e=this.events[c],s=q-e.p
  if(s<placed){const {x,z,yaw,box,turn,...arms}=this.carry(c,s);return pose(x,z,yaw,{...arms,y:arms.y+.04,busy:1,walk:turn>0&&turn<1?.45:0,s:s*.9,box,n:c})}
  const g=this.carry(c,placed)
  // Back to the belt the way they came. With two, only after the carton of the other one has passed the middle.
  const off=smooth((s-placed)/.45),leave=Math.max(placed+.12,e.side?Math.min(s+to-1.75,shared+1.1):0),free=Math.max(1.0,Math.min(1.25,s+to-leave)),u=next?smooth((s-leave)/free):0
  const y=mix(g.y+.04,1.02,off),reach=mix(g.reach,.38,off)
  if(!next)return pose(g.x,g.z,g.yaw,{reach,y,span:mix(g.span,.20,off),busy:1-smooth((s-placed)/.6)})
  const yaw=e.side&&!next.wait?-e.side*Math.PI:turned(next.yaw,g.yaw)
  // A new wall: the belt draws back first, the feet follow it.
  return pose(Math.max(this.tip(q)+.30,mix(g.x,mix(standAt(this.events[mine[a]].w),next.x,grab),u)),mix(g.z,mix(next.wait,next.z,grab),u),mix(g.yaw,yaw,u),{reach:mix(reach,next.reach,grab),y:mix(y,.98,grab),span:mix(mix(g.span,.20,off),next.span,grab),busy:Math.max(1-smooth((s-placed)/.6),ahead),walk:u>0&&u<1?.45:0,s:s*.9})
 }
 // The loader of this door. After the last carton comes the exchange, then nothing until the way back from the other door.
 loader(q){const u=this.since(q);return q>=this.done||u<opening.belt+15?ramp(this,u):this.work(q,0)}
 helper(q){return this.work(q,1)}
 // The other one is here from the last step beside the belt until this carton is stacked.
 get leaves(){const c=this.mine[1].at(-1);return this.events[c].p+placed+.7}
 inTrailer(q){const g=this.gate(q),n=this.taken(q);return q>=this.done?g.next?0:this.count:n&&q-this.events[n-1].p<placed?n-1:n}
}
// The person on the ramp during the exchange: roller door of the trailer, then the panel beside the door for
// leveller, hall door and release. Afterwards the same in reverse, and ahead of the belt into the new trailer.
const sill=[79.40,.42],panel=[78.22,2.87]
const toPanel=[sill,[78.72,1.08],[77.92,1.72],[77.84,2.5],panel]
const outside=walk(toPanel,0,0),inside=walk([...toPanel].reverse(),0,0)
const intoTrailer=walk([sill,[80.6,.1],[standAt(0)-.3,0],[standAt(0),0]],0,-Math.PI)
function ramp(bay,u){
 const stand=(p,more={})=>({x:p[0],z:p[1],yaw:0,walk:0,s:0,reach:.42,y:1.02,busy:0,span:.20,box:null,...more})
 const go=(w,t)=>{const a=w.at(t);return {...stand([a.x,a.z]),yaw:a.yaw,walk:a.stride,phase:a.step}}
 const touch=(from,to)=>smooth((u-from+.5)/.5)*(1-smooth((u-to)/.5)),s=times,o=opening
 // One hand on a button of the panel, or both on the strap of the roller door.
 const press=(...at)=>stand(panel,{reach:.60,y:1.30,busy:Math.max(...at.map(t=>touch(t,t+.6))),span:.13,only:-1}),strap=busy=>stand(sill,{reach:.72,y:Math.max(.6,grip(u)),busy,span:.07})
 if(u<200){
  if(u<s.sill){
   // Back to the edge of the ramp in small steps, behind the belt.
   const g=bay.carry(bay.count-1,placed),w=smooth((u-.2)/(s.sill-.4)),x=Math.max(mix(g.x,sill[0],w),bay.tip(bay.done+u)+.30)
   return stand([x,mix(g.z,sill[1],w)],{yaw:mix(g.yaw,0,w),walk:w>0&&w<1?.4:0,s:x*1.1})
  }
  if(u<s.sealed+.6)return strap(touch(s.strap[0],s.sealed))
  return u<s.sealed+.6+outside.time?go(outside,u-s.sealed-.6):press(s.lip[0],s.door[0],s.door[1]+.5)
 }
 if(u<o.lip[1])return press(o.door[0],o.lip[0])
 if(u<o.lip[1]+inside.time)return go(inside,u-o.lip[1])
 if(u<o.strap[1]+.6)return strap(touch(o.strap[0],o.strap[1]))
 return go(intoTrailer,u-o.strap[1]-.6)
}

// Over the stairs at z=35 to the neighbour. The panel of WA 11 lies on the far side of its belt: with the door
// shut and the belt home there is a way past the end of the belt.
const landing=[[61.2,28.7],[59.3,29.8],[59.3,40.2],[61.2,41.3]]
const byPanel={25:[[77.6,28.6]],45:[[77.84,47.3],[77.92,46.72],[78.66,45.9],[78.66,44.1],[77.92,43.28],[77.2,42.3]]}
const toLane={25:[[76.6,26.9],[78.4,25+aside]],45:[[76.6,43.1],[78.4,45-aside]]}
const there=z=>[[panel[0],z+panel[1]],...byPanel[z],...(z<35?landing:[...landing].reverse())]
// The way back to the own door from the last carton that was stacked at the other one, and the latest moment at which the
// other one needs this person.
const homeward=(home,guest,x=0)=>{
 const side=Math.sign(home.z-guest.z),lane=guest.z+side*aside,mine=guest.mine[1],put=mine.length?guest.carry(mine.at(-1),placed):{x,z:side*.6,yaw:0}
 const back=walk([[put.x,guest.z+put.z],[put.x-.1,lane],[put.x-1.2,lane],...[...toLane[guest.z]].reverse(),...there(home.z).reverse()],put.yaw,0)
 const quit=mine.length?home.since(home.rel(guest.opened+guest.leaves)):0
 return {home,guest,quit,back,again:quit+back.time,begin:mine.length?home.since(home.rel(guest.opened+guest.events[mine[0]].p-3)):0}
}
// Both parcel doors and the errands between them. list: {z,opened,events}, half a period apart.
export function parcelDoors(list,speed,from){
 let bays=list.map(d=>new BoxDoor(d.z,d.opened,d.events,speed,from)),errands
 for(let round=0;round<4;round++){
  errands=bays.map((home,k)=>{
   const guest=bays[1-k],side=Math.sign(home.z-guest.z),leave=times.leave,at=u=>guest.rel(home.opened+home.done+u)
   let go,x=85;for(let i=0;i<3;i++){go=walk([...there(home.z),...toLane[guest.z],[x,guest.z+side*aside]],0,0);x=guest.tip(at(leave+go.time))-.45}
   const h=homeward(home,guest,x);return {...h,side,leave,go,arrive:leave+go.time,from:at(leave+go.time),to:at(opening.home-h.back.time-3)}
  })
  const done=bays.map(b=>b.done)
  bays=list.map((d,k)=>{const e=errands[1-k];return new BoxDoor(d.z,d.opened,d.events,speed,from,{from:e.from,to:e.to,side:e.side},bays[k].ready)})
  if(round>1&&bays.some((b,k)=>b.duo.length!==2||Math.abs(b.done-done[k])>1e-6))throw Error('Trailer change too long '+list.map(d=>d.z))
 }
 // With the plan of a lorry that gets more: whatever came before the first of these cartons stays as it was, because belt
 // and people only know what has already arrived. The end of loading is fixed, and with it every exchange.
 const plan=(k,more)=>{const b=bays[k],d=list[k];return new BoxDoor(d.z,d.opened,[...d.events,...more],speed,from,b.help,b.start,b.done)}
 const meet=now=>errands.map((e,k)=>({...e,...homeward(now[k],now[1-k])}))
 return {bays,errands:meet(bays),plan,meet}
}
// Both loaders at every moment of the day. Only on foot can anybody be late, because a visitor stands in the way:
// they wait, make up for it, and in the worst case the plant waits for them.
export class Loaders{
 // errands: the list, or a function of time if cartons can still be added.
 constructor(errands){this.now=typeof errands==='function'?errands:()=>errands;this.list=this.now(0).map(e=>({...e,lag:0,rate:1,blocked:false}));this.time=NaN;this.due=Infinity}
 // At the own door, on the way there or back, or beside the colleague.
 where(a,t){
  const q=a.home.rel(t),u=a.home.since(q)
  if(u<a.leave||u>=a.quit+a.back.time+a.lag)return {q}
  if(u<a.arrive+a.lag)return {way:a.go,at:u-a.lag-a.leave,due:a.begin-u}
  return u<a.quit?{guest:a.guest.rel(t)}:{way:a.back,at:u-a.quit-a.lag,due:opening.door[0]-1-u}
 }
 at(k,t){
  const a=this.list[k],w=this.where(a,t),stay=(b,p,by)=>({...p,z:b.z+p.z,door:b,by})
  if(w.guest!==undefined)return stay(a.guest,a.guest.helper(w.guest),1)
  if(!w.way)return stay(a.home,a.home.loader(w.q),0)
  const p=w.way.at(w.at),slow=Math.min(1,a.rate*1.6)
  // The place beside the belt draws back with every finished wall.
  const late=w.way===a.go?a.guest.tip(a.guest.rel(t))-.45-w.way.at(w.way.time).x:0
  return {...p,x:p.x+late*smooth((p.s-w.way.length+4)/4),walk:p.stride*slow,phase:p.step,reach:.42,y:1.02,busy:0,span:.20,box:null,s:0,road:true}
 }
 step(dt,t,eye){
  const ran=t-this.time;this.time=t;this.due=Infinity;this.now(t).forEach((e,k)=>Object.assign(this.list[k],e))
  if(!(Math.abs(ran)<dt+1))for(const a of this.list){a.lag=0;a.rate=1;a.blocked=false}
  else for(const [k,a] of this.list.entries()){
   const w=this.where(a,t);a.blocked=false
   const p=this.at(k,t)
   if(!w.way){
    // The steps between door and panel belong to the exchange. Somebody in the way there holds up the plant.
    a.lag=0;a.rate=1
    if(eye&&p.x<79.6)for(let s=.1;s<1.3&&!a.blocked;s+=.1){const q=this.at(k,t+s),d=Math.hypot(eye.x-q.x,eye.z-q.z);if(d<.65&&d<Math.hypot(eye.x-p.x,eye.z-p.z)-.01){a.blocked=true;this.due=Math.min(this.due,t+s-.1)}}
    continue
   }
   const x=p.x+.9*Math.cos(p.yaw),z=p.z+.9*Math.sin(p.yaw)
   // Up on the stairs only somebody between the same handrails is in the way, nobody on the floor beside them.
   const beside=eye&&Math.abs(p.x-stairs.x)<.5&&climb(p.z)>0&&Math.abs(eye.x-stairs.x)>.6
   a.blocked=!!eye&&!beside&&(Math.hypot(eye.x-x,eye.z-z)<.95||Math.hypot(eye.x-p.x,eye.z-p.z)<.55)
   const goal=a.blocked?0:a.lag>.02?1.3:1
   a.rate=goal<a.rate?Math.max(goal,a.rate-2.6*dt):Math.min(goal,a.rate+1.6*dt)
   a.lag=Math.max(0,a.lag+ran-a.rate*dt)
   if(w.at<w.way.time)this.due=Math.min(this.due,t+w.due)
  }
  return this.due
 }
}

// ---- Pallets out: they stop once at the dock door, then run to their place in the trailer.
export const berths=9,holdAt=71.4,holdPitch=1.36
export const palletBerth=k=>92.72-1.33*k
// A heavy load accelerates, cruises and brakes.
const top=1,brake=.55
export const legTime=d=>d>top*top/brake?d/top+top/brake:2*Math.sqrt(d/brake)
export function leg(t,d){
 const T=legTime(d),v=Math.min(top,brake*T/2),a=v/brake
 return t<=0?0:t>=T?d:t<a?brake*t*t/2:t>T-a?d-brake*(T-t)**2/2:v*(t-a/2)
}
export class PalletDoor{
 // starts: departure times from the strapping machine within one beat, one pallet from every robot.
 constructor(from,starts,opened,beat){
  const period=berths/starts.length*beat,turns=6,rows=[]
  Object.assign(this,{from,starts,opened,beat,period,plan:new Map()})
  for(let b=0;b<turns*period/beat;b++)starts.forEach((s,k)=>rows.push({k,b,t0:mod(s-opened,beat)+b*beat}))
  rows.sort((a,b)=>a.t0-b.t0)
  let ready=0,sent=-Infinity
  const trips=[]
  rows.forEach((r,n)=>{
   // Queue place on arrival, one step forward whenever the front pallet is released.
   const slot=()=>rows.slice(0,n).filter(o=>o.release>r.t0+6).length
   let q=slot(),x=holdAt-q*holdPitch;r.segs=[[r.t0,from,x-from]];let free=r.t0+legTime(x-from)
   for(let i=n-q;i<n;i++){const go=Math.max(free,rows[i].release+.5+.3*(i-n+q));r.segs.push([go,x,holdPitch]);x+=holdPitch;free=go+legTime(holdPitch)}
   r.slot=n%berths;r.trip=Math.floor(n/berths)
   if(r.slot===0&&r.trip)ready=trips[r.trip-1].back
   r.release=Math.max(free+1.5,ready,sent+2.2);sent=r.release
   r.segs.push([r.release,x,palletBerth(r.slot)-x]);r.end=r.release+legTime(palletBerth(r.slot)-x)
   if(r.slot===berths-1){const full=Math.max(...rows.slice(n-berths+1,n+1).map(o=>o.end))+2;trips.push({full,back:full+changeTime})}
  })
  // The plan settles after the first lorry. Two consecutive turns have to agree.
  const take=turn=>rows.slice(turn*berths,turn*berths+berths)
  this.rows=take(4).map((r,j)=>{const w=take(3)[j];if(Math.abs(w.end+period-r.end)>1e-6||w.k!==r.k)throw Error('Unstable pallet plan');return r})
  this.base=4*period;this.full=trips[4].full-this.base
  for(const r of this.rows){r.shift=r.segs.map(([t,x,d])=>[t-this.base,x,d]);this.plan.set(r.k+'/'+mod(r.b,period/beat),r)}
 }
 // start: absolute departure of the pallet from the strapping machine.
 find(k,start){
  const r=this.plan.get(k+'/'+mod(Math.floor((start-this.opened)/this.beat+1e-7),this.period/this.beat))
  return {r,origin:start-r.shift[0][0]}
 }
 at(k,start,t){
  const {r,origin}=this.find(k,start),q=t-origin
  let x=r.shift[0][1]
  for(const [a,b,d] of r.shift)if(q>=a)x=b+leg(q-a,d)
  return x
 }
 end(k,start){const {r,origin}=this.find(k,start);return origin+r.end-this.base}
 state(t){
  // The previous lorry may still stand here while the first new pallets arrive.
  const q=mod(t-this.opened-this.full,this.period),g=change(q)
  const n=this.rows.filter(r=>r.end-this.base-this.full+this.period<=q+1e-9).length
  return {...g,count:q<changeTime?g.away?0:berths:n}
 }
}

// ---- Pallets in: ten on the roller floor, whenever one leaves the others move up. inDrive: way of the vehicle.
export const stock=10,inFront=-80.95,inPitch=1.3,inDrive=8.5
export function inbound(index,q){
 // q: seconds since pallet number index started from the front place.
 const j=mod(index,stock),left=stock-1-j
 const g=left?{door:1,bridge:1,d:0,away:false,state:'open'}:swap(q-14)
 const n=g.away||!left&&q-14>swapTime?stock:left
 // While the first pallets of a new lorry stand ready nothing moves.
 const step=left?leg(q-2.5,inPitch):0
 return {...g,count:n,shift:left?inPitch-step:0}
}

// ---- Containers of the pallet warehouse: cases stand in walls, a worker puts them on the belt.
export const crate=[.60,.348,.47],acrossC=5,rowsC=6,wallC=acrossC*rowsC,wallsC=4,perContainer=wallC*wallsC
// Place of case k, in the order of unloading: front wall first, top row first. u points into the vehicle.
export function crateAt(k){
 const w=Math.floor(k/wallC),n=k%wallC,r=rowsC-1-Math.floor(n/acrossC),c=n%acrossC,col=[0,4,1,3,2][c]
 return [89.9+w*crate[0],.10+r*crate[1],(col-2)*crate[2]]
}
export const crateStand=k=>crateAt(k)[0]-.86,crateDrop=k=>crateStand(k)-.80,fetchTime=2.4
// s runs from 0 (hands on the case) to fetchTime (case lies on the belt at height y). From the belt the person goes
// straight to the next case. next is the same time for that one, if it follows at once: then the hands reach out early.
export function unloader(k,s,y,next=-9){
 const [u0,h0,v0]=crateAt(k),x=crateStand(k),drop=crateDrop(k),z0=v0*.55,side=v0<0?1:-1
 const a0=Math.atan2(v0-z0,u0-x),d0=Math.hypot(u0-x,v0-z0)
 const base={x,z:z0,yaw:a0,reach:.40,y:1.02,busy:0,walk:0,s:0,box:null}
 const ready=smooth((s+1.0)/.8)
 if(s<0)return {...base,reach:mix(.40,d0,ready),y:mix(1.02,h0+.17-.09,ready),busy:ready}
 const turn=smooth((s-.45)/1.35),end=a0+side*(Math.PI-side*a0),pull=1-smooth(s/.45),push=smooth((s-1.7)/.55)
 if(s<=fetchTime){
  const yaw=mix(a0,end,turn),z=z0*(1-smooth((s-.5)/1.2)),reach=Math.max(d0*pull,.52,.80*push),h=mix(h0+.03*smooth(s/.2)*(1-smooth((s-1)/1)),y,smooth((s-.35)/1.5)),f=smooth((s-1.9)/.45)
  return {x,z,yaw,reach,y:h+.17-.09,busy:1,walk:turn>0&&turn<1?.4:0,s:s*.9,box:[mix(x+reach*Math.cos(yaw),drop,f),h,mix(z+reach*Math.sin(yaw),0,f),side*Math.PI*turn]}
 }
 const back=smooth((s-fetchTime-.1)/1.1),off=smooth((s-fetchTime)/.35),to=unloader(Math.min(k+1,perContainer-1),next,y)
 return {...to,x:mix(x,to.x,back),z:to.z*back,yaw:mix(end,to.yaw,back),reach:mix(.80,to.reach,off),y:mix(y+.08,to.y,off),busy:Math.max(1-smooth((s-fetchTime)/.6),to.busy),walk:back>0&&back<1?.4:0,s:s*.9}
}
// Pallets of the lorries at WE 01-03: nine on a roller floor, the front one is taken by fork truck.
export const lorryStock=9,lorryFront=-81.05,lorryPitch=1.3
