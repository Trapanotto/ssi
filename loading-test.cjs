// No carton and no pallet may vanish at the doors of hall A.
const assert=require('node:assert/strict')
const load=f=>{const module={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({entryPoints:[f],platform:'node',bundle:true,write:false}).outputFiles[0].text)(module,module.exports,require);return module.exports}
const F=load('flow.js'),L=load('loading.js')
let expected=0
for(let i=0;i<F.lanes;i++)for(let n=0;n<L.boxPeriod/12;n++){const o=F.order(i,n);if(o.terminal&&!o.pallet&&o.chute<0)expected++}
const doors=[25,45].map(F.boxDoor)
assert.equal(doors.reduce((s,d)=>s+d.count,0),expected,'cartons lost between sorter and trailers')
for(const d of doors){
 // The belt is a queue: cartons keep their order and their distance, no one runs faster than the belt.
 let old=null,man=null,walk=0,turn=0,most=0
 const dt=.05,from=-L.early,marks=[[from,130],[d.events[80].p,60],[d.events[Math.floor(d.count/2)].p,60],[d.done-60,d.open+d.out-d.done+61]]
 for(const [a,len] of marks){old=man=null
  for(let q=a;q<a+len;q+=dt){
   const n=d.taken(q),tip=d.tip(q),live=[]
   for(let c=n;c<d.count&&d.events[c].s<q;c++)live.push(d.at(c,q))
   for(let k=1;k<live.length;k++)assert(live[k-1]-live[k]>.55,'cartons overlap on the belt '+q)
   assert(live.every(x=>x<=tip-.29),'carton beyond the belt');most=Math.max(most,live.length)
   const m=d.loader(q)
   if(m.box){
    const [x,y,z]=L.berth(m.n),e=d.events[m.n]
    if(q-e.p<dt)assert(Math.hypot(m.box[0]-e.stop,m.box[1]-.94,m.box[2])<.12,'carton jumps into the hands '+[m.box,e.stop])
    if(e.p+L.placed-q<dt)assert(Math.hypot(m.box[0]-x,m.box[1]-y,m.box[2]-z)<.05,'carton jumps into the wall')
    assert.equal(d.inTrailer(q),m.n)
   }
   if(man){
    walk=Math.max(walk,Math.hypot(m.x-man.x,m.z-man.z)/dt)
    if(!m.walk||m.walk<1){const s=Math.abs(Math.atan2(Math.sin(m.yaw-man.yaw),Math.cos(m.yaw-man.yaw)))/dt;turn=Math.max(turn,q>=d.done||q<1?0:s)}
    if(m.box&&man.box&&m.n===man.n)assert(Math.hypot(...m.box.slice(0,3).map((v,k)=>v-man.box[k]))/dt<4,'carton jumps at '+q)
    assert(Math.abs(tip-old)/dt<1.3,'belt jumps at '+q)
   }
   assert(m.x>tip-1e-9||Math.abs(m.z)>.8,'loader stands in the belt '+[q,m.x,m.z,tip])
   man=m;old=tip
  }
 }
 assert(d.inTrailer(d.open+5)===0&&d.inTrailer(d.back)===d.count,"load comes back with the empty trailer")
 assert(walk<1.9&&turn<5.2,'loader too fast '+walk+' '+turn)
 const g=d.gate(d.back+L.shut+1);assert(g.door===0&&d.tip(d.back)<79,'door closes on the belt')
 console.log('Door',d.z,d.count,'cartons per lorry, longest queue',most,'turn',turn.toFixed(1))
}
// Line 3 serves both doors in turn: the lorries leave with the same load, 23 walls of cartons and next to full.
assert(doors[0].count===doors[1].count&&doors[0].count>.97*23*L.perWall&&doors[0].count<=23*L.perWall,doors.map(d=>d.count).join(' and ')+' cartons per lorry')
// Pallets out: distance on the line, no movement of the trailer while one is on the way.
const P=F.palletDoor();let near=9,top=0
{const rows=[];for(let b=0;b<9;b++)for(let k=0;k<3;k++)rows.push([k,P.opened+P.starts[k]-P.opened+96*b])
 let past=null
 for(let t=P.starts[0]+400;t<P.starts[0]+700;t+=.1){
  const s=P.state(t),now=rows.map(([k,a])=>t>=a&&t<P.end(k,a)?P.at(k,a,t):null),x=now.filter(v=>v!==null).sort((a,b)=>a-b)
  for(let i=1;i<x.length;i++)near=Math.min(near,x[i]-x[i-1])
  if(x.some(v=>v>72.6))assert(s.state==='open'&&s.bridge===1,'pallet on its way without a trailer '+t)
  if(past)now.forEach((v,i)=>{if(v!==null&&past[i]!==null)top=Math.max(top,Math.abs(v-past[i])/.1);if(v===null&&past[i]!==null)assert(Math.min(...Array.from({length:L.berths},(_,k)=>Math.abs(L.palletBerth(k)-past[i])))<.02&&s.count>0,'pallet vanishes at '+past[i])})
  past=now
 }}
assert(near>1.25&&top<1.02,'pallet distance '+near+' '+top)
// Pallets in: what leaves the trailer equals what it brought.
for(let k=0;k<3;k++){let brought=0,left=0,last=null
 for(let n=0;n<40;n++)for(let q=0;q<96;q+=1){const s=L.inbound(k,n,q);if(last){if(s.count>last.count){assert(s.away&&s.door===0,'filled in view');brought+=s.count-last.count}else left+=last.count-s.count;if(s.count===last.count&&q>1)assert(Math.abs(s.shift-last.shift)<1.05)}last=s}
 assert(brought>=30&&Math.abs(brought-left)<=10,'inbound '+brought+' '+left)}
// Containers in hall B: every crate leaves its own place in the wall, in the hands of the
// person, and ends on the belt. The next one starts where the wall still stands.
{const seen=new Set()
 for(let k=0;k<L.perContainer;k++){
  const at=L.crateAt(k),key=at.slice(0,3).map(v=>v.toFixed(2)).join();assert(!seen.has(key),'two crates in one place '+key);seen.add(key)
  let old=null
  for(let q=0;q<=L.fetchTime+1e-9;q+=.02){
   const m=L.unloader(k,q,1.09)
   if(m.box){
    if(!old)assert(Math.hypot(...[0,1,2].map(i=>m.box[i]-at[i]))<.12,'crate jumps into the hands '+k+' '+m.box+' '+at)
    else assert(Math.hypot(...[0,1,2].map(i=>m.box[i]-old[i]))/.02<4.5,'crate jumps '+k+' at '+q)
    old=m.box
   }
  }
  assert(old&&Math.hypot(old[0]-L.crateDrop(k),old[1]-1.09,old[2])<.06,'crate does not reach the belt '+k+' '+old)
 }
 assert.equal(seen.size,L.perContainer)}
console.log('Pallets keep',near.toFixed(2),'m distance; every carton and pallet of hall A is accounted for')
