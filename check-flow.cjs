const assert=require("node:assert/strict")
const load=file=>{const exports={},module={exports};eval(require("esbuild").buildSync({stdin:{contents:file.map(f=>`export * from './${f}'`).join('\n'),resolveDir:__dirname},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports}
const F=load(['flow.js','transfer.js']),R=load(['refill.js'])
const {order,totePose,cartonPose,articlePose,chuteZ}=F
const jobs=[]
const crossing=[]
let speed=0,unit
for(let i=0;i<F.lanes;i++){
 for(let n=-90;n<60;n++){
  const o=order(i,n)
  if(o.at+Math.max(o.end,o.until)>0&&o.at+o.from<F.palletBeat)jobs.push(o)
  if(n<0||n>=8)continue
  assert(o.start>=F.startAt(i)&&o.end-F.startAt(i)<F.poolSize*12)
  // The shuttle of its level carries the tote into the rack and out again. In between it does not move.
  const into=-o.trip.lead-F.turnTime*o.trip.turns,{put,got}=F.turn(o.aisle,o.stored),fetch=F.turn(o.aisle,o.K-4).fetch
  for(const [from,to] of [[into+got,into+put],[-o.trip.lead-F.turnTime+fetch+3,-o.trip.lead-1.4]])for(const u of [.1,.4,.7,.99]){
   const t=from+u*(to-from),pos=totePose(o,t);if(t<o.from)continue
   assert(Math.abs(pos[2]-F.shuttleAt(o.aisle,F.mod(o.K,4),o.at+t).z)<1e-6&&Math.abs(pos[0]-o.x)<1e-6,'Shuttle travel '+[i,n,t,pos,F.shuttleAt(o.aisle,F.mod(o.K,4),o.at+t).z])
  }
  assert(o.fetch>o.put+20);assert.deepEqual(totePose(o,o.put+.01),totePose(o,o.fetch-.01));assert.deepEqual(totePose(o,o.put+.01),[o.x+1.394,o.top,o.bin])
  const final=order(i,o.last)
  assert.equal(o.id,final.id)
  assert(Math.abs(o.end+o.at-final.end-final.at)<1e-6)
  if(!o.cross)for(let j=0;j<=2280+100*o.ticket.delay;j++){
    const p=j/100, [lower,upper]=F.packingHeights(o.at+o.packAt+p+F.phase(i%F.lines)-F.packTime(i%F.lines),i%F.lines)
    const [,y,z]=cartonPose(o,o.packAt+p)
    if(Math.abs(z-28.53)<.51)assert(Math.abs(y-lower)<1e-6,'Infeed lift')
    if(Math.abs(z-46.45)<.51)assert(Math.abs(y-upper)<1e-6,'Discharge lift')
  }
 // The annex takes over where the carton leaves the collecting line.
 if(o.cross){const p=cartonPose(o,o.end);assert(Math.hypot(p[0]-F.crossX,p[1]-F.H,p[2]-27)<1e-6,'Not at the outlet to the wall '+p);crossing.push([o,final])}else if(o.south){const p=cartonPose(o,o.end);assert(Math.hypot(p[0]-F.southX,p[1]-F.H,p[2]-47.8)<1e-6,'Not at the outlet to the annex '+p)}else if(o.chute>=0){const p=cartonPose(o,o.end);assert(Math.abs(p[0]-62)<1e-6&&Math.abs(p[2]-chuteZ[o.chute])<.01)}else if(o.pallet){const x=cartonPose(o,o.end)[0];assert(x>81&&x<93.2,'Pallet not in the trailer '+x)}else{const b=F.boxDoor(o.door),x=cartonPose(o,o.end)[0];assert(Math.abs(x-b.tip(b.rel(o.at+o.end))+.3)<.01,'Carton not at the end of the belt '+x)}
  const next=F.nextJob(o)
  assert.equal(o.unit,next.unit)
  assert.deepEqual([next.i,next.n],F.nextVisit(i,n));assert.deepEqual([i,n],F.lastVisit(next.i,next.n));assert.equal(next.picked,(o.picked+1)%F.perTote)
  assert(Math.abs(o.at+o.until-next.at-next.from)<1e-6);{const a=totePose(o,o.until),b=totePose(next,next.from);assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-6,'Tote jumps to its next order')}
  if(o.pallet){
   const task=F.cellTask(i,o.at+o.gripAt+1.5+F.phase(i)-F.gripTime(i))
   assert(Math.abs(task.age-1.5)<1e-6&&task.slot===o.slot)
   // One and the same pallet carries it from the robot into the trailer.
   let wood
   for(let t=o.gripAt+3.5;t<o.end;t+=.031){
    const box=cartonPose(o,t),at=m=>F.palletCarrier(o.cell,o.at+t+F.phase(i)-F.gripTime(i),m)
    wood??=[...Array(F.pallets).keys()].find(m=>{const p=at(m);return p&&Math.hypot(p[0]-box[0],p[2]-box[2])<.38})
    const support=at(wood)
    assert(support,'No pallet under carton')
    assert(Math.abs(box[1]-support[1]-.169-o.layer*F.layerRise)<1e-6)
    assert(Math.abs(Math.abs(box[0]-support[0])-.293)<1e-6)
    assert(Math.abs(Math.abs(box[2]-support[2])-.23)<1e-6)
   }
  }
  for(let t=F.releaseTime;t<o.end;t+=.137){
   const a=articlePose(o,t),b=F.above(cartonPose(final,t-o.lag),.095,o.offset)
   assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-6,'Article left its assigned place')
  }
  for(const [fn,start,end] of [[articlePose,o.start,o.end],[totePose,o.from,o.until],[cartonPose,o.cartStart,o.end]]){
   let prev=fn(o,start)
   for(let j=1;j<=(end-start)*50;j++){
    const t=start+j/50,p=fn(o,t),v=50*Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])
    if(v>speed){speed=v;unit=[i,n,t,fn.name]}
    for(let axis=3;axis<6;axis++)assert(Math.abs((p[axis]||0)-(prev[axis]||0))<.12,'Discontinuous orientation')
    assert(Number.isFinite(v));prev=p
   }
  }
 }
}
// The packing lines leave out what goes to the wall: their lifts wait. A carton that the wall turns away is packed as usual.
assert(crossing.length>1);for(const [,o] of crossing){
 const k=o.i%F.lines,heights=p=>F.packingHeights(o.at+o.packAt+p+F.phase(k)-F.packTime(k),k),out=o.ticket.delay+20
 assert(heights(3.2)[0]>F.H-1e-6&&heights(out+1.9)[1]<.867+1e-6,'a lift moves for a carton that is not there')
 F.stays.set(o.id,o.at+o.end);F.stays.news=(F.stays.news??0)+1;const c=order(o.i,o.n);assert(!c.cross&&c.door&&c.end>c.sortAt&&heights(3.2)[0]<.867+1e-6&&heights(out+1.9)[1]>F.H-1e-6,'no lift for the carton that stays');F.stays.delete(o.id);F.stays.news++
}
console.log('peak speed',speed,unit,'sampled jobs',jobs.length)
// Two totes stand in front of every turntable when the station calls the first one, one place apart and lengthwise.
// The bot sets a tote down long before the station would otherwise need it. On the return line the next bot finds its
// tote at rest on the comb, and never more than two totes stand there.
let spare=99,most=0
for(let i=0;i<F.lanes;i++)for(let n=0;n<8;n++){
 const [first,second]=[0,1].map(k=>totePose(order(i,n+k),F.enterTime-12*k-1e-6)),o=order(i,n),r=order(i,n+1).trip
 assert(Math.abs(first[2]-F.places[0])<1e-6&&Math.abs(second[2]-F.places[1])<1e-6,'no stock in front of the station '+[first[2],second[2]])
 assert(Math.abs(first[4]-Math.PI/2)<1e-9&&Math.abs(second[4]-Math.PI/2)<1e-9&&first[2]+.347<16.12,'a waiting tote stands in the gate')
 let gap=9;for(let t=r.combed;t<F.insideTime-12;t+=.02)gap=Math.min(gap,totePose(order(i,n),t+12)[2]-totePose(order(i,n+1),t)[2])
 assert(gap>.80,'totes touch on the incline '+gap);spare=Math.min(spare,F.insideTime-o.trip.combed)
 if(F.drained(o))continue
 const [a,b]=[o.trip.up-.8,o.trip.up].map(t=>totePose(o,t));assert(Math.abs(a[2]-F.combIn)<1e-6&&Math.abs(b[2]-F.combIn)<1e-6&&Math.abs(b[0]-o.sx-F.backX)<1e-6,'tote not on the comb of the return line')
 let there=0;for(let k=0;k<8;k++){const q=order(i,n-k),t=o.trip.up+12*k;if(!F.drained(q)&&t<q.trip.up+1e-6&&t>31)there++}most=Math.max(most,there)
}
assert(spare>30&&most<=3,'margin '+[spare,most])
let conflicts=new Map()
for(let tick=0;tick<F.palletBeat*20;tick++){
 const time=tick/20
 const points=new Map()
 function sample(o,t,fn,w,h,d){
  // Seen along the axes of the hall, turned totes are longer in the other direction.
  let p=fn(o,t);const c=Math.abs(Math.cos(p[4]||0)),q=Math.abs(Math.sin(p[4]||0));[w,d]=[w*c+d*q,w*q+d*c]
  const x=Math.floor(p[0]),z=Math.floor(p[2])
  for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++){
   for(let v of points.get(a*512+b)||[]){
    if(Math.abs(v.p[0]-p[0])<(w+v.w)/2-.003&&Math.abs(v.p[2]-p[2])<(d+v.d)/2-.003&&p[1]<v.p[1]+v.h-.003&&v.p[1]<p[1]+h-.003){
     const key=fn.name+'-'+v.fn+' '+Math.floor(p[2])
     if(!conflicts.has(key))conflicts.set(key,[o.i,t.toFixed(2),v.i,v.t.toFixed(2),p.slice(0,3).map(v=>v.toFixed(2)).join(','),v.p.slice(0,3).map(v=>v.toFixed(2)).join(',')])
    }
   }
  }
  const key=x*512+z
  if(!points.has(key))points.set(key,[])
  points.get(key).push({p,w,h,d,fn:fn.name,t,i:o.i})
 }
 for(const o of jobs){
  let t=time-o.at
  if(t>=o.from&&t<o.until)sample(o,t,totePose,.694,.325,.495)
  if(o.terminal&&t>=o.cartStart&&t<o.end)sample(o,t,cartonPose,.55,.264,.368)
 }
}
console.log('conflicts',conflicts.size,[...conflicts].slice(0,15))
assert(speed<5.1);assert.equal(conflicts.size,0)




// ---- Eight articles to a tote. Every visit takes one, only the empty tote is filled again.
{
 // Every gate fills a tote each 24 seconds. Only the drained ones take the high line, one in eight.
 const fills=[[],[],[]];let high=0,back=0;const units=new Set()
 for(let i=0;i<F.lanes;i++)for(let n=0;n<40;n++){const o=order(i,n);units.add(o.unit);assert.equal(F.picked(i,n),o.picked);if(F.drained(o))high++;else back++
  if(!o.picked)fills[o.dock].push(F.mod(o.at+o.from,480))}
 for(const list of fills){list.sort((a,b)=>a-b);assert.equal(list.length,20);for(let j=1;j<list.length;j++)assert(Math.abs(list[j]-list[j-1]-F.fillBeat)<1e-6,'uneven filling')}
 assert.deepEqual([high,back],[60,420]);assert.equal(units.size,F.toteCount)
 // The articles of a filling from the trailer to the last pick: side by side, in the tote, never through each other.
 const [w,h,d]=R.articleSize;let near=1,lots=0
 for(let k=0;k<3;k++)for(let f=0;f<F.blocks;f++){
  const visits=F.visits(k,f).map(([i,n])=>order(i,n)),t0=F.supplyBase(k)+F.fillBeat*f
  visits.forEach((o,l)=>{assert(o.picked===l&&o.dock===k&&o.fill===f&&o.unit===visits[0].unit&&o.article===visits[0].article)
   if(l)assert(Math.abs(o.at+o.start-visits[l-1].at-F.releaseTime)<1e-6);lots=Math.max(lots,(o.at+o.end-t0)/F.fillBeat)})
  assert.equal(F.drained(visits[7]),true);assert.equal(F.nextJob(visits[7]).picked,0)
  const last=visits.map(()=>null)
  for(let t=t0+F.leaveAt;t<visits[7].at+F.pickTime;t+=(t<t0+20||visits.some(o=>Math.abs(t-o.at-F.pickTime+1)<2.2)?.05:.9)){
   const lying=visits.filter(o=>t<o.at+F.pickTime).map(o=>[o.picked,articlePose(o,t-o.at)])
   for(const [a,p] of lying){
    const o=visits.findLast(o=>t>=o.at+o.from)
    if(o){// In the frame of the tote: on the insert, between the walls, behind the front stop.
     const q=totePose(o,t-o.at),[x,z]=F.spot(o.picked,a,t-o.at),at=F.above(q,F.stockHeight,x,z)
     assert(Math.hypot(at[0]-p[0],at[1]-p[1],at[2]-p[2])<1e-9);assert(Math.abs(x)+w/2<.3205&&z+d/2<.2061&&z-d/2>-.2065,'article through the wall '+[a,x,z])
     for(const [b] of lying)if(b>a){const [u,v]=F.spot(o.picked,b,t-o.at),gap=Math.max(Math.abs(u-x)-w,Math.abs(v-z)-d);near=Math.min(near,gap);assert(gap>=0,'articles overlap '+[a,b,o.picked,t-o.at])}
    }else for(const [b,q] of lying)if(b>a)assert(Math.max(Math.abs(p[0]-q[0])-w,Math.abs(p[1]-q[1])-h,Math.abs(p[2]-q[2])-d)>=0,'articles overlap on the pallet')
   }
  }
 }
 assert(lots+F.stacks*F.blocks<F.lots,'an article object is needed again too early')
 // At every station the totes have different counts, so all eight places can be seen everywhere.
 for(let i=0;i<F.lanes;i++)assert(new Set(Array.from({length:8},(_,n)=>F.picked(i,n))).size>=4,'always the same places at station '+(i+1))
 // An order never gets the same article twice.
 for(let i=0;i<F.lanes;i++)for(let n=0;n<480;n+=8)for(let j=0;j<8;){const c=order(i,n+j).count,list=Array.from({length:c},(_,m)=>order(i,n+j+m).article);assert.equal(new Set(list).size,c);j+=c}
 console.log('Eight per tote OK: '+3600/F.fillBeat*3+' fillings/h, closest articles '+(near*1000).toFixed(1)+' mm apart, an article leaves up to '+lots.toFixed(0)+' fillings after its own')
}
// ---- Wood: every dock feeds one robot, one pallet comes in for every one that leaves.
{
 const door=F.palletDoor()
 for(let k=0;k<3;k++){
  assert.equal(F.palletBeat,F.blocks*F.fillBeat);assert.equal(F.palletBeat,F.perPallet*24)
  const wait=F.deliveryAge(k)-F.palletBeat-F.lowerAt(k);assert(wait>=1&&wait<=F.fillBeat+1,'empty pallet waits '+wait)
  // Carried without a jump, above the floor lines, from the trailer to the trailer.
  const start=F.leaveAt,end=F.deliveryAge(k);let prev=F.supplyPose(k,start,0)
  for(let t=start;t<end;t+=.05){const p=F.supplyPose(k,t,0);assert(Math.hypot(...p.map((v,a)=>v-prev[a]))/.05<1.75,'pallet too fast at '+t);prev=p}
  for(const u of [0,40,120,287]){const list=[...Array(F.pallets).keys()].map(m=>F.palletCarrier(F.cells[k],u+F.phase(3+4*k)-F.gripTime(3+4*k),m)).filter(Boolean)
   for(const [a,p] of list.entries())for(const q of list.slice(a+1))assert(Math.abs(p[0]-q[0])>1.2||Math.abs(p[2]-q[2])>1||Math.abs(p[1]-q[1])>1,'pallets touch')}
 }
 console.log('Wood OK: '+3600/F.palletBeat*3+' pallets/h in and out, no empty one waits longer than a filling')
}
