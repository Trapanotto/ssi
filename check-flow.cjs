const assert=require("node:assert/strict")
const F=(()=>{const exports={},module={exports};eval(require("esbuild").buildSync({entryPoints:['flow.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const {order,totePose,cartonPose,articlePose,emptyEnd,chuteZ}=F
const jobs=[]
let speed=0,unit
for(let i=0;i<F.lanes;i++){
 for(let n=-50;n<32;n++){
  const o=order(i,n)
  if(o.at+o.end>0&&o.at+o.start<96)jobs.push(o)
  if(n<0||n>=8)continue
  assert(o.end-F.startAt(i)<F.poolSize*12)
  for(const t of [-76,-69,-65,-64,-9,-7,-4,-1.4]){
   const pos=totePose(o,t)
   assert(Math.abs(pos[2]-F.activeRail(i,t+n*12,n%4))<1e-6,'Shuttle travel')
  }
  assert.deepEqual(totePose(o,-38),totePose(o,-11))
  const final=order(i,o.last)
  assert.equal(o.id,final.id)
  assert(Math.abs(o.end+o.at-final.end-final.at)<1e-6)
  for(let j=0;j<=2280+100*o.ticket.delay;j++){
    const p=j/100, [lower,upper]=F.packingHeights(o.at+o.packAt+p+F.phase(i%F.lines)-F.packTime(i%F.lines),i%F.lines)
    const [,y,z]=cartonPose(o,o.packAt+p)
    if(Math.abs(z-28.53)<.51)assert(Math.abs(y-lower)<1e-6,'Infeed lift')
    if(Math.abs(z-46.45)<.51)assert(Math.abs(y-upper)<1e-6,'Discharge lift')
  }
 if(o.chute>=0){const p=cartonPose(o,o.end);assert(Math.abs(p[0]-62)<1e-6&&Math.abs(p[2]-chuteZ[o.chute])<.01)}else if(o.pallet){const x=cartonPose(o,o.end)[0];assert(x>81&&x<93.2,'Pallet not in the trailer '+x)}else{const b=F.boxDoor(o.door),x=cartonPose(o,o.end)[0];assert(Math.abs(x-b.tip(b.rel(o.at+o.end))+.3)<.01,'Carton not at the end of the belt '+x)}
  const next=F.nextJob(o)
  assert.equal(o.unit,next.unit)
  assert(Math.abs(o.at+emptyEnd(i)-F.binEntry(next))<1e-6)
  assert.deepEqual(totePose(o,emptyEnd(i)).slice(0,3),totePose(next,F.fillAt(next.i)).slice(0,3))
  if(o.pallet){
   const task=F.cellTask(i,o.at+o.gripAt+1.5+F.phase(i)-F.gripTime(i))
   assert(Math.abs(task.age-1.5)<1e-6&&task.slot===o.slot)
   for(let t=o.gripAt+3.5;t<o.end;t+=.031){
    const support=F.palletCarrier(o.cell,o.at+t+F.phase(i)-F.gripTime(i),Math.floor(n/8))
    const box=cartonPose(o,t)
    assert(support,'No pallet under carton')
    assert(Math.abs(box[1]-support[1]-.169)<1e-6)
    assert(Math.abs(Math.abs(box[0]-support[0])-.293)<1e-6)
    assert(Math.abs(Math.abs(box[2]-support[2])-.23)<1e-6)
   }
  }
  for(let t=F.releaseTime;t<o.end;t+=.137){
   const a=articlePose(o,t),b=F.above(cartonPose(final,t-o.lag),.095,o.offset)
   assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-6,'Article left its assigned place')
  }
  for(const [fn,start,end] of [[articlePose,o.start,o.end],[totePose,F.fillAt(i),emptyEnd(i)],[cartonPose,o.cartStart,o.end]]){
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
console.log('peak speed',speed,unit,'sampled jobs',jobs.length)
let conflicts=new Map()
for(let tick=0;tick<96*20;tick++){
 const time=tick/20
 const points=new Map()
 function sample(o,t,fn,w,h,d){
  let p=fn(o,t)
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
  if(t>=F.fillAt(o.i)&&t<emptyEnd(o.i))sample(o,t,totePose,.694,.325,.495)
  if(o.terminal&&t>=o.cartStart&&t<o.end)sample(o,t,cartonPose,.55,.264,.368)
 }
}
console.log('conflicts',conflicts.size,[...conflicts].slice(0,15))
assert(speed<5.1);assert.equal(conflicts.size,0)



